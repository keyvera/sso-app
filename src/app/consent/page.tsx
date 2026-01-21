"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoadingState } from "@/components/shared/loading-state";

/**
 * Consent page redirector
 * Redirects to Hydra consent handler if consent_challenge is present
 */
export default function ConsentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const consentChallenge = searchParams.get("consent_challenge");

  useEffect(() => {
    if (consentChallenge) {
      router.replace(
        `/hydra/consent?consent_challenge=${encodeURIComponent(consentChallenge)}`
      );
    } else {
      // No consent challenge, redirect to home
      router.replace("/");
    }
  }, [consentChallenge, router]);

  return <LoadingState fullScreen />;
}
