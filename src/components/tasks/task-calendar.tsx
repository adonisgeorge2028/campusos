"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Task } from "@/types";
import {
  PRIORITY_META,
  PRIORITY_ORDER,
  cn,
  formatDate,
  monthGrid,
  monthLabel,
  todayISO,
  toISODate,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function TaskCalendar({
  tasks,
  onOpen,
  onAddTask,
}: {
  tasks: Task[];
  onOpen: (task: Task) => void;
  onAddTask: (date: string) => void;
}) {
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const today = todayISO();
  const grid = monthGrid(cursor.year, cursor.month);

  const moveMonth = (delta: number) => {
    setCursor((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line/[0.08] bg-surface/60">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/[0.07] px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-fg">{monthLabel(new Date(cursor.year, cursor.month, 1))}</h2>
          <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] text-faint">
            {tasks.length} tasks
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => moveMonth(-1)} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCursor({ year: now.getFullYear(), month: now.getMonth() })}
          >
            Today
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => moveMonth(1)} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-7 border-b border-line/[0.06]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="px-2 py-2 text-center font-mono text-[9.5px] uppercase tracking-[0.08em] text-faint">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {grid.map((date, index) => {
              const iso = toISODate(date);
              const inMonth = date.getMonth() === cursor.month;
              const isTodayCell = iso === today;
              const dayTasks = tasks
                .filter((task) => task.dueDate === iso)
                .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
              return (
                <div
                  key={`${iso}-${index}`}
                  className={cn(
                    "group relative min-h-[96px] border-b border-r border-line/[0.05] p-1.5 transition-colors hover:bg-white/[0.015]",
                    !inMonth && "opacity-40",
                  )}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-md font-mono text-[10px]",
                        isTodayCell ? "bg-accent text-[#0a0a0c]" : "text-faint",
                      )}
                    >
                      {date.getDate()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddTask(iso)}
                      className="rounded p-0.5 text-faint opacity-0 transition-opacity hover:bg-white/[0.07] hover:text-fg focus:opacity-100 group-hover:opacity-100"
                      aria-label={`Add task on ${formatDate(iso)}`}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {dayTasks.slice(0, 3).map((task) => {
                      const priority = PRIORITY_META[task.priority];
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => onOpen(task)}
                          className="flex w-full items-center gap-1.5 rounded-md bg-white/[0.035] px-1.5 py-1 text-left transition-colors hover:bg-accent/10"
                        >
                          <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", priority.dot)} />
                          <span className="truncate text-[9.5px] leading-tight text-muted">{task.title}</span>
                        </button>
                      );
                    })}
                    {dayTasks.length > 3 ? (
                      <p className="px-1.5 text-[9px] text-faint">+{dayTasks.length - 3} more</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 px-4 py-2.5 text-[9.5px] text-faint">
        {(["urgent", "high", "medium", "low"] as const).map((priority) => (
          <span key={priority} className="flex items-center gap-1.5">
            <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_META[priority].dot)} />
            {PRIORITY_META[priority].label}
          </span>
        ))}
        <span className="ml-auto">Click a task to open it · + adds a task on that day</span>
      </div>
    </div>
  );
}
