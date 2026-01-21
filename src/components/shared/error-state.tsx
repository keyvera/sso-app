/**
 * Shared error state component
 * Provides consistent error UI across the application
 */

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

interface ErrorStateProps {
  error?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  error,
  onRetry,
  retryLabel,
}: ErrorStateProps) {
  const { t } = useI18n();

  return (
    <div className="text-center py-8">
      <p className="text-destructive mb-4">
        {error || t("common.error")}
      </p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline">
          {retryLabel || t("common.continue")}
        </Button>
      )}
    </div>
  );
}
