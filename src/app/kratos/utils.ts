/**
 * Kratos utilities - re-exported from modular utilities
 * This file maintains backward compatibility while using the new modular structure
 */

// Re-export TOTP utilities
export {
  extractTotpData,
  requiresTotpVerification,
} from "@/lib/utils/totp";

// Re-export WebAuthn utilities
export {
  extractWebAuthnCreateOptions,
  extractWebAuthnGetOptions,
  convertKratosOptionsToBrowser,
  formatWebAuthnAssertionForKratos,
  formatWebAuthnCredentialForKratos,
  hasWebAuthnLoginOption,
} from "@/lib/utils/webauthn";

// Re-export flow detection utilities
export { detectAvailableAuthMethods } from "@/lib/utils/flow-detection";
