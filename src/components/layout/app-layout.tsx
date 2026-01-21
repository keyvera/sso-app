"use client";

import { usePathname } from "next/navigation";
import { Header } from "./header";
import { AccountSidebar } from "./account-sidebar";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAccountPage = pathname?.startsWith("/account");

  if (isAccountPage) {
    return (
      <div className="flex h-screen overflow-hidden bg-background">
        <AccountSidebar />
        <div className="flex flex-col flex-1 overflow-hidden min-w-0 border-l border-border">
          <Header />
          <main className="flex-1 overflow-auto bg-background">{children}</main>
        </div>
      </div>
    );
  }

  return (
    <>
      <Header />
      <main className="min-h-[calc(100vh-4rem)]">{children}</main>
    </>
  );
}
