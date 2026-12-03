"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  BellRing,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  LayoutGrid,
  Monitor,
  Plus,
  Smartphone,
  Sparkles,
  Tablet,
  Target,
  Zap,
} from "lucide-react";
import type { AppData, AppNotification, CalendarEvent, Task } from "@/types";
import { useCampusData, useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { NotificationAccess } from "@/components/notifications/notification-access";
import {
  PRIORITY_META,
  PRIORITY_ORDER,
  addDays,
  cn,
  formatDate,
  formatTime,
  getWeekDays,
  parseISODate,
  pluralize,
  relativeDue,
  timeAgo,
  todayISO,
} from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type WidgetSkin = "aurora" | "frost" | "tint" | "noir";
export type WidgetKey = "today" | "focus" | "week" | "alerts";
type PreviewDevice = "desktop" | "tablet" | "phone";

const SKINS: Array<{ key: WidgetSkin; label: string; hint: string; swatch: string }> = [
  {
    key: "aurora",
    label: "Aurora",
    hint: "Accent glow",
    swatch: "linear-gradient(135deg, rgb(var(--accent) / 0.9), rgb(var(--info) / 0.55))",
  },
  {
    key: "frost",
    label: "Frost",
    hint: "Clean glass",
    swatch: "linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.32))",
  },
  {
    key: "tint",
    label: "Tint",
    hint: "Soft colour",
    swatch: "linear-gradient(135deg, rgb(var(--accent) / 0.55), rgb(var(--success) / 0.32))",
  },
  {
    key: "noir",
    label: "Noir",
    hint: "Deep dark",
    swatch: "linear-gradient(135deg, #2a2f40, #0a0c12)",
  },
];

const SKIN_KEY = "campusos:widget-skin";

export function isWidgetSkin(value: unknown): value is WidgetSkin {
  return value === "aurora" || value === "frost" || value === "tint" || value === "noir";
}

export function initialSkin(): WidgetSkin {
  try {
    const stored = window.localStorage.getItem(SKIN_KEY);
    if (stored === "aurora" || stored === "frost" || stored === "tint" || stored === "noir") {
      return stored;
    }
  } catch {
    // Storage may be blocked; Aurora is the safe default.
  }
  return "aurora";
}

function WidgetShell({
  skin,
  label,
  icon,
  action,
  className,
  children,
}: {
  skin: WidgetSkin;
  label: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section data-skin={skin} className={cn("widget-glass flex flex-col p-5 sm:p-6", className)}>
      <div
        className="widget-orb -right-8 -top-10 h-36 w-36"
        style={{ background: "rgb(var(--accent) / 0.55)" }}
        aria-hidden="true"
      />
      <div
        className="widget-orb -bottom-14 left-10 h-32 w-32"
        style={{ background: "rgb(var(--info) / 0.34)" }}
        aria-hidden="true"
      />
      <header className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-line/10 bg-white/[0.06] text-accent">
            {icon}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-faint">
            {label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {action}
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-faint sm:inline">
            CampusOS
          </span>
        </div>
      </header>
      {children}
    </section>
  );
}

function WidgetLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] text-faint transition-colors hover:bg-white/[0.06] hover:text-fg",
        className,
      )}
    >
      {children}
      <ChevronRight className="h-3 w-3" />
    </Link>
  );
}

