"use client";

import { DeviceManagement } from "@/components/account/device-management";
import { useI18n } from "@/lib/i18n";
import { Loader2 } from "lucide-react";
import { SPACING, TYPOGRAPHY } from "@/lib/constants";
import { useAccountPageAuth } from "@/hooks/use-account-page-auth";

export default function DevicesPage() {
  const { t } = useI18n();
  const { isLoading, isAuthorized } = useAccountPageAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          Loading account information...
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="h-full bg-background">
      <div className={`container mx-auto ${SPACING.section.verticalContent} ${SPACING.section.horizontal} ${SPACING.container.content}`}>
        <div className="mb-8 space-y-1">
          <h1 className={TYPOGRAPHY.heading.content}>{t("account.devices")}</h1>
          <p className="text-sm text-muted-foreground">
            Manage your active devices and sessions
          </p>
        </div>
        <div className={SPACING.form.section}>
          <DeviceManagement />
        </div>
      </div>
    </div>
  );
}
