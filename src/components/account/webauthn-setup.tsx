"use client";

import { useState, useEffect } from "react";
import { frontend_api, getCsrfToken } from "@/app/kratos";
import { SettingsFlow, UpdateSettingsFlowBody } from "@ory/kratos-client";
import {
  extractWebAuthnCreateOptions,
  convertKratosOptionsToBrowser,
  formatWebAuthnCredentialForKratos,
} from "@/app/kratos/utils";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { Loader2, Shield } from "lucide-react";

interface WebAuthnSetupProps {
  onComplete: () => void;
  onCancel: () => void;
}

export function WebAuthnSetup({ onComplete, onCancel }: WebAuthnSetupProps) {
  const { t } = useI18n();
  const { addToast } = useToast();
  const [flow, setFlow] = useState<SettingsFlow | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [browserApiCalled, setBrowserApiCalled] = useState(false);

  useEffect(() => {
    const initializeFlow = async () => {
      try {
        const response = await frontend_api.createBrowserSettingsFlow(
          {},
          { withCredentials: true }
        );
        setFlow(response.data);
        setLoading(false);
      } catch (error: unknown) {
        const err = error as { response?: { data?: { error?: { message?: string } } } };
        addToast({
          title: t("common.error"),
          description:
            err.response?.data?.error?.message || t("errors.networkError"),
          variant: "destructive",
        });
        onCancel();
      }
    };

    initializeFlow();
  }, [addToast, t, onCancel]);

  useEffect(() => {
    if (typeof window !== "undefined" && !browserApiCalled) {
      const windowWithWebAuthn = window as Window & {
        oryWebAuthnRegistration?: () => void;
      };
      const originalFunction = windowWithWebAuthn.oryWebAuthnRegistration;
      windowWithWebAuthn.oryWebAuthnRegistration = () => {
        // Prevent auto-trigger
      };

      return () => {
        if (originalFunction) {
          windowWithWebAuthn.oryWebAuthnRegistration = originalFunction;
        }
      };
    }
  }, [browserApiCalled]);

  const startWebAuthnSetup = async () => {
    if (!flow || registering || browserApiCalled) return;

    setRegistering(true);
    setBrowserApiCalled(true);
    try {
      const createOptions = extractWebAuthnCreateOptions(flow);

      if (createOptions) {
        await handleWebAuthnRegistration(flow);
        return;
      }

      const webauthnTriggerButton = flow.ui.nodes.find((node) => {
        if (node.type === "input") {
          const attrs = node.attributes as {
            type?: string;
            name?: string;
            value?: string;
          };
          return (
            node.group === "webauthn" &&
            attrs?.type === "button" &&
            attrs?.name === "webauthn_register_trigger" &&
            attrs?.value
          );
        }
        return false;
      });

      if (webauthnTriggerButton && webauthnTriggerButton.type === "input") {
        const attrs = webauthnTriggerButton.attributes as { value?: string };
        if (attrs.value) {
          try {
            const optionsJson = JSON.parse(attrs.value);
            const publicKeyOptions = optionsJson.publicKey || optionsJson;

            if (publicKeyOptions && publicKeyOptions.challenge) {
              const browserOptions = convertKratosOptionsToBrowser(
                publicKeyOptions
              ) as PublicKeyCredentialCreationOptions;

              if (
                typeof window === "undefined" ||
                !navigator.credentials ||
                !navigator.credentials.create
              ) {
                addToast({
                  title: t("common.error"),
                  description: "WebAuthn is not supported in this browser",
                  variant: "destructive",
                });
                return;
              }

              const credential = (await navigator.credentials.create({
                publicKey: browserOptions,
              })) as PublicKeyCredential | null;

              if (!credential || !("response" in credential)) {
                throw new Error("Failed to create WebAuthn credential");
              }

              await submitWebAuthnCredential(credential, flow);
              return;
            }
          } catch {
            // Fall through to try extractWebAuthnCreateOptions
          }
        }
      }

      await handleWebAuthnRegistration(flow);
    } catch (error: unknown) {
      setBrowserApiCalled(false);

      const err = error as {
        name?: string;
        message?: string;
        response?: {
          data?: {
            ui?: { messages?: Array<{ text?: string }> };
            error?: { message?: string };
          };
        };
      };

      if (err.name === "NotAllowedError") {
        addToast({
          title: t("common.error"),
          description: "WebAuthn registration was cancelled or not allowed",
          variant: "destructive",
        });
      } else {
        const errorMessage =
          err.response?.data?.ui?.messages?.[0]?.text ||
          err.response?.data?.error?.message ||
          err.message ||
          t("errors.networkError");
        addToast({
          title: t("common.error"),
          description: errorMessage,
          variant: "destructive",
        });
        // Update flow with error state if available
        if (err.response?.data?.ui) {
          setFlow(err.response.data as SettingsFlow);
        }
      }
    } finally {
      setRegistering(false);
    }
  };

  const handleWebAuthnRegistration = async (currentFlow: SettingsFlow) => {
    if (browserApiCalled) {
      return;
    }

    try {
      const createOptions = extractWebAuthnCreateOptions(currentFlow);

      if (!createOptions) {
        if (
          typeof window !== "undefined" &&
          "__oryWebAuthnRegister" in window &&
          typeof (window as {
            __oryWebAuthnRegister?: () => Promise<void>;
          }).__oryWebAuthnRegister === "function"
        ) {
          try {
            await (
              window as { __oryWebAuthnRegister: () => Promise<void> }
            ).__oryWebAuthnRegister();
            setTimeout(async () => {
              try {
                const checkFlow = await frontend_api.getSettingsFlow(
                  { id: currentFlow.id },
                  { withCredentials: true }
                );
                if (
                  checkFlow.data.state === "success" ||
                  checkFlow.data.ui.messages?.some((m) => m.type === "success")
                ) {
                  addToast({
                    title: t("common.success"),
                    description: "Passkey registered successfully",
                    variant: "success",
                  });
                  onComplete();
                }
              } catch {
                // Flow might have been consumed
              }
            }, 1000);
            return;
          } catch (webauthnError: unknown) {
            const err = webauthnError as { name?: string };
            if (err.name === "NotAllowedError") {
              addToast({
                title: t("common.error"),
                description:
                  "WebAuthn registration was cancelled or not allowed",
                variant: "destructive",
              });
              return;
            }
            throw webauthnError;
          }
        }

        const errorMessages = currentFlow.ui.messages?.filter(
          (m) => m.type === "error"
        );
        if (errorMessages && errorMessages.length > 0) {
          addToast({
            title: t("common.error"),
            description:
              errorMessages[0].text || "Failed to initiate WebAuthn setup",
            variant: "destructive",
          });
        } else {
          addToast({
            title: t("common.error"),
            description: "WebAuthn setup is not available",
            variant: "destructive",
          });
        }
        return;
      }

      const browserOptions = convertKratosOptionsToBrowser(
        createOptions
      ) as PublicKeyCredentialCreationOptions;

      if (
        typeof window === "undefined" ||
        !navigator.credentials ||
        !navigator.credentials.create
      ) {
        addToast({
          title: t("common.error"),
          description: "WebAuthn is not supported in this browser",
          variant: "destructive",
        });
        return;
      }

      setBrowserApiCalled(true);
      const credential = (await navigator.credentials.create({
        publicKey: browserOptions,
      })) as PublicKeyCredential | null;

      if (!credential || !("response" in credential)) {
        throw new Error("Failed to create WebAuthn credential");
      }

      await submitWebAuthnCredential(credential, currentFlow);
    } catch (error: unknown) {
      const err = error as { name?: string; message?: string };
      if (err.name === "NotAllowedError") {
        addToast({
          title: t("common.error"),
          description: "WebAuthn registration was cancelled or not allowed",
          variant: "destructive",
        });
      } else {
        const errorMessage =
          err.message || "Failed to register passkey. Please try again.";
        addToast({
          title: t("common.error"),
          description: errorMessage,
          variant: "destructive",
        });
      }
    }
  };

  const submitWebAuthnCredential = async (
    credential: PublicKeyCredential,
    currentFlow: SettingsFlow
  ) => {
    try {
      setBrowserApiCalled(false);

      let flowToUse = currentFlow;
      let token = getCsrfToken(currentFlow.ui);

      if (!token) {
        const flowResponse = await frontend_api.getSettingsFlow(
          { id: currentFlow.id },
          { withCredentials: true }
        );
        flowToUse = flowResponse.data;
        setFlow(flowToUse);
        token = getCsrfToken(flowToUse.ui);
      }
      if (!token) {
        throw new Error("CSRF token not found");
      }

      const displayNameNode = flowToUse.ui.nodes.find(
        (node) =>
          node.group === "webauthn" &&
          node.type === "input" &&
          (node.attributes as { name?: string })?.name ===
            "webauthn_register_displayname"
      );
      const displayName =
        (displayNameNode?.attributes as { value?: string })?.value ||
        "My Passkey";

      const webauthnRegister = formatWebAuthnCredentialForKratos(credential);

      const formData: UpdateSettingsFlowBody = {
        csrf_token: token,
        method: "webauthn",
        webauthn_register: webauthnRegister,
        webauthn_register_displayname: displayName || "My Passkey",
      };

      const response = await frontend_api.updateSettingsFlow(
        {
          flow: flowToUse.id,
          updateSettingsFlowBody: formData,
        },
        { withCredentials: true }
      );

      const updatedFlow = response.data;

      if (
        updatedFlow.state === "success" ||
        updatedFlow.ui.messages?.some((m) => m.type === "success")
      ) {
        addToast({
          title: t("common.success"),
          description: "Passkey registered successfully",
          variant: "success",
        });
        onComplete();
      } else {
        setFlow(updatedFlow);
        const errorMessages = updatedFlow.ui.messages?.filter(
          (m) => m.type === "error"
        );
        if (errorMessages && errorMessages.length > 0) {
          addToast({
            title: t("common.error"),
            description: errorMessages[0].text || "Registration failed",
            variant: "destructive",
          });
        }
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { ui?: { messages?: Array<{ text?: string }> }; error?: { message?: string } } }; message?: string };
      const errorMessage =
        err.response?.data?.ui?.messages?.[0]?.text ||
        err.response?.data?.error?.message ||
        err.message ||
        "Failed to register passkey. Please try again.";
      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="py-8">
        <div className="flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/30">
        <Shield className="h-5 w-5 text-primary" />
        <div className="flex-1">
          <p className="text-sm font-medium">Passwordless Authentication</p>
          <p className="text-xs text-muted-foreground">
            Secure and convenient login without passwords
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          onClick={startWebAuthnSetup}
          disabled={registering}
          className="flex-1"
        >
          {registering ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Registering...
            </>
          ) : (
            "Start Setup"
          )}
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={registering}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
