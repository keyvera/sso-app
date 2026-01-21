/**
 * WebAuthn utilities
 * Handles WebAuthn credential extraction, conversion, and formatting
 */

import { UiNode } from "@ory/kratos-client";
import {
  TypedNodeAttributes,
  KratosWebAuthnOptions,
  WebAuthnCredential,
} from "@/lib/types/kratos";

/**
 * Parse WebAuthn options from string or object
 */
function parseWebAuthnOptions(
  options: string | KratosWebAuthnOptions | unknown
): PublicKeyCredentialCreationOptions | PublicKeyCredentialRequestOptions | null {
  if (typeof options === "string") {
    try {
      return JSON.parse(options) as
        | PublicKeyCredentialCreationOptions
        | PublicKeyCredentialRequestOptions;
    } catch {
      return null;
    }
  }
  if (typeof options === "object" && options !== null) {
    return options as
      | PublicKeyCredentialCreationOptions
      | PublicKeyCredentialRequestOptions;
  }
  return null;
}

/**
 * Extract WebAuthn creation options from Kratos flow response
 */
export function extractWebAuthnCreateOptions(
  flow: {
    webauthn_create_options?: string | KratosWebAuthnOptions;
    ui?: { nodes?: UiNode[] };
  }
): PublicKeyCredentialCreationOptions | null {
  // Check in flow directly
  if (flow.webauthn_create_options) {
    return parseWebAuthnOptions(
      flow.webauthn_create_options
    ) as PublicKeyCredentialCreationOptions | null;
  }

  // Check in UI nodes
  for (const node of flow.ui?.nodes || []) {
    if (node.group === "webauthn") {
      const attrs = node.attributes as TypedNodeAttributes;
      if (attrs?.webauthn_create_options) {
        return parseWebAuthnOptions(
          attrs.webauthn_create_options
        ) as PublicKeyCredentialCreationOptions | null;
      }
      if (attrs?.publicKey) {
        return parseWebAuthnOptions(
          attrs.publicKey
        ) as PublicKeyCredentialCreationOptions | null;
      }
    }

    // Check in meta context
    if (node.meta?.label?.context) {
      const context = node.meta.label.context as Record<string, unknown>;
      if (context?.webauthn_create_options) {
        return parseWebAuthnOptions(
          context.webauthn_create_options
        ) as PublicKeyCredentialCreationOptions | null;
      }
      if (context?.publicKey) {
        return parseWebAuthnOptions(
          context.publicKey
        ) as PublicKeyCredentialCreationOptions | null;
      }
    }
  }

  return null;
}

/**
 * Extract WebAuthn get options from Kratos flow response
 */
export function extractWebAuthnGetOptions(
  flow: {
    webauthn_get_options?: string | KratosWebAuthnOptions;
    ui?: { nodes?: UiNode[] };
  }
): PublicKeyCredentialRequestOptions | null {
  // Check in flow directly
  if (flow.webauthn_get_options) {
    return parseWebAuthnOptions(
      flow.webauthn_get_options
    ) as PublicKeyCredentialRequestOptions | null;
  }

  // Check in UI nodes
  for (const node of flow.ui?.nodes || []) {
    if (node.group === "webauthn") {
      const attrs = node.attributes as TypedNodeAttributes;

      // Check for webauthn_get_options attribute
      if (attrs?.webauthn_get_options) {
        return parseWebAuthnOptions(
          attrs.webauthn_get_options
        ) as PublicKeyCredentialRequestOptions | null;
      }

      // Check for publicKey attribute directly
      if (attrs?.publicKey) {
        return parseWebAuthnOptions(
          attrs.publicKey
        ) as PublicKeyCredentialRequestOptions | null;
      }

      // Check for webauthn_login_trigger button - options are in the value attribute
      if (
        attrs?.name === "webauthn_login_trigger" &&
        attrs?.type === "button" &&
        attrs?.value
      ) {
        try {
          // The value is a JSON string containing the publicKey options
          const valueData =
            typeof attrs.value === "string"
              ? JSON.parse(attrs.value)
              : attrs.value;
          if (valueData && typeof valueData === "object" && "publicKey" in valueData) {
            return parseWebAuthnOptions(
              valueData.publicKey
            ) as PublicKeyCredentialRequestOptions | null;
          }
          // If value itself is the options
          if (
            valueData &&
            typeof valueData === "object" &&
            ("challenge" in valueData || "rpId" in valueData)
          ) {
            return parseWebAuthnOptions(
              valueData
            ) as PublicKeyCredentialRequestOptions | null;
          }
        } catch {
          // Failed to parse webauthn options
        }
      }
    }
  }

  return null;
}

/**
 * Convert base64url string to Uint8Array (for WebAuthn)
 */
