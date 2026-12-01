"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CalendarClock, ClipboardList } from "lucide-react";
import type { AppData } from "@/types";
import {
  EVENT_TYPE_META,
  addDays,
  cn,
  formatDate,
  formatTime,
  isWithinDays,
  relativeDue,
  todayISO,
} from "@/lib/utils";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

function ViewLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-faint transition-colors hover:bg-white/[0.04] hover:text-fg"
    >
      View all
      <ArrowRight className="h-3 w-3" />
    </Link>
  );
}

interface DeadlineItem {
  id: string;
  title: string;
  date: string;
  kind: "task" | "project" | "exam";
  detail: string;
  href: string;
}

export function DeadlinesCard({ data }: { data: AppData }) {
  const today = todayISO();
  const horizon = addDays(today, 14);
  const items: DeadlineItem[] = [];

  for (const task of data.tasks) {
    if (task.archived || task.status === "completed" || !task.dueDate) continue;
    if (task.dueDate > horizon) continue;
    items.push({
      id: `task-${task.id}`,
      title: task.title,
      date: task.dueDate,
      kind: "task",
      detail: task.category,
      href: `/tasks?task=${task.id}`,
    });
  }

  for (const project of data.projects) {
    if (project.status === "completed" || !project.deadline) continue;
    if (project.deadline > horizon) continue;
    items.push({
      id: `project-${project.id}`,
      title: project.name,
      date: project.deadline,
      kind: "project",
      detail: "Project deadline",
      href: `/projects?project=${project.id}`,
    });
  }

  for (const exam of data.events) {
    if (exam.type !== "exam" || exam.date < today || exam.date > horizon) continue;
    items.push({
      id: `exam-${exam.id}`,
      title: exam.title,
      date: exam.date,
      kind: "exam",
      detail: exam.startTime ? formatTime(exam.startTime) : "Exam",
      href: `/calendar?date=${exam.date}`,
    });
  }

  items.sort((a, b) => a.date.localeCompare(b.date));
  const visible = items.slice(0, 6);

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader
        title="Upcoming deadlines"
        description="Tasks, exams, and project dates"
        icon={<CalendarClock className="h-4 w-4" />}
        action={<ViewLink href="/calendar" />}
      />
      <div className="flex-1 px-5 pb-5 pt-4">
        {visible.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No deadlines ahead"
            description="Nothing is due in the next two weeks."
            compact
          />
        ) : (
          <ul className="space-y-1">
            {visible.map((item) => {
              const date = new Date(`${item.date}T12:00:00`);
              const overdue = item.date < today;
              const kindColor =
                item.kind === "exam" ? "text-danger" : item.kind === "project" ? "text-accent" : "text-muted";
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-3 rounded-lg px-1.5 py-2 transition-colors hover:bg-white/[0.03]"
                  >
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg border",
                        overdue
                          ? "border-danger/20 bg-danger/[0.06]"
                          : "border-line/[0.08] bg-white/[0.025]",
                      )}
                    >
                      <span className="font-mono text-[8px] uppercase leading-none text-faint">
                        {date.toLocaleDateString("en-US", { month: "short" })}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 font-mono text-[12px] font-medium leading-none",
                          overdue ? "text-danger" : "text-fg",
                        )}
                      >
                        {date.getDate()}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium text-fg group-hover:text-accent">
                        {item.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-faint">
                        <span className={kindColor}>{item.detail}</span>
                        <span className="text-faint/40">·</span>
                        <span className={overdue ? "text-danger" : ""}>{relativeDue(item.date)}</span>
                      </p>
                    </div>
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

export function PendingAssignmentsCard({ data }: { data: AppData }) {
  const assignments = data.tasks
    .filter(
      (task) =>
        !task.archived &&
        task.status !== "completed" &&
        (task.category === "Assignment" || task.category === "Lab"),
    )
    .sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    })
    .slice(0, 4);

  const subjectFor = (subjectId: string | null) =>
    data.subjects.find((subject) => subject.id === subjectId);

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader
        title="Pending assignments"
        description="Coursework that still needs a submission"
        icon={<ClipboardList className="h-4 w-4" />}
        action={<ViewLink href="/tasks?category=Assignment" />}
      />
      <div className="flex-1 px-5 pb-5 pt-4">
        {assignments.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No pending assignments"
            description="Everything submitted. Keep it that way."
            compact
          />
        ) : (
          <div className="space-y-2.5">
            {assignments.map((task) => {
              const subject = subjectFor(task.subjectId);
              const overdue = task.dueDate !== null && task.dueDate < todayISO();
              return (
                <Link
                  key={task.id}
                  href={`/tasks?task=${task.id}`}
                  className="group block rounded-xl border border-line/[0.07] bg-white/[0.015] p-3 transition-all hover:border-line/[0.13] hover:bg-white/[0.03]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="line-clamp-2 text-[11.5px] font-medium leading-snug text-fg group-hover:text-accent">
                      {task.title}
                    </p>
                    <Badge variant={overdue ? "danger" : isWithinDays(task.dueDate, 3) ? "warning" : "neutral"}>
                      {relativeDue(task.dueDate)}
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-[10px] text-faint">
                    {subject ? (
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
                        {subject.code}
                      </span>
                    ) : null}
                    <span className="text-faint/40">·</span>
                    <span>{task.category}</span>
                    {task.estimatedMinutes ? (
                      <>
                        <span className="text-faint/40">·</span>
                        <span>{Math.round(task.estimatedMinutes / 60 * 10) / 10}h est.</span>
                      </>
                    ) : null}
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
