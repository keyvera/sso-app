"use client";

import { useState, useEffect } from "react";
import { frontend_api, getCsrfToken } from "@/app/kratos";
import { SettingsFlow, UpdateSettingsFlowBody } from "@ory/kratos-client";
import { extractTotpData } from "@/app/kratos/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { Loader2 } from "lucide-react";

interface TotpSetupProps {
  onComplete: () => void;
  onCancel: () => void;
}

export function TotpSetup({ onComplete, onCancel }: TotpSetupProps) {
  const { t } = useI18n();
  const { addToast } = useToast();
  const [flow, setFlow] = useState<SettingsFlow | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [totpUrl, setTotpUrl] = useState<string | null>(null);
  const [qrImageSrc, setQrImageSrc] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [step, setStep] = useState<"init" | "qr" | "verify">("init");

  useEffect(() => {
    const initializeFlow = async () => {
      try {
        const response = await frontend_api.createBrowserSettingsFlow(
          {},
          { withCredentials: true }
        );
        const newFlow = response.data;
        setFlow(newFlow);

        const totpData = extractTotpData(newFlow);
        if (totpData.qrImageSrc || totpData.totpUrl) {
          setQrImageSrc(totpData.qrImageSrc);
          setTotpUrl(totpData.totpUrl);
          setTotpSecret(totpData.totpSecret);
          setStep("qr");
        }
        
        setLoading(false);
      } catch (error: unknown) {
        const err = error as { response?: { data?: { error?: { message?: string } } } };
        addToast({
          title: t("common.error"),
          description: err.response?.data?.error?.message || t("errors.networkError"),
          variant: "destructive",
        });
        onCancel();
      }
    };

    initializeFlow();
  }, [addToast, t, onCancel]);

  const startTotpSetup = async () => {
    if (!flow) return;

    setSubmitting(true);
    try {
      const token = getCsrfToken(flow.ui);
      if (!token) {
        throw new Error("CSRF token not found");
      }

      const totpLink = flow.ui.nodes.find((node) => {
        if (node.type === "a") {
          const attrs = node.attributes as { href?: string };
          return (
            node.group === "totp" &&
            attrs?.href &&
            (attrs.href.includes("totp") || attrs.href.includes("flow="))
          );
        }
        return false;
      });

      if (totpLink && totpLink.type === "a") {
        const attrs = totpLink.attributes as { href?: string };
        const href = attrs?.href;
        if (href) {
          const url = new URL(href, window.location.origin);
          const flowId = url.searchParams.get("flow");
          if (flowId) {
            const linkResponse = await frontend_api.getSettingsFlow(
              { id: flowId },
              { withCredentials: true }
            );
            const newFlow = linkResponse.data;
            setFlow(newFlow);

            const totpData = extractTotpData(newFlow);
            if (totpData.totpUrl) {
              setTotpUrl(totpData.totpUrl);
              setStep("qr");
              return;
            }
          }
        }
      }

      const totpButton = flow.ui.nodes.find((node) => {
        if (node.type === "input") {
          const attrs = node.attributes as {
            type?: string;
            name?: string;
            value?: string;
          };
          return node.group === "totp" && attrs?.type === "submit";
        }
        return false;
      });

      // Build form data with required properties
      const formData: Record<string, unknown> = {
        method: "totp",
        csrf_token: token,
      };

      // Add button attributes if present
      if (totpButton && totpButton.type === "input") {
        const attrs = totpButton.attributes as {
          name?: string;
          value?: string;
        };
        if (attrs.name) {
          formData[attrs.name] = attrs.value || attrs.name;
        }
      }

      // Type assertion needed because UpdateSettingsFlowBody is a union type
      // and we're building it dynamically based on flow structure
      const flowBody = formData as unknown as UpdateSettingsFlowBody;

      const response = await frontend_api.updateSettingsFlow(
        {
          flow: flow.id,
          updateSettingsFlowBody: flowBody,
        },
        { withCredentials: true }
      );

      const updatedFlow = response.data;
      setFlow(updatedFlow);

      const totpData = extractTotpData(updatedFlow);
      if (totpData.qrImageSrc || totpData.totpUrl) {
        setQrImageSrc(totpData.qrImageSrc);
        setTotpUrl(totpData.totpUrl);
        setTotpSecret(totpData.totpSecret);
        setStep("qr");
      } else {
        const errorMessages = updatedFlow.ui.messages?.filter(
          (m) => m.type === "error"
        );
        if (errorMessages && errorMessages.length > 0) {
          addToast({
            title: t("common.error"),
            description: errorMessages[0].text || "Failed to generate TOTP QR code",
            variant: "destructive",
          });
        }
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { ui?: { messages?: Array<{ text?: string }> }; error?: { message?: string } } } };
      const errorMessage =
        err.response?.data?.ui?.messages?.[0]?.text ||
        err.response?.data?.error?.message ||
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
    } finally {
      setSubmitting(false);
    }
  };

  const verifyTotp = async () => {
    if (!flow || !totpCode || totpCode.length !== 6) {
      addToast({
        title: t("common.error"),
        description: "Please enter a valid 6-digit code",
        variant: "destructive",
      });
      return;
    }

    setVerifying(true);
    try {
      const token = getCsrfToken(flow.ui);
      if (!token) {
        throw new Error("CSRF token not found");
      }

      // Submit TOTP code using Kratos SDK
      const formData: UpdateSettingsFlowBody = {
        csrf_token: token,
        method: "totp",
        totp_code: totpCode,
      };

      const response = await frontend_api.updateSettingsFlow(
        {
          flow: flow.id,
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
          description: "TOTP authentication enabled successfully",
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
            description: errorMessages[0].text || "Verification failed",
            variant: "destructive",
          });
        }
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { ui?: { messages?: Array<{ text?: string }> }; error?: { message?: string } } } };
      const errorMessage =
        err.response?.data?.ui?.messages?.[0]?.text ||
        err.response?.data?.error?.message ||
        "Invalid verification code. Please try again.";
      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
      // Update flow with error state if available
      if (err.response?.data?.ui) {
        setFlow(err.response.data as SettingsFlow);
      }
    } finally {
      setVerifying(false);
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

  if (step === "init") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Scan the QR code with your authenticator app to enable two-factor authentication
        </p>
        <Button onClick={startTotpSetup} disabled={submitting} className="w-full">
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Starting...
            </>
          ) : (
            "Start Setup"
          )}
        </Button>
        <Button variant="outline" onClick={onCancel} className="w-full">
          Cancel
        </Button>
      </div>
    );
  }

  if (step === "qr" && (qrImageSrc || totpUrl)) {
    return (
      <div className="space-y-6">
          <div className="flex flex-col items-center space-y-4 p-4 bg-white rounded-lg">
            {qrImageSrc ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrImageSrc}
                  alt="TOTP QR Code"
                  className="w-64 h-64"
                />
                {totpSecret && (
                  <p className="text-xs text-muted-foreground text-center max-w-xs">
                    Or enter this code manually: <code className="font-mono text-xs">{totpSecret}</code>
                  </p>
                )}
              </>
            ) : totpUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(totpUrl)}`}
                  alt="TOTP QR Code"
                  className="w-64 h-64"
                />
                <p className="text-xs text-muted-foreground text-center max-w-xs">
                  Or enter this code manually: <code className="font-mono text-xs">{totpUrl.replace(/^otpauth:\/\/totp\//, "").split("?")[0]}</code>
                </p>
              </>
            ) : null}
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Enter verification code
              </label>
              <Input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="text-center text-2xl tracking-widest"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={verifyTotp}
                disabled={totpCode.length !== 6 || verifying}
                className="flex-1"
              >
                {verifying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify & Enable"
                )}
              </Button>
              <Button variant="outline" onClick={onCancel} disabled={verifying}>
                Cancel
              </Button>
            </div>
          </div>
      </div>
    );
  }

  return null;
}
