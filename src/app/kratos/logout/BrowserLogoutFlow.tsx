"use client";

import { LogoutFlow } from "@ory/kratos-client";
import { frontend_api } from "@/app/kratos";
import { useI18n } from "@/lib/i18n";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useKratosFlow } from "@/hooks/use-kratos-flow";
import { useEffect } from "react";

const LOGOUT_REDIRECT_DELAY_MS = 500;
const LOGOUT_ERROR_REDIRECT_DELAY_MS = 1000;

const BrowserLogoutFlow = () => {
  const { t } = useI18n();

  const { flow, loading } = useKratosFlow<LogoutFlow>({
    createFlow: () =>
      frontend_api.createBrowserLogoutFlow({}, { withCredentials: true }),
    onSuccess: (flowData) => {
      if (flowData.logout_url) {
        setTimeout(() => {
          window.location.href = flowData.logout_url;
        }, LOGOUT_REDIRECT_DELAY_MS);
      }
    },
    onError: () => {
      setTimeout(() => {
        window.location.href = "/login";
      }, LOGOUT_ERROR_REDIRECT_DELAY_MS);
    },
  });

  // Fallback redirect if flow completes but no logout_url
  useEffect(() => {
    if (flow && !flow.logout_url && !loading) {
      setTimeout(() => {
        window.location.href = "/login";
      }, LOGOUT_REDIRECT_DELAY_MS);
    }
  }, [flow, loading]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] space-y-4">
      <LoadingSpinner size="lg" />
      <p className="text-lg font-medium">{t("auth.logout")}...</p>
      <p className="text-sm text-muted-foreground">
        Please wait while we securely log you out
      </p>
    </div>
  );
};

export default BrowserLogoutFlow;
