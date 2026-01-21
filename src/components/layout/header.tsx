"use client";

import { useRouter, usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useI18n } from "@/lib/i18n";
import { useTenant } from "@/lib/tenant-context";
import { useSession } from "@/lib/session-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LogOut, ChevronLeft, Building2, Mail } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getEmailFromIdentity } from "@/lib/utils/identity";

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();
  const { tenant } = useTenant();
  const isAccountPage = pathname?.startsWith("/account");
  const { session, identity } = useSession();

  const handleLogout = () => {
    router.push("/logout");
  };

  const email = identity ? getEmailFromIdentity(identity) || "" : "";
  const traits = identity?.traits as
    | { name?: { first?: string; last?: string } }
    | undefined;
  const firstName = traits?.name?.first || "";
  const lastName = traits?.name?.last || "";
  const displayName =
    firstName && lastName ? `${firstName} ${lastName}` : email;
  const initials =
    displayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || email[0]?.toUpperCase() || "U";

  const isAuthenticated = !!session && !!identity;

  return (
    <header className={cn(
      "border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shrink-0",
      isAccountPage ? "sticky top-0 z-50" : "sticky top-0 z-50 w-full"
    )}>
      <div className={cn(
        "flex h-16 items-center justify-between",
        isAccountPage ? "w-full px-6" : "container px-4"
      )}>
        <div className="flex items-center gap-3">
          {isAccountPage && pathname !== "/account/profile" && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="h-9 w-9 shrink-0"
              aria-label="Go back"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <LanguageSelector />
            <ThemeToggle />
          </div>
          
          {isAuthenticated && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-md hover:bg-accent transition-colors cursor-pointer"
                  aria-label={`User menu for ${displayName}`}
                  aria-haspopup="true"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-sm font-medium text-primary transition-colors hover:bg-primary/20" aria-hidden="true">
                    {initials}
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72 p-0">
                <div className="px-4 py-4 bg-muted/30 border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-base font-semibold text-primary shrink-0">
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{displayName}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <p className="text-xs text-muted-foreground truncate">{email}</p>
                      </div>
                      {tenant && (
                        <div className="flex items-center gap-1.5 mt-2">
                          <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <p className="text-xs text-muted-foreground truncate">{tenant.name}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <div className="p-1.5">
                  <DropdownMenuItem 
                    onClick={handleLogout} 
                    className="text-destructive focus:text-destructive cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 mr-2.5" />
                    <span className="text-sm font-medium">{t("auth.logout")}</span>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
