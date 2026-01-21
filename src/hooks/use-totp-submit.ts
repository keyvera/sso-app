/**
 * Hook for handling TOTP submission during login
 */

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LoginFlow, UpdateLoginFlowBody, SuccessfulNativeLogin } from "@ory/kratos-client";
import { frontend_api, getCsrfToken } from "@/app/kratos";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useTenant } from "@/lib/tenant-context";
import { ExtendedKratosErrorResponse, TypedSession } from "@/lib/types/kratos";
import {
  extractKratosErrorMessage,
  isAlreadyLoggedInError,
} from "@/lib/utils/error-handler";
import {
  validateTenantMembership,
  getTenantValidationErrorMessage,
} from "@/lib/utils/tenant-validation";
import { handleContinueWithRedirect } from "@/lib/utils/redirect";
import {
  buildAAL2FlowParams,
} from "@/lib/utils/flow-params";
import { checkSession, hasAAL2, hasAAL1 } from "@/lib/utils/session";
import { requiresTotpVerification } from "@/lib/utils/totp";
import { isLoginFlow } from "@/lib/utils/type-guards";

export interface UseTotpSubmitResult {
  totpCode: string;
  setTotpCode: (code: string) => void;
  submittingTotp: boolean;
  handleTotpSubmit: () => Promise<void>;
}

/**
 * Hook for TOTP submission during login
 */
export function useTotpSubmit(
  flow: LoginFlow | null,
  setFlow: (flow: LoginFlow) => void,
  skipRedirect = false
): UseTotpSubmitResult {
  const router = useRouter();
  const { t } = useI18n();
  const { addToast } = useToast();
  const { tenant } = useTenant();
  const [submittingTotp, setSubmittingTotp] = useState(false);
  const [totpCode, setTotpCode] = useState("");

  const handleTotpSubmit = useCallback(async (): Promise<void> => {
    if (!flow || !totpCode || totpCode.length !== 6) {
      addToast({
        title: t("common.error"),
        description: "Please enter a valid 6-digit code",
        variant: "destructive",
      });
      return;
    }

    setSubmittingTotp(true);
    try {
      const token = getCsrfToken(flow.ui);
      if (!token) {
        throw new Error("CSRF token not found");
      }

      const flowBody: UpdateLoginFlowBody = {
        csrf_token: token,
        method: "totp",
        totp_code: totpCode,
      };

      const { data: responseData } = await frontend_api.updateLoginFlow(
        { flow: flow.id, updateLoginFlowBody: flowBody },
        { withCredentials: true }
      );

      if (responseData) {
        await handleTotpSuccess(responseData);
      }
    } catch (error: unknown) {
      await handleTotpError(error);
    } finally {
      setSubmittingTotp(false);
    }
  }, [flow, totpCode, tenant, addToast, t, router, setFlow]);

  /**
   * Handle successful TOTP verification
   */
  const handleTotpSuccess = useCallback(
    async (
      responseData: LoginFlow | SuccessfulNativeLogin
    ): Promise<void> => {
      // Check if this is a successful login (has session property)
      if ("session" in responseData && responseData.session) {
        const session = responseData.session as TypedSession;

        // Validate tenant membership
        if (!validateTenantMembership(session, tenant)) {
          addToast({
            title: t("common.error"),
            description: getTenantValidationErrorMessage(),
            variant: "destructive",
          });
          return;
        }

        // Only show toast and redirect if not skipping redirect (e.g., in Hydra flow)
        if (!skipRedirect) {
          addToast({
            title: t("common.success"),
            description: "Login successful",
            variant: "success",
          });

          // Handle redirect
          handleContinueWithRedirect(
            responseData.continue_with,
            router,
            "/account"
          );
        }
        // If skipRedirect is true, don't redirect - let the parent component handle it
        // (e.g., HydraLoginFlow polling will detect the session and handle the redirect)
      } else if ("ui" in responseData && "id" in responseData) {
        // This is a LoginFlow (has both ui and id)
        const updatedFlow = responseData as LoginFlow;
        if (updatedFlow.ui.messages?.some((m) => m.type === "success")) {
          if (!skipRedirect) {
            addToast({
              title: t("common.success"),
              description: "Login successful",
              variant: "success",
            });
            router.push("/account");
          }
          // If skipRedirect is true, don't redirect - let polling handle it
        } else {
          setFlow(updatedFlow);
        }
      }
    },
    [tenant, addToast, t, router, setFlow, skipRedirect]
  );

  /**
   * Handle TOTP submission errors
   */
  const handleTotpError = useCallback(
    async (error: unknown): Promise<void> => {
      const errorResponse = error as ExtendedKratosErrorResponse;

      // Check if this is a redirect (303/302) - successful TOTP verification
      if (
        errorResponse.response?.status === 303 ||
        errorResponse.response?.status === 302
      ) {
        if (!skipRedirect) {
          addToast({
            title: t("common.success"),
            description: "Login successful",
            variant: "success",
          });
          router.push("/account");
        }
        // If skipRedirect is true, don't redirect - let polling handle it
        return;
      }

      // Handle session errors - check if we need to refresh flow
      if (
        errorResponse.response?.status === 404 ||
        errorResponse.response?.status === 410
      ) {
        const { session } = await checkSession();
        if (session) {
          if (hasAAL2(session)) {
            if (!skipRedirect) {
              router.push("/account");
            }
            // If skipRedirect is true, don't redirect - let polling handle it
            return;
          } else if (hasAAL1(session)) {
            try {
              const flowParams = buildAAL2FlowParams(tenant);
              const newFlowResponse = await frontend_api.createBrowserLoginFlow(
                flowParams,
                { withCredentials: true }
              );
              const newFlow = newFlowResponse.data;
              setFlow(newFlow);
              setTotpCode("");

              if (requiresTotpVerification(newFlow)) {
                addToast({
                  title: t("common.info"),
                  description: "Please enter your verification code again",
                  variant: "default",
                });
                return;
              }
            } catch {
              setFlow(null);
              setTotpCode("");
              addToast({
                title: t("common.error"),
                description: "Session expired. Please try logging in again.",
                variant: "destructive",
              });
              return;
            }
          }
        }
      }

      // Handle already logged in error
      if (isAlreadyLoggedInError(error)) {
        const { session } = await checkSession();
        if (session && hasAAL2(session)) {
          if (!skipRedirect) {
            router.push("/account");
          }
          // If skipRedirect is true, don't redirect - let polling handle it
          return;
        } else if (session && hasAAL1(session)) {
          try {
            const flowParams = buildAAL2FlowParams(tenant);
            const newFlowResponse = await frontend_api.createBrowserLoginFlow(
              flowParams,
              { withCredentials: true }
            );
            const newFlow = newFlowResponse.data;
            setFlow(newFlow);
            setTotpCode("");

            if (requiresTotpVerification(newFlow)) {
              addToast({
                title: t("common.info"),
                description: "Please enter your verification code",
                variant: "default",
              });
              return;
            }
          } catch {
            setFlow(null);
            setTotpCode("");
          }
        }
      }

      // Update flow with error state if available
      if (errorResponse.response?.data && isLoginFlow(errorResponse.response.data)) {
        setFlow(errorResponse.response.data);
      }

      // Show error message
      const errorMessage = extractKratosErrorMessage(
        error,
        "Invalid verification code. Please try again."
      );

      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
    },
    [tenant, addToast, t, router, setFlow, skipRedirect]
  );

  return {
    totpCode,
    setTotpCode,
    submittingTotp,
    handleTotpSubmit,
  };
}
