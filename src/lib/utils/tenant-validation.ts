/**
 * Tenant validation utilities
 * Provides reusable functions for validating tenant membership
 */

import { IdentityTraits, TypedSession } from "@/lib/types/kratos";
import { TenantInfo } from "@/lib/types/tenant";

/**
 * Extract tenant ID from session identity traits
 */
export function getTenantIdFromSession(session: TypedSession | null): string | undefined {
  if (!session?.identity?.traits) return undefined;
  const traits = session.identity.traits as IdentityTraits;
  return traits.tenant_id;
}

/**
 * Validate that user belongs to the expected tenant
 */
export function validateTenantMembership(
  session: TypedSession | null,
  expectedTenant: TenantInfo | null
): boolean {
  if (!session || !expectedTenant) return true;

  const userTenantId = getTenantIdFromSession(session);
  return !userTenantId || userTenantId === expectedTenant.id;
}

/**
 * Get tenant validation error message
 */
export function getTenantValidationErrorMessage(): string {
  return "User does not belong to this organization";
}
