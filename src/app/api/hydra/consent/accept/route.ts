/**
 * Server-side API route for accepting OAuth2 Consent Request
 * 
 * SECURITY: Validates session and ensures tenant context is properly set
 */

import { NextRequest, NextResponse } from "next/server";

const HYDRA_ADMIN_URL = process.env.HYDRA_ADMIN_URL;
const KRATOS_PUBLIC_URL = process.env.KRATOS_PUBLIC_URL;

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

async function validateSession(cookieHeader: string | null): Promise<{ identityId: string; tenantId?: string; email?: string } | null> {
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
      email: traits.email,
    };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const consentChallenge = searchParams.get("consent_challenge");

    if (!consentChallenge) {
      return NextResponse.json(
        { error: "Missing consent_challenge parameter" },
        { status: 400 }
      );
    }

    if (!validateChallenge(consentChallenge)) {
      return NextResponse.json(
        { error: "Invalid consent challenge format" },
        { status: 400 }
      );
    }

    // Validate session
    const cookieHeader = request.headers.get("cookie");
    const session = await validateSession(cookieHeader);
    
    if (!session) {
      return NextResponse.json(
        { error: "No valid session found" },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Validate scopes are arrays of strings
    if (body.grant_scope && !Array.isArray(body.grant_scope)) {
      return NextResponse.json(
        { error: "Invalid grant_scope format" },
        { status: 400 }
      );
    }

    // Add tenant-aware session data
    const acceptBody = {
      ...body,
      session: {
        ...body.session,
        access_token: session.tenantId
          ? {
              ...body.session?.access_token,
              tenant_id: session.tenantId,
            }
          : body.session?.access_token,
        id_token: session.tenantId
          ? {
              ...body.session?.id_token,
              tenant_id: session.tenantId,
              email: session.email,
            }
          : body.session?.id_token,
      },
    };

    const response = await fetch(
      `${HYDRA_ADMIN_URL}/admin/oauth2/auth/requests/consent/accept?consent_challenge=${encodeURIComponent(consentChallenge)}`,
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
          error: error.error_description || error.error || "Failed to accept consent request",
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error accepting consent request:", error);
    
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
