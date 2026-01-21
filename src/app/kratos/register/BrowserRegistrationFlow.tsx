"use client";

import { useRouter } from "next/navigation";
import {
  RegistrationFlow,
  SuccessfulNativeRegistration,
  UpdateRegistrationFlowBody,
} from "@ory/kratos-client";
import { frontend_api } from "@/app/kratos";
import { KratosDynamicForm } from "../components/KratosDynamicForm";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useTenantGuard } from "@/hooks/use-tenant-guard";
import { LoadingState } from "@/components/shared/loading-state";
import { FlowErrorState } from "@/components/shared/flow-error-state";
import { extractKratosErrorMessage } from "@/lib/utils/error-handler";
import { useKratosFlow } from "@/hooks/use-kratos-flow";
import { requireCsrfToken, validateCsrfToken } from "@/lib/utils/csrf";
import { handleContinueWithRedirect } from "@/lib/utils/redirect";

const BrowserRegistrationFlow = () => {
  const router = useRouter();
  const { t } = useI18n();
  const { addToast } = useToast();
  const { tenant, isLoading: tenantLoading, isReady } = useTenantGuard();

  const {
    flow,
    loading,
    error,
    retry,
  } = useKratosFlow<RegistrationFlow>({
    createFlow: () =>
      frontend_api.createBrowserRegistrationFlow({}, { withCredentials: true }),
    enabled: isReady,
  });

  if (tenantLoading || loading) {
    return <LoadingState />;
  }

  if (!tenant) {
    return null;
  }

  if (error || !flow) {
    return (
      <FlowErrorState
        error={error || t("common.error")}
        onRetry={retry}
      />
    );
  }

  if (!validateCsrfToken(flow.ui)) {
    return <FlowErrorState error={t("common.error")} onRetry={retry} />;
  }

  const handleSuccessfulRegistration = (
    registrationSuccess: SuccessfulNativeRegistration
  ) => {
    handleContinueWithRedirect(
      registrationSuccess.continue_with,
      router,
      "/account"
    );
  };

  const onSubmit = async (
    requestBody: UpdateRegistrationFlowBody & {
      password?: string;
      confirmPassword?: string;
    }
  ) => {
    if (!tenant || !flow) {
      return;
    }

    try {
      const password = requestBody.password as string;
      const traits = { ...requestBody };
      delete traits.password;
      delete traits.confirmPassword;
      delete traits.csrf_token;

      const csrfToken = requireCsrfToken(flow.ui);

      const flowBody: UpdateRegistrationFlowBody = {
        method: "password",
        traits: {
          ...traits,
          tenant_id: tenant.id,
          tenant_domain: tenant.domain,
        },
        password: password,
        csrf_token: csrfToken,
      };

      const { data } = await frontend_api.updateRegistrationFlow(
        {
          flow: flow.id,
          updateRegistrationFlowBody: flowBody,
        },
        { withCredentials: true }
      );

      addToast({
        title: t("common.success"),
        description: "Registration successful",
        variant: "success",
      });

      handleSuccessfulRegistration(data);
    } catch (error: unknown) {
      const errorMessage = extractKratosErrorMessage(
        error,
        t("errors.networkError")
      );

      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  return (
    <KratosDynamicForm
      kratosUiContainer={flow.ui}
      isRegistrationForm={true}
      registrationMethod="password"
      onSubmit={(requestBody) =>
        onSubmit(requestBody as UpdateRegistrationFlowBody)
      }
      className="w-full justify-self-center flex flex-col gap-6"
    />
  );
};

export default BrowserRegistrationFlow;
