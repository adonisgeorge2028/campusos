"use client";

import Link from "next/link";
import { LogoMark } from "@/components/layout/logo-mark";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <LogoMark size="lg" />
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line/[0.1] bg-white/[0.03] text-muted">
        <WifiOff className="h-5 w-5" />
      </span>
      <div>
        <h1 className="text-lg font-semibold tracking-[-0.02em] text-fg">
          You are offline
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-[12px] leading-relaxed text-muted">
          CampusOS opened from its offline shell. Reconnect to load your workspace
          and sync changes. Anything you saved locally stays on this device.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg border border-accent/25 bg-accent/10 px-3 py-1.5 text-[11px] font-medium text-accent hover:bg-accent/15"
        >
          Try again
        </button>
        <Link
          href="/app"
          className="rounded-lg border border-line/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-muted transition-colors hover:text-fg"
        >
          Go to workspace
        </Link>
      </div>
    </div>
  );
}
