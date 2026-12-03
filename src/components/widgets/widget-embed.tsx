"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LayoutGrid, Loader2, LogIn } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useCampus } from "@/hooks/use-campus-store";
import {
  initialSkin,
  isWidgetSkin,
  SingleWidget,
  type WidgetKey,
  type WidgetSkin,
} from "@/components/widgets/widgets-view";

function postToNative(message: string) {
  const bridge = (
    window as unknown as {
      webkit?: { messageHandlers?: { campusos?: { postMessage: (value: string) => void } } };
    }
  ).webkit;
  bridge?.messageHandlers?.campusos?.postMessage(message);
}

/**
 * Hosts one glass widget at full viewport for the native macOS app. It keeps
 * the page transparent so the native vibrancy view behind the web view shows
 * through, and it can ask the host app to open a sign-in window.
 */
export function WidgetEmbed({ widget }: { widget: WidgetKey }) {
  const { data, ready } = useCampus();
  const auth = useAuth();
  const [skin, setSkin] = useState<WidgetSkin>("aurora");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    document.documentElement.classList.add("widget-embed");
    try {
      const requested = new URLSearchParams(window.location.search).get("skin");
      setSkin(isWidgetSkin(requested) ? requested : initialSkin());
    } catch {
      setSkin(initialSkin());
    }
    return () => document.documentElement.classList.remove("widget-embed");
  }, []);

  const needsSignIn = auth.ready && auth.mode === "cloud" && !auth.user;

  if (needsSignIn) {
    return (
      <div className="flex h-dvh w-screen items-center justify-center p-6">
        <div className="w-full rounded-[26px] border border-white/10 bg-white/[0.06] p-5 text-center backdrop-blur">
          <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
            <LayoutGrid className="h-4 w-4" />
          </span>
          <p className="mt-3 text-[13px] font-semibold tracking-[-0.01em] text-fg">
            Sign in to CampusOS
          </p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
            Your widgets read the same tasks, calendar, and alerts as the app.
          </p>
          <button
            type="button"
            onClick={() => postToNative("signin")}
            className="mt-4 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-[11px] font-semibold text-[#0a0a0c]"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign in
          </button>
          <Link
            href="/login"
            className="mt-2 inline-flex items-center gap-1 text-[10px] text-faint transition-colors hover:text-fg"
          >
            Open in browser
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    );
  }

  if (!ready || !data) {
    return (
      <div className="flex h-dvh w-screen items-center justify-center">
        <span className="flex items-center gap-2 text-[10.5px] text-faint">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Loading widget…
        </span>
      </div>
    );
  }

  if (!mounted) {
    return <div className="h-dvh w-screen" />;
  }

  return <SingleWidget widget={widget} skin={skin} data={data} />;
}
