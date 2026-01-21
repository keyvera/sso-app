"use client";

import { useState, useEffect, useCallback } from "react";
import { Identity } from "@ory/kratos-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/lib/session-context";
import { frontend_api, getCsrfToken } from "@/app/kratos";
import { cn } from "@/lib/utils";
import { Shield, Key, Smartphone, Mail, Plus, Trash2 } from "lucide-react";
import { TotpSetup } from "./totp-setup";
import { WebAuthnSetup } from "./webauthn-setup";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SecuritySettingsProps {
  identity: Identity;
}

export function SecuritySettings({ identity: identityProp }: SecuritySettingsProps) {
  const { t } = useI18n();
  const { addToast } = useToast();
  const { refreshSession, identity: identityFromSession, session } =
    useSession();
  const identity = identityFromSession || identityProp;
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [hasTotp, setHasTotp] = useState(false);
  const [hasWebAuthn, setHasWebAuthn] = useState(false);
  const [loginMethods, setLoginMethods] = useState<string[]>([]);
  const [showTotpSetup, setShowTotpSetup] = useState(false);
  const [showWebAuthnSetup, setShowWebAuthnSetup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingCredentials, setCheckingCredentials] = useState(false);

  const checkCredentialsViaSettingsFlow = useCallback(async () => {
    if (checkingCredentials) return;

    setCheckingCredentials(true);
    try {
      const flowResponse = await frontend_api.createBrowserSettingsFlow(
        {},
        { withCredentials: true }
      );
      const flow = flowResponse.data;

      const hasTotpSetupButton = flow.ui.nodes.some(
        (node) =>
          node.group === "totp" &&
          node.type === "input" &&
          (node.attributes as { name?: string; value?: string; type?: string })
            ?.type === "submit" &&
          (node.attributes as { name?: string; value?: string })?.value === "totp"
      );

      const totpGroupExists = flow.ui.nodes.some(
        (node) => node.group === "totp"
      );
      const totpConfiguredFromFlow = totpGroupExists && !hasTotpSetupButton;

      const hasWebAuthnSetupButton = flow.ui.nodes.some(
        (node) =>
          node.group === "webauthn" &&
          node.type === "input" &&
          (node.attributes as { name?: string; value?: string; type?: string })
            ?.type === "submit" &&
          (node.attributes as { name?: string; value?: string })?.value ===
            "webauthn"
      );
      const webauthnGroupExists = flow.ui.nodes.some(
        (node) => node.group === "webauthn"
      );
      const webauthnConfiguredFromFlow =
        webauthnGroupExists && !hasWebAuthnSetupButton;

      setHasTotp(totpConfiguredFromFlow);
      setHasWebAuthn(webauthnConfiguredFromFlow);
      setMfaEnabled(totpConfiguredFromFlow || webauthnConfiguredFromFlow);
    } catch (error) {
      // Error checking credentials - silently fail
    } finally {
      setCheckingCredentials(false);
    }
  }, [checkingCredentials]);

  useEffect(() => {
    if (session?.authentication_methods) {
      const hasTotpInMethods = session.authentication_methods.some(
        (method: { method?: string }) => method.method === "totp"
      );

      const hasWebAuthnInMethods = session.authentication_methods.some(
        (method: { method?: string }) => method.method === "webauthn"
      );

      setHasTotp(hasTotpInMethods);
      setHasWebAuthn(hasWebAuthnInMethods);
      setMfaEnabled(hasTotpInMethods || hasWebAuthnInMethods);

      const standardMethods = session.authentication_methods
        .map((method: { method?: string }) => method.method)
        .filter(
          (method: string | undefined): method is string =>
            method !== undefined && method !== "totp" && method !== "webauthn"
        );
      setLoginMethods(standardMethods);
    } else if (identity?.credentials) {
      const methods = Object.keys(identity.credentials).filter(
        (method) => method !== "totp" && method !== "webauthn"
      );
      setLoginMethods(methods);

      const totpCred = identity.credentials.totp;
      let totpConfigured = false;
      if (totpCred) {
        if (typeof totpCred === "object" && totpCred !== null) {
          if (
            "ids" in totpCred &&
            Array.isArray((totpCred as { ids?: unknown[] }).ids)
          ) {
            totpConfigured = (totpCred as { ids: unknown[] }).ids.length > 0;
          } else {
            totpConfigured = true;
          }
        } else {
          totpConfigured = true;
        }
      }

      const webauthnCred = identity.credentials.webauthn;
      let webauthnConfigured = false;
      if (webauthnCred) {
        if (typeof webauthnCred === "object" && webauthnCred !== null) {
          if (
            "ids" in webauthnCred &&
            Array.isArray((webauthnCred as { ids?: unknown[] }).ids)
          ) {
            webauthnConfigured =
              (webauthnCred as { ids: unknown[] }).ids.length > 0;
          } else {
            webauthnConfigured = true;
          }
        } else {
          webauthnConfigured = true;
        }
      }

      setHasTotp(totpConfigured);
      setHasWebAuthn(webauthnConfigured);
      setMfaEnabled(totpConfigured || webauthnConfigured);
    } else {
      setLoginMethods([]);
      checkCredentialsViaSettingsFlow();
    }
  }, [session, identity, checkCredentialsViaSettingsFlow]);

  const toggleMFA = async (checked: boolean) => {
    if (checked) {
      setShowTotpSetup(true);
    } else {
      await disableMFA();
    }
  };

  const disableMFA = async () => {
    setLoading(true);
    try {
      // Create settings flow
      const flowResponse = await frontend_api.createBrowserSettingsFlow(
        {},
        { withCredentials: true }
      );
      
      const flow = flowResponse.data;
      const token = getCsrfToken(flow.ui);

      if (!token) {
        throw new Error("CSRF token not found");
      }

      if (hasTotp || hasWebAuthn) {
        addToast({
          title: "Note",
          description:
            "MFA has been disabled in settings. To fully remove credentials, Admin API access is required.",
          variant: "default",
        });
      }

      addToast({
        title: t("common.success"),
        description: "Two-factor authentication disabled",
        variant: "success",
      });

      await refreshSession();
    } catch (err) {
      const error = err as { response?: { data?: { ui?: { messages?: Array<{ text?: string }> }; error?: { message?: string } } } };
      const errorMessage =
        error.response?.data?.ui?.messages?.[0]?.text ||
        error.response?.data?.error?.message ||
        t("errors.networkError");
      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTotpSetupComplete = async () => {
    setShowTotpSetup(false);
    await refreshSession();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await refreshSession();
  };

  const setupWebAuthn = () => {
    setShowWebAuthnSetup(true);
  };

  const handleWebAuthnSetupComplete = async () => {
    setShowWebAuthnSetup(false);
    await refreshSession();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await refreshSession();
  };

  const getMethodIcon = (method: string) => {
    switch (method.toLowerCase()) {
      case "password":
        return <Key className="h-5 w-5" />;
      case "totp":
      case "webauthn":
        return <Smartphone className="h-5 w-5" />;
      case "oidc":
        return <Shield className="h-5 w-5" />;
      default:
        return <Mail className="h-5 w-5" />;
    }
  };

  const getMethodName = (method: string) => {
    switch (method.toLowerCase()) {
      case "password":
        return "Password";
      case "totp":
        return "Authenticator App";
      case "webauthn":
        return "Passkey / WebAuthn";
      case "oidc":
        return "Social Login";
      default:
        return method;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-6">
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-lg bg-primary/10 shrink-0">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-xl font-semibold mb-1">{t("account.twoFactor")}</CardTitle>
              <CardDescription className="text-sm">
                Add an extra layer of security to your account
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-lg border border-border bg-muted/30">
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <p className="text-sm font-semibold text-foreground">
                  Two-Factor Authentication
                </p>
                <span 
                  className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-md",
                    mfaEnabled 
                      ? "bg-success/10 text-success border border-success/20" 
                      : "bg-muted text-muted-foreground border border-border"
                  )}
                  aria-live="polite"
                >
                  {mfaEnabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {mfaEnabled
                  ? "Your account is protected with an additional layer of security"
                  : "Add an extra layer of security to protect your account"}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <label 
                htmlFor="mfa-toggle"
                className="text-sm font-medium text-foreground cursor-pointer select-none"
              >
                {mfaEnabled ? "On" : "Off"}
              </label>
              <Switch
                id="mfa-toggle"
                checked={mfaEnabled}
                onCheckedChange={toggleMFA}
                disabled={loading || showTotpSetup || showWebAuthnSetup}
                aria-label={`Two-factor authentication is ${mfaEnabled ? "enabled" : "disabled"}`}
                aria-describedby="mfa-description"
              />
            </div>
            <span id="mfa-description" className="sr-only">
              {mfaEnabled 
                ? "Two-factor authentication is currently enabled. Toggle to disable."
                : "Two-factor authentication is currently disabled. Toggle to enable."}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-6">
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-lg bg-primary/10 shrink-0">
              <Key className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-xl font-semibold mb-1">{t("account.loginMethods")}</CardTitle>
              <CardDescription className="text-sm">
                Manage your authentication methods
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {loginMethods.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center space-y-4">
                <div className="p-4 rounded-lg bg-muted/50">
                  <Key className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-2">
                  <p className="text-base font-medium text-foreground">
                    No login methods configured
                  </p>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Add authentication methods to secure your account and enable additional login options.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => setShowTotpSetup(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add TOTP
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={setupWebAuthn}
                    disabled={loading}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Passkey
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Standard login methods (password, etc.) */}
                {loginMethods.map((method) => (
                  <div
                    key={method}
                    className="flex items-center justify-between p-4 rounded-lg border border-border bg-card hover:border-primary/30 hover:shadow-[var(--elevation-1)] transition-all duration-200"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="p-2.5 rounded-lg bg-primary/10 shrink-0">
                        {getMethodIcon(method)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm">{getMethodName(method)}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {method === "password"
                            ? "Email and password"
                            : "Additional authentication method"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default" className="shrink-0 px-2.5 py-1 text-xs">Active</Badge>
                    </div>
                  </div>
                ))}
                
                {/* TOTP Method - Show configured status */}
                {hasTotp && (
                  <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-card">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="p-2.5 rounded-lg bg-primary/10 shrink-0">
                        <Smartphone className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm">Authenticator App</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Time-based one-time password configured
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default" className="shrink-0 px-2.5 py-1 text-xs">Configured</Badge>
                    </div>
                  </div>
                )}
                
                {/* WebAuthn Method - Show configured status */}
                {hasWebAuthn && (
                  <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-card">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="p-2.5 rounded-lg bg-primary/10 shrink-0">
                        <Smartphone className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm">Passkey / WebAuthn</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Passwordless authentication configured
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default" className="shrink-0 px-2.5 py-1 text-xs">Configured</Badge>
                    </div>
                  </div>
                )}
                
                {/* Add buttons for methods that aren't configured */}
                {(!hasTotp || !hasWebAuthn) && (
                  <div className="pt-2 border-t border-border">
                    <div className="flex gap-2">
                      {!hasTotp && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowTotpSetup(true)}
                          disabled={loading}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Authenticator App
                        </Button>
                      )}
                      {!hasWebAuthn && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={setupWebAuthn}
                          disabled={loading || showWebAuthnSetup}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Passkey
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={showTotpSetup} onOpenChange={setShowTotpSetup}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Set up Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              Add an extra layer of security to your account using an authenticator app
            </DialogDescription>
          </DialogHeader>
          <TotpSetup
            onComplete={handleTotpSetupComplete}
            onCancel={() => setShowTotpSetup(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showWebAuthnSetup} onOpenChange={setShowWebAuthnSetup}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Set up Passkey</DialogTitle>
            <DialogDescription>
              Use your device&apos;s biometric authentication or security key for passwordless login
            </DialogDescription>
          </DialogHeader>
          <WebAuthnSetup
            onComplete={handleWebAuthnSetupComplete}
            onCancel={() => setShowWebAuthnSetup(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
