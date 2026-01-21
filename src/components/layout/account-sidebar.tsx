"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  User,
  Shield,
  Smartphone,
  Activity,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useTenant } from "@/lib/tenant-context";
import { Button } from "@/components/ui/button";

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  badge?: string;
  parentId?: string;
}

export function AccountSidebar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { tenant } = useTenant();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const sidebarItems: SidebarItem[] = [
    {
      id: "profile",
      label: t("account.profile"),
      icon: User,
      href: "/account/profile",
    },
    {
      id: "security",
      label: t("account.security"),
      icon: Shield,
      href: "/account/security",
    },
    {
      id: "devices",
      label: t("account.devices"),
      icon: Smartphone,
      href: "/account/devices",
      parentId: "security",
    },
    {
      id: "sessions",
      label: t("account.sessions"),
      icon: Activity,
      href: "/account/sessions",
      parentId: "security",
    },
  ];

  const isActive = (href: string) => {
    return pathname === href;
  };

  return (
    <aside
      className={cn(
        "relative shrink-0 border-r border-sidebar-border bg-sidebar transition-all duration-300 flex flex-col h-full",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex items-center h-16 border-b border-sidebar-border shrink-0 px-4">
        <Link 
          href="/" 
          className={cn(
            "flex items-center gap-2 transition-opacity hover:opacity-80 w-full",
            isCollapsed ? "justify-center" : "justify-start"
          )}
          title={isCollapsed ? "Keyvera" : undefined}
        >
          <span className={cn(
            "font-bold text-foreground transition-all",
            isCollapsed ? "text-lg" : "text-xl"
          )}>
            {isCollapsed ? "K" : "Keyvera"}
          </span>
          {!isCollapsed && tenant && tenant.name !== "Keyvera" && (
            <span className="text-xs text-muted-foreground font-normal truncate ml-2">
              {tenant.name}
            </span>
          )}
        </Link>
      </div>

      <nav className="flex flex-col gap-1 p-4 flex-1 overflow-y-auto">
        {sidebarItems
          .filter((item) => !item.parentId)
          .map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            const childItems = sidebarItems.filter((child) => child.parentId === item.id);
            const hasActiveChild = childItems.some((child) => isActive(child.href));
            
            return (
              <div key={item.id} className="space-y-1">
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer",
                    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    active || hasActiveChild
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground",
                    isCollapsed && "justify-center"
                  )}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!isCollapsed && (
                    <>
                      <span className="truncate flex-1">{item.label}</span>
                      {item.badge && (
                        <span className="rounded-md bg-sidebar-primary/10 px-2 py-0.5 text-xs font-medium text-sidebar-primary">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </Link>
                {!isCollapsed && childItems.length > 0 && (
                  <div className="ml-7 space-y-0.5 border-l border-sidebar-border pl-3">
                    {childItems.map((childItem) => {
                      const ChildIcon = childItem.icon;
                      const childActive = isActive(childItem.href);
                      
                      return (
                        <Link
                          key={childItem.id}
                          href={childItem.href}
                          className={cn(
                            "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                            "hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                            childActive
                              ? "bg-sidebar-accent/70 text-sidebar-accent-foreground"
                              : "text-sidebar-foreground/80"
                          )}
                        >
                          <ChildIcon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{childItem.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
      </nav>

      <div className="flex items-center justify-center p-3 border-t border-sidebar-border shrink-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="h-9 w-9 cursor-pointer hover:bg-sidebar-accent transition-colors"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>
    </aside>
  );
}
