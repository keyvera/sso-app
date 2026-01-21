/**
 * Flow detection utilities
 * Detects available authentication methods from Kratos flows
 */

import { UiNode } from "@ory/kratos-client";
import { AuthMethodDetection, TypedNodeAttributes } from "@/lib/types/kratos";

/**
 * Detect available authentication methods from login flow
 * Returns methods in priority order: WebAuthn > TOTP > Password
 */
export function detectAvailableAuthMethods(flow: {
  ui?: { nodes?: UiNode[] };
}): AuthMethodDetection {
  if (!flow.ui?.nodes) {
    return {
      hasWebAuthn: false,
      hasTotp: false,
      hasPassword: false,
      methods: [],
      mostElevatedMethod: null,
    };
  }

  const methods: Array<{
    method: string;
    priority: number;
    displayName: string;
  }> = [];

  // Check for WebAuthn (highest priority - 1)
  const hasWebAuthn = flow.ui.nodes.some((node) => {
    if (node.type === "input") {
      const attrs = node.attributes as TypedNodeAttributes;
      return (
        node.group === "webauthn" &&
        (attrs?.type === "submit" || attrs?.type === "button") &&
        (attrs?.name === "method" || attrs?.value === "webauthn")
      );
    }
    return false;
  });

  if (hasWebAuthn) {
    methods.push({ method: "webauthn", priority: 1, displayName: "Passkey" });
  }

  // Check for TOTP (medium priority - 2)
  // TOTP is typically shown after password login, but we can check if it's available
  const hasTotp = flow.ui.nodes.some((node) => {
    if (node.type === "input") {
      const attrs = node.attributes as TypedNodeAttributes;
      return node.group === "totp" && attrs?.name === "totp_code";
    }
    return false;
  });

  if (hasTotp) {
    methods.push({
      method: "totp",
      priority: 2,
      displayName: "Authenticator App",
    });
  }

  // Check for Password (lowest priority - 3, but always available)
  const hasPassword = flow.ui.nodes.some((node) => {
    if (node.type === "input") {
      const attrs = node.attributes as TypedNodeAttributes;
      return node.group === "password" && attrs?.name === "password";
    }
    return false;
  });

  if (hasPassword) {
    methods.push({ method: "password", priority: 3, displayName: "Password" });
  }

  // Sort by priority (lower number = higher priority)
  methods.sort((a, b) => a.priority - b.priority);

  // Get most elevated method (lowest priority number)
  const mostElevatedMethod = methods.length > 0 ? methods[0].method : null;

  return {
    hasWebAuthn,
    hasTotp,
    hasPassword,
    methods,
    mostElevatedMethod,
  };
}
