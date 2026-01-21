"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getJsonCookie, setJsonCookie, removeCookie } from "@/lib/utils/cookies";
import { TenantInfo, TenantContextType } from "@/lib/types/tenant";

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [tenant, setTenantState] = useState<TenantInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load tenant from cookie on mount
    const tenantData = getJsonCookie<TenantInfo>("tenant");
    if (tenantData) {
      setTenantState(tenantData);
    }
    setIsLoading(false);
  }, []);

  const setTenant = (newTenant: TenantInfo | null) => {
    setTenantState(newTenant);
    if (typeof document !== "undefined") {
      if (newTenant) {
        setJsonCookie("tenant", newTenant, 30);
      } else {
        removeCookie("tenant");
      }
    }
  };

  // Always provide context, even during SSR
  // During SSR, tenant will be null and isLoading will be true
  return (
    <TenantContext.Provider value={{ tenant, setTenant, isLoading }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error("useTenant must be used within a TenantProvider");
  }
  return context;
}
