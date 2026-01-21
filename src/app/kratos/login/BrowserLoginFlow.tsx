"use client";

import { useRouter } from "next/navigation";
import {
  LoginFlow,
  SuccessfulNativeLogin,
  UpdateLoginFlowBody,
  UpdateLoginFlowWithPasswordMethod,
  UiNodeInputAttributes,
} from "@ory/kratos-client";
import { frontend_api, getCsrfToken } from "@/app/kratos";
import { KratosDynamicForm } from "../components/KratosDynamicForm";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useTenantGuard } from "@/hooks/use-tenant-guard";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { requiresTotpVerification } from "@/lib/utils/totp";
import { useLoginFlowManager } from "@/hooks/use-login-flow-manager";
import { useTotpSubmit } from "@/hooks/use-totp-submit";
import { TotpVerificationForm } from "@/components/kratos/login/TotpVerificationForm";
import {
  validateTenantMembership,
  getTenantValidationErrorMessage,
} from "@/lib/utils/tenant-validation";
import { handleContinueWithRedirect } from "@/lib/utils/redirect";
import {
  extractKratosErrorMessage,
  isBrowserLocationChangeRequired,
  extractRedirectUrl,
  isAlreadyLoggedInError,
} from "@/lib/utils/error-handler";
import {
  buildAAL2FlowParams,
  extractFlowParamsFromUrl,
} from "@/lib/utils/flow-params";
import { ExtendedLoginFlow, TypedSession } from "@/lib/types/kratos";
import { isLoginFlow } from "@/lib/utils/type-guards";

interface BrowserLoginFlowProps {
  onSuccessfulLogin?: (loginSuccess: SuccessfulNativeLogin) => void;
  skipRedirect?: boolean; // If true, don't redirect to /account after login
}

