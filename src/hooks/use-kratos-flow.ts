/**
 * Generic hook for managing Kratos flow state
 * Provides reusable flow initialization, error handling, and state management
 */

import { useState, useEffect, useCallback } from "react";
import { ExtendedKratosErrorResponse } from "@/lib/types/kratos";
import { extractKratosErrorMessage } from "@/lib/utils/error-handler";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";

export interface UseKratosFlowOptions<T> {
  createFlow: () => Promise<{ data: T }>;
  enabled?: boolean;
  onSuccess?: (flow: T) => void;
  onError?: (error: unknown) => void;
}

export interface UseKratosFlowResult<T> {
  flow: T | null;
  loading: boolean;
  error: string | null;
  setFlow: (flow: T | null) => void;
  setError: (error: string | null) => void;
  retry: () => void;
}

/**
 * Generic hook for managing Kratos flow lifecycle
 */
export function useKratosFlow<T>({
  createFlow,
  enabled = true,
  onSuccess,
  onError,
}: UseKratosFlowOptions<T>): UseKratosFlowResult<T> {
  const { t } = useI18n();
  const { addToast } = useToast();
  const [flow, setFlow] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const initializeFlow = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await createFlow();
      setFlow(response.data);
      setError(null);
      onSuccess?.(response.data);
    } catch (err: unknown) {
      const errorResponse = err as ExtendedKratosErrorResponse;
      const errorMessage =
        extractKratosErrorMessage(err, t("errors.networkError"));
      setError(errorMessage);
      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
      onError?.(err);
    } finally {
      setLoading(false);
    }
  }, [createFlow, enabled, onSuccess, onError, addToast, t]);

  useEffect(() => {
    if (!flow && enabled) {
      initializeFlow();
    }
  }, [flow, enabled, initializeFlow]);

  const retry = useCallback(() => {
    setFlow(null);
    setError(null);
    setLoading(true);
    initializeFlow();
  }, [initializeFlow]);

  return {
    flow,
    loading,
    error,
    setFlow,
    setError,
    retry,
  };
}
