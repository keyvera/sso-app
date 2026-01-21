"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { useTenantGuard } from "@/hooks/use-tenant-guard";
import { useSessionCheck } from "@/hooks/use-session-check";
import { AuthLayout } from "@/components/shared/auth-layout";
import { LoadingState } from "@/components/shared/loading-state";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getOAuth2ConsentRequest,
  acceptOAuth2ConsentRequest,
  rejectOAuth2ConsentRequest,
} from "@/lib/hydra-client";
import type { OAuth2ConsentRequest } from "@/lib/types/hydra";
import { checkSession } from "@/lib/utils/session";
import { ShieldCheck, CheckCircle2, XCircle } from "lucide-react";

/**
 * Hydra Consent UI Page
 * 
 * This page acts as Hydra's consent UI endpoint. It:
 * 1. Receives consent_challenge from Hydra
 * 2. Fetches the consent request from Hydra Admin API
 * 3. Shows consent screen with requested scopes
 * 4. On accept/reject, calls Hydra Admin API
 * 5. Redirects to Hydra's redirect_to URL
 */
export default function HydraConsentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const { addToast } = useToast();
  const { tenant, isLoading: tenantLoading } = useTenantGuard();
  const { isChecking: sessionChecking } = useSessionCheck();
  const [consentRequest, setConsentRequest] = useState<OAuth2ConsentRequest | null>(
    null
  );
  const [isLoadingRequest, setIsLoadingRequest] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedScopes, setSelectedScopes] = useState<Set<string>>(new Set());
  const [rememberConsent, setRememberConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const consentChallenge = searchParams.get("consent_challenge");

  // Fetch consent request from Hydra
  useEffect(() => {
    if (!consentChallenge) {
      setError("Missing consent_challenge parameter");
      setIsLoadingRequest(false);
      return;
    }

    const fetchConsentRequest = async () => {
      try {
        setIsLoadingRequest(true);
        setError(null);
        const request = await getOAuth2ConsentRequest(consentChallenge);
        setConsentRequest(request);

        // If skip is true, auto-accept
        if (request.skip) {
          await handleAutoAccept(request);
          return;
        }

        // Pre-select all requested scopes
        if (request.requested_scope) {
          setSelectedScopes(new Set(request.requested_scope));
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to fetch consent request";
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

    fetchConsentRequest();
  }, [consentChallenge, addToast, t]);

  // Auto-accept consent if skip is true
  const handleAutoAccept = useCallback(
    async (request: OAuth2ConsentRequest) => {
      try {
        const { session } = await checkSession();
        if (!session?.identity?.id) {
          setError("No active session found");
          return;
        }

        const response = await acceptOAuth2ConsentRequest(request.challenge, {
          grant_scope: request.requested_scope || [],
          grant_access_token_audience: request.requested_access_token_audience || [],
          remember: true,
          remember_for: 86400, // 24 hours
          session: {
            access_token: tenant
              ? {
                  tenant_id: tenant.id,
                  tenant_domain: tenant.domain,
                }
              : undefined,
            id_token: tenant
              ? {
                  tenant_id: tenant.id,
                  tenant_domain: tenant.domain,
                }
              : undefined,
          },
        });

        window.location.href = response.redirect_to;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to accept consent";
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

  // Handle consent acceptance
  const handleAccept = useCallback(async () => {
    if (!consentRequest || isSubmitting) {
      return;
    }

    try {
      setIsSubmitting(true);

      const { session } = await checkSession();
      if (!session?.identity?.id) {
        setError("No active session found");
        addToast({
          title: t("common.error"),
          description: "Please log in first",
          variant: "destructive",
        });
        return;
      }

      // Validate tenant membership if tenant is set
      if (tenant && session?.identity?.traits) {
        const userTenantId = (session.identity.traits as { tenant_id?: string })
          .tenant_id;
        if (userTenantId !== tenant.id) {
          await handleReject("User does not belong to the requested tenant");
          return;
        }
      }

      const scopesToGrant = Array.from(selectedScopes).filter((scope) =>
        consentRequest.requested_scope?.includes(scope)
      );

      const response = await acceptOAuth2ConsentRequest(consentRequest.challenge, {
        grant_scope: scopesToGrant.length > 0 ? scopesToGrant : consentRequest.requested_scope || [],
        grant_access_token_audience: consentRequest.requested_access_token_audience || [],
        remember: rememberConsent,
        remember_for: rememberConsent ? 86400 * 30 : undefined, // 30 days if remembered
        session: {
          access_token: tenant
            ? {
                tenant_id: tenant.id,
                tenant_domain: tenant.domain,
              }
            : undefined,
          id_token: tenant
            ? {
                tenant_id: tenant.id,
                tenant_domain: tenant.domain,
                email: (session.identity.traits as { email?: string })?.email,
              }
            : undefined,
        },
      });

      window.location.href = response.redirect_to;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to accept consent";
      setError(errorMessage);
      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  }, [consentRequest, selectedScopes, rememberConsent, tenant, isSubmitting, addToast, t]);

  // Handle consent rejection
  const handleReject = useCallback(
    async (reason?: string) => {
      if (!consentRequest || isSubmitting) {
        return;
      }

      try {
        setIsSubmitting(true);
        const response = await rejectOAuth2ConsentRequest(consentRequest.challenge, {
          error: "access_denied",
          error_description: reason || "User denied the consent request",
          status_code: 403,
        });

        window.location.href = response.redirect_to;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to reject consent";
        setError(errorMessage);
        addToast({
          title: t("common.error"),
          description: errorMessage,
          variant: "destructive",
        });
        setIsSubmitting(false);
      }
    },
    [consentRequest, isSubmitting, addToast, t]
  );

  // Toggle scope selection
  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) => {
      const next = new Set(prev);
      if (next.has(scope)) {
        next.delete(scope);
      } else {
        next.add(scope);
      }
      return next;
    });
  };

  if (tenantLoading || sessionChecking || isLoadingRequest) {
    return <LoadingState fullScreen />;
  }

  if (error || !consentRequest) {
    return (
      <AuthLayout
        title="Authorization Required"
        description="An error occurred while processing your consent request"
        badgeText="OAuth2 Consent"
      >
        <div className="text-center py-8">
          <p className="text-destructive mb-4">
            {error || "Invalid consent request"}
          </p>
          <Button onClick={() => router.push("/login")} variant="outline">
            {t("common.continue")}
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (!tenant) {
    return null;
  }

  const clientName = consentRequest.client?.client_name || "Application";
  const clientLogo = consentRequest.client?.logo_uri;
  const requestedScopes = consentRequest.requested_scope || [];
  const scopeDescriptions: Record<string, string> = {
    openid: "Verify your identity",
    profile: "Access your profile information",
    email: "Access your email address",
    offline_access: "Access your account when you're not present",
  };

  return (
    <AuthLayout
      title={`Authorize ${clientName}`}
      description={`${clientName} is requesting access to your account`}
      badgeText="OAuth2 Consent"
      showFeatures={false}
    >
      <div className="space-y-6">
        {clientLogo && (
          <div className="flex justify-center mb-4">
            <img
              src={clientLogo}
              alt={clientName}
              className="h-16 w-auto rounded-lg"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Permission Request
            </CardTitle>
            <CardDescription>
              {clientName} is requesting the following permissions:
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {requestedScopes.length > 0 ? (
              <div className="space-y-3">
                {requestedScopes.map((scope) => (
                  <div
                    key={scope}
                    className="flex items-start gap-3 p-3 rounded-md border border-border hover:bg-accent/50 transition-colors cursor-pointer"
                    onClick={() => toggleScope(scope)}
                  >
                    <Checkbox
                      checked={selectedScopes.has(scope)}
                      onCheckedChange={() => toggleScope(scope)}
                      className="mt-0.5"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-sm">{scope}</div>
                      {scopeDescriptions[scope] && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {scopeDescriptions[scope]}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No specific permissions requested
              </p>
            )}

            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="remember"
                checked={rememberConsent}
                onCheckedChange={(checked) =>
                  setRememberConsent(checked === true)
                }
              />
              <label
                htmlFor="remember"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                Remember this decision for 30 days
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={handleAccept}
                disabled={isSubmitting || selectedScopes.size === 0}
                className="flex-1"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Authorize
              </Button>
              <Button
                onClick={() => handleReject()}
                disabled={isSubmitting}
                variant="outline"
                className="flex-1"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Deny
              </Button>
            </div>
          </CardContent>
        </Card>

        {consentRequest.client?.policy_uri || consentRequest.client?.tos_uri ? (
          <div className="text-xs text-muted-foreground text-center space-x-4">
            {consentRequest.client.policy_uri && (
              <a
                href={consentRequest.client.policy_uri}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Privacy Policy
              </a>
            )}
            {consentRequest.client.tos_uri && (
              <a
                href={consentRequest.client.tos_uri}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Terms of Service
              </a>
            )}
          </div>
        ) : null}
      </div>
    </AuthLayout>
  );
}
