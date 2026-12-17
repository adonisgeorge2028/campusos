import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { AppShell } from "@/components/layout/app-shell";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "CampusOS — Your college operating system",
    template: "%s · CampusOS",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "college planner",
    "student planner app",
    "assignment tracker",
    "syllabus tracker",
    "semester organizer",
    "college productivity app",
    "student dashboard",
    "Notion alternative for students",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  appleWebApp: {
    capable: true,
    title: "CampusOS",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#08090c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
