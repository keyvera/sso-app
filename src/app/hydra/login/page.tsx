"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { useTenantGuard } from "@/hooks/use-tenant-guard";
import { AuthLayout } from "@/components/shared/auth-layout";
import { LoadingState } from "@/components/shared/loading-state";
import { useToast } from "@/components/ui/toast";
import {
  getOAuth2LoginRequest,
  acceptOAuth2LoginRequest,
} from "@/lib/hydra-client";
import type { OAuth2LoginRequest } from "@/lib/types/hydra";
import { checkSession } from "@/lib/utils/session";
import HydraLoginFlow from "./HydraLoginFlow";

/**
 * Hydra Login UI Page
 * 
 * This page acts as Hydra's login UI endpoint. It:
 * 1. Receives login_challenge from Hydra
 * 2. Fetches the login request from Hydra Admin API
 * 3. Shows login form (reuses Kratos login flow)
 * 4. On successful login, accepts the login request with tenant-aware session data
 * 5. Redirects to Hydra's redirect_to URL
 */
export default function HydraLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const { addToast } = useToast();
  const { tenant, isLoading: tenantLoading } = useTenantGuard();
  const [loginRequest, setLoginRequest] = useState<OAuth2LoginRequest | null>(
    null
  );
  const [isLoadingRequest, setIsLoadingRequest] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loginChallenge = searchParams.get("login_challenge");

  // Auto-accept login if user is already authenticated and skip is true
  const handleAutoAccept = useCallback(
    async (request: OAuth2LoginRequest, subject: string) => {
      try {
        const response = await acceptOAuth2LoginRequest(request.challenge, {
          subject,
          remember: true,
          remember_for: 3600, // 1 hour
          context: {
            tenant_id: tenant?.id,
            tenant_domain: tenant?.domain,
          },
        });

        // CRITICAL: Redirect to Hydra's redirect_to URL (this goes to consent, then client callback)
        // Use replace to prevent back button issues
        window.location.replace(response.redirect_to);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to accept login";
        setError(errorMessage);
        addToast({
          title: t("common.error"),
          description: errorMessage,
          variant: "destructive",
        });
      }
    },
    [tenant, addToast, t]
  );

  // Fetch login request from Hydra
  useEffect(() => {
    if (!loginChallenge) {
      setError("Missing login_challenge parameter");
      setIsLoadingRequest(false);
      return;
    }

    const fetchLoginRequest = async () => {
      try {
        setIsLoadingRequest(true);
        setError(null);
        const request = await getOAuth2LoginRequest(loginChallenge);
        setLoginRequest(request);

        // If skip is true, we can auto-accept if user is already logged in
        // Note: Only check session if skip is true to avoid unnecessary calls
        if (request.skip) {
          try {
            const { session } = await checkSession();
            if (session?.identity) {
              await handleAutoAccept(request, session.identity.id);
              return;
            }
          } catch {
            // Session check failed, continue with normal flow
          }
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to fetch login request";
        setError(errorMessage);
        addToast({
          title: t("common.error"),
          description: errorMessage,
          variant: "destructive",
        });
      } finally {
        setIsLoadingRequest(false);
      }
    };

    fetchLoginRequest();
  }, [loginChallenge, addToast, t, handleAutoAccept]);

  // Handle successful Kratos login - accept Hydra login request
  const handleSuccessfulLogin = useCallback(
    async (kratosIdentityId: string) => {
      if (!loginRequest) {
        return;
      }

      try {
        // Validate tenant membership if tenant is set
        // Use the identityId passed in instead of checking session again
        if (tenant) {
          // We already have the identityId, so we can validate tenant from the loginRequest context if needed
          // For now, accept the login and let Hydra handle tenant validation
        }

        // Accept the login request with tenant-aware session data
        const response = await acceptOAuth2LoginRequest(loginRequest.challenge, {
          subject: kratosIdentityId,
          remember: true,
          remember_for: 3600, // 1 hour
          context: tenant
            ? {
                tenant_id: tenant.id,
                tenant_domain: tenant.domain,
              }
            : undefined,
        });

        // CRITICAL: Redirect to Hydra's redirect_to URL (this goes to consent, then client callback)
        // Use window.location.replace to prevent back button issues
        window.location.replace(response.redirect_to);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to accept login request";
        setError(errorMessage);
        addToast({
          title: t("common.error"),
          description: errorMessage,
          variant: "destructive",
        });
      }
    },
    [loginRequest, tenant, addToast, t]
  );

  if (tenantLoading || isLoadingRequest) {
    return <LoadingState fullScreen />;
  }

  if (error || !loginRequest) {
    return (
      <AuthLayout
        title={t("auth.signInToAccount")}
        description="An error occurred while processing your login request"
        badgeText={t("auth.accountAccess")}
      >
        <div className="text-center py-8">
          <p className="text-destructive mb-4">
            {error || "Invalid login request"}
          </p>
          <button
            onClick={() => router.push("/login")}
            className="text-primary hover:underline"
          >
            {t("common.continue")}
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (!tenant) {
    return null;
  }

  // Show client information if available
  const clientName = loginRequest.client?.client_name || "Application";
  const clientLogo = loginRequest.client?.logo_uri;

  return (
    <AuthLayout
      title={`Sign in to ${clientName}`}
      description={`Authorize ${clientName} to access your account`}
      badgeText={t("auth.accountAccess")}
    >
      <div className="space-y-4">
        {clientLogo && (
          <div className="flex justify-center mb-4">
            <img
              src={clientLogo}
              alt={clientName}
              className="h-12 w-auto"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        )}

        <HydraLoginFlow
          onSuccessfulLogin={handleSuccessfulLogin}
        />
      </div>
    </AuthLayout>
  );
}
