"use client";

import Link from "next/link";
import { LayoutGrid, LogIn } from "lucide-react";
import { useCampus } from "@/hooks/use-campus-store";
import { useAuth } from "@/components/providers/auth-provider";
import { WidgetsView } from "@/components/widgets/widgets-view";

/**
 * A chromeless board for a pinned browser window. The app shell skips its
 * sidebar and topbar for this route, so the four glass widgets can sit in a
 * corner of the desktop or on a second Space without the rest of the app.
 */
export default function WidgetsDisplayPage() {
  const { data, ready } = useCampus();
  const auth = useAuth();

  if (auth.mode === "cloud" && auth.ready && !auth.user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas px-6 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-accent/20 bg-accent/[0.07] text-accent">
          <LayoutGrid className="h-5 w-5" />
        </span>
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-fg">
            Sign in to show your widgets
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-muted">
            This desktop view reads your synced workspace. Sign in, then reopen it.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-[11px] font-semibold text-[#0a0a0c]"
        >
          <LogIn className="h-3.5 w-3.5" />
          Sign in
        </Link>
      </div>
    );
  }

  if (!ready || !data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line/10 bg-white/[0.02] text-faint">
          <LayoutGrid className="h-5 w-5" />
        </span>
        <p className="text-[11px] text-faint">Loading your widgets…</p>
      </div>
    );
  }

  return <WidgetsView display />;
}
