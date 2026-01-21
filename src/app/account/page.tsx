"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTenant } from "@/lib/tenant-context";

export default function AccountPage() {
  const router = useRouter();
  const { tenant, isLoading: tenantLoading } = useTenant();

  useEffect(() => {
    if (!tenantLoading) {
      if (!tenant) {
        router.push("/tenant");
      } else {
        router.push("/account/profile");
      }
    }
  }, [tenant, tenantLoading, router]);

  return null;
}
