/**
 * Flow parameter builders
 * Provides reusable functions for creating Kratos flow parameters
 */

import { TenantInfo } from "@/lib/types/tenant";

export interface LoginFlowParams {
  returnTo?: string;
  refresh?: boolean;
  aal?: string;
}

/**
 * Build returnTo URL for account page with tenant
 */
export function buildAccountReturnUrl(tenant: TenantInfo | null): string | undefined {
  if (!tenant) return undefined;
  return `${window.location.origin}/account?tenant=${encodeURIComponent(tenant.domain)}`;
}

/**
 * Build login flow parameters with tenant context
 */
export function buildLoginFlowParams(
  tenant: TenantInfo | null,
  options: {
    refresh?: boolean;
    aal?: string;
    returnTo?: string;
  } = {}
): LoginFlowParams {
  const params: LoginFlowParams = {};

  if (options.refresh) {
    params.refresh = true;
  }

  if (options.aal) {
    params.aal = options.aal;
  }

  // Prefer provided returnTo, otherwise build from tenant
  params.returnTo = options.returnTo || buildAccountReturnUrl(tenant);

  return params;
}

/**
 * Build AAL2 flow parameters
 */
export function buildAAL2FlowParams(
  tenant: TenantInfo | null,
  returnTo?: string
): LoginFlowParams {
  return buildLoginFlowParams(tenant, {
    refresh: true,
    aal: "aal2",
    returnTo,
  });
}

/**
 * Extract flow parameters from redirect URL
 */
export function extractFlowParamsFromUrl(url: string): {
  aal?: string;
  returnTo?: string;
} {
  try {
    const urlObj = new URL(url, window.location.origin);
    const aal = urlObj.searchParams.get("aal") || undefined;
    const returnTo = urlObj.searchParams.get("return_to");
    return {
      aal: aal || undefined,
      returnTo: returnTo ? decodeURIComponent(returnTo) : undefined,
    };
  } catch {
    return {};
  }
}
