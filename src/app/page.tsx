"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { frontend_api } from "./kratos";
import { Button } from "@/components/ui/button";
import { Shield, Lock, Users, Zap, LucideIcon } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { useTenant } from "@/lib/tenant-context";
import { SPACING, TYPOGRAPHY } from "@/lib/constants";
import { FeatureCard } from "@/components/shared/feature-card";

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

const FEATURES: Feature[] = [
  {
    icon: Shield,
    title: "Enterprise Security",
    description: "Bank-level encryption and security standards",
  },
  {
    icon: Lock,
    title: "Multi-Factor Auth",
    description: "Support for TOTP, WebAuthn, and more",
  },
  {
    icon: Users,
    title: "Team Management",
    description: "Role-based access control and permissions",
  },
  {
    icon: Zap,
    title: "Fast & Scalable",
    description: "Built for high performance and scale",
  },
];

export default function HomePage() {
  const router = useRouter();
  const { t } = useI18n();
  const { tenant } = useTenant();

  useEffect(() => {
    frontend_api
      .toSession({}, { withCredentials: true })
      .then(() => {
        router.push("/account");
      })
      .catch(() => {
        if (!tenant) {
          router.push("/tenant");
        }
      });
  }, [router, tenant]);

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      <section
        className={`container mx-auto ${SPACING.section.horizontal} ${SPACING.section.vertical}`}
      >
        <div className={`${SPACING.container.wide} mx-auto text-center space-y-8`}>
          <h1 className={TYPOGRAPHY.heading.hero}>
            Enterprise-Grade
            <br />
            <span className="text-foreground">Identity & Access Management</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Secure, scalable, and user-friendly SSO solution for modern
            applications. Built with Ory Kratos for enterprise reliability.
          </p>
          <div className="flex gap-4 justify-center">
            <Button size="lg" asChild>
              <Link href={tenant ? "/login" : "/tenant"}>
                {tenant ? t("auth.login") : "Get Started"}
              </Link>
            </Button>
            {tenant && (
              <Button size="lg" variant="outline" asChild>
                <Link href="/register">{t("auth.register")}</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <section
        className={`container mx-auto ${SPACING.section.horizontal} ${SPACING.section.verticalContent}`}
      >
        <div className={`grid md:grid-cols-2 lg:grid-cols-4 ${SPACING.card.gap}`}>
          {FEATURES.map((feature) => (
            <FeatureCard
              key={feature.title}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
