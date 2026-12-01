"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FolderKanban,
  GraduationCap,
  NotebookPen,
  Plus,
  Sparkles,
} from "lucide-react";
import { useCampusData } from "@/hooks/use-campus-store";
import { addDays, formatDate, greeting, pluralize, todayISO } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  ActiveProjectsCard,
  ExamCountdownCard,
  TodayScheduleCard,
  TodayTasksCard,
} from "@/components/dashboard/today-panels";
import { ProductivityCard } from "@/components/dashboard/productivity-card";
import { DeadlinesCard, PendingAssignmentsCard } from "@/components/dashboard/insight-cards";

export function OverviewDashboard() {
  const data = useCampusData();
  const router = useRouter();
  const today = todayISO();
  const now = new Date();
  const firstName = data.settings.profile.name.trim().split(/\s+/)[0] || "there";

  const activeTasks = data.tasks.filter((task) => !task.archived && task.status !== "completed");
  const dueToday = activeTasks.filter((task) => task.dueDate === today);
  const overdue = activeTasks.filter((task) => task.dueDate && task.dueDate < today);
  const completedWeek = data.tasks.filter((task) => {
    if (!task.completedAt) return false;
    const day = task.completedAt.slice(0, 10);
    return day >= addDays(today, -6) && day <= today;
  });
  const activeProjects = data.projects.filter((project) => project.status === "active");
  const upcomingExams = data.events
    .filter((event) => event.type === "exam" && event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextExam = upcomingExams[0];
  const examDays = nextExam
    ? Math.max(
        0,
        Math.round(
          (new Date(`${nextExam.date}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) /
            86_400_000,
        ),
      )
    : null;
  const pendingAssignments = activeTasks.filter(
    (task) => task.category === "Assignment" || task.category === "Lab",
  ).length;

  const quickAdd = (path: string) => router.push(`${path}?new=1&t=${Date.now()}`);

  const summaryParts = [
    dueToday.length > 0
      ? `${dueToday.length} ${pluralize(dueToday.length, "task")} due today`
      : "Nothing due today",
    overdue.length > 0 ? `${overdue.length} overdue` : null,
    nextExam && examDays !== null
      ? `${nextExam.title} in ${examDays} ${pluralize(examDays, "day")}`
      : null,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint">
            <span>
              {new Date(`${today}T12:00:00`).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </span>
            <span className="text-faint/40">/</span>
            <span>{data.settings.profile.university}</span>
          </p>
          <h1 className="mt-2 text-[27px] font-semibold leading-tight tracking-[-0.035em] text-fg sm:text-[32px]">
            {greeting(now)}, {firstName}
            <span className="text-accent">.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted">
            {summaryParts.join(" · ")}.
          </p>
          {overdue.length > 0 ? (
            <Link
              href="/tasks?filter=overdue"
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-danger/20 bg-danger/[0.055] px-2 py-1 text-[10.5px] font-medium text-danger transition-colors hover:bg-danger/10"
            >
              <AlertCircle className="h-3 w-3" />
              Review {overdue.length} overdue {pluralize(overdue.length, "task")}
            </Link>
          ) : null}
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
          <Button variant="secondary" onClick={() => quickAdd("/notes")}>
            <NotebookPen className="h-4 w-4" />
            Note
          </Button>
          <Link
            href="/assistant"
            className="inline-flex h-9 items-center gap-2 rounded-xl px-2.5 text-[13px] font-medium text-faint transition-colors hover:bg-white/[0.045] hover:text-fg"
          >
            <Sparkles className="h-4 w-4" />
            <span className="hidden 2xl:inline">Assistant</span>
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard
          label="Due today"
          value={String(dueToday.length)}
          detail={
            overdue.length > 0
              ? `${overdue.length} overdue · ${pendingAssignments} assignments pending`
              : `${pendingAssignments} assignments pending`
          }
          icon={Clock}
          href="/tasks?filter=today"
          tone={overdue.length > 0 ? "danger" : "default"}
        />
        <StatCard
          label="Done this week"
          value={String(completedWeek.length)}
          detail={`${activeTasks.length} active tasks remaining`}
          icon={CheckCircle2}
          href="/tasks?tab=completed"
          tone="accent"
        />
        <StatCard
          label="Active projects"
          value={String(activeProjects.length)}
          detail={
            activeProjects.length > 0
              ? `${data.projects.filter((project) => project.status === "planning").length} in planning`
              : "No active builds"
          }
          icon={FolderKanban}
          href="/projects"
        />
        <StatCard
          label="Next exam"
          value={examDays === null ? "—" : `${examDays}d`}
          detail={nextExam ? nextExam.title : "No exams scheduled"}
          icon={GraduationCap}
          href="/calendar"
          tone={examDays !== null && examDays <= 3 ? "warning" : "default"}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <TodayTasksCard data={data} />
          <ProductivityCard data={data} />
        </div>
        <div className="space-y-5">
          <TodayScheduleCard data={data} />
          <ExamCountdownCard data={data} />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <DeadlinesCard data={data} />
        <PendingAssignmentsCard data={data} />
        <ActiveProjectsCard data={data} />
      </div>

      <div className="flex flex-col items-start justify-between gap-2 border-t border-line/[0.06] pt-4 text-[10px] text-faint sm:flex-row sm:items-center">
        <p>
          {formatDate(today, { weekday: "long", month: "long", day: "numeric" })} · All changes saved locally on this
          device.
        </p>
        <Link href="/settings" className="transition-colors hover:text-muted">
          Manage data & appearance →
        </Link>
      </div>
    </div>
  );
}
