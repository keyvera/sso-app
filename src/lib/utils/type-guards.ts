/**
 * Type guard utilities
 * Provides type-safe checks for runtime type validation
 */

import { LoginFlow } from "@ory/kratos-client";

/**
 * Type guard to check if an object is a LoginFlow
 */
export function isLoginFlow(
  value: unknown
): value is LoginFlow {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.ui === "object" &&
    obj.ui !== null &&
    "action" in (obj.ui as Record<string, unknown>)
  );
}

/**
 * Type guard to check if an object has a UI property that could be a flow
 */
export function hasFlowUI(
  value: unknown
): value is { ui: { action?: string; nodes?: unknown[]; messages?: unknown[] } } {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.ui === "object" &&
    obj.ui !== null &&
    "action" in (obj.ui as Record<string, unknown>)
  );
}
