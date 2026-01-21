/**
 * CSRF token utilities
 * Provides functions for working with CSRF tokens in Kratos flows
 */

import { UiContainer } from "@ory/kratos-client";
import { getCsrfToken } from "@/app/kratos";

/**
 * Validate CSRF token in flow UI
 */
export function validateCsrfToken(ui: UiContainer): boolean {
  const token = getCsrfToken(ui);
  return !!token;
}

/**
 * Get CSRF token from flow UI, throwing if not found
 */
export function requireCsrfToken(ui: UiContainer): string {
  const token = getCsrfToken(ui);
  if (!token) {
    throw new Error("CSRF token not found in flow");
  }
  return token;
}
