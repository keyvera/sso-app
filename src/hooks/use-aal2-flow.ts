/**
 * Hook for managing AAL2 flow creation and session checks
 * Handles the complex logic of upgrading from AAL1 to AAL2
 */

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LoginFlow } from "@ory/kratos-client";
import { frontend_api } from "@/app/kratos";
import { useTenant } from "@/lib/tenant-context";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import {
  checkSession,
  getSessionAAL,
  hasAAL2,
  hasAAL1,
} from "@/lib/utils/session";
import { buildAAL2FlowParams } from "@/lib/utils/flow-params";
import { ExtendedLoginFlow } from "@/lib/types/kratos";

export interface UseAAL2FlowResult {
  createAAL2Flow: () => Promise<LoginFlow | null>;
  checkAndUpgradeToAAL2: () => Promise<LoginFlow | null>;
  isLoading: boolean;
}

/**
 * Hook for managing AAL2 flow operations
 */
export function useAAL2Flow(
  setFlow: (flow: LoginFlow) => void
): UseAAL2FlowResult {
  const router = useRouter();
  const { tenant } = useTenant();
  const { addToast } = useToast();
  const { t } = useI18n();
  const [isLoading, setIsLoading] = useState(false);

  /**
   * Create a new AAL2 flow
   */
  const createAAL2Flow = useCallback(async (): Promise<LoginFlow | null> => {
    setIsLoading(true);
    try {
      const params = buildAAL2FlowParams(tenant);
      const response = await frontend_api.createBrowserLoginFlow(params, {
        withCredentials: true,
      });
      const newFlow = response.data;
      setFlow(newFlow);
      return newFlow;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to create AAL2 flow";
      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [tenant, setFlow, addToast, t]);

  /**
   * Check current session and upgrade to AAL2 if needed
   */
  const checkAndUpgradeToAAL2 = useCallback(async (): Promise<LoginFlow | null> => {
    setIsLoading(true);
    try {
      const { session, error } = await checkSession();

      if (error || !session) {
        return null;
      }

      const aal = getSessionAAL(session);

      // Already at AAL2, redirect to account
      if (hasAAL2(session)) {
        router.push("/account");
        return null;
      }

      // At AAL1, upgrade to AAL2
      if (hasAAL1(session)) {
        const newFlow = await createAAL2Flow();
        return newFlow;
      }

      return null;
    } catch (error) {
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [router, createAAL2Flow]);

  return {
    createAAL2Flow,
    checkAndUpgradeToAAL2,
    isLoading,
  };
}

/**
 * Check if flow needs AAL2 upgrade based on state
 */
export function needsAAL2Upgrade(flow: LoginFlow): boolean {
  const flowWithState = flow as ExtendedLoginFlow;
  return (
    flowWithState.state === "choose_method" &&
    flowWithState.refresh === true &&
    flowWithState.requested_aal === "aal1"
  );
}
