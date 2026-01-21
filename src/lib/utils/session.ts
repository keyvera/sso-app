/**
 * Session management utilities
 * Provides reusable functions for checking and managing Kratos sessions
 */

import { frontend_api } from "@/app/kratos";
import { TypedSession } from "@/lib/types/kratos";

export type AuthenticatorAssuranceLevel = "aal0" | "aal1" | "aal2";

export interface SessionCheckResult {
  session: TypedSession | null;
  error: Error | null;
}

/**
 * Check current session and return session data
 */
export async function checkSession(): Promise<SessionCheckResult> {
  try {
    const response = await frontend_api.toSession({}, { withCredentials: true });
    return {
      session: response.data as TypedSession,
      error: null,
    };
  } catch (error) {
    return {
      session: null,
      error: error instanceof Error ? error : new Error("Session check failed"),
    };
  }
}

/**
 * Get authenticator assurance level from session
 */
export function getSessionAAL(session: TypedSession | null): AuthenticatorAssuranceLevel | null {
  return session?.authenticator_assurance_level || null;
}

/**
 * Check if session has AAL2
 */
export function hasAAL2(session: TypedSession | null): boolean {
  return getSessionAAL(session) === "aal2";
}

/**
 * Check if session has AAL1
 */
export function hasAAL1(session: TypedSession | null): boolean {
  return getSessionAAL(session) === "aal1";
}
