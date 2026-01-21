/**
 * Hook for tenant guard functionality
 * Redirects to tenant page if tenant is not set
 */

import { useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useTenant } from "@/lib/tenant-context";

/**
 * Hook to guard routes that require a tenant
 * Redirects to /tenant if tenant is not set
 * Preserves query parameters (like login_challenge) for OAuth2 flows
 */
export function useTenantGuard(): {
  tenant: ReturnType<typeof useTenant>["tenant"];
  isLoading: boolean;
  isReady: boolean;
} {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { tenant, isLoading } = useTenant();

  useEffect(() => {
    if (!isLoading && !tenant) {
      // Preserve query parameters (especially login_challenge for OAuth2 flows)
      const queryString = searchParams.toString();
      const returnTo = queryString 
        ? `/tenant?returnTo=${encodeURIComponent(`${pathname}?${queryString}`)}`
        : "/tenant";
      router.push(returnTo);
    }
  }, [tenant, isLoading, router, pathname, searchParams]);

  return {
    tenant,
    isLoading,
    isReady: !isLoading && !!tenant,
  };
}
