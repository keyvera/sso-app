/**
 * ORY Hydra API Client (Client-side)
 * 
 * SECURITY: This client calls Next.js API routes which proxy requests to
 * Hydra Admin API. This ensures Admin API credentials are never exposed
 * to the browser.
 * 
 * All Admin API calls are made server-side via:
 * - /api/hydra/login/request
 * - /api/hydra/login/accept
 * - /api/hydra/login/reject
 * - /api/hydra/consent/request
 * - /api/hydra/consent/accept
 * - /api/hydra/consent/reject
 */

import {
  OAuth2LoginRequest,
  OAuth2ConsentRequest,
  AcceptOAuth2LoginRequest,
  AcceptOAuth2LoginResponse,
  AcceptOAuth2ConsentRequest,
  AcceptOAuth2ConsentResponse,
  RejectOAuth2Request,
  RejectOAuth2RequestResponse,
  HydraErrorResponse,
} from "./types/hydra";

/**
 * Validate challenge parameter to prevent injection attacks
 * Hydra challenges are base64-encoded and can be longer than 256 chars
 * Allow base64 characters: A-Z, a-z, 0-9, +, /, =, -, _
 */
function validateChallenge(challenge: string): boolean {
  // Allow base64 characters (including padding =) and URL-safe characters (-, _)
  // Max length of 2048 should be sufficient for Hydra challenges
  return /^[a-zA-Z0-9+\/=\-_]+$/.test(challenge) && challenge.length > 0 && challenge.length <= 2048;
}

/**
 * Create an AbortSignal with timeout (with fallback for older browsers)
 */
function createTimeoutSignal(timeoutMs: number): AbortSignal {
  if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
    return AbortSignal.timeout(timeoutMs);
  }
  
  // Fallback for browsers that don't support AbortSignal.timeout
  const controller = new AbortController();
  setTimeout(() => controller.abort(), timeoutMs);
  return controller.signal;
}

/**
 * Fetch OAuth2 Login Request from Hydra (via server-side API route)
 */
export async function getOAuth2LoginRequest(
  challenge: string
): Promise<OAuth2LoginRequest> {
  // Validate challenge to prevent injection attacks
  if (!validateChallenge(challenge)) {
    throw new Error("Invalid login challenge format");
  }

  try {
    const response = await fetch(
      `/api/hydra/login/request?login_challenge=${encodeURIComponent(challenge)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include", // Include cookies for session validation
        signal: createTimeoutSignal(10000),
      }
    );

    if (!response.ok) {
      const error: HydraErrorResponse = await response.json().catch(() => ({}));
      throw new Error(
        error.error_description ||
          error.error ||
          `Failed to fetch login request: ${response.statusText}`
      );
    }

    return response.json();
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("Request timeout: Service unavailable");
    }
    throw err;
  }
}

/**
 * Accept OAuth2 Login Request (via server-side API route)
 */
export async function acceptOAuth2LoginRequest(
  challenge: string,
  body: AcceptOAuth2LoginRequest
): Promise<AcceptOAuth2LoginResponse> {
  // Validate challenge and body
  if (!validateChallenge(challenge)) {
    throw new Error("Invalid login challenge format");
  }

  if (!body.subject || typeof body.subject !== "string") {
    throw new Error("Invalid subject in login request");
  }

  try {
    const response = await fetch(
      `/api/hydra/login/accept?login_challenge=${encodeURIComponent(challenge)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include", // Include cookies for session validation
        body: JSON.stringify(body),
        signal: createTimeoutSignal(10000),
      }
    );

    if (!response.ok) {
      const error: HydraErrorResponse = await response.json().catch(() => ({}));
      throw new Error(
        error.error_description ||
          error.error ||
          `Failed to accept login request: ${response.statusText}`
      );
    }

    return response.json();
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("Request timeout: Service unavailable");
    }
    throw err;
  }
}

/**
 * Reject OAuth2 Login Request (via server-side API route)
 */
export async function rejectOAuth2LoginRequest(
  challenge: string,
  body: RejectOAuth2Request
): Promise<RejectOAuth2RequestResponse> {
  if (!validateChallenge(challenge)) {
    throw new Error("Invalid login challenge format");
  }

  try {
    const response = await fetch(
      `/api/hydra/login/reject?login_challenge=${encodeURIComponent(challenge)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(body),
        signal: createTimeoutSignal(10000),
      }
    );

    if (!response.ok) {
      const error: HydraErrorResponse = await response.json().catch(() => ({}));
      throw new Error(
        error.error_description ||
          error.error ||
          `Failed to reject login request: ${response.statusText}`
      );
    }

    return response.json();
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("Request timeout: Service unavailable");
    }
    throw err;
  }
}

/**
 * Fetch OAuth2 Consent Request from Hydra (via server-side API route)
 */
export async function getOAuth2ConsentRequest(
  challenge: string
): Promise<OAuth2ConsentRequest> {
  if (!validateChallenge(challenge)) {
    throw new Error("Invalid consent challenge format");
  }

  try {
    const response = await fetch(
      `/api/hydra/consent/request?consent_challenge=${encodeURIComponent(challenge)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        signal: createTimeoutSignal(10000),
      }
    );

    if (!response.ok) {
      const error: HydraErrorResponse = await response.json().catch(() => ({}));
      throw new Error(
        error.error_description ||
          error.error ||
          `Failed to fetch consent request: ${response.statusText}`
      );
    }

    return response.json();
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("Request timeout: Hydra service unavailable");
    }
    throw err;
  }
}

/**
 * Accept OAuth2 Consent Request (via server-side API route)
 */
export async function acceptOAuth2ConsentRequest(
  challenge: string,
  body: AcceptOAuth2ConsentRequest
): Promise<AcceptOAuth2ConsentResponse> {
  if (!validateChallenge(challenge)) {
    throw new Error("Invalid consent challenge format");
  }

  // Validate scopes are arrays of strings
  if (body.grant_scope && !Array.isArray(body.grant_scope)) {
    throw new Error("Invalid grant_scope format");
  }

  try {
    const response = await fetch(
      `/api/hydra/consent/accept?consent_challenge=${encodeURIComponent(challenge)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(body),
        signal: createTimeoutSignal(10000),
      }
    );

    if (!response.ok) {
      const error: HydraErrorResponse = await response.json().catch(() => ({}));
      throw new Error(
        error.error_description ||
          error.error ||
          `Failed to accept consent request: ${response.statusText}`
      );
    }

    return response.json();
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("Request timeout: Hydra service unavailable");
    }
    throw err;
  }
}

/**
 * Reject OAuth2 Consent Request (via server-side API route)
 */
export async function rejectOAuth2ConsentRequest(
  challenge: string,
  body: RejectOAuth2Request
): Promise<RejectOAuth2RequestResponse> {
  if (!validateChallenge(challenge)) {
    throw new Error("Invalid consent challenge format");
  }

  try {
    const response = await fetch(
      `/api/hydra/consent/reject?consent_challenge=${encodeURIComponent(challenge)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(body),
        signal: createTimeoutSignal(10000),
      }
    );

    if (!response.ok) {
      const error: HydraErrorResponse = await response.json().catch(() => ({}));
      throw new Error(
        error.error_description ||
          error.error ||
          `Failed to reject consent request: ${response.statusText}`
      );
    }

    return response.json();
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("Request timeout: Service unavailable");
    }
    throw err;
  }
}
