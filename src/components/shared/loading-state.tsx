/**
 * Shared loading state component
 * Provides consistent loading UI across the application
 */

import { LoadingSpinner } from "@/components/ui/loading-spinner";

interface LoadingStateProps {
  size?: "sm" | "md" | "lg";
  text?: string;
  fullScreen?: boolean;
}

export function LoadingState({
  size = "lg",
  text = "Loading...",
  fullScreen = false,
}: LoadingStateProps) {
  const containerClass = fullScreen
    ? "flex items-center justify-center min-h-[calc(100vh-4rem)]"
    : "flex items-center justify-center py-12";

  return (
    <div className={containerClass}>
      <LoadingSpinner size={size} text={text} />
    </div>
  );
}
