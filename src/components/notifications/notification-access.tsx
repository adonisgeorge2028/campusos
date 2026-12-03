"use client";

import { BellOff, BellRing, Loader2, Send, ShieldCheck } from "lucide-react";
import { useNotificationAccess } from "@/hooks/use-notifications";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/**
 * Permission + device connection controls shared by Settings and the
 * Notifications widget. The same component is used in both places so the
 * reported state can never drift between screens.
 */
export function NotificationAccess({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const notifications = useNotificationAccess();
  const enabled = notifications.permission === "granted";
  const blocked = notifications.permission === "denied";
  const supported = notifications.supported;

  const status = !supported
    ? "Unsupported"
    : blocked
      ? "Blocked"
      : enabled
        ? notifications.mode === "push"
          ? "Push on"
          : "On"
        : "Off";

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
            enabled
              ? "border-success/20 bg-success/10 text-success"
              : "border-line/10 bg-white/[0.04] text-faint",
          )}
        >
          {enabled ? (
            <BellRing className="h-4 w-4" />
          ) : (
            <BellOff className="h-4 w-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium text-fg">Notifications on this device</p>
            <Badge variant={enabled ? "success" : blocked ? "danger" : "neutral"}>
              {status}
            </Badge>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            {!supported
              ? "This browser cannot show notifications. Chrome, Edge, and Safari support them."
              : blocked
                ? "Notifications are blocked in your browser site settings. Allow them, then reload this page."
                : enabled
                  ? notifications.mode === "push"
                    ? "Background push is connected. CampusOS can alert you even when this tab is closed."
                    : "Alerts work while CampusOS is open. Sign in to add background push on this device."
                  : "Turn on alerts for deadlines, exam reminders, and automation results."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!enabled ? (
          <Button
            type="button"
            variant="primary"
            size={compact ? "sm" : "md"}
            onClick={notifications.enable}
            disabled={notifications.busy || !supported || blocked}
          >
            {notifications.busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BellRing className="h-3.5 w-3.5" />
            )}
            Enable notifications
          </Button>
        ) : (
          <>
            <Button
              type="button"
              variant="secondary"
              size={compact ? "sm" : "md"}
              onClick={notifications.test}
              disabled={notifications.busy}
            >
              {notifications.busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Send test
            </Button>
            <Button
              type="button"
              variant="ghost"
              size={compact ? "sm" : "md"}
              onClick={notifications.disable}
              disabled={notifications.busy}
            >
              Turn off
            </Button>
          </>
        )}
        {notifications.pushConfigured ? (
          <span className="inline-flex items-center gap-1 text-[10px] text-faint">
            <ShieldCheck className="h-3 w-3 text-success" />
            Private push
          </span>
        ) : null}
      </div>

      {!compact ? (
        <div className="rounded-xl border border-line/[0.08] bg-white/[0.025] px-3 py-2.5">
          <p className="text-[10.5px] leading-relaxed text-faint">
            On Android and tablets, install CampusOS first for reliable background
            alerts. On iPhone and iPad, add CampusOS to the Home Screen, then allow
            notifications. macOS works in Chrome, Edge, and Safari.
          </p>
        </div>
      ) : null}
    </div>
  );
}
