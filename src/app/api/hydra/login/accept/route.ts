/**
 * Server-side API route for accepting OAuth2 Login Request
 * 
 * SECURITY: This route proxies requests to Hydra Admin API and validates
 * the session before accepting the login request.
 */

import { NextRequest, NextResponse } from "next/server";

const HYDRA_ADMIN_URL = process.env.HYDRA_ADMIN_URL;
const KRATOS_PUBLIC_URL = process.env.KRATOS_PUBLIC_URL;

/**
 * Validate challenge parameter
 */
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
 * Validate session cookie and return session data
 */
async function validateSession(cookieHeader: string | null): Promise<{ identityId: string; tenantId?: string } | null> {
  if (!cookieHeader) {
    return null;
  }

  try {
    const response = await fetch(`${KRATOS_PUBLIC_URL}/sessions/whoami`, {
      method: "GET",
      headers: {
        Cookie: cookieHeader,
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return null;
    }

    const session = await response.json();
    if (!session?.identity?.id) {
      return null;
    }

    const traits = session.identity.traits || {};
    return {
      identityId: session.identity.id,
      tenantId: traits.tenant_id,
    };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const loginChallenge = searchParams.get("login_challenge");

    if (!loginChallenge) {
      return NextResponse.json(
        { error: "Missing login_challenge parameter" },
        { status: 400 }
      );
    }

    if (!validateChallenge(loginChallenge)) {
      return NextResponse.json(
        { error: "Invalid login challenge format" },
        { status: 400 }
      );
    }

    // Validate session from cookie
    const cookieHeader = request.headers.get("cookie");
    const session = await validateSession(cookieHeader);
    
    if (!session) {
      return NextResponse.json(
        { error: "No valid session found" },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Validate request body
    if (!body.subject || typeof body.subject !== "string") {
      return NextResponse.json(
        { error: "Invalid subject in login request" },
        { status: 400 }
      );
    }

    // Ensure subject matches session identity
    if (body.subject !== session.identityId) {
      return NextResponse.json(
        { error: "Subject mismatch with session" },
        { status: 403 }
      );
    }

    // Add tenant context if available
    const acceptBody = {
      ...body,
      context: session.tenantId
        ? {
            ...body.context,
            tenant_id: session.tenantId,
          }
        : body.context,
    };

    // Accept login request via Hydra Admin API
    const response = await fetch(
      `${HYDRA_ADMIN_URL}/admin/oauth2/auth/requests/login/accept?login_challenge=${encodeURIComponent(loginChallenge)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(acceptBody),
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return NextResponse.json(
        {
          error: error.error_description || error.error || "Failed to accept login request",
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error accepting login request:", error);
    
    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        { error: "Request timeout: Hydra service unavailable" },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
