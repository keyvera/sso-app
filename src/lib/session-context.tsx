"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import { frontend_api } from "@/app/kratos";
import { Session, Identity } from "@ory/kratos-client";

interface SessionContextType {
  session: Session | null;
  identity: Identity | null;
  isLoading: boolean;
  error: Error | null;
  refreshSession: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const pathname = usePathname();
  const isFetchingRef = useRef(false);
  const lastFetchTimeRef = useRef<number>(0);
  const CACHE_DURATION = 5000;

  const fetchSession = useCallback(async (force = false) => {
    if (isFetchingRef.current && !force) {
      return;
    }

    const now = Date.now();
    if (!force && now - lastFetchTimeRef.current < CACHE_DURATION) {
      return;
    }

    if (force) {
      lastFetchTimeRef.current = 0;
    }

    // Skip session fetching for Hydra OAuth2 flows and other non-account pages
    if (!pathname?.startsWith("/account") && pathname !== "/" && !pathname?.startsWith("/hydra")) {
      setIsLoading(false);
      return;
    }

    isFetchingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const response = await frontend_api.toSession(
        {},
        { withCredentials: true }
      );
      setSession(response.data);
      setIdentity(response.data.identity);
      lastFetchTimeRef.current = now;
    } catch (err: unknown) {
      const errorResponse = err as { response?: { status?: number } };
      if (errorResponse.response?.status !== 401) {
        setError(err as Error);
      }
      setSession(null);
      setIdentity(null);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [pathname]);

  const refreshSession = useCallback(async () => {
    await fetchSession(true);
  }, [fetchSession]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  return (
    <SessionContext.Provider
      value={{
        session,
        identity,
        isLoading,
        error,
        refreshSession,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return context;
}
