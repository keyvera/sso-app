"use client";

import BrowserRegistrationFlow from "../kratos/register/BrowserRegistrationFlow";
import { useI18n } from "@/lib/i18n";
import { useTenantGuard } from "@/hooks/use-tenant-guard";
import { AuthLayout } from "@/components/shared/auth-layout";
import { LoadingState } from "@/components/shared/loading-state";
import Link from "next/link";

const RegisterPage = () => {
  const { t } = useI18n();
  const { tenant, isLoading } = useTenantGuard();

  if (isLoading) {
    return <LoadingState fullScreen />;
  }

  if (!tenant) {
    return null;
  }

  return (
    <AuthLayout
      title={t("auth.createAccount")}
      description="Create a new account to get started"
      badgeText={t("auth.accountCreation")}
      showFeatures={false}
      footerLinks={
        <div className="text-center text-sm">
          <span className="text-muted-foreground">
            Already have an account?{" "}
          </span>
          <Link
            href="/login"
            className="text-primary hover:underline font-medium transition-colors"
          >
            {t("auth.login")}
          </Link>
        </div>
      }
    >
      <BrowserRegistrationFlow />
    </AuthLayout>
  );
};

export default RegisterPage;
