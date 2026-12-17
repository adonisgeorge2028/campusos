"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Construction, LockKeyhole, X } from "lucide-react";
import { useCampus } from "@/hooks/use-campus-store";
import { useAuth } from "@/components/providers/auth-provider";
import { useAppConfig } from "@/components/providers/app-config-provider";
import {
  FEATURE_DEFINITIONS,
  featureEnabled,
  featureForPath,
  tabForPath,
  type FeatureDefinition,
  type MaintenanceTabDefinition,
} from "@/lib/app-config";
import { accentRgbForTheme, cn } from "@/lib/utils";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { LogoMark } from "@/components/layout/logo-mark";
import { FirstRunSetup } from "@/components/onboarding/first-run";

function WorkspaceSkeleton() {
  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center gap-5 px-6">
      <LogoMark size="lg" />
      <div className="text-center">
        <p className="text-[15px] font-semibold tracking-[-0.02em] text-fg">CampusOS</p>
        <p className="mt-1 text-xs text-faint">Preparing your workspace…</p>
      </div>
      <div className="h-0.5 w-36 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-accent" />
      </div>
    </div>
  );
}

function FeatureLocked({
  feature,
  isPro,
}: {
  feature: FeatureDefinition;
  isPro: boolean;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/[0.07] text-accent">
        <LockKeyhole className="h-5 w-5" />
      </span>
      <div>
        <h1 className="text-lg font-semibold tracking-[-0.02em] text-fg">
          {feature.label} is not available on your plan
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[12px] leading-relaxed text-muted">
          {feature.description} The workspace owner controls which features are enabled for
          Free and Pro.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {isPro ? (
          <span className="rounded-lg border border-line/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-muted">
            Ask the workspace owner to enable it
          </span>
        ) : (
          <Link
            href="/pro"
            className="rounded-lg border border-accent/25 bg-accent/10 px-3 py-1.5 text-[11px] font-medium text-accent hover:bg-accent/15"
          >
            See the Pro plan
          </Link>
        )}
        <Link
          href="/app"
          className="rounded-lg border border-line/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-muted transition-colors hover:text-fg"
        >
          Back to overview
        </Link>
      </div>
    </div>
  );
}

function TabMaintenance({ tab }: { tab: MaintenanceTabDefinition }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-warning/25 bg-warning/[0.08] text-warning">
        <Construction className="h-5 w-5" />
      </span>
      <div>
        <p className="mb-2 inline-flex items-center rounded-full border border-warning/20 bg-warning/[0.06] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-warning">
          Under maintenance
        </p>
        <h1 className="text-lg font-semibold tracking-[-0.02em] text-fg">
          {tab.label} is coming soon
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[12px] leading-relaxed text-muted">
          We are finishing this tab and it will be back shortly. Everything else in
          your workspace is still available, and your data is safe.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/app"
          className="rounded-lg border border-accent/25 bg-accent/10 px-3 py-1.5 text-[11px] font-medium text-accent hover:bg-accent/15"
        >
          Back to overview
        </Link>
        <Link
          href="/about"
          className="rounded-lg border border-line/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-muted transition-colors hover:text-fg"
        >
          About &amp; support
        </Link>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data, ready, loadError, actions } = useCampus();
  const auth = useAuth();
  const { config } = useAppConfig();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const isBareRoute =
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/intro" ||
    pathname === "/about" ||
    pathname === "/ambassadors" ||
    pathname === "/offline" ||
    pathname === "/widgets/display" ||
    pathname.startsWith("/widgets/embed/") ||
    pathname.startsWith("/ops/");
  const appearance = data?.settings.appearance;
  const theme = appearance?.theme ?? "dark";
  const accent = appearance?.accent ?? "iris";
  const collapsed = appearance?.sidebarCollapsed ?? false;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.reducedMotion = String(appearance?.reducedMotion ?? false);
    root.style.setProperty("--accent", accentRgbForTheme(accent, theme));
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute(
      "content",
      theme === "light"
        ? "#f6f6f3"
        : theme === "sand"
          ? "#eee7da"
          : theme === "midnight"
            ? "#04060c"
            : "#08090c",
    );
  }, [theme, accent, appearance?.reducedMotion]);

  useEffect(() => {
    setMobileOpen(false);
    setAnnouncementDismissed(false);
  }, [pathname]);

  useEffect(() => {
    if (isBareRoute) return;
    if (auth.ready && auth.mode === "cloud" && !auth.user) {
      router.replace("/login");
    }
  }, [auth.ready, auth.mode, auth.user, isBareRoute, router]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
        return;
      }
      if (event.key === "/" && !isTyping && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (isBareRoute) return <>{children}</>;

  if (config.maintenanceMode) {
    return (
      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/[0.07] text-accent">
          <LockKeyhole className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.02em] text-fg">CampusOS is under maintenance</h1>
          <p className="mx-auto mt-2 max-w-md text-[12px] leading-relaxed text-muted">
            The workspace is temporarily paused while an update is applied. Your data is safe.
          </p>
        </div>
        <Link
          href="/about"
          className="rounded-lg border border-line/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-muted transition-colors hover:text-fg"
        >
          About &amp; support
        </Link>
      </div>
    );
  }

  if (auth.mode === "cloud" && auth.ready && !auth.user) return <WorkspaceSkeleton />;
  if (!ready || !data) return <WorkspaceSkeleton />;

  if (data.settings.onboardingComplete === false) return <FirstRunSetup />;

  const routeFeatureKey = featureForPath(pathname);
  const lockedFeature =
    routeFeatureKey &&
    !featureEnabled(config, data.settings.plan.tier, routeFeatureKey)
      ? FEATURE_DEFINITIONS.find((feature) => feature.key === routeFeatureKey) ?? null
      : null;
  const routeTab = tabForPath(pathname);
  const tabPaused = routeTab ? config.maintenanceTabs[routeTab.key] : false;

  return (
    <div className="relative min-h-dvh">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          "relative z-10 min-h-dvh transition-[padding] duration-200 ease-out",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[268px]",
        )}
      >
        <Topbar
          collapsed={collapsed}
          onToggleCollapsed={() => actions.updateAppearance({ sidebarCollapsed: !collapsed })}
          onOpenMobile={() => setMobileOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {config.announcement && !announcementDismissed ? (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-accent/20 bg-accent/[0.06] px-4 py-3">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <p className="min-w-0 flex-1 text-[11.5px] leading-relaxed text-muted">
                {config.announcement}
              </p>
              <button
                type="button"
                onClick={() => setAnnouncementDismissed(true)}
                className="rounded p-1 text-faint hover:bg-white/[0.05] hover:text-fg"
                aria-label="Dismiss announcement"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
          {loadError && !errorDismissed ? (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/[0.06] px-4 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-fg">Using a fresh workspace</p>
                <p className="mt-0.5 text-[11px] text-muted">{loadError}</p>
              </div>
              <button
                type="button"
                onClick={() => setErrorDismissed(true)}
                className="rounded p-1 text-faint hover:bg-white/[0.05] hover:text-fg"
                aria-label="Dismiss warning"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          <div key={pathname} className="animate-fade-up">
            {tabPaused && routeTab ? (
              <TabMaintenance tab={routeTab} />
            ) : lockedFeature ? (
              <FeatureLocked
                feature={lockedFeature}
                isPro={data.settings.plan.tier === "pro"}
              />
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