export function base64UrlToUint8Array(base64url: string): Uint8Array {
  // Convert base64url to base64
  let base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");

  // Add padding if needed
  while (base64.length % 4) {
    base64 += "=";
  }

  // Decode base64
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return bytes;
}

/**
 * Convert Uint8Array to base64url string (for WebAuthn)
 */
export function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  // Convert to base64
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);

  // Convert base64 to base64url
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/**
 * Convert WebAuthn credential response to format expected by Kratos
 */
export function formatWebAuthnCredentialForKratos(
  credential: PublicKeyCredential
): string {
  if (!("response" in credential)) {
    throw new Error("Invalid credential type");
  }

  const response = credential.response as AuthenticatorAttestationResponse;
  const rawId = new Uint8Array(credential.rawId);
  const clientDataJSON = new Uint8Array(response.clientDataJSON);
  const attestationObject = new Uint8Array(response.attestationObject);

  const credentialData: WebAuthnCredential = {
    id: credential.id,
    rawId: uint8ArrayToBase64Url(rawId),
    response: {
      clientDataJSON: uint8ArrayToBase64Url(clientDataJSON),
      attestationObject: uint8ArrayToBase64Url(attestationObject),
    },
    type: credential.type,
  };

  return JSON.stringify(credentialData);
}

/**
 * Convert WebAuthn assertion response to format expected by Kratos
 */
export function formatWebAuthnAssertionForKratos(
  credential: PublicKeyCredential
): string {
  if (!("response" in credential)) {
    throw new Error("Invalid credential type");
  }

  const response = credential.response as AuthenticatorAssertionResponse;
  const rawId = new Uint8Array(credential.rawId);
  const clientDataJSON = new Uint8Array(response.clientDataJSON);
  const authenticatorData = new Uint8Array(response.authenticatorData);
  const signature = new Uint8Array(response.signature);
  const userHandle = response.userHandle
    ? new Uint8Array(response.userHandle)
    : null;

  const assertionData: WebAuthnCredential = {
    id: credential.id,
    rawId: uint8ArrayToBase64Url(rawId),
    response: {
      clientDataJSON: uint8ArrayToBase64Url(clientDataJSON),
      authenticatorData: uint8ArrayToBase64Url(authenticatorData),
      signature: uint8ArrayToBase64Url(signature),
      userHandle: userHandle ? uint8ArrayToBase64Url(userHandle) : null,
    },
    type: credential.type,
  };

  return JSON.stringify(assertionData);
}

/**
 * Convert Kratos WebAuthn options to browser API format
 * Handles base64url to ArrayBuffer conversion
 */
export function convertKratosOptionsToBrowser(
  options: KratosWebAuthnOptions | PublicKeyCredentialCreationOptions | PublicKeyCredentialRequestOptions
): PublicKeyCredentialCreationOptions | PublicKeyCredentialRequestOptions {
  const converted: Record<string, unknown> = { ...options };

  // Convert challenge from base64url to ArrayBuffer
  if ("challenge" in options && typeof options.challenge === "string") {
    converted.challenge = base64UrlToUint8Array(options.challenge).buffer;
  }

  // Convert user.id for creation options
  if ("user" in options && options.user && "id" in options.user && typeof options.user.id === "string") {
    converted.user = {
      ...options.user,
      id: base64UrlToUint8Array(options.user.id).buffer,
    };
  }

  // Convert allowCredentials for request options
  if ("allowCredentials" in options && Array.isArray(options.allowCredentials)) {
    converted.allowCredentials = options.allowCredentials.map((cred) => ({
      ...cred,
      id:
        typeof cred.id === "string"
          ? base64UrlToUint8Array(cred.id).buffer
          : cred.id,
    }));
  }

  // Convert excludeCredentials for creation options
  if ("excludeCredentials" in options && Array.isArray(options.excludeCredentials)) {
    converted.excludeCredentials = options.excludeCredentials.map((cred) => ({
      ...cred,
      id:
        typeof cred.id === "string"
          ? base64UrlToUint8Array(cred.id).buffer
          : cred.id,
    }));
  }

  return converted as
    | PublicKeyCredentialCreationOptions
    | PublicKeyCredentialRequestOptions;
}

/**
 * Check if flow has WebAuthn login option
 */
export function hasWebAuthnLoginOption(flow: {
  ui?: { nodes?: UiNode[] };
}): boolean {
  return (
    flow.ui?.nodes?.some((node: UiNode) => {
      const attrs = node.attributes as TypedNodeAttributes;
      return (
        node.group === "webauthn" &&
        (attrs?.name === "method" || attrs?.type === "submit") &&
        (attrs?.value === "webauthn" ||
          node.meta?.label?.text?.toLowerCase().includes("webauthn"))
      );
    }) ?? false
  );
}
