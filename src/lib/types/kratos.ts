/**
 * Type definitions for Kratos flows and responses
 * Provides type safety for all Kratos-related operations
 */

import {
  LoginFlow,
  RegistrationFlow,
  RecoveryFlow,
  SettingsFlow,
  SuccessfulNativeLogin,
  SuccessfulNativeRegistration,
  UiNode,
  UiNodeInputAttributes,
  Identity,
} from "@ory/kratos-client";

/**
 * Extended LoginFlow with additional properties
 */
export interface ExtendedLoginFlow extends LoginFlow {
  aal?: string;
  return_to?: string;
}

/**
 * Extended RegistrationFlow with additional properties
 */
export interface ExtendedRegistrationFlow extends RegistrationFlow {
  return_to?: string;
}

/**
 * Flow response union type
 */
export type FlowResponse =
  | LoginFlow
  | RegistrationFlow
  | RecoveryFlow
  | SettingsFlow
  | SuccessfulNativeLogin
  | SuccessfulNativeRegistration;

/**
 * Kratos error response structure
 */
export interface KratosErrorResponse {
  error?: {
    id?: string;
    code?: number;
    message?: string;
    reason?: string;
    status?: string;
  };
  ui?: {
    messages?: Array<{
      id?: number;
      text?: string;
      type?: "error" | "info" | "success";
      context?: Record<string, unknown>;
    }>;
    nodes?: UiNode[];
    action?: string;
  };
  redirect_browser_to?: string;
}

/**
 * Extended error response with HTTP status
 */
export interface ExtendedKratosErrorResponse extends KratosErrorResponse {
  response?: {
    status?: number;
    headers?: Record<string, string> | { get?: (name: string) => string | null };
    data?: KratosErrorResponse;
  };
  message?: string;
}

/**
 * Identity traits structure
 */
export interface IdentityTraits {
  email?: string;
  tenant_id?: string;
  teams?: string[];
  [key: string]: unknown;
}

/**
 * Session with typed identity traits
 */
export interface TypedSession {
  id: string;
  active: boolean;
  authenticated_at?: string;
  expires_at?: string;
  issued_at?: string;
  identity: Identity & {
    traits: IdentityTraits;
  };
  authenticator_assurance_level?: "aal0" | "aal1" | "aal2";
}

/**
 * WebAuthn credential structure
 */
export interface WebAuthnCredential {
  id: string;
  rawId: string;
  response: {
    clientDataJSON: string;
    attestationObject?: string;
    authenticatorData?: string;
    signature?: string;
    userHandle?: string | null;
  };
  type: string;
}

/**
 * WebAuthn options from Kratos
 */
export interface KratosWebAuthnOptions {
  challenge: string;
  rpId?: string;
  allowCredentials?: Array<{ id: string; type: string }>;
  user?: {
    id: string;
    name: string;
    displayName: string;
  };
  excludeCredentials?: Array<{ id: string; type: string }>;
  timeout?: number;
  userVerification?: "required" | "preferred" | "discouraged";
  attestation?: "none" | "indirect" | "direct";
}

/**
 * TOTP data from Kratos flow
 */
export interface TotpData {
  totpUrl: string | null;
  totpSecret: string | null;
  qrImageSrc: string | null;
}

/**
 * Authentication method detection result
 */
export interface AuthMethodDetection {
  hasWebAuthn: boolean;
  hasTotp: boolean;
  hasPassword: boolean;
  methods: Array<{
    method: string;
    priority: number;
    displayName: string;
  }>;
  mostElevatedMethod: string | null;
}

/**
 * Node attributes with proper typing
 */
export interface TypedNodeAttributes extends UiNodeInputAttributes {
  webauthn_create_options?: string | KratosWebAuthnOptions;
  webauthn_get_options?: string | KratosWebAuthnOptions;
  publicKey?: string | KratosWebAuthnOptions;
  totp_url?: string;
  totp_qr?: string;
  totp_secret_key?: string;
  [key: string]: unknown;
}

/**
 * Flow with typed nodes
 */
export interface FlowWithTypedNodes {
  ui: {
    action: string;
    method: string;
    nodes: Array<UiNode & { attributes?: TypedNodeAttributes }>;
    messages?: Array<{
      id?: number;
      text?: string;
      type?: "error" | "info" | "success";
      context?: Record<string, unknown>;
    }>;
  };
}
