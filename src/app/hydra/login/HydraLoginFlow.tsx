"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import BrowserLoginFlow from "@/app/kratos/login/BrowserLoginFlow";
import { checkSession } from "@/lib/utils/session";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

interface HydraLoginFlowProps {
  onSuccessfulLogin: (identityId: string) => Promise<void>;
}

/**
 * Wrapper component that monitors Kratos login flow completion
 * and calls back to accept the Hydra login request on success
 * 
 * This component uses a combination of:
 * 1. Session polling to detect when login completes
 * 2. Storage event listener to catch session changes from other tabs
 * 3. Focus event listener to check session when window regains focus
 */
export default function HydraLoginFlow({
  onSuccessfulLogin,
}: HydraLoginFlowProps) {
  const hasAcceptedRef = useRef(false);
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const checkForLoginSuccess = useCallback(async () => {
    // Use refs to check state without causing re-renders
    if (hasAcceptedRef.current) {
      return;
    }

    try {
      const { session, error } = await checkSession();
      
      // If we get a 401 or no session, just continue polling silently
      // Don't log errors - this is expected before login completes
      if (error || !session?.identity?.id) {
        return;
      }

      // Session found - proceed with login acceptance
      // Set flags immediately to prevent race conditions
      hasAcceptedRef.current = true;
      setIsProcessing(true);
      
      // Stop polling immediately
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }

      // Small delay to ensure session is fully established and prevent race conditions
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      // Call the parent's onSuccessfulLogin which will accept Hydra login and redirect
      await onSuccessfulLogin(session.identity.id);
    } catch (err) {
      // Session not available yet, continue polling silently
      // Only reset if we actually set it
      if (hasAcceptedRef.current) {
        hasAcceptedRef.current = false;
        setIsProcessing(false);
      }
    }
  }, [onSuccessfulLogin]);

  useEffect(() => {
    // Don't start polling if already accepted
    if (hasAcceptedRef.current) {
      return;
    }

    // Start polling after a delay to avoid race conditions with login submission
    // Poll every 2 seconds to reduce API calls
    const initialDelay = setTimeout(() => {
      if (!hasAcceptedRef.current) {
        checkForLoginSuccess();
      }
    }, 2000);
    
    checkIntervalRef.current = setInterval(() => {
      if (!hasAcceptedRef.current) {
        checkForLoginSuccess();
      }
    }, 2000);

    // Listen for storage events (session changes from other tabs/windows)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "ory_kratos_session" || e.key === null) {
        checkForLoginSuccess();
      }
    };
    window.addEventListener("storage", handleStorageChange);

    // Listen for focus events (user might have logged in in another tab)
    const handleFocus = () => {
      checkForLoginSuccess();
    };
    window.addEventListener("focus", handleFocus);

    // Stop polling after 60 seconds
    const timeout = setTimeout(() => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
    }, 60000);

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
      }
      clearTimeout(initialDelay);
      clearTimeout(timeout);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [checkForLoginSuccess]);

  // Show loading state while processing Hydra acceptance
  if (isProcessing) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-muted-foreground">
          Completing authorization...
        </p>
      </div>
    );
  }

  // Render the standard Kratos login flow
  // The flow will complete normally, and our polling will detect the session
  // Skip redirect so we can handle it via polling and redirect to Hydra
  return <BrowserLoginFlow skipRedirect={true} />;
}
