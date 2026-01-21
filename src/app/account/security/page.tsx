"use client";

import { SecuritySettings } from "@/components/account/security-settings";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session-context";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { SPACING, TYPOGRAPHY } from "@/lib/constants";
import { useAccountPageAuth } from "@/hooks/use-account-page-auth";

export default function SecurityPage() {
  const { t } = useI18n();
  const { identity } = useSession();
  const { isLoading, isAuthorized } = useAccountPageAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" text="Loading security settings..." />
      </div>
    );
  }

  if (!isAuthorized || !identity) {
    return null;
  }

  return (
    <div className="h-full bg-background">
      <div className={`container mx-auto ${SPACING.section.verticalContent} ${SPACING.section.horizontal} ${SPACING.container.content}`}>
        <div className="mb-8 space-y-1">
          <h1 className={TYPOGRAPHY.heading.content}>{t("account.security")}</h1>
          <p className="text-sm text-muted-foreground">
            Manage your security settings and authentication methods
          </p>
        </div>
        <div className={SPACING.form.section}>
          <SecuritySettings identity={identity} />
        </div>
      </div>
    </div>
  );
}
