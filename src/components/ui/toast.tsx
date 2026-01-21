"use client";

import * as React from "react";
import { X, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Toast {
  id: string;
  title?: string;
  description?: string;
  variant?: "default" | "destructive" | "success";
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextType | undefined>(
  undefined
);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const addToast = React.useCallback((toast: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).substring(7);
    const newToast = { ...toast, id };
    setToasts((prev) => [...prev, newToast]);

    const duration = toast.duration ?? 5000;
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, []);

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);
  if (context === undefined) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

function ToastContainer({
  toasts,
  removeToast,
}: {
  toasts: Toast[];
  removeToast: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div 
      className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} removeToast={removeToast} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  removeToast,
}: {
  toast: Toast;
  removeToast: (id: string) => void;
}) {
  const getIcon = () => {
    switch (toast.variant) {
      case "success":
        return <CheckCircle2 className="h-4 w-4" />;
      case "destructive":
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  return (
    <div
      className={cn(
        "group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-md border shadow-[var(--elevation-3)] transition-all duration-200",
        {
          "bg-card border-border/50": toast.variant === "default",
          "bg-card border-destructive/30": toast.variant === "destructive",
          "bg-card border-[var(--success)]/30": toast.variant === "success",
        }
      )}
      style={{
        animation: "fadeInSlide 0.2s ease-out forwards",
      }}
      role="alert"
      aria-live={toast.variant === "destructive" ? "assertive" : "polite"}
    >
      <div className="flex items-start gap-3 p-3 flex-1 min-w-0">
        <div
          className={cn(
            "mt-0.5 shrink-0",
            {
              "text-primary": toast.variant === "default",
              "text-destructive": toast.variant === "destructive",
              "text-[var(--success)]": toast.variant === "success",
            }
          )}
          aria-hidden="true"
        >
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0 space-y-0.5">
          {toast.title && (
            <div className={cn(
              "text-sm font-medium leading-tight",
              {
                "text-foreground": toast.variant === "default",
                "text-destructive": toast.variant === "destructive",
                "text-[var(--success)]": toast.variant === "success",
              }
            )}>
              {toast.title}
            </div>
          )}
          {toast.description && (
            <div className={cn(
              "text-xs leading-relaxed",
              {
                "text-muted-foreground": toast.variant === "default",
                "text-destructive/90": toast.variant === "destructive",
                "text-[var(--success)]/90": toast.variant === "success",
              }
            )}>
              {toast.description}
            </div>
          )}
        </div>
        <button
          className={cn(
            "shrink-0 rounded-md p-1 opacity-0 transition-opacity duration-200 hover:bg-accent focus:opacity-100 group-hover:opacity-100 cursor-pointer focus-visible:outline-2 focus-visible:outline focus-visible:outline-offset-2",
            {
              "text-muted-foreground hover:text-foreground focus-visible:outline-primary": toast.variant === "default",
              "text-destructive/70 hover:text-destructive focus-visible:outline-destructive": toast.variant === "destructive",
              "text-[var(--success)]/70 hover:text-[var(--success)] focus-visible:outline-[var(--success)]": toast.variant === "success",
            }
          )}
          onClick={() => removeToast(toast.id)}
          aria-label={`Close ${toast.title || 'notification'}`}
          type="button"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
