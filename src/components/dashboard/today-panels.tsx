"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Plus } from "lucide-react";
import type { AppData, CalendarEvent, Task } from "@/types";
import {
  EVENT_TYPE_META,
  cn,
  formatDate,
  formatTime,
  isToday,
  relativeDue,
  subjectProgress,
} from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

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

export function TodayTasksCard({ data }: { data: AppData }) {
  const { actions } = useCampus();
  const toast = useToast();
  const today = new Date();
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
    today.getDate(),
  ).padStart(2, "0")}`;

  const tasks = data.tasks
    .filter(
      (task) =>
        !task.archived &&
        task.status !== "completed" &&
        task.dueDate !== null &&
        task.dueDate <= todayISO,
    )
    .sort((a, b) => {
      const aOverdue = (a.dueDate ?? "") < todayISO ? 0 : 1;
      const bOverdue = (b.dueDate ?? "") < todayISO ? 0 : 1;
      if (aOverdue !== bOverdue) return aOverdue - bOverdue;
      return (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
    })
    .slice(0, 5);

  const dueToday = data.tasks.filter(
    (task) => task.dueDate === todayISO && !task.archived,
  );
  const doneToday = dueToday.filter((task) => task.status === "completed").length;

  const subjectFor = (task: Task) => data.subjects.find((subject) => subject.id === task.subjectId);

  const complete = (task: Task) => {
    actions.toggleTask(task.id);
    toast.success("Task completed", task.title);
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Today's focus"
        description="Overdue and due-today work, sorted by urgency"
        icon={<Clock className="h-4 w-4" />}
        action={<SectionLink href="/tasks">All tasks</SectionLink>}
      />
      <div className="mt-3 px-2 pb-2">
        {tasks.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Nothing due today"
            description="You are clear for the day. Pull something forward or take a real break."
            compact
            className="mx-3 mb-2"
            action={
              <Link href="/tasks?new=1">
                <Button size="sm" variant="secondary">
                  <Plus className="h-3.5 w-3.5" />
                  Add a task
                </Button>
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line/[0.055]">
            {tasks.map((task) => {
              const subject = subjectFor(task);
              const overdue = task.dueDate !== null && task.dueDate < todayISO;
              return (
                <li key={task.id}>
                  <div className="group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-white/[0.025]">
                    <div className="pt-0.5">
                      <Checkbox
                        checked={false}
                        onChange={() => complete(task)}
                        label={`Complete ${task.title}`}
                      />
                    </div>
                    <Link href={`/tasks?task=${task.id}`} className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="truncate text-[12.5px] font-medium text-fg group-hover:text-accent">
                          {task.title}
                        </p>
                        <span
                          className={cn(
                            "shrink-0 text-[10.5px] font-medium",
                            overdue ? "text-danger" : "text-faint",
                          )}
                        >
                          {relativeDue(task.dueDate)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {subject ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-faint">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: subject.color }}
                            />
                            {subject.code || subject.name}
                          </span>
                        ) : null}
                        <Badge
                          variant={
                            task.priority === "urgent"
                              ? "danger"
                              : task.priority === "high"
                                ? "warning"
                                : "neutral"
                          }
                        >
                          {task.priority}
                        </Badge>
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
      </div>
      <div className="flex items-center justify-between border-t border-line/[0.06] px-5 py-3">
        <div className="flex items-center gap-2 text-[10.5px] text-faint">
          <span className="font-mono text-fg">{doneToday}</span>
          <span>of {dueToday.length} tasks due today complete</span>
        </div>
        <Progress
          value={dueToday.length ? (doneToday / dueToday.length) * 100 : 0}
          className="w-24"
          label="Today's completion"
        />
      </div>
    </Card>
  );
}

export function TodayScheduleCard({ data }: { data: AppData }) {
  const events = data.events
    .filter((event) => event.date === new Date().toISOString().slice(0, 10))
    .sort((a, b) => (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99"));

  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const toMinutes = (time: string | null) => {
    if (!time) return null;
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m;
  };

  const subjectFor = (event: CalendarEvent) =>
    data.subjects.find((subject) => subject.id === event.subjectId);

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Today's schedule"
        description={new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
        action={<SectionLink href="/calendar">Calendar</SectionLink>}
      />
      <div className="px-5 pb-5 pt-4">
        {events.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="A clear day"
            description="No classes or events scheduled. Use the open space for deep work."
            compact
          />
        ) : (
          <ol className="relative space-y-1">
            {events.map((event) => {
              const start = toMinutes(event.startTime);
              const end = toMinutes(event.endTime);
              const isNow = start !== null && end !== null && nowMinutes >= start && nowMinutes < end;
              const meta = EVENT_TYPE_META[event.type];
              const subject = subjectFor(event);
              return (
                <li key={event.id}>
                  <Link
                    href={`/calendar?date=${event.date}&event=${event.id}`}
                    className={cn(
                      "relative flex gap-3 rounded-xl border border-transparent px-2.5 py-2.5 transition-colors hover:border-line/[0.07] hover:bg-white/[0.025]",
                      isNow && "border-accent/15 bg-accent/[0.045]",
                    )}
                  >
                    <div className="w-[58px] shrink-0 pt-0.5">
                      <p className="font-mono text-[10.5px] text-muted">
                        {event.startTime ? formatTime(event.startTime) : "All day"}
                      </p>
                      {event.endTime ? (
                        <p className="mt-0.5 font-mono text-[9.5px] text-faint/70">
                          {formatTime(event.endTime)}
                        </p>
                      ) : null}
                    </div>
                    <div className="relative flex min-w-0 flex-1 gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: meta.color }} />
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-[12px] font-medium leading-snug text-fg">
                          <span className="truncate">{event.title}</span>
                          {isNow ? (
                            <span className="shrink-0 rounded bg-accent/15 px-1 py-px font-mono text-[8.5px] uppercase tracking-wider text-accent">
                              Now
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] text-faint">
                          {[meta.label, subject?.code, event.location].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}

export function ExamCountdownCard({ data }: { data: AppData }) {
  const today = new Date().toISOString().slice(0, 10);
  const exams = data.events
    .filter((event) => event.type === "exam" && event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const exam = exams[0];

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Exam countdown"
        description="Next assessment on the calendar"
        action={<SectionLink href="/calendar">Exams</SectionLink>}
      />
      <div className="px-5 pb-5 pt-4">
        {!exam ? (
          <EmptyState
            icon={CheckCircle2}
            title="No exams ahead"
            description="Add an exam in the calendar and a revision plan will be easier to build."
            compact
          />
        ) : (
          <>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                  {new Date(`${exam.date}T12:00:00`).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                <h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-fg">{exam.title}</h3>
                <p className="mt-1 text-[11px] text-muted">
                  {[exam.startTime ? formatTime(exam.startTime) : null, exam.location]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[38px] font-semibold leading-none tracking-[-0.05em] text-accent">
                  {Math.max(
                    0,
                    Math.round(
                      (new Date(`${exam.date}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) /
                        86_400_000,
                    ),
                  )}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-faint">days left</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-line/[0.07] bg-white/[0.02] p-3">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-faint">Upcoming exams</span>
                <span className="font-mono text-muted">{exams.length}</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {exams.slice(1, 3).map((nextExam) => (
                  <div key={nextExam.id} className="flex items-center justify-between gap-3">
                    <span className="truncate text-[11px] text-muted">{nextExam.title}</span>
                    <span className="shrink-0 font-mono text-[10px] text-faint">
                      {formatDate(nextExam.date)}
                    </span>
                  </div>
                ))}
                {exams.length === 1 ? (
                  <p className="text-[10.5px] text-faint">No other exams scheduled.</p>
                ) : null}
              </div>
            </div>
            <Link
              href="/assistant"
              className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-accent transition-opacity hover:opacity-80"
            >
              Ask the assistant for a revision plan
              <ArrowRight className="h-3 w-3" />
            </Link>
          </>
        )}
      </div>
    </Card>
  );
}

