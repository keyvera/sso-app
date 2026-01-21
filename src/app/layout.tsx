import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/lib/theme";
import { I18nProvider } from "@/lib/i18n";
import { ToastProvider } from "@/components/ui/toast";
import { TenantProvider } from "@/lib/tenant-context";
import { SessionProvider } from "@/lib/session-context";
import { AppLayout } from "@/components/layout/app-layout";

const inter = Inter({ 
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Keyvera SSO - Secure Authentication",
  description: "Enterprise-grade single sign-on and account management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider>
          <I18nProvider>
            <TenantProvider>
              <SessionProvider>
                <ToastProvider>
                  <AppLayout>{children}</AppLayout>
                </ToastProvider>
              </SessionProvider>
            </TenantProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
