/**
 * Flow Error State Component
 * Displays error state for Kratos flows with retry functionality
 */

import { ErrorState } from "./error-state";

export interface FlowErrorStateProps {
  error: string | null;
  onRetry: () => void;
  retryLabel?: string;
}

export function FlowErrorState({
  error,
  onRetry,
  retryLabel,
}: FlowErrorStateProps) {
  if (!error) return null;

  return <ErrorState error={error} onRetry={onRetry} retryLabel={retryLabel} />;
}
