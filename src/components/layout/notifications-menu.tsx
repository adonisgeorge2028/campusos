"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, CheckCheck, Inbox } from "lucide-react";
import { useCampus } from "@/hooks/use-campus-store";
import { cn, timeAgo } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";

export function NotificationsMenu() {
  const { data, actions } = useCampus();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!data) return null;
  const unread = data.notifications.filter((notification) => !notification.read).length;
  const notifications = data.notifications.slice(0, 20);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-white/[0.05] hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <Bell className="h-[17px] w-[17px]" strokeWidth={1.8} />
        {unread > 0 ? (
          <span className="absolute right-[7px] top-[7px] flex h-[7px] min-w-[7px] items-center justify-center rounded-full border border-canvas bg-accent" />
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(370px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line/10 bg-surface-3 shadow-popover animate-scale-in"
        >
          <div className="flex items-center justify-between border-b border-line/[0.07] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-semibold text-fg">Notifications</h2>
              {unread > 0 ? (
                <span className="rounded bg-accent/15 px-1.5 py-px font-mono text-[10px] text-accent">
                  {unread} new
                </span>
              ) : null}
            </div>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => actions.markAllNotificationsRead()}
                className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] text-faint transition-colors hover:bg-white/[0.05] hover:text-fg"
              >
                <CheckCheck className="h-3 w-3" />
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-[380px] overflow-y-auto">
            {notifications.length === 0 ? (
              <EmptyState
                icon={BellOff}
                title="All quiet"
                description="Automation alerts and deadline reminders will appear here."
                compact
                className="m-3 border-0 bg-transparent"
              />
            ) : (
              <div className="p-1.5">
                {notifications.map((notification) => (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => {
                      actions.markNotificationRead(notification.id);
                      if (notification.href) {
                        router.push(notification.href);
                        setOpen(false);
                      }
                    }}
                    className={cn(
                      "flex w-full gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-white/[0.05]",
                      !notification.read && "bg-accent/[0.035]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                        notification.read ? "bg-line/20" : "bg-accent",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-3">
                        <span
                          className={cn(
                            "text-[12px] leading-snug",
                            notification.read ? "text-muted" : "font-medium text-fg",
                          )}
                        >
                          {notification.title}
                        </span>
                        <span className="shrink-0 pt-0.5 font-mono text-[9.5px] text-faint">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-faint">
                        {notification.body}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-line/[0.07] px-4 py-2.5">
            <span className="text-[10px] text-faint">Generated locally by automations</span>
            <button
              type="button"
              onClick={() => actions.clearReadNotifications()}
              className="rounded-md px-1.5 py-1 text-[10.5px] text-faint transition-colors hover:bg-white/[0.05] hover:text-fg disabled:pointer-events-none disabled:opacity-40"
              disabled={!data.notifications.some((notification) => notification.read)}
            >
              Clear read
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
