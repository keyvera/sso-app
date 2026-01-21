/**
 * Error handling utilities
 * Provides consistent error extraction and handling across the application
 */

import {
  ExtendedKratosErrorResponse,
} from "@/lib/types/kratos";

/**
 * Extract error message from Kratos error response
 */
export function extractKratosErrorMessage(
  error: unknown,
  defaultMessage = "An error occurred"
): string {
  const errorResponse = error as ExtendedKratosErrorResponse;

  // Check UI messages first (most user-friendly)
  if (errorResponse.response?.data?.ui?.messages?.[0]?.text) {
    return errorResponse.response.data.ui.messages[0].text;
  }

  // Check error message
  if (errorResponse.response?.data?.error?.message) {
    return errorResponse.response.data.error.message;
  }

  // Check top-level message
  if (errorResponse.message) {
    return errorResponse.message;
  }

  // Check error reason
  if (errorResponse.response?.data?.error?.reason) {
    return errorResponse.response.data.error.reason;
  }

  return defaultMessage;
}

/**
 * Extract error ID from Kratos error response
 */
export function extractKratosErrorId(error: unknown): string | undefined {
  const errorResponse = error as ExtendedKratosErrorResponse;
  return (
    errorResponse.response?.data?.error?.id ||
    errorResponse.error?.id
  );
}

/**
 * Check if error is a specific Kratos error type
 */
export function isKratosError(
  error: unknown,
  errorId: string
): boolean {
  return extractKratosErrorId(error) === errorId;
}

/**
 * Check if error indicates browser location change required
 */
export function isBrowserLocationChangeRequired(
  error: unknown
): boolean {
  const errorResponse = error as ExtendedKratosErrorResponse;
  return (
    errorResponse.response?.status === 422 &&
    isKratosError(error, "browser_location_change_required")
  );
}

/**
 * Extract redirect URL from error response
 */
export function extractRedirectUrl(error: unknown): string | null {
  const errorResponse = error as ExtendedKratosErrorResponse;
  return (
    errorResponse.response?.data?.redirect_browser_to ||
    errorResponse.redirect_browser_to ||
    null
  );
}

/**
 * Check if error indicates user is already logged in
 */
export function isAlreadyLoggedInError(error: unknown): boolean {
  const errorResponse = error as ExtendedKratosErrorResponse;
  if (errorResponse.response?.status !== 400) return false;

  const message = extractKratosErrorMessage(error, "").toLowerCase();
  return (
    message.includes("already") ||
    message.includes("session") ||
    message.includes("logged in")
  );
}

/**
 * Check if error indicates no WebAuthn credentials
 */
export function isNoWebAuthnCredentialsError(error: unknown): boolean {
  return (
    isKratosError(error, "no_webauthn_credentials") ||
    isKratosError(error, "session_refresh_required")
  );
}
