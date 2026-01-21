"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BrowserLoginFlow from "../kratos/login/BrowserLoginFlow";
import { useI18n } from "@/lib/i18n";
import { useTenantGuard } from "@/hooks/use-tenant-guard";
import { useSessionCheck } from "@/hooks/use-session-check";
import { AuthLayout } from "@/components/shared/auth-layout";
import { LoadingState } from "@/components/shared/loading-state";
import Link from "next/link";

const LoginPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const { tenant, isLoading: tenantLoading } = useTenantGuard();
  const { isChecking: sessionChecking } = useSessionCheck();

  // Check if this is a Hydra OAuth2 flow
  const loginChallenge = searchParams.get("login_challenge");

  // Redirect to Hydra login handler if this is an OAuth2 flow
  useEffect(() => {
    if (loginChallenge && !tenantLoading && !sessionChecking) {
      router.replace(`/hydra/login?login_challenge=${encodeURIComponent(loginChallenge)}`);
    }
  }, [loginChallenge, router, tenantLoading, sessionChecking]);

  if (tenantLoading || sessionChecking) {
    return <LoadingState fullScreen />;
  }

  // If Hydra flow, show loading while redirecting
  if (loginChallenge) {
    return <LoadingState fullScreen />;
  }

  if (!tenant) {
    return null;
  }

  return (
    <AuthLayout
      title={t("auth.signInToAccount")}
      description="Enter your credentials to access your account"
      badgeText={t("auth.accountAccess")}
      footerLinks={
        <div className="flex items-center justify-center gap-4 text-sm">
          <Link
            href="/recovery"
            className="text-primary hover:underline font-medium transition-colors"
          >
            {t("auth.forgotPassword")}
          </Link>
        </div>
      }
    >
      <BrowserLoginFlow />
    </AuthLayout>
  );
};

export default LoginPage;
