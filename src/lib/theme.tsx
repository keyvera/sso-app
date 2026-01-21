"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getCookie, setCookie } from "@/lib/utils/cookies";

type Theme = "light" | "dark" | "system";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: "light" | "dark";
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [theme, setThemeState] = useState<Theme>("system");

  useEffect(() => {
    setMounted(true);
    const savedTheme = (getCookie("theme") as Theme) || "system";
    setThemeState(savedTheme);
  }, []);

  const getResolvedTheme = useCallback((): "light" | "dark" => {
    if (typeof window === "undefined") return "light";
    if (theme === "system") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    return theme;
  }, [theme]);

  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(
    getResolvedTheme()
  );

  useEffect(() => {
    if (!mounted) return;
    const resolved = getResolvedTheme();
    setResolvedTheme(resolved);
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(resolved);
  }, [theme, mounted, getResolvedTheme]);

  useEffect(() => {
    if (!mounted) return;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (theme === "system") {
        const resolved = getResolvedTheme();
        setResolvedTheme(resolved);
        const root = document.documentElement;
        root.classList.remove("light", "dark");
        root.classList.add(resolved);
      }
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme, mounted, getResolvedTheme]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    if (typeof document !== "undefined") {
      setCookie("theme", newTheme);
    }
  };

  // Always provide context, even during SSR
  // Use default values during SSR, will update on client mount
  const contextValue = {
    theme: mounted ? theme : "system",
    setTheme,
    resolvedTheme: mounted ? resolvedTheme : "light",
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
