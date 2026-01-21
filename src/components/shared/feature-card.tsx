/**
 * Reusable Feature Card Component
 * Displays a feature with icon, title, and description
 * Used for showcasing product features on landing pages
 */

import { LucideIcon } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
  iconClassName?: string;
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  className,
  iconClassName,
}: FeatureCardProps) {
  return (
    <Card
      className={cn(
        "hover:-translate-y-1 transition-all duration-300",
        className
      )}
    >
      <CardHeader>
        <div
          className={cn(
            "p-3 rounded-md bg-gradient-to-br from-primary/10 to-primary/5 w-fit mb-4",
            iconClassName
          )}
        >
          <Icon className="h-10 w-10 text-primary" />
        </div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </Card>
  );
}