export function ActiveProjectsCard({ data }: { data: AppData }) {
  const projects = data.projects
    .filter((project) => project.status === "active" || project.status === "planning")
    .slice(0, 3);

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader
        title="Active projects"
        description="Momentum across your current builds"
        action={<SectionLink href="/projects">Projects</SectionLink>}
      />
      <div className="flex-1 px-5 pb-5 pt-4">
        {projects.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No active projects"
            description="Start a project to group tasks, milestones, and notes."
            compact
            action={
              <Link href="/projects?new=1">
                <Button size="sm" variant="secondary">
                  <Plus className="h-3.5 w-3.5" />
                  New project
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {projects.map((project) => {
              const related = data.tasks.filter((task) => task.projectId === project.id);
              const done = related.filter((task) => task.status === "completed").length;
              const progress = related.length ? Math.round((done / related.length) * 100) : project.progress;
              return (
                <Link key={project.id} href={`/projects?project=${project.id}`} className="group block">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
                      <p className="truncate text-[12px] font-medium text-fg group-hover:text-accent">
                        {project.name}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10.5px] text-faint">{progress}%</span>
                  </div>
                  <Progress value={progress} className="mt-2 h-1" tone={progress === 100 ? "success" : "accent"} />
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-faint">
                    <span>{related.filter((task) => task.status !== "completed").length} open tasks</span>
                    <span>{project.deadline ? `Due ${formatDate(project.deadline)}` : "No deadline"}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
