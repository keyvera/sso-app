"use client";

import { RecoveryFlow, UpdateRecoveryFlowBody } from "@ory/kratos-client";
import { frontend_api } from "@/app/kratos";
import { KratosDynamicForm } from "../components/KratosDynamicForm";
import { LoadingState } from "@/components/shared/loading-state";
import { FlowErrorState } from "@/components/shared/flow-error-state";
import { extractKratosErrorMessage } from "@/lib/utils/error-handler";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useKratosFlow } from "@/hooks/use-kratos-flow";
import { requireCsrfToken, validateCsrfToken } from "@/lib/utils/csrf";

const BrowserRecoveryFlow = () => {
  const { t } = useI18n();
  const { addToast } = useToast();

  const {
    flow,
    loading,
    error,
    retry,
  } = useKratosFlow<RecoveryFlow>({
    createFlow: () =>
      frontend_api.createBrowserRecoveryFlow({}, { withCredentials: true }),
  });

  if (loading) {
    return <LoadingState />;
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

  const handleSubmit = async (
    requestBody: UpdateRecoveryFlowBody & {
      password?: string;
      confirmPassword?: string;
    }
  ) => {
    if (!flow) return;

    const csrfToken = requireCsrfToken(flow.ui);
    const flowBody: UpdateRecoveryFlowBody = {
      method: "code",
      email: requestBody.email,
      csrf_token: csrfToken,
    };

    try {
      const { data } = await frontend_api.updateRecoveryFlow(
        {
          flow: flow.id,
          updateRecoveryFlowBody: flowBody,
        },
        { withCredentials: true }
      );
      // Update flow with response (may contain next steps)
      // Note: This is handled by the hook's setFlow if needed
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
      isRegistrationForm={false}
      registrationMethod="password"
      onSubmit={(requestBody) =>
        handleSubmit(requestBody as UpdateRecoveryFlowBody)
      }
      className="w-full justify-self-center flex flex-col gap-6"
    />
  );
};

export default BrowserRecoveryFlow;
