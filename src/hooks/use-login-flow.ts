/**
 * Hook for managing login flow state and operations
 */

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoginFlow, SuccessfulNativeLogin, UpdateLoginFlowBody } from "@ory/kratos-client";
import { frontend_api, getCsrfToken } from "@/app/kratos";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useTenant } from "@/lib/tenant-context";
import { ExtendedKratosErrorResponse, IdentityTraits, ExtendedLoginFlow } from "@/lib/types/kratos";
import {
  extractKratosErrorMessage,
  isBrowserLocationChangeRequired,
  extractRedirectUrl,
  isAlreadyLoggedInError,
} from "@/lib/utils/error-handler";
import { requiresTotpVerification } from "@/lib/utils/totp";

export function useLoginFlow() {
  const router = useRouter();
  const { t } = useI18n();
  const { addToast } = useToast();
  const { tenant } = useTenant();
  const [flow, setFlow] = useState<LoginFlow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!flow && tenant) {
      const returnTo = tenant
        ? `${window.location.origin}/account?tenant=${encodeURIComponent(tenant.domain)}`
        : undefined;

      const flowParams: { returnTo?: string } = {};
      if (returnTo) {
        flowParams.returnTo = returnTo;
      }

      frontend_api
        .createBrowserLoginFlow(flowParams, { withCredentials: true })
        .then((response) => {
          setFlow(response.data);
          setError(null);
        })
        .catch((err: unknown) => {
          const errorResponse = err as ExtendedKratosErrorResponse;
          const errorMessage =
            errorResponse.response?.data?.error?.message || t("errors.networkError");
          setError(errorMessage);
          addToast({
            title: t("common.error"),
            description: errorMessage,
            variant: "destructive",
          });
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [flow, tenant, t, addToast]);

  const handleSuccessfulLogin = (loginSuccess: SuccessfulNativeLogin) => {
    if (loginSuccess.continue_with) {
      const continueAction = loginSuccess.continue_with[0];
      if (continueAction.action === "redirect_browser_to") {
        const redirectUrl = (
          continueAction as { redirect_browser_to?: string }
        ).redirect_browser_to;
        if (redirectUrl) {
          try {
            const url = new URL(redirectUrl);
            if (url.origin === window.location.origin) {
              router.push(url.pathname + url.search);
            } else {
              window.location.href = redirectUrl;
            }
          } catch {
            window.location.href = redirectUrl;
          }
          return;
        }
      }
    }
    router.push("/account");
  };

  const validateTenantInSession = (
    session: { identity?: { traits?: IdentityTraits } }
  ): boolean => {
    if (!tenant || !session.identity?.traits) return true;

    const userTenantId = session.identity.traits.tenant_id;
    if (userTenantId && userTenantId !== tenant.id) {
      addToast({
        title: t("common.error"),
        description: "User does not belong to this organization",
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  const handleLoginSubmit = async (
    requestBody: UpdateLoginFlowBody & { password?: string }
  ) => {
    if (!tenant) {
      addToast({
        title: t("common.error"),
        description: "Tenant not set. Please enter your organization domain.",
        variant: "destructive",
      });
      router.push("/tenant");
      return;
    }

    if (!flow) return;

    // Check if user is already logged in
    const hasPasswordField = flow.ui?.nodes?.some((node) => {
      const attrs = node.attributes;
      return (
        attrs &&
        "type" in attrs &&
        (attrs.type === "password" || attrs.name === "password")
      );
    });

    if (!hasPasswordField && !requestBody.password) {
      const returnTo = (flow as ExtendedLoginFlow).return_to;
      if (returnTo) {
        window.location.href = returnTo;
        return;
      }
      router.push("/account");
      return;
    }

    try {
      const password = requestBody.password as string;

      if (!password && hasPasswordField) {
        addToast({
          title: t("common.error"),
          description: "Please enter your password",
          variant: "destructive",
        });
        return;
      }

      if (!password && !hasPasswordField) {
        router.push("/account");
        return;
      }

      delete requestBody.password;
      delete requestBody.csrf_token;

      const token = getCsrfToken(flow.ui);
      const flowBody: UpdateLoginFlowBody = {
        method: "password",
        password: password,
        identifier: (requestBody as { identifier?: string }).identifier,
        csrf_token: token,
      };

      const { data } = await frontend_api.updateLoginFlow(
        { flow: flow.id, updateLoginFlowBody: flowBody },
        { withCredentials: true }
      );

      if ("ui" in data && !("session" in data)) {
        const loginFlow = data as LoginFlow;
        const flowWithAal = loginFlow as ExtendedLoginFlow;
        const needsTotp =
          requiresTotpVerification(loginFlow) ||
          flowWithAal.requested_aal === "aal2" ||
          flowWithAal.aal === "aal2";

        if (needsTotp) {
          setFlow(loginFlow);
          return;
        }
      }

      if ("session" in data && data.session) {
        const session = data.session;
        const currentFlow = flow as ExtendedLoginFlow;
        if (
          session.authenticator_assurance_level === "aal1" &&
          currentFlow.requested_aal === "aal2"
        ) {
          if ("ui" in data) {
            const loginFlow = data as LoginFlow;
            if (requiresTotpVerification(loginFlow)) {
              setFlow(loginFlow);
              return;
            }
          }
        }
      }

      if (data.session && !validateTenantInSession(data.session)) {
        return;
      }

      addToast({
        title: t("common.success"),
        description: "Login successful",
        variant: "success",
      });

      handleSuccessfulLogin(data);
    } catch (error: unknown) {
      await handleLoginError(error, flow);
    }
  };

  const handleLoginError = async (
    error: unknown,
    currentFlow: LoginFlow | null
  ) => {
    const errorResponse = error as ExtendedKratosErrorResponse;

    if (isBrowserLocationChangeRequired(error)) {
      const redirectUrl = extractRedirectUrl(error);
      if (redirectUrl && currentFlow) {
        try {
          const url = new URL(redirectUrl);
          const aalParam = url.searchParams.get("aal");
          const returnToParam = url.searchParams.get("return_to");

          const newFlowParams: { aal?: string; returnTo?: string } = {};
          if (aalParam) {
            newFlowParams.aal = aalParam;
          }
          if (returnToParam) {
            newFlowParams.returnTo = decodeURIComponent(returnToParam);
          } else if ((currentFlow as ExtendedLoginFlow).return_to) {
            newFlowParams.returnTo = (currentFlow as ExtendedLoginFlow).return_to;
          } else if (tenant) {
            newFlowParams.returnTo = `${window.location.origin}/account?tenant=${encodeURIComponent(tenant.domain)}`;
          }

          const newFlowResponse = await frontend_api.createBrowserLoginFlow(
            newFlowParams,
            { withCredentials: true }
          );

          const newFlow = newFlowResponse.data;
          setFlow(newFlow);

          if (requiresTotpVerification(newFlow)) {
            return;
          } else {
            addToast({
              title: t("common.info"),
              description: "Please complete two-factor authentication",
              variant: "default",
            });
            return;
          }
          } catch (flowError) {
            const flowErr = flowError as ExtendedKratosErrorResponse;
          const errorMsg =
            flowErr.response?.data?.error?.message ||
            "Failed to initiate two-factor authentication";
          addToast({
            title: t("common.error"),
            description: errorMsg,
            variant: "destructive",
          });
          return;
        }
      }
    }

    // Handle already logged in error
    if (isAlreadyLoggedInError(error)) {
      router.push("/account");
      return;
    }

    if (errorResponse.response?.data?.ui) {
      const errorFlow = errorResponse.response.data as unknown as LoginFlow;
      if (requiresTotpVerification(errorFlow)) {
        setFlow(errorFlow);
        return;
      }
    }

    const errorMessage =
      extractKratosErrorMessage(error, t("errors.invalidCredentials"));

    addToast({
      title: t("common.error"),
      description: errorMessage,
      variant: "destructive",
    });
  };

  return {
    flow,
    loading,
    error,
    setFlow,
    setError,
    setLoading,
    handleLoginSubmit,
  };
}
