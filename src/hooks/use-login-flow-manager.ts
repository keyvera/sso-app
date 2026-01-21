/**
 * Hook for managing login flow initialization and session checks
 * Handles the complex logic of creating flows and checking existing sessions
 */

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LoginFlow } from "@ory/kratos-client";
import { frontend_api } from "@/app/kratos";
import { useTenant } from "@/lib/tenant-context";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import {
  checkSession,
  hasAAL2,
  hasAAL1,
} from "@/lib/utils/session";
import {
  buildLoginFlowParams,
  buildAAL2FlowParams,
} from "@/lib/utils/flow-params";
import {
  ExtendedKratosErrorResponse,
  ExtendedLoginFlow,
} from "@/lib/types/kratos";
import { needsAAL2Upgrade } from "./use-aal2-flow";


export interface UseLoginFlowManagerResult {
  flow: LoginFlow | null;
  loading: boolean;
  error: string | null;
  setFlow: (flow: LoginFlow | null) => void;
  setError: (error: string | null) => void;
  retry: () => void;
}

/**
 * Hook for managing login flow lifecycle
 */
export function useLoginFlowManager(skipRedirect = false): UseLoginFlowManagerResult {
  const router = useRouter();
  const { tenant, isLoading: tenantLoading } = useTenant();
  const { addToast } = useToast();
  const { t } = useI18n();
  const [flow, setFlow] = useState<LoginFlow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Create a new login flow
   */
  const createFlow = useCallback(
    async (
      params: {
        returnTo?: string;
        refresh?: boolean;
        aal?: string;
      },
      retryWithRefresh = false
    ): Promise<LoginFlow | null> => {
      try {
        const response = await frontend_api.createBrowserLoginFlow(params, {
          withCredentials: true,
        });
        const { data } = response;

        // Check if flow needs AAL2 upgrade (skip session check if skipRedirect is true)
        if (needsAAL2Upgrade(data) && !skipRedirect) {
          const { session } = await checkSession();
          if (session && hasAAL1(session)) {
            const aal2Params = buildAAL2FlowParams(tenant, params.returnTo);
            const aal2Response = await frontend_api.createBrowserLoginFlow(
              aal2Params,
              { withCredentials: true }
            );
            const aal2Flow = aal2Response.data;
            setFlow(aal2Flow);
            setError(null);
            setLoading(false);
            return aal2Flow;
          }
        }

        setFlow(data);
        setError(null);
        setLoading(false);
        return data;
      } catch (err: unknown) {
        const errorResponse = err as ExtendedKratosErrorResponse;

        const errorId = errorResponse.response?.data?.error?.id;
        const errorMessage =
          errorResponse.response?.data?.error?.message || "";
        const isSessionError =
          errorId === "session_already_available" ||
          errorMessage.toLowerCase().includes("session already present") ||
          errorMessage.toLowerCase().includes("did you forget to add ?refresh");

        if (isSessionError && !retryWithRefresh && !skipRedirect) {
          const { session } = await checkSession();

          if (session) {
            if (hasAAL2(session)) {
              router.push("/account");
              setLoading(false);
              return null;
            } else if (hasAAL1(session)) {
              const refreshParams = buildAAL2FlowParams(tenant);
              return createFlow(refreshParams, true);
            }
          }

          const refreshParams = buildLoginFlowParams(tenant, { refresh: true });
          return createFlow(refreshParams, true);
        }

        const errorMsg =
          errorResponse.response?.data?.error?.message ||
          t("errors.networkError");
        setError(errorMsg);
        addToast({
          title: t("common.error"),
          description: errorMsg,
          variant: "destructive",
        });
        setLoading(false);
        throw err;
      }
    },
    [tenant, router, addToast, t, skipRedirect]
  );

  /**
   * Initialize flow on mount
   */
  useEffect(() => {
    if (!flow && tenant && !tenantLoading) {
      // If skipRedirect is true (e.g., in Hydra flow), skip session check and create flow directly
      if (skipRedirect) {
        const flowParams = buildLoginFlowParams(tenant);
        createFlow(flowParams, false).catch(() => {
          // Error already handled in createFlow
        });
        return;
      }

      // Check existing session first (only for non-Hydra flows)
      checkSession()
        .then(({ session }) => {
          if (session) {
            if (hasAAL2(session)) {
              router.push("/account");
              setLoading(false);
              return;
            } else if (hasAAL1(session)) {
              // Upgrade to AAL2
              const flowParams = buildAAL2FlowParams(tenant);
              return createFlow(flowParams, false);
            }
          }

          // Create regular flow
          const flowParams = buildLoginFlowParams(tenant);
          return createFlow(flowParams, false);
        })
        .catch(() => {
          // If session check fails, try creating flow anyway
          const flowParams = buildLoginFlowParams(tenant);
          createFlow(flowParams, false).catch(() => {
            // Error already handled in createFlow
          });
        });
    }
  }, [flow, tenant, tenantLoading, router, createFlow, skipRedirect]);

  /**
   * Handle AAL2 upgrade when flow state indicates it's needed
   */
  useEffect(() => {
    if (flow && needsAAL2Upgrade(flow)) {
      checkSession()
        .then(({ session }) => {
          if (session && hasAAL1(session)) {
            const returnTo = tenant
              ? `${window.location.origin}/account?tenant=${encodeURIComponent(tenant.domain)}`
              : (flow as ExtendedLoginFlow).return_to;

            const aal2Params = buildAAL2FlowParams(tenant, returnTo);
            frontend_api
              .createBrowserLoginFlow(aal2Params, { withCredentials: true })
              .then((response) => {
                setFlow(response.data);
              })
              .catch(() => {
                // Failed to create AAL2 flow - error already logged
              });
          }
        })
        .catch(() => {
          // Session check failed
        });
    }
  }, [flow, tenant]);

  /**
   * Retry flow creation
   */
  const retry = useCallback(() => {
    setFlow(null);
    setLoading(true);
    setError(null);
  }, []);

  return {
    flow,
    loading,
    error,
    setFlow,
    setError,
    retry,
  };
}
