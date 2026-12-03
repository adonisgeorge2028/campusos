"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FolderKanban,
  GraduationCap,
  LayoutGrid,
  Plus,
  Sparkles,
} from "lucide-react";
import { useCampus, useCampusData } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import {
  EVENT_TYPE_META,
  addDays,
  cn,
  formatDate,
  formatTime,
  greeting,
  pluralize,
  projectProgress,
  relativeDue,
  startOfWeek,
  todayISO,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import type { AppData, CalendarEvent, Task } from "@/types";

const PRIORITY_ORDER: Record<Task["priority"], number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function SectionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-faint transition-colors hover:bg-white/[0.04] hover:text-fg"
    >
      {children}
      <ArrowRight className="h-3 w-3" />
    </Link>
  );
}

function QuickAddTask({ today }: { today: string }) {
  const { actions } = useCampus();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    setBusy(true);
    actions.addTask({
      title: clean,
      description: "",
      priority: "medium",
      status: "todo",
      dueDate: today,
      category: "Task",
      subjectId: null,
      projectId: null,
      subtasks: [],
      estimatedMinutes: null,
      notes: "",
    });
    setTitle("");
    setBusy(false);
    toast.success("Task added to today", clean);
  };

  return (
    <form onSubmit={submit} className="px-4 pb-4 pt-3 sm:px-5">
      <div className="flex items-center gap-2 rounded-xl border border-line/[0.09] bg-white/[0.02] px-3 py-2 transition-colors focus-within:border-accent/30 focus-within:bg-accent/[0.03]">
        <Plus className="h-4 w-4 shrink-0 text-faint" />
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Add a task for today…"
          aria-label="Add a task for today"
          className="min-w-0 flex-1 bg-transparent text-[12.5px] text-fg outline-none placeholder:text-faint"
        />
        <button
          type="submit"
          disabled={!title.trim() || busy}
          className="rounded-lg bg-accent px-2.5 py-1 text-[10.5px] font-semibold text-[#0a0a0c] transition-opacity disabled:opacity-35"
        >
          Add
        </button>
      </div>
    </form>
  );
}

