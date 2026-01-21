/**
 * TOTP (Time-based One-Time Password) utilities
 * Handles TOTP data extraction from Kratos flows
 */

import { UiNode } from "@ory/kratos-client";
import { TotpData, TypedNodeAttributes } from "@/lib/types/kratos";

/**
 * Extract TOTP URL/QR code data from Kratos flow nodes
 */
export function extractTotpData(flow: { ui: { nodes: UiNode[] } }): TotpData {
  let qrImageSrc: string | null = null;
  let secret: string | null = null;

  for (const node of flow.ui.nodes) {
    const attrs = node.attributes as TypedNodeAttributes;

    // Check for img node with id="totp_qr" (Kratos provides QR as base64 image)
    if (
      node.type === "img" &&
      node.group === "totp" &&
      "id" in attrs &&
      attrs.id === "totp_qr" &&
      "src" in attrs
    ) {
      qrImageSrc = attrs.src || null;
    }

    // Check for text node with secret key
    if (
      node.type === "text" &&
      node.group === "totp" &&
      "id" in attrs &&
      attrs.id === "totp_secret_key"
    ) {
      const textData = attrs.text;
      if (typeof textData === "string") {
        secret = textData;
      } else if (textData && typeof textData === "object") {
        // textData is an object with text property
        if ("text" in textData && typeof textData.text === "string") {
          secret = textData.text;
        } else if (
          "context" in textData &&
          textData.context &&
          typeof textData.context === "object" &&
          "secret" in textData.context
        ) {
          secret = String(textData.context.secret);
        }
      }
    }

    // Check for totp_url attribute
    if (attrs?.totp_url) {
      return {
        totpUrl: attrs.totp_url,
        totpSecret: extractSecretFromUrl(attrs.totp_url),
        qrImageSrc: null,
      };
    }

    // Check for totp_qr node
    if (node.group === "totp" && attrs?.name === "totp_qr") {
      const qrValue = attrs.value || attrs.totp_url;
      if (qrValue) {
        return {
          totpUrl: qrValue,
          totpSecret: extractSecretFromUrl(qrValue),
          qrImageSrc: null,
        };
      }
    }

    // Check in meta label context
    if (node.meta?.label?.context) {
      const context = node.meta.label.context as Record<string, unknown>;
      if (context?.totp_url || context?.totp_qr) {
        const url = (context.totp_url || context.totp_qr) as string;
        return {
          totpUrl: url,
          totpSecret: extractSecretFromUrl(url),
          qrImageSrc: null,
        };
      }
    }

    // Check in meta label text
    if (node.meta?.label?.text) {
      const text = node.meta.label.text;
      const urlMatch = text.match(/otpauth:\/\/totp\/[^\s"']+/);
      if (urlMatch) {
        return {
          totpUrl: urlMatch[0],
          totpSecret: extractSecretFromUrl(urlMatch[0]),
          qrImageSrc: null,
        };
      }
    }
  }

  // If we found QR image and secret, return them
  if (qrImageSrc || secret) {
    return {
      totpUrl: null, // No otpauth URL, but we have the QR image
      totpSecret: secret,
      qrImageSrc: qrImageSrc,
    };
  }

  return { totpUrl: null, totpSecret: null, qrImageSrc: null };
}

/**
 * Extract secret from TOTP URL
 */
function extractSecretFromUrl(url: string): string | null {
  // Extract secret from otpauth://totp/...?secret=...
  const secretMatch = url.match(/[?&]secret=([^&]+)/);
  if (secretMatch) {
    return secretMatch[1];
  }
  // Or extract from path if format is otpauth://totp/Label:secret
  const pathMatch = url.match(/otpauth:\/\/totp\/[^:]+:([^?]+)/);
  if (pathMatch) {
    return pathMatch[1];
  }
  return null;
}

/**
 * Check if flow requires TOTP verification (AAL2)
 */
export function requiresTotpVerification(
  flow: { ui?: { nodes?: UiNode[]; messages?: Array<{ text?: string }> } }
): boolean {
  // Check if TOTP code input is present
  const hasTotpInput = flow.ui?.nodes?.some((node: UiNode) => {
    if (node.type === "input") {
      const attrs = node.attributes as TypedNodeAttributes;
      return (
        node.group === "totp" &&
        attrs?.name === "totp_code" &&
        (attrs?.type === "text" || attrs?.type === "number")
      );
    }
    return false;
  });

  // Also check for TOTP-related messages or state
  const hasTotpMessage = flow.ui?.messages?.some(
    (msg) =>
      msg.text?.toLowerCase().includes("totp") ||
      msg.text?.toLowerCase().includes("authenticator") ||
      msg.text?.toLowerCase().includes("verification code")
  );

  return hasTotpInput || hasTotpMessage;
}