function todayStats(data: AppData) {
  const today = todayISO();
  const active = data.tasks.filter((task) => !task.archived);
  const dueNow = active.filter(
    (task) => task.dueDate !== null && task.dueDate <= today,
  );
  const doneToday = dueNow.filter((task) => task.status === "completed").length;
  const openToday = dueNow
    .filter((task) => task.status !== "completed")
    .sort((a, b) => {
      const aOverdue = (a.dueDate ?? "") < today ? 0 : 1;
      const bOverdue = (b.dueDate ?? "") < today ? 0 : 1;
      if (aOverdue !== bOverdue) return aOverdue - bOverdue;
      return (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
    });
  const progress = dueNow.length ? Math.round((doneToday / dueNow.length) * 100) : 0;
  return { today, dueNow, doneToday, openToday, progress };
}

function TodayWidget({
  data,
  skin,
  className,
  compact = false,
}: {
  data: AppData;
  skin: WidgetSkin;
  className?: string;
  compact?: boolean;
}) {
  const { actions } = useCampus();
  const toast = useToast();
  const stats = todayStats(data);
  const events = data.events
    .filter((event) => event.date === stats.today)
    .sort((a, b) => (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99"));
  const nextEvent = events[0];
  const tasks = stats.openToday.slice(0, compact ? 3 : 4);

  const complete = (task: Task) => {
    actions.toggleTask(task.id);
    toast.success("Task completed", task.title);
  };

  return (
    <WidgetShell
      skin={skin}
      label="Today"
      icon={<Sparkles className="h-3.5 w-3.5" />}
      action={<WidgetLink href="/tasks">Open tasks</WidgetLink>}
      className={cn("min-h-[360px]", className)}
    >
      <div className={cn("relative flex items-end justify-between gap-4", compact ? "mt-4" : "mt-5")}>
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
            {new Date(`${stats.today}T12:00:00`).toLocaleDateString("en-US", {
              weekday: "long",
            })}
          </p>
          <p className="mt-1 text-[38px] font-semibold leading-none tracking-[-0.055em] text-fg sm:text-[46px]">
            {parseISODate(stats.today).getDate()}
          </p>
          <p className="mt-1 whitespace-nowrap text-[12px] font-medium text-muted">
            {new Date(`${stats.today}T12:00:00`).toLocaleDateString("en-US", {
              month: compact ? "short" : "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Badge variant={stats.openToday.length ? "accent" : "success"}>
            {stats.openToday.length
              ? `${stats.openToday.length} open`
              : "All clear"}
          </Badge>
          {nextEvent ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-line/10 bg-white/[0.04] px-2 py-1 text-[10px] text-muted">
              <Clock className="h-3 w-3 text-accent" />
              {nextEvent.title}
              {nextEvent.startTime ? ` · ${formatTime(nextEvent.startTime)}` : ""}
            </span>
          ) : null}
        </div>
      </div>

      <div className={cn("relative min-h-0 flex-1", compact ? "mt-3" : "mt-5")}>
        {tasks.length === 0 ? (
          <div className="flex h-full min-h-[120px] flex-col items-center justify-center rounded-2xl border border-dashed border-line/15 px-4 text-center">
            <CheckCircle2 className="h-6 w-6 text-success" />
            <p className="mt-2 text-xs font-medium text-fg">Nothing due today</p>
            <p className="mt-0.5 text-[10.5px] text-faint">Your day is clear. Protect it.</p>
          </div>
        ) : (
          <ul className={compact ? "space-y-1" : "space-y-1.5"}>
            {tasks.map((task) => {
              const subject = data.subjects.find((item) => item.id === task.subjectId);
              const overdue = task.dueDate !== null && task.dueDate < stats.today;
              return (
                <li key={task.id}>
                  <div className={cn("group flex items-center gap-2.5 rounded-xl border border-transparent px-2 transition-colors hover:border-line/10 hover:bg-white/[0.045]", compact ? "py-1.5" : "py-2")}>
                    <button
                      type="button"
                      onClick={() => complete(task)}
                      aria-label={`Complete ${task.title}`}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line/25 text-transparent transition-colors hover:border-success/60 hover:bg-success/10 hover:text-success"
                    >
                      <Check className="h-3 w-3" strokeWidth={2.6} />
                    </button>
                    <Link href={`/tasks?task=${task.id}`} className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-fg">
                        {task.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-faint">
                        {subject ? (
                          <>
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: subject.color }}
                            />
                            {subject.code || subject.name}
                            <span className="text-faint/50">·</span>
                          </>
                        ) : null}
                        <span className={overdue ? "text-danger" : undefined}>
                          {overdue ? relativeDue(task.dueDate) : task.priority}
                        </span>
                      </p>
                    </Link>
                    <span
                      className={cn("h-1.5 w-1.5 shrink-0 rounded-full", PRIORITY_META[task.priority].dot)}
                      title={`${PRIORITY_META[task.priority].label} priority`}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <footer className={cn("relative flex items-center justify-between gap-3 border-t border-line/[0.08] pt-3", compact ? "mt-3" : "mt-4")}>
        <div className="min-w-0 text-[10px] text-faint">
          <span className="font-mono text-fg">{stats.doneToday}</span> of{" "}
          {stats.dueNow.length} {pluralize(stats.dueNow.length, "task")} done
        </div>
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-line/10">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: `${stats.progress}%` }}
            />
          </div>
          <span className="font-mono text-[10px] text-faint">{stats.progress}%</span>
        </div>
      </footer>
    </WidgetShell>
  );
}

function FocusWidget({
  data,
  skin,
  className,
}: {
  data: AppData;
  skin: WidgetSkin;
  className?: string;
}) {
  const { actions } = useCampus();
  const toast = useToast();
  const stats = todayStats(data);
  const focusTask = [...data.tasks]
    .filter((task) => !task.archived && task.status !== "completed")
    .sort((a, b) => {
      const priority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      if (priority !== 0) return priority;
      return (a.dueDate ?? "9999-99-99").localeCompare(b.dueDate ?? "9999-99-99");
    })[0];
  const subject = focusTask
    ? data.subjects.find((item) => item.id === focusTask.subjectId)
    : null;
  const progress = stats.progress;
  const overdue = data.tasks.filter(
    (task) =>
      !task.archived &&
      task.status !== "completed" &&
      task.dueDate !== null &&
      task.dueDate < stats.today,
  ).length;
  const weekEnd = addDays(stats.today, 6);
  const weekEvents = data.events.filter(
    (event) => event.date >= stats.today && event.date <= weekEnd,
  ).length;
  const activeProjects = data.projects.filter((project) => project.status === "active").length;

  const complete = () => {
    if (!focusTask) return;
    actions.toggleTask(focusTask.id);
    toast.success("Task completed", focusTask.title);
  };

  return (
    <WidgetShell
      skin={skin}
      label="Focus"
      icon={<Target className="h-3.5 w-3.5" />}
      action={<WidgetLink href="/tasks">All tasks</WidgetLink>}
      className={cn("min-h-[300px]", className)}
    >
      <div className="relative mt-4 flex flex-1 flex-col">
        <div className="flex items-start gap-4">
          <div className="relative h-[92px] w-[92px] shrink-0">
            <div
              className="widget-ring absolute inset-0 rounded-full"
              style={{ "--widget-progress": progress } as React.CSSProperties}
              aria-hidden="true"
            />
            <div className="absolute inset-[7px] flex flex-col items-center justify-center rounded-full bg-surface/80 backdrop-blur-sm">
              <span className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-fg">
                {progress}%
              </span>
              <span className="mt-0.5 text-[8px] uppercase tracking-[0.1em] text-faint">
                today
              </span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-faint">
              <Flame className="h-3 w-3 text-warning" />
              Next up
            </p>
            {focusTask ? (
              <>
                <Link
                  href={`/tasks?task=${focusTask.id}`}
                  className="mt-1 block text-[15px] font-semibold leading-snug tracking-[-0.02em] text-fg transition-colors hover:text-accent"
                >
                  {focusTask.title}
                </Link>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={
                      focusTask.priority === "urgent"
                        ? "danger"
                        : focusTask.priority === "high"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {PRIORITY_META[focusTask.priority].label}
                  </Badge>
                  <span
                    className={cn(
                      "text-[10px]",
                      focusTask.dueDate && focusTask.dueDate < stats.today
                        ? "text-danger"
                        : "text-faint",
                    )}
                  >
                    {relativeDue(focusTask.dueDate)}
                  </span>
                </div>
              </>
            ) : (
              <p className="mt-1 text-[13px] font-medium text-fg">You are all caught up</p>
            )}
          </div>
        </div>

        {focusTask ? (
          <div className="mt-4 rounded-2xl border border-line/[0.08] bg-white/[0.03] p-3">
            <p className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-faint">
              Work on this next
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              {subject ? `${subject.code || subject.name} · ` : ""}
              {focusTask.estimatedMinutes
                ? `${focusTask.estimatedMinutes} min block`
                : "Break it into one small step and start."}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={complete}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-[11px] font-medium text-[#0a0a0c] transition-all hover:brightness-110"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                Mark done
              </button>
              <Link
                href={`/tasks?task=${focusTask.id}`}
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium text-muted transition-colors hover:bg-white/[0.06] hover:text-fg"
              >
                Open
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        ) : (
          <Link
            href="/tasks?new=1"
            className="mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-accent/25 bg-accent/10 px-3 text-[11px] font-medium text-accent transition-colors hover:bg-accent/15"
          >
            <Plus className="h-3.5 w-3.5" />
            Add the next task
          </Link>
        )}

        <div className="mt-auto grid grid-cols-3 gap-2 border-t border-line/[0.08] pt-3">
          {[
            { label: "Overdue", value: overdue, tone: overdue ? "text-danger" : "text-fg" },
            { label: "Events", value: weekEvents, tone: "text-fg" },
            { label: "Projects", value: activeProjects, tone: "text-fg" },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-line/[0.07] bg-white/[0.025] px-2 py-1.5">
              <p className={cn("font-mono text-[13px] leading-none", item.tone)}>{item.value}</p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.08em] text-faint">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </WidgetShell>
  );
}

type WeekItem = {
  id: string;
  date: string;
  title: string;
  meta: string;
  kind: "event" | "task";
  tone: "accent" | "warning" | "danger" | "neutral";
};

function WeekWidget({
  data,
  skin,
  className,
  compact = false,
}: {
  data: AppData;
  skin: WidgetSkin;
  className?: string;
  compact?: boolean;
}) {
  const today = todayISO();
  const week = getWeekDays(new Date());
  const start = week[0];
  const end = week[6];
  const startISO = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`;
  const endISO = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;

  const events = data.events.filter(
    (event) => event.date >= startISO && event.date <= endISO,
  );
  const tasks = data.tasks.filter(
    (task) =>
      !task.archived &&
      task.status !== "completed" &&
      task.dueDate !== null &&
      task.dueDate >= startISO &&
      task.dueDate <= endISO,
  );

  const countFor = (day: Date) => {
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    return {
      events: events.filter((event) => event.date === iso).length,
      tasks: tasks.filter((task) => task.dueDate === iso).length,
    };
  };

  const nextExam = data.events
    .filter((event) => event.type === "exam" && event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const items: WeekItem[] = [
    ...events.map((event: CalendarEvent) => ({
      id: `event-${event.id}`,
      date: event.date,
      title: event.title,
      meta: event.startTime ? formatTime(event.startTime) : "All day",
      kind: "event" as const,
      tone:
        event.type === "exam"
          ? ("danger" as const)
          : event.type === "deadline"
            ? ("warning" as const)
            : ("accent" as const),
    })),
    ...tasks.map((task: Task) => ({
      id: `task-${task.id}`,
      date: task.dueDate ?? today,
      title: task.title,
      meta: "Task due",
      kind: "task" as const,
      tone:
        task.priority === "urgent"
          ? ("danger" as const)
          : task.priority === "high"
            ? ("warning" as const)
            : ("neutral" as const),
    })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
    .slice(0, compact ? 2 : 3);

  return (
    <WidgetShell
      skin={skin}
      label="This week"
      icon={<CalendarDays className="h-3.5 w-3.5" />}
      action={<WidgetLink href="/calendar">Calendar</WidgetLink>}
      className={cn("min-h-[300px]", className)}
    >
      <div className={cn("relative grid grid-cols-7 gap-1.5", compact ? "mt-4" : "mt-5")}>
        {week.map((day) => {
          const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
          const active = iso === today;
          const counts = countFor(day);
          const total = counts.events + counts.tasks;
          return (
            <Link
              key={iso}
              href="/calendar"
              className={cn(
                "group flex flex-col items-center rounded-xl border px-1 py-2 transition-colors",
                active
                  ? "border-accent/35 bg-accent/15"
                  : "border-transparent hover:border-line/12 hover:bg-white/[0.045]",
              )}
            >
              <span
                className={cn(
                  "text-[9px] font-medium uppercase tracking-[0.08em]",
                  active ? "text-accent" : "text-faint",
                )}
              >
                {day.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2)}
              </span>
              <span
                className={cn(
                  "mt-0.5 font-mono text-[13px]",
                  active ? "text-fg" : "text-muted",
                )}
              >
                {day.getDate()}
              </span>
              <span className="mt-1 flex h-1.5 items-center gap-0.5">
                {counts.tasks > 0 ? <span className="h-1 w-1 rounded-full bg-accent" /> : null}
                {counts.events > 0 ? <span className="h-1 w-1 rounded-full bg-info" /> : null}
                {total === 0 ? <span className="h-1 w-1 rounded-full bg-line/20" /> : null}
              </span>
            </Link>
          );
        })}
      </div>

      <div className={cn("relative flex-1 space-y-1.5", compact ? "mt-3" : "mt-4")}>
        {items.length === 0 ? (
          <div className="flex h-full min-h-[92px] flex-col items-center justify-center rounded-2xl border border-dashed border-line/15 text-center">
            <CheckCircle2 className="h-5 w-5 text-success" />
            <p className="mt-1.5 text-[11px] text-muted">No deadlines this week</p>
          </div>
        ) : (
          items.map((item) => (
            <Link
              key={item.id}
              href={item.kind === "event" ? "/calendar" : "/tasks"}
              className="flex items-center gap-3 rounded-xl border border-transparent px-2 py-2 transition-colors hover:border-line/10 hover:bg-white/[0.045]"
            >
              <span
                className={cn(
                  "h-7 w-1 shrink-0 rounded-full",
                  item.tone === "danger"
                    ? "bg-danger"
                    : item.tone === "warning"
                      ? "bg-warning"
                      : item.tone === "accent"
                        ? "bg-accent"
                        : "bg-line/25",
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-medium text-fg">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-[9.5px] text-faint">
                  {formatDate(item.date, { weekday: "short" })} · {item.meta}
                </span>
              </span>
              <ChevronRight className="h-3 w-3 shrink-0 text-faint" />
            </Link>
          ))
        )}
      </div>

      {nextExam ? (
        <div className="relative mt-3 flex items-center gap-2.5 rounded-xl border border-danger/20 bg-danger/[0.055] px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
            <Flame className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10.5px] font-medium text-fg">{nextExam.title}</p>
            <p className="text-[9px] text-faint">Next exam · {relativeDue(nextExam.date)}</p>
          </div>
          <Link href="/calendar" className="text-[9.5px] text-danger hover:underline">
            View
          </Link>
        </div>
      ) : null}

      <footer className="relative mt-3 flex items-center justify-between border-t border-line/[0.08] pt-3 text-[10px] text-faint">
        <span>
          {tasks.length} {pluralize(tasks.length, "task")} · {events.length}{" "}
          {pluralize(events.length, "event")}
        </span>
        <Link href="/calendar" className="transition-colors hover:text-fg">
          Full week →
        </Link>
      </footer>
    </WidgetShell>
  );
}

function NotificationRow({
  notification,
  onOpen,
}: {
  notification: AppNotification;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-2.5 rounded-xl border border-transparent px-2 py-2 text-left transition-colors hover:border-line/10 hover:bg-white/[0.045]"
    >
      <span
        className={cn(
          "mt-1 h-1.5 w-1.5 shrink-0 rounded-full",
          notification.read ? "bg-line/25" : "bg-accent",
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11.5px] font-medium text-fg">
          {notification.title}
        </span>
        <span className="mt-0.5 block truncate text-[9.5px] text-faint">
          {notification.body || timeAgo(notification.createdAt)}
        </span>
      </span>
    </button>
  );
}

function NotificationsWidget({
  data,
  skin,
  className,
  compact = false,
}: {
  data: AppData;
  skin: WidgetSkin;
  className?: string;
  compact?: boolean;
}) {
  const { actions } = useCampus();
  const router = useRouter();
  const unread = data.notifications.filter((notification) => !notification.read).length;
  const recent = data.notifications.slice(0, 2);

  return (
    <WidgetShell
      skin={skin}
      label="Alerts"
      icon={<BellRing className="h-3.5 w-3.5" />}
      action={
        unread > 0 ? (
          <button
            type="button"
            onClick={() => actions.markAllNotificationsRead()}
            className="rounded-md px-1.5 py-1 text-[10px] text-faint transition-colors hover:bg-white/[0.06] hover:text-fg"
          >
            Mark read
          </button>
        ) : null
      }
      className={cn("min-h-[300px]", className)}
    >
      <div className="relative mt-4 flex items-center gap-3">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
          <Bell className="h-6 w-6" />
          {unread > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-accent px-1 font-mono text-[9px] font-bold text-[#0a0a0c]">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </div>
        <div className="min-w-0">
          <p className="text-[19px] font-semibold leading-none tracking-[-0.035em] text-fg">
            {unread > 0 ? `${unread} unread` : "All caught up"}
          </p>
          <p className="mt-1 text-[10.5px] text-faint">
            {data.notifications.length
              ? `Latest ${timeAgo(data.notifications[0].createdAt)}`
              : "Alerts appear here as they happen"}
          </p>
        </div>
      </div>

      <div className="relative mt-4 flex-1 space-y-0.5">
        {recent.length === 0 ? (
          <div className="flex min-h-[54px] items-center rounded-xl border border-dashed border-line/15 px-3 text-[10.5px] text-faint">
            No notifications yet. Turn on alerts to stay ahead.
          </div>
        ) : (
          recent.map((notification) => (
            <NotificationRow
              key={notification.id}
              notification={notification}
              onOpen={() => {
                actions.markNotificationRead(notification.id);
                if (notification.href) router.push(notification.href);
              }}
            />
          ))
        )}
      </div>

      {compact ? null : (
        <div className="relative mt-4 border-t border-line/[0.08] pt-3">
          <NotificationAccess compact />
        </div>
      )}
    </WidgetShell>
  );
}

function DeviceButton({
  active,
  label,
  icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors",
        active
          ? "border-accent/25 bg-accent/10 text-accent"
          : "border-line/10 bg-white/[0.025] text-faint hover:text-fg",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

export function WidgetsView({ display = false }: { display?: boolean }) {
  const data = useCampusData();
  const [skin, setSkin] = useState<WidgetSkin>("aurora");
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const effectiveDevice = display ? "desktop" : device;

  useEffect(() => {
    setSkin(initialSkin());
  }, []);

  useEffect(() => {
    if (display) document.title = "CampusOS widgets";
  }, [display]);

  const chooseSkin = (next: WidgetSkin) => {
    setSkin(next);
    try {
      window.localStorage.setItem(SKIN_KEY, next);
    } catch {
      // The visual choice still applies for this session.
    }
  };

  const gridClass =
    effectiveDevice === "desktop"
      ? "grid-cols-1 min-[760px]:grid-cols-12"
      : effectiveDevice === "tablet"
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1";

  const stageClass =
    effectiveDevice === "desktop"
      ? "max-w-none"
      : effectiveDevice === "tablet"
        ? "max-w-[840px]"
        : "max-w-[430px]";

  const span = (desktop: string, tablet?: string) =>
    effectiveDevice === "desktop" ? desktop : effectiveDevice === "tablet" ? (tablet ?? "") : "";

  const summary = useMemo(() => {
    const stats = todayStats(data);
    const week = getWeekDays(new Date());
    const endISO = addDays(
      `${week[6].getFullYear()}-${String(week[6].getMonth() + 1).padStart(2, "0")}-${String(week[6].getDate()).padStart(2, "0")}`,
      0,
    );
    const weekTasks = data.tasks.filter(
      (task) =>
        !task.archived &&
        task.status !== "completed" &&
        task.dueDate !== null &&
        task.dueDate >= stats.today &&
        task.dueDate <= endISO,
    ).length;
    const weekEvents = data.events.filter(
      (event) => event.date >= stats.today && event.date <= endISO,
    ).length;
    return { open: stats.openToday.length, weekTasks, weekEvents };
  }, [data]);

  const widgetGrid = (
    <div
      className={cn(
        "grid gap-4",
        display ? "w-full" : "mx-auto transition-[max-width] duration-300 ease-out",
        gridClass,
        stageClass,
      )}
    >
      <TodayWidget
        data={data}
        skin={skin}
        className={span("min-[760px]:col-span-7")}
      />
      <FocusWidget
        data={data}
        skin={skin}
        className={span("min-[760px]:col-span-5")}
      />
      <WeekWidget
        data={data}
        skin={skin}
        className={span("min-[760px]:col-span-8", "sm:col-span-2")}
      />
      <NotificationsWidget
        data={data}
        skin={skin}
        className={span("min-[760px]:col-span-4")}
      />
    </div>
  );

  if (display) {
    return (
      <div className="min-h-dvh bg-canvas px-3 py-3 sm:px-5 sm:py-4">
        <div className="mx-auto max-w-[1440px] space-y-3">
          <header className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
                <LayoutGrid className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-[12px] font-semibold tracking-[-0.01em] text-fg">
                  CampusOS widgets
                </p>
                <p className="text-[9.5px] text-faint">
                  Keep this window on a second Space for a live board.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex gap-1" aria-label="Glass finish">
                {SKINS.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => chooseSkin(option.key)}
                    aria-pressed={skin === option.key}
                    aria-label={`${option.label} finish`}
                    title={option.hint}
                    className={cn(
                      "h-5 w-5 rounded-md border transition-all",
                      skin === option.key
                        ? "border-accent/60 ring-1 ring-accent/30"
                        : "border-line/20 opacity-70 hover:opacity-100",
                    )}
                    style={{ background: option.swatch }}
                  />
                ))}
              </div>
              <Link
                href="/widgets"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-line/10 px-2 text-[10px] text-faint transition-colors hover:text-fg"
              >
                <ArrowUpRight className="h-3 w-3" />
                Full page
              </Link>
            </div>
          </header>
          {widgetGrid}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint">
            <LayoutGrid className="h-3.5 w-3.5" />
            Workspace / Glass widgets
          </p>
          <h1 className="mt-2 text-[27px] font-semibold leading-tight tracking-[-0.035em] text-fg sm:text-[32px]">
            Your day, at a glance<span className="text-accent">.</span>
          </h1>
          <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-muted">
            Four live panels built from your tasks, calendar, and alerts. Choose a glass
            finish, preview phone and tablet widths, and turn on notifications for this
            device.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[10.5px] text-faint">
            <span className="rounded-md border border-line/10 bg-white/[0.03] px-2 py-1">
              {summary.open} open today
            </span>
            <span className="rounded-md border border-line/10 bg-white/[0.03] px-2 py-1">
              {summary.weekTasks} {pluralize(summary.weekTasks, "task")} this week
            </span>
            <span className="rounded-md border border-line/10 bg-white/[0.03] px-2 py-1">
              {summary.weekEvents} {pluralize(summary.weekEvents, "event")}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="shrink-0">
            <p className="mb-1.5 text-[9.5px] font-medium uppercase tracking-[0.12em] text-faint">
              Glass finish
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SKINS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => chooseSkin(option.key)}
                  aria-pressed={skin === option.key}
                  title={option.hint}
                  className={cn(
                    "group inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                    skin === option.key
                      ? "border-accent/30 bg-accent/10 text-fg"
                      : "border-line/10 bg-white/[0.025] text-faint hover:text-fg",
                  )}
                >
                  <span
                    className="h-4 w-4 rounded-md border border-line/20 shadow-inner"
                    style={{ background: option.swatch }}
                  />
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="shrink-0">
            <p className="mb-1.5 text-[9.5px] font-medium uppercase tracking-[0.12em] text-faint">
              Preview size
            </p>
            <div className="flex gap-1.5">
              <DeviceButton
                active={device === "desktop"}
                label="Mac"
                icon={<Monitor className="h-3.5 w-3.5" />}
                onClick={() => setDevice("desktop")}
              />
              <DeviceButton
                active={device === "tablet"}
                label="Tablet"
                icon={<Tablet className="h-3.5 w-3.5" />}
                onClick={() => setDevice("tablet")}
              />
              <DeviceButton
                active={device === "phone"}
                label="Phone"
                icon={<Smartphone className="h-3.5 w-3.5" />}
                onClick={() => setDevice("phone")}
              />
            </div>
          </div>
          <div className="self-start sm:self-end">
            <Link
              href="/widgets/display"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-[30px] items-center gap-1.5 rounded-xl border border-line/10 bg-white/[0.025] px-2.5 text-[11px] font-medium text-faint transition-colors hover:text-fg"
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop view
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </header>

      {widgetGrid}

      <div className="mx-auto grid max-w-4xl gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line/[0.08] bg-surface/60 p-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
            <Zap className="h-4 w-4" />
          </span>
          <p className="mt-2.5 text-[12px] font-medium text-fg">Live, not decorative</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
            Check a task off from a widget and it updates everywhere in CampusOS.
          </p>
        </div>
        <div className="rounded-2xl border border-line/[0.08] bg-surface/60 p-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-info/20 bg-info/10 text-info">
            <Monitor className="h-4 w-4" />
          </span>
          <p className="mt-2.5 text-[12px] font-medium text-fg">Mac, Android, tablet</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
            The layout reflows for desktop, tablet, and phone widths. Use the preview
            switcher above.
          </p>
        </div>
        <div className="rounded-2xl border border-line/[0.08] bg-surface/60 p-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-success/20 bg-success/10 text-success">
            <BellRing className="h-4 w-4" />
          </span>
          <p className="mt-2.5 text-[12px] font-medium text-fg">Real notifications</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
            Allow alerts once, then tap send test. Clicking an alert opens the right page.
          </p>
        </div>
      </div>

      <p className="mx-auto max-w-3xl text-center text-[10px] leading-relaxed text-faint">
        Open{" "}
        <Link
          href="/widgets/display"
          target="_blank"
          rel="noreferrer"
          className="text-muted underline decoration-line/30 underline-offset-2 transition-colors hover:text-fg"
        >
          desktop view
        </Link>{" "}
        in its own window, resize it to a corner, then right-click its Dock icon → Options →
        Assign To → All Desktops. Native macOS or Android home-screen widgets still need a
        separate app; a website cannot add them there.
      </p>
    </div>
  );
}

/**
 * One widget filling a whole viewport. Used by /widgets/embed/[widget] and by
 * the native macOS widget app, which hosts each embed in its own glass window.
 */
export function SingleWidget({
  widget,
  skin,
  data,
}: {
  widget: WidgetKey;
  skin: WidgetSkin;
  data: AppData;
}) {
  const fill = "h-full min-h-0";

  return (
    <div className="h-dvh w-screen overflow-hidden">
      {widget === "today" && (
        <TodayWidget data={data} skin={skin} className={fill} compact />
      )}
      {widget === "focus" && <FocusWidget data={data} skin={skin} className={fill} />}
      {widget === "week" && (
        <WeekWidget data={data} skin={skin} className={fill} compact />
      )}
      {widget === "alerts" && (
        <NotificationsWidget data={data} skin={skin} className={fill} compact />
      )}
    </div>
  );
}