function TodayFocusCard({ data, today }: { data: AppData; today: string }) {
  const { actions } = useCampus();
  const toast = useToast();

  const dueToday = data.tasks.filter((task) => !task.archived && task.dueDate === today);
  const doneToday = dueToday.filter((task) => task.status === "completed").length;

  const focusTasks = data.tasks
    .filter(
      (task) =>
        !task.archived &&
        task.status !== "completed" &&
        ((task.dueDate !== null && task.dueDate <= today) || task.status === "in_progress"),
    )
    .sort((a, b) => {
      const aOverdue = a.dueDate && a.dueDate < today ? 0 : 1;
      const bOverdue = b.dueDate && b.dueDate < today ? 0 : 1;
      if (aOverdue !== bOverdue) return aOverdue - bOverdue;
      if (a.dueDate !== b.dueDate) return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    })
    .slice(0, 7);

  const complete = (task: Task) => {
    actions.toggleTask(task.id);
    toast.success("Task completed", task.title);
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Today"
        description={formatDate(today, { weekday: "long", month: "long", day: "numeric" })}
        icon={<Clock className="h-4 w-4" />}
        action={<SectionLink href="/tasks">All tasks</SectionLink>}
      />

      <QuickAddTask today={today} />

      {focusTasks.length === 0 ? (
        <div className="px-4 pb-4 sm:px-5">
          <EmptyState
            icon={CheckCircle2}
            title="Your day is clear"
            description="Nothing is due today. Add a task above or take the win and rest."
            compact
            action={
              <Link href="/tasks?new=1">
                <Button size="sm" variant="secondary">
                  <Plus className="h-3.5 w-3.5" />
                  Plan ahead
                </Button>
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="divide-y divide-line/[0.055] border-t border-line/[0.055]">
          {focusTasks.map((task) => {
            const subject = data.subjects.find((item) => item.id === task.subjectId);
            const overdue = task.dueDate !== null && task.dueDate < today;
            const showPriority = task.priority === "urgent" || task.priority === "high";
            return (
              <li key={task.id}>
                <div className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-white/[0.022] sm:px-5">
                  <div className="pt-0.5">
                    <Checkbox
                      checked={false}
                      onChange={() => complete(task)}
                      label={`Complete ${task.title}`}
                    />
                  </div>
                  <Link href={`/tasks?task=${task.id}`} className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="truncate text-[13px] font-medium text-fg transition-colors group-hover:text-accent">
                        {task.title}
                      </p>
                      <span
                        className={cn(
                          "shrink-0 pt-0.5 text-[10.5px] font-medium",
                          overdue ? "text-danger" : "text-faint",
                        )}
                      >
                        {relativeDue(task.dueDate)}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {subject ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-faint">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: subject.color }}
                          />
                          {subject.code || subject.name}
                        </span>
                      ) : (
                        <span className="text-[10px] text-faint">Personal</span>
                      )}
                      {showPriority ? (
                        <Badge variant={task.priority === "urgent" ? "danger" : "warning"}>
                          {task.priority}
                        </Badge>
                      ) : null}
                      {task.status === "in_progress" ? (
                        <span className="text-[10px] text-accent">In progress</span>
                      ) : null}
                      {task.subtasks.length > 0 ? (
                        <span className="text-[10px] text-faint">
                          {task.subtasks.filter((subtask) => subtask.done).length}/
                          {task.subtasks.length} subtasks
                        </span>
                      ) : null}
                    </div>
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex items-center justify-between gap-4 border-t border-line/[0.06] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 text-[10.5px] text-faint">
          <span className="font-mono text-fg">{doneToday}</span>
          <span className="truncate">
            of {dueToday.length} {pluralize(dueToday.length, "task")} due today complete
          </span>
        </div>
        <div className="w-24 shrink-0">
          <Progress
            value={dueToday.length ? (doneToday / dueToday.length) * 100 : 0}
            label="Today's completion"
          />
        </div>
      </div>
    </Card>
  );
}

function WeekStrip({ data, today }: { data: AppData; today: string }) {
  const monday = startOfWeek(new Date(`${today}T12:00:00`));
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="This week"
        description="Tasks and events at a glance"
        icon={<CalendarDays className="h-4 w-4" />}
        action={<SectionLink href="/calendar">Calendar</SectionLink>}
      />
      <div className="grid grid-cols-7 gap-1 px-3 pb-4 pt-3 sm:gap-1.5 sm:px-4">
        {days.map((day) => {
          const date = new Date(`${day}T12:00:00`);
          const taskCount = data.tasks.filter(
            (task) => !task.archived && task.dueDate === day,
          ).length;
          const eventCount = data.events.filter((event) => event.date === day).length;
          const isToday = day === today;
          const isPast = day < today;
          return (
            <Link
              key={day}
              href={`/calendar?date=${day}`}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-center transition-colors",
                isToday
                  ? "border-accent/30 bg-accent/[0.07]"
                  : "border-transparent hover:border-line/[0.08] hover:bg-white/[0.025]",
                isPast && !isToday && "opacity-60",
              )}
            >
              <span
                className={cn(
                  "text-[9.5px] font-medium uppercase tracking-[0.08em]",
                  isToday ? "text-accent" : "text-faint",
                )}
              >
                {date.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2)}
              </span>
              <span
                className={cn(
                  "text-[15px] font-semibold leading-none tracking-[-0.02em]",
                  isToday ? "text-accent" : "text-fg",
                )}
              >
                {date.getDate()}
              </span>
              <span className="flex h-3 items-center gap-1">
                {taskCount > 0 ? (
                  <span className="inline-flex items-center gap-0.5 text-[9px] text-accent">
                    <span className="h-1 w-1 rounded-full bg-accent" />
                    {taskCount}
                  </span>
                ) : null}
                {eventCount > 0 ? (
                  <span className="inline-flex items-center gap-0.5 text-[9px] text-faint">
                    <span className="h-1 w-1 rounded-full bg-muted" />
                    {eventCount}
                  </span>
                ) : null}
              </span>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

function NextUpCard({ data, today }: { data: AppData; today: string }) {
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const toMinutes = (time: string | null) => {
    if (!time) return null;
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const upcoming = data.events
    .filter((event) => event.date >= today)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99");
    })
    .filter((event) => {
      if (event.date !== today) return true;
      const end = toMinutes(event.endTime) ?? toMinutes(event.startTime);
      return end === null || end >= nowMinutes;
    });

  const next: CalendarEvent | undefined = upcoming[0];
  const exam = data.events
    .filter((event) => event.type === "exam" && event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const examDays = exam
    ? Math.max(
        0,
        Math.round(
          (new Date(`${exam.date}T12:00:00`).getTime() -
            new Date(`${today}T12:00:00`).getTime()) /
            86_400_000,
        ),
      )
    : null;

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Next up"
        description="Your closest class or commitment"
        icon={<Sparkles className="h-4 w-4" />}
        action={<SectionLink href="/calendar">Calendar</SectionLink>}
      />
      <div className="space-y-3 px-4 pb-4 pt-3 sm:px-5">
        {next ? (
          <Link
            href={`/calendar?date=${next.date}&event=${next.id}`}
            className="block rounded-xl border border-line/[0.07] bg-white/[0.02] p-3 transition-colors hover:border-accent/25 hover:bg-accent/[0.035]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-faint">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: EVENT_TYPE_META[next.type].color }}
                />
                {EVENT_TYPE_META[next.type].label}
              </span>
              <span className="font-mono text-[10px] text-faint">
                {next.date === today ? "Today" : formatDate(next.date)}
              </span>
            </div>
            <p className="mt-1.5 truncate text-[13px] font-medium text-fg">{next.title}</p>
            <p className="mt-1 truncate text-[10.5px] text-faint">
              {[
                next.startTime ? formatTime(next.startTime) : "All day",
                next.endTime ? formatTime(next.endTime) : null,
                next.location,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </Link>
        ) : (
          <div className="rounded-xl border border-dashed border-line/10 bg-white/[0.012] px-4 py-5 text-center">
            <p className="text-[12px] font-medium text-fg">Nothing scheduled</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-faint">
              Your calendar is clear. Add a class, exam, or study block.
            </p>
            <Link
              href="/calendar?new=1"
              className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-accent hover:opacity-80"
            >
              <CalendarPlus className="h-3 w-3" />
              Add an event
            </Link>
          </div>
        )}

        {exam && examDays !== null ? (
          <Link
            href={`/calendar?date=${exam.date}&event=${exam.id}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-line/[0.07] px-3 py-2.5 transition-colors hover:bg-white/[0.025]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-warning/20 bg-warning/[0.07] text-warning">
                <GraduationCap className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-medium text-fg">{exam.title}</p>
                <p className="text-[10px] text-faint">{formatDate(exam.date)}</p>
              </div>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-warning">
              {examDays === 0 ? "Today" : `${examDays}d`}
            </span>
          </Link>
        ) : null}
      </div>
    </Card>
  );
}

function DueSoonCard({ data, today }: { data: AppData; today: string }) {
  const horizon = addDays(today, 10);

  const items = data.tasks
    .filter(
      (task) =>
        !task.archived &&
        task.status !== "completed" &&
        task.dueDate !== null &&
        task.dueDate > today &&
        task.dueDate <= horizon,
    )
    .map((task) => ({
      id: `task-${task.id}`,
      title: task.title,
      date: task.dueDate as string,
      kind: "Task",
      href: `/tasks?task=${task.id}`,
    }));

  const exams = data.events
    .filter(
      (event) => event.type === "exam" && event.date > today && event.date <= horizon,
    )
    .map((event) => ({
      id: `exam-${event.id}`,
      title: event.title,
      date: event.date,
      kind: "Exam",
      href: `/calendar?date=${event.date}&event=${event.id}`,
    }));

  const deadlines = [...items, ...exams].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Due soon"
        description="The next ten days"
        icon={<CalendarDays className="h-4 w-4" />}
        action={<SectionLink href="/tasks">Tasks</SectionLink>}
      />
      <div className="px-4 pb-4 pt-3 sm:px-5">
        {deadlines.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line/10 bg-white/[0.012] px-4 py-5 text-center text-[11px] leading-relaxed text-faint">
            Nothing due in the next ten days.
          </p>
        ) : (
          <ul className="divide-y divide-line/[0.055]">
            {deadlines.map((item) => {
              const date = new Date(`${item.date}T12:00:00`);
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-3 py-2.5 transition-colors"
                  >
                    <span className="flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-lg border border-line/[0.08] bg-white/[0.02]">
                      <span className="text-[8px] font-medium uppercase tracking-[0.06em] text-faint">
                        {date.toLocaleDateString("en-US", { month: "short" })}
                      </span>
                      <span className="text-[11px] font-semibold leading-none text-fg">
                        {date.getDate()}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-medium text-fg transition-colors group-hover:text-accent">
                        {item.title}
                      </span>
                      <span className="block text-[10px] text-faint">{item.kind}</span>
                    </span>
                    <span className="shrink-0 text-[10px] text-faint">{relativeDue(item.date)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}

function ProjectsMiniCard({ data }: { data: AppData }) {
  const projects = data.projects
    .filter((project) => project.status === "active" || project.status === "planning")
    .slice(0, 3);

  if (projects.length === 0) return null;

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Projects"
        description="Momentum on your current builds"
        icon={<FolderKanban className="h-4 w-4" />}
        action={<SectionLink href="/projects">All projects</SectionLink>}
      />
      <div className="px-4 pb-4 pt-3 sm:px-5">
        <ul className="space-y-3">
          {projects.map((project) => {
            const progress = projectProgress(project, data.tasks);
            return (
              <li key={project.id}>
                <Link href={`/projects?project=${project.id}`} className="group block">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                      <span className="truncate text-[11.5px] font-medium text-fg transition-colors group-hover:text-accent">
                        {project.name}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-faint">{progress}%</span>
                  </div>
                  <Progress value={progress} className="mt-1.5 h-1" label={`${project.name} progress`} />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

export function OverviewDashboard() {
  const data = useCampusData();
  const router = useRouter();
  const today = todayISO();
  const now = new Date();
  const firstName = data.settings.profile.name.trim().split(/\s+/)[0] || "there";

  const activeTasks = data.tasks.filter((task) => !task.archived && task.status !== "completed");
  const dueToday = activeTasks.filter((task) => task.dueDate === today);
  const overdue = activeTasks.filter((task) => task.dueDate && task.dueDate < today);

  const quickAdd = (path: string) => router.push(`${path}?new=1&t=${Date.now()}`);

  const summaryParts = [
    dueToday.length > 0
      ? `${dueToday.length} ${pluralize(dueToday.length, "task")} due today`
      : "Nothing due today",
    overdue.length > 0 ? `${overdue.length} overdue` : null,
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint">
            <span>
              {now.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </span>
            {data.settings.profile.university ? (
              <>
                <span className="text-faint/40">/</span>
                <span className="truncate">{data.settings.profile.university}</span>
              </>
            ) : null}
          </p>
          <h1 className="mt-2 text-[26px] font-semibold leading-tight tracking-[-0.035em] text-fg sm:text-[30px]">
            {greeting(now)}, {firstName}
            <span className="text-accent">.</span>
          </h1>
          <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">
            {summaryParts.join(" · ")}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => quickAdd("/tasks")}>
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            New task
          </Button>
          <Button variant="secondary" onClick={() => quickAdd("/calendar")}>
            <CalendarPlus className="h-4 w-4" />
            Event
          </Button>
          <Link
            href="/widgets"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[12px] font-medium text-faint transition-colors hover:bg-white/[0.045] hover:text-fg"
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="hidden lg:inline">Widgets</span>
          </Link>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <TodayFocusCard data={data} today={today} />
          <WeekStrip data={data} today={today} />
        </div>
        <div className="space-y-4">
          <NextUpCard data={data} today={today} />
          <DueSoonCard data={data} today={today} />
          <ProjectsMiniCard data={data} />
        </div>
      </div>

      <div className="flex flex-col items-start justify-between gap-2 border-t border-line/[0.06] pt-4 text-[10px] text-faint sm:flex-row sm:items-center">
        <p>{formatDate(today, { weekday: "long", month: "long", day: "numeric" })} · Changes save automatically.</p>
        <Link href="/settings" className="transition-colors hover:text-muted">
          Settings &amp; appearance →
        </Link>
      </div>
    </div>
  );
}
