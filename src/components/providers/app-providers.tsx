"use client";

import { CampusProvider } from "@/hooks/use-campus-store";
import { ToastProvider } from "@/components/providers/toast-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { AppConfigProvider } from "@/components/providers/app-config-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AppConfigProvider>
        <AuthProvider>
          <CampusProvider>{children}</CampusProvider>
        </AuthProvider>
      </AppConfigProvider>
    </ToastProvider>
  );
}
