/**
 * Identity utilities
 * Provides helpers for working with Kratos identity traits
 */

import { Identity } from "@ory/kratos-client";
import { IdentityTraits } from "@/lib/types/kratos";

/**
 * Extract typed traits from identity
 */
export function getIdentityTraits(identity: Identity): IdentityTraits {
  return (identity.traits || {}) as IdentityTraits;
}

/**
 * Get tenant ID from identity traits
 */
export function getTenantIdFromIdentity(identity: Identity): string | undefined {
  const traits = getIdentityTraits(identity);
  return traits.tenant_id;
}

/**
 * Get email from identity traits
 */
export function getEmailFromIdentity(identity: Identity): string | undefined {
  const traits = getIdentityTraits(identity);
  return traits.email;
}

/**
 * Get teams from identity traits
 */
export function getTeamsFromIdentity(identity: Identity): string[] {
  const traits = getIdentityTraits(identity);
  return traits.teams || [];
}

/**
 * Check if user belongs to tenant
 */
export function userBelongsToTenant(
  identity: Identity,
  tenantId: string
): boolean {
  const userTenantId = getTenantIdFromIdentity(identity);
  return userTenantId === tenantId;
}