const BrowserLoginFlow = ({ onSuccessfulLogin: externalOnSuccessfulLogin, skipRedirect = false }: BrowserLoginFlowProps = {}) => {
  const router = useRouter();
  const { t } = useI18n();
  const { addToast } = useToast();
  const { tenant, isLoading: tenantLoading } = useTenantGuard();
  const {
    flow,
    loading,
    error,
    setFlow,
    retry,
  } = useLoginFlowManager(skipRedirect);

  const {
    totpCode,
    setTotpCode,
    submittingTotp,
    handleTotpSubmit,
  } = useTotpSubmit(flow, setFlow, skipRedirect);

  if (tenantLoading || loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" text="Loading..." />
      </div>
    );
  }

  if (!tenant) {
    return null;
  }

  if (error || !flow) {
    return (
      <div className="text-center py-8">
        <p className="text-destructive mb-4">
          {error || t("common.error")}
        </p>
        <button
          onClick={retry}
          className="text-primary hover:underline"
        >
          {t("common.continue")}
        </button>
      </div>
    );
  }

  const token = getCsrfToken(flow.ui);

  if (!token) {
    return (
      <div className="text-center py-8 text-destructive">
        {t("common.error")}
      </div>
    );
  }

  const defaultOnSuccessfulLogin = (loginSuccess: SuccessfulNativeLogin) => {
    if (skipRedirect) {
      // Don't redirect - let the parent component handle it (e.g., HydraLoginFlow polling)
      // IMPORTANT: Do NOT call handleContinueWithRedirect when skipRedirect is true
      // The HydraLoginFlow polling will detect the session and handle the redirect
      return;
    }
    // Only redirect if skipRedirect is false
    handleContinueWithRedirect(
      loginSuccess.continue_with,
      router,
      "/account"
    );
  };

  const onSuccessfulLogin = externalOnSuccessfulLogin || defaultOnSuccessfulLogin;

  const onSubmit = async (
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

    if (!flow) {
      return;
    }

    const hasPasswordField = flow.ui?.nodes?.some((node) => {
      const attrs = node.attributes as UiNodeInputAttributes;
      return attrs?.type === "password" || attrs?.name === "password";
    });

    if (!hasPasswordField && !requestBody.password) {
      const returnTo = (flow as ExtendedLoginFlow).return_to;
      if (returnTo && !skipRedirect) {
        // Only redirect if not in Hydra flow
        window.location.href = returnTo;
        return;
      }
      if (!skipRedirect) {
        router.push("/account");
      }
      // If skipRedirect is true, just return and let polling handle it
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
        if (!skipRedirect) {
          router.push("/account");
        }
        return;
      }

      delete requestBody.password;
      delete requestBody.csrf_token;

      const flowBody: UpdateLoginFlowBody = {
        method: "password",
        password: password,
        identifier: (requestBody as UpdateLoginFlowWithPasswordMethod)
          .identifier,
        csrf_token: token,
      };

      const { data } = await frontend_api.updateLoginFlow(
        {
          flow: flow.id,
          updateLoginFlowBody: flowBody,
        },
        {
          withCredentials: true,
        }
      );

      // Handle flow response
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

      // Handle session response
      if ("session" in data && data.session) {
        const session = data.session as TypedSession;
        const currentFlow = flow as ExtendedLoginFlow;
        
        if (
          session.authenticator_assurance_level === "aal1" &&
          currentFlow.requested_aal === "aal2"
        ) {
          // Check if response has UI (indicating it's a flow, not just a session)
          if ("ui" in data && isLoginFlow(data)) {
            const loginFlow = data;
            if (requiresTotpVerification(loginFlow)) {
              setFlow(loginFlow);
              return;
            }
          }
        }

        // Validate tenant membership
        if (!validateTenantMembership(session, tenant)) {
          addToast({
            title: t("common.error"),
            description: getTenantValidationErrorMessage(),
            variant: "destructive",
          });
          return;
        }

        // Only show toast if not skipping redirect (to avoid UI flicker in Hydra flow)
        if (!skipRedirect) {
          addToast({
            title: t("common.success"),
            description: "Login successful",
            variant: "success",
          });
        }

        // Call onSuccessfulLogin - if skipRedirect is true, this will return early
        // and HydraLoginFlow polling will handle the redirect
        onSuccessfulLogin(data);
      }
    } catch (error: unknown) {
      await handleLoginError(error, flow);
    }
  };

  const handleLoginError = async (
    error: unknown,
    currentFlow: LoginFlow
  ): Promise<void> => {
    const errorResponse = error as {
      response?: {
        status?: number;
        data?: {
          error?: {
            id?: string;
            message?: string;
            reason?: string;
          };
          ui?: {
            action?: string;
            method?: string;
            nodes?: unknown[];
            messages?: Array<{ text?: string; type?: string }>;
          };
          redirect_browser_to?: string;
          id?: string;
        };
      };
    };

    // Handle browser location change required
    if (isBrowserLocationChangeRequired(error)) {
      const redirectUrl = extractRedirectUrl(error);
      if (redirectUrl && currentFlow) {
        try {
          const params = extractFlowParamsFromUrl(redirectUrl);
          const flowParams = buildAAL2FlowParams(tenant, params.returnTo);
          
          if (params.aal) {
            flowParams.aal = params.aal;
          } else {
            flowParams.aal = "aal2";
          }

          const newFlowResponse = await frontend_api.createBrowserLoginFlow(
            flowParams,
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
          const errorMsg = extractKratosErrorMessage(
            flowError,
            "Failed to initiate two-factor authentication"
          );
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
      if (!skipRedirect) {
        router.push("/account");
      }
      return;
    }

      // Handle TOTP flow in error response
      if (errorResponse.response?.data && isLoginFlow(errorResponse.response.data)) {
        const errorFlow = errorResponse.response.data;
        if (requiresTotpVerification(errorFlow)) {
          setFlow(errorFlow);
          return;
        }
      }

    // Show generic error
    const errorMessage =
      extractKratosErrorMessage(error, t("errors.invalidCredentials"));

    addToast({
      title: t("common.error"),
      description: errorMessage,
      variant: "destructive",
    });
  };

  // Show TOTP verification form if needed
  const needsTotpVerification = flow && requiresTotpVerification(flow);

  if (needsTotpVerification) {
    return (
      <TotpVerificationForm
        flow={flow}
        totpCode={totpCode}
        onTotpCodeChange={setTotpCode}
        onSubmit={handleTotpSubmit}
        isSubmitting={submittingTotp}
      />
    );
  }

  return (
    <div className="w-full max-w-lg justify-self-center flex flex-col gap-6">
      <KratosDynamicForm
        isRegistrationForm={false}
        onSubmit={(requestBody) => onSubmit(requestBody as UpdateLoginFlowBody)}
        registrationMethod="password"
        kratosUiContainer={flow.ui}
        className="w-full"
      />
    </div>
  );
};

export default BrowserLoginFlow;
