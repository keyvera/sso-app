/**
 * Hook for handling WebAuthn authentication during login
 */

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LoginFlow, SuccessfulNativeLogin } from "@ory/kratos-client";
import { frontend_api, getCsrfToken } from "@/app/kratos";
import { useTenant } from "@/lib/tenant-context";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import {
  extractWebAuthnGetOptions,
  convertKratosOptionsToBrowser,
  formatWebAuthnAssertionForKratos,
} from "@/lib/utils/webauthn";
import {
  getFormAction,
  submitKratosFormUrlEncoded,
  parseKratosFlowResponse,
} from "@/app/kratos/form-submit";
import {
  validateTenantMembership,
  getTenantValidationErrorMessage,
} from "@/lib/utils/tenant-validation";
import { handleContinueWithRedirect } from "@/lib/utils/redirect";
import { TypedSession } from "@/lib/types/kratos";
import {
  isNoWebAuthnCredentialsError,
  extractKratosErrorMessage,
} from "@/lib/utils/error-handler";
import { isLoginFlow } from "@/lib/utils/type-guards";

export interface UseWebAuthnLoginResult {
  authenticate: (flow: LoginFlow) => Promise<void>;
  isAuthenticating: boolean;
}

/**
 * Hook for WebAuthn login authentication
 */
export function useWebAuthnLogin(
  setFlow: (flow: LoginFlow) => void
): UseWebAuthnLoginResult {
  const router = useRouter();
  const { tenant } = useTenant();
  const { addToast } = useToast();
  const { t } = useI18n();
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  /**
   * Perform WebAuthn authentication
   */
  const authenticate = useCallback(
    async (currentFlow: LoginFlow): Promise<void> => {
      setIsAuthenticating(true);

      try {
        // Extract WebAuthn options from flow
        const getOptions = extractWebAuthnGetOptions(currentFlow);

        if (!getOptions) {
          addToast({
            title: t("common.info"),
            description: "No passkey found. Please use password to sign in.",
            variant: "default",
          });
          setIsAuthenticating(false);
          setFlow(currentFlow);
          return;
        }

        // Check browser support
        if (
          typeof window === "undefined" ||
          !navigator.credentials ||
          !navigator.credentials.get
        ) {
          addToast({
            title: t("common.error"),
            description: "WebAuthn is not supported in this browser",
            variant: "destructive",
          });
          setIsAuthenticating(false);
          return;
        }

        // Convert Kratos options to browser format
        const browserOptions = convertKratosOptionsToBrowser(
          getOptions
        ) as PublicKeyCredentialRequestOptions;

        // Get credential from browser
        const credential = (await navigator.credentials.get({
          publicKey: browserOptions,
        })) as PublicKeyCredential | null;

        if (!credential || !("response" in credential)) {
          throw new Error("Failed to get WebAuthn credential");
        }

        // Submit assertion to Kratos
        await submitWebAuthnAssertion(credential, currentFlow);
      } catch (error: unknown) {
        const err = error as { name?: string; message?: string };
        if (err.name === "NotAllowedError" || err.name === "InvalidStateError") {
          addToast({
            title: t("common.info"),
            description:
              "Passkey authentication cancelled. Please use password to sign in.",
            variant: "default",
          });
        } else {
          const errorMessage = err.message || "WebAuthn authentication failed";
          addToast({
            title: t("common.error"),
            description: errorMessage,
            variant: "destructive",
          });
        }
      } finally {
        setIsAuthenticating(false);
      }
    },
    [tenant, setFlow, addToast, t]
  );

  /**
   * Submit WebAuthn assertion to Kratos
   */
  const submitWebAuthnAssertion = useCallback(
    async (credential: PublicKeyCredential, currentFlow: LoginFlow): Promise<void> => {
      try {
        // Get fresh flow
        const flowResponse = await frontend_api.getLoginFlow(
          { id: currentFlow.id },
          { withCredentials: true }
        );
        const freshFlow = flowResponse.data;
        setFlow(freshFlow);

        // Get CSRF token
        const token = getCsrfToken(freshFlow.ui);
        if (!token) {
          throw new Error("CSRF token not found");
        }

        // Format assertion for Kratos
        const webauthnLogin = formatWebAuthnAssertionForKratos(credential);

        // Build form data
        const formData: Record<string, string> = {
          csrf_token: token,
          method: "webauthn",
          webauthn_login: webauthnLogin,
        };

        // Submit form
        const actionUrl = getFormAction(freshFlow);
        const response = await submitKratosFormUrlEncoded(actionUrl, formData, {
          withCredentials: true,
        });

        // Parse response
        const { data: responseData, error } =
          await parseKratosFlowResponse<LoginFlow | SuccessfulNativeLogin>(response);

        if (error) {
          await handleWebAuthnError(error);
          return;
        }

        if (responseData) {
          await handleWebAuthnSuccess(responseData);
        }
      } catch (error: unknown) {
        await handleWebAuthnError(error);
      }
    },
    [tenant, setFlow, addToast, t, router]
  );

  /**
   * Handle successful WebAuthn authentication
   */
  const handleWebAuthnSuccess = useCallback(
    async (
      responseData: LoginFlow | SuccessfulNativeLogin
    ): Promise<void> => {
      // Check if we have a session (successful login)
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
      } else if ("ui" in responseData) {
        // Flow with UI (may need additional steps)
        const flow = responseData as LoginFlow;
        if (flow.ui.messages?.some((m) => m.type === "success")) {
          addToast({
            title: t("common.success"),
            description: "Login successful",
            variant: "success",
          });
          router.push("/account");
        } else {
          setFlow(flow);
        }
      }
    },
    [tenant, addToast, t, router, setFlow]
  );

  /**
   * Handle WebAuthn authentication errors
   */
  const handleWebAuthnError = useCallback(
    async (error: unknown): Promise<void> => {
      const errorData = error as {
        data?: {
          error?: { id?: string; message?: string };
          ui?: unknown;
          [key: string]: unknown;
        };
      };

      const errorId = errorData?.data?.error?.id;

      // Handle specific error cases
        if (
          isNoWebAuthnCredentialsError(error) ||
          errorId === "session_refresh_required"
        ) {
          addToast({
            title: t("common.info"),
            description: "No passkey found. Please use password to sign in.",
            variant: "default",
          });
          if (errorData?.data && isLoginFlow(errorData.data)) {
            setFlow(errorData.data);
          }
          return;
        }

        // Update flow with error state if available
        if (errorData?.data && isLoginFlow(errorData.data)) {
          setFlow(errorData.data);
        }

      // Show error message
      const errorMessage =
        extractKratosErrorMessage(error, "WebAuthn authentication failed");
      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
    },
    [setFlow, addToast, t]
  );

  return {
    authenticate,
    isAuthenticating,
  };
}
