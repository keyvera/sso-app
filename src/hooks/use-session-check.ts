/**
 * Hook to check if user is already logged in
 * Redirects to account page if session exists
 * Skips check if there's a login_challenge (OAuth2 flow)
 */

import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { frontend_api } from "@/app/kratos";

export function useSessionCheck(): {
  isChecking: boolean;
  hasSession: boolean;
} {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isChecking, setIsChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const hasCheckedRef = useRef(false);

  useEffect(() => {
    // Skip session check if there's a login_challenge (OAuth2 flow)
    const loginChallenge = searchParams.get("login_challenge");
    if (loginChallenge) {
      setIsChecking(false);
      setHasSession(false);
      return;
    }

    // Prevent multiple checks
    if (hasCheckedRef.current) {
      return;
    }

    hasCheckedRef.current = true;

    frontend_api
      .toSession({}, { withCredentials: true })
      .then(() => {
        setHasSession(true);
        // Only redirect to account if not in an OAuth2 flow
        if (!loginChallenge) {
          router.push("/account");
        }
      })
      .catch(() => {
        setHasSession(false);
      })
      .finally(() => {
        setIsChecking(false);
      });
  }, [router, searchParams]);

  return { isChecking, hasSession };
}
