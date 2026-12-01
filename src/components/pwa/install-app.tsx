"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Monitor,
  Share,
  Smartphone,
  SquarePlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/providers/toast-provider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Platform = "ios" | "android" | "mac" | "desktop";

const INSTRUCTIONS: Record<Platform, { title: string; steps: string[] }> = {
  ios: {
    title: "iPhone or iPad",
    steps: [
      "Open this site in Safari.",
      "Tap the Share button.",
      "Choose “Add to Home Screen”, then tap Add.",
    ],
  },
  android: {
    title: "Android phone or tablet",
    steps: [
      "Open this site in Chrome.",
      "Tap the three-dot menu.",
      "Choose “Install app” or “Add to Home screen”.",
    ],
  },
  mac: {
    title: "Mac",
    steps: [
      "Chrome or Edge: click the install icon in the address bar.",
      "Safari 17+: choose File → Add to Dock.",
      "The app then launches from your Dock or Applications.",
    ],
  },
  desktop: {
    title: "Windows, Linux, or ChromeOS",
    steps: [
      "Open this site in Chrome or Edge.",
      "Click the install icon in the address bar.",
      "Confirm Install to add it to your apps.",
    ],
  },
};

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const iPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iphone|ipad|ipod/i.test(ua) || iPadOS) return "ios";
  if (/android/i.test(ua)) return "android";
  if (/macintosh|mac os x/i.test(ua)) return "mac";
  return "desktop";
}

export function InstallAppCard() {
  const toast = useToast();
  const [platform, setPlatform] = useState<Platform>("desktop");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    setStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
    );

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setStandalone(true);
      setDeferred(null);
      toast.success("CampusOS installed", "You can now launch it from your home screen or dock.");
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [toast]);

  const install = async () => {
    if (!deferred) return;
    setBusy(true);
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") {
        setStandalone(true);
      } else {
        toast.info("Install cancelled", "You can install later from this page.");
      }
      setDeferred(null);
    } finally {
      setBusy(false);
    }
  };

  const guide = INSTRUCTIONS[platform];
  const icon =
    platform === "ios" || platform === "android" ? (
      <Smartphone className="h-3.5 w-3.5" />
    ) : (
      <Monitor className="h-3.5 w-3.5" />
    );

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-start justify-between gap-3 border-b border-line/[0.07] px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line/[0.08] bg-white/[0.02] text-faint">
            {icon}
          </span>
          <div className="min-w-0">
            <h2 className="text-[13px] font-semibold text-fg">Install CampusOS</h2>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-faint">
              Add CampusOS to your Mac, Android device, phone, or tablet. It opens in
              its own window and keeps working offline.
            </p>
          </div>
        </div>
        {standalone ? (
          <Badge variant="success">
            <CheckCircle2 className="mr-1 h-3 w-3" />
            Installed
          </Badge>
        ) : (
          <Badge variant="outline">{guide.title}</Badge>
        )}
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        {standalone ? (
          <p className="rounded-lg border border-success/20 bg-success/[0.05] px-3 py-2.5 text-[11px] leading-relaxed text-muted">
            This session is already running as an installed app. Updates arrive
            automatically the next time you open it online.
          </p>
        ) : (
          <>
            {deferred ? (
              <Button variant="primary" onClick={() => void install()} loading={busy}>
                <Download className="h-4 w-4" />
                Install app
              </Button>
            ) : null}
            <div className="rounded-lg border border-line/[0.07] bg-white/[0.015] px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
                {platform === "mac" || platform === "desktop" ? (
                  <Monitor className="h-3.5 w-3.5 text-faint" />
                ) : (
                  <Share className="h-3.5 w-3.5 text-faint" />
                )}
                {guide.title}
              </p>
              <ol className="mt-1.5 space-y-1 pl-4 text-[10px] leading-relaxed text-faint">
                {guide.steps.map((step) => (
                  <li key={step} className="list-disc">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
            {!deferred ? (
              <p className="flex items-start gap-1.5 text-[9.5px] leading-relaxed text-faint">
                <SquarePlus className="mt-0.5 h-3 w-3 shrink-0" />
                The in-app install button appears in Chrome and Edge once the site is
                served over HTTPS. Safari and Firefox use the steps above.
              </p>
            ) : null}
          </>
        )}
      </div>
    </Card>
  );
}
