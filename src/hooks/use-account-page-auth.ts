/**
 * Custom hook for account page authentication and authorization
 * 
 * Handles:
 * - Session validation (redirects to login if not authenticated)
 * - Tenant validation (redirects to tenant selection if no tenant)
 * - Tenant membership validation (clears tenant and logs out if user doesn't belong)
 * 
 * Returns loading state and validation result for conditional rendering
 */

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTenant } from "@/lib/tenant-context";
import { useSession } from "@/lib/session-context";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { userBelongsToTenant } from "@/lib/utils/identity";

interface UseAccountPageAuthResult {
  isLoading: boolean;
  isAuthorized: boolean;
}

export function useAccountPageAuth(): UseAccountPageAuthResult {
  const router = useRouter();
  const { t } = useI18n();
  const { addToast } = useToast();
  const { tenant, isLoading: tenantLoading, setTenant } = useTenant();
  const { session, identity, isLoading: sessionLoading } = useSession();
  
  // Track if we've already handled the tenant membership issue to prevent loops
  const hasHandledTenantMismatch = useRef(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!sessionLoading && !session) {
      router.push("/login");
    }
  }, [session, sessionLoading, router]);

  // Redirect to tenant page if no tenant is set
  useEffect(() => {
    if (!tenantLoading && !tenant) {
      router.push("/tenant");
    }
  }, [tenant, tenantLoading, router]);

  // Verify user belongs to the current tenant
  // Edge case: If user has active session but doesn't belong to tenant,
  // we need to clear tenant info and logout the user
  useEffect(() => {
    // Skip if we've already handled this case
    if (hasHandledTenantMismatch.current) {
      return;
    }

    // Wait for both tenant and identity to be loaded
    if (tenantLoading || sessionLoading) {
      return;
    }

    // If we have a session but no tenant, redirect to tenant selection
    if (session && !tenant) {
      return;
    }

    // If we have both tenant and identity, verify membership
    if (tenant && identity) {
      if (!userBelongsToTenant(identity, tenant.id)) {
        hasHandledTenantMismatch.current = true;
        
        // Clear tenant info from cookies and state
        setTenant(null);
        
        // Show error message
        addToast({
          title: t("common.error"),
          description: "User does not belong to this organization. Please sign in again.",
          variant: "destructive",
        });
        
        // Logout the user to clear session
        // This ensures both session and tenant info are cleared
        router.push("/logout");
      }
    }
  }, [
    tenant,
    identity,
    tenantLoading,
    sessionLoading,
    session,
    setTenant,
    addToast,
    router,
    t,
  ]);

  const isLoading = tenantLoading || sessionLoading;
  
  // Check authorization: must have tenant, session, identity, and user must belong to tenant
  const isAuthorized = 
    !isLoading && 
    !!tenant && 
    !!session && 
    !!identity && 
    (tenant && identity ? userBelongsToTenant(identity, tenant.id) : false);

  return {
    isLoading,
    isAuthorized,
  };
}
