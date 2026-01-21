/**
 * Shared authentication page layout
 * Provides consistent layout for login, register, and recovery pages
 */

import { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SPACING, TYPOGRAPHY } from "@/lib/constants";
import { useTenant } from "@/lib/tenant-context";

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  description: string;
  badgeText: string;
  showFeatures?: boolean;
  footerLinks?: ReactNode;
}

export function AuthLayout({
  children,
  title,
  description,
  badgeText,
  showFeatures = true,
  footerLinks,
}: AuthLayoutProps) {
  const { tenant } = useTenant();

  const features = [
    {
      title: "Enterprise Security",
      description: "Bank-level encryption and security standards",
    },
    {
      title: "Multi-Factor Auth",
      description: "Support for TOTP, WebAuthn, and more",
    },
    {
      title: showFeatures ? "Single Sign-On" : "Enterprise Ready",
      description: showFeatures
        ? "Seamless access across all applications"
        : "Built for scale from day one",
    },
  ];

  return (
    <div className="flex flex-1 flex-col size-full justify-center justify-self-center bg-background">
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 md:p-8">
        <div className={`w-full ${SPACING.container.auth}`}>
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            {/* Left Side - Branding and Info */}
            <div className="flex flex-col max-w-[600px] space-y-8 hidden lg:flex">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary/10 text-primary text-sm font-medium w-fit">
                  <ShieldCheck className="h-4 w-4" />
                  {badgeText}
                </div>
                <h1 className={TYPOGRAPHY.heading.auth}>{title}</h1>
                {tenant && (
                  <div className="space-y-3">
                    <p className="text-xl text-foreground/90">
                      {showFeatures ? "Welcome back to" : "Join"}{" "}
                      <span className="font-semibold text-primary">
                        {tenant.name}
                      </span>
                    </p>
                    <p className="text-base text-muted-foreground">
                      Domain: <span className="font-mono">{tenant.domain}</span>
                    </p>
                  </div>
                )}
              </div>

              {showFeatures && (
                <div className="grid grid-cols-1 gap-4 pt-4">
                  {features.map((feature, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-4 rounded-md bg-card border border-border/50"
                    >
                      <div className="p-2 rounded-md bg-primary/10">
                        <ShieldCheck className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm mb-1">
                          {feature.title}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Side - Form */}
            <div className="flex flex-1 flex-col gap-6 w-full max-w-md mx-auto lg:mx-0">
              <Card>
                <CardHeader className="space-y-2">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 rounded-md bg-primary/10">
                      <ShieldCheck className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className={TYPOGRAPHY.heading.content}>
                      {title}
                    </CardTitle>
                  </div>
                  <CardDescription className="text-base">
                    {description}
                  </CardDescription>
                </CardHeader>
                <CardContent className={SPACING.form.field}>
                  {children}
                  {footerLinks && (
                    <div className="flex flex-col gap-4 pt-4 border-t border-border">
                      {footerLinks}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
