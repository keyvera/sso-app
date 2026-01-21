"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useTenant } from "@/lib/tenant-context";
import { validateTenantDomain } from "@/lib/api-client";
import { Building2, ArrowRight, ShieldCheck, Users, Lock, Loader2 } from "lucide-react";
import { SPACING, TYPOGRAPHY } from "@/lib/constants";
import { frontend_api } from "@/app/kratos";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

const tenantDomainSchema = z.object({
  domain: z
    .string()
    .min(1, "Domain is required")
    .max(253, "Domain must not exceed 253 characters")
    .regex(
      /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i,
      "Invalid domain format"
    ),
});

type TenantDomainFormValues = z.infer<typeof tenantDomainSchema>;

export default function TenantPage() {
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const { addToast } = useToast();
  const { setTenant } = useTenant();

  const form = useForm<TenantDomainFormValues>({
    resolver: zodResolver(tenantDomainSchema),
    defaultValues: {
      domain: "",
    },
  });

  useEffect(() => {
    frontend_api
      .toSession({}, { withCredentials: true })
      .then(() => {
        router.push("/account");
      })
      .catch(() => {
        setCheckingSession(false);
      });
  }, [router]);

  if (checkingSession) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <LoadingSpinner size="lg" text="Loading..." />
      </div>
    );
  }

  const onSubmit = async (data: TenantDomainFormValues) => {
    setLoading(true);
    try {
      const normalizedDomain = data.domain.trim().toLowerCase();
      const response = await validateTenantDomain(normalizedDomain);

      if (response.isValid && response.tenant) {
        setTenant({
          id: response.tenant.id,
          name: response.tenant.name,
          domain: response.tenant.domain,
          isActive: response.tenant.isActive,
        });

        addToast({
          title: t("common.success"),
          description: `Tenant validated: ${response.tenant.name}`,
          variant: "success",
        });

        // Check if there's a returnTo parameter (for OAuth2 flows)
        const returnTo = searchParams.get("returnTo");
        
        if (returnTo) {
          // Redirect to the return URL (preserves login_challenge, etc.)
          router.push(decodeURIComponent(returnTo));
        } else {
          // Default redirect to login
          router.push("/login");
        }
      } else {
        addToast({
          title: t("common.error"),
          description: response.errorMessage || "Invalid tenant domain",
          variant: "destructive",
        });
      }
    } catch (error) {
      addToast({
        title: t("common.error"),
        description: t("errors.networkError"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col size-full justify-center justify-self-center bg-background">
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 md:p-8">
        <div className={`w-full ${SPACING.container.auth}`}>
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            <div className="flex flex-col max-w-[600px] space-y-8 hidden lg:flex">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary/10 text-primary text-sm font-medium w-fit">
                  <Building2 className="h-4 w-4" />
                  Enterprise SSO Platform
                </div>
                <h1 className={TYPOGRAPHY.heading.auth}>
                  {t("tenant.enterDomain")}
                </h1>
                <div className="space-y-3">
                  <p className="text-xl text-foreground/90">
                    Enter your organization domain to get started with secure authentication
                  </p>
                  <p className="text-base text-muted-foreground">
                    Access your enterprise identity and access management platform
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-4 pt-4">
                <div className="flex items-start gap-3 p-4 rounded-md bg-card border border-border/50">
                  <div className="p-2 rounded-md bg-primary/10">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm mb-1">Enterprise Security</h3>
                    <p className="text-xs text-muted-foreground">Bank-level encryption and security standards</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 rounded-md bg-card border border-border/50">
                  <div className="p-2 rounded-md bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm mb-1">Multi-Tenant Support</h3>
                    <p className="text-xs text-muted-foreground">Isolated environments for each organization</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 rounded-md bg-card border border-border/50">
                  <div className="p-2 rounded-md bg-primary/10">
                    <Lock className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm mb-1">Single Sign-On</h3>
                    <p className="text-xs text-muted-foreground">Seamless access across all applications</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-6 w-full max-w-md mx-auto lg:mx-0">
              <Card>
                <CardHeader className="space-y-2">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 rounded-md bg-primary/10">
                      <Building2 className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className={TYPOGRAPHY.heading.content}>
                      {t("tenant.enterDomain")}
                    </CardTitle>
                  </div>
                  <CardDescription className="text-base">
                    {t("tenant.domainDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className={SPACING.form.field}>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className={SPACING.form.field}>
                      <FormField
                        control={form.control}
                        name="domain"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Organization Domain</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder={t("tenant.domainPlaceholder")}
                                disabled={loading}
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    form.handleSubmit(onSubmit)();
                                  }
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                            <FormDescription>
                              {t("tenant.domainHelp")}
                            </FormDescription>
                          </FormItem>
                        )}
                      />

                      <Button
                        type="submit"
                        disabled={loading}
                        className="w-full"
                        size="lg"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
                            <span aria-live="polite" aria-atomic="true" className="sr-only">Validating tenant domain...</span>
                            Validating...
                          </>
                        ) : (
                          <>
                            Continue
                            <ArrowRight className="ml-2 h-5 w-5" />
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>

                  <div className="flex flex-col gap-4 pt-4 border-t border-border">
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground">
                        Need help? Contact your organization administrator
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
