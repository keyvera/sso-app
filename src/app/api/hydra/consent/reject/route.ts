/**
 * Server-side API route for rejecting OAuth2 Consent Request
 */

import { NextRequest, NextResponse } from "next/server";

const HYDRA_ADMIN_URL = process.env.HYDRA_ADMIN_URL;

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

    const body = await request.json();

    const response = await fetch(
      `${HYDRA_ADMIN_URL}/admin/oauth2/auth/requests/consent/reject?consent_challenge=${encodeURIComponent(consentChallenge)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return NextResponse.json(
        {
          error: error.error_description || error.error || "Failed to reject consent request",
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error rejecting consent request:", error);
    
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
