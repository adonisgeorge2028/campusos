"use client";

import type { AppData } from "@/types";
import { addDays, cn, percent, todayISO } from "@/lib/utils";
import { Card, CardHeader } from "@/components/ui/card";

function CompletionRing({ value, label }: { value: number; label: string }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-[84px] w-[84px]">
        <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
          <circle cx="40" cy="40" r={radius} fill="none" stroke="rgb(var(--line) / 0.08)" strokeWidth="5" />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="rgb(var(--accent))"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[19px] font-semibold leading-none tracking-[-0.03em] text-fg">
            {clamped}%
          </span>
        </div>
      </div>
      <span className="text-center text-[10px] leading-tight text-faint">{label}</span>
    </div>
  );
}

export function ProductivityCard({ data }: { data: AppData }) {
  const today = todayISO();
  const days = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
  const completed = data.tasks.filter((task) => task.completedAt);
  const counts = days.map(
    (day) => completed.filter((task) => task.completedAt?.slice(0, 10) === day).length,
  );
  const max = Math.max(1, ...counts);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const previousWeek = completed.filter((task) => {
    const day = task.completedAt?.slice(0, 10) ?? "";
    return day >= addDays(today, -13) && day <= addDays(today, -7);
  }).length;
  const delta = total - previousWeek;

  const dueToday = data.tasks.filter((task) => task.dueDate === today && !task.archived);
  const doneToday = dueToday.filter((task) => task.status === "completed").length;
  const todayPercent = dueToday.length ? percent(doneToday, dueToday.length) : 0;

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Weekly momentum"
        description="Completed tasks over the last seven days"
        action={
          <div className="text-right">
            <p className="font-mono text-[15px] font-medium text-fg">{total}</p>
            <p className="text-[9.5px] uppercase tracking-[0.08em] text-faint">completed</p>
          </div>
        }
      />
      <div className="flex flex-col gap-6 px-5 pb-5 pt-5 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <div
            className="flex h-[132px] items-end gap-1.5 sm:gap-2"
            role="img"
            aria-label={`Task completion over the last seven days: ${days
              .map((day, index) => `${day}: ${counts[index]}`)
              .join(", ")}`}
          >
            {days.map((day, index) => {
              const count = counts[index];
              const height = count === 0 ? 3 : Math.max(10, Math.round((count / max) * 100));
              const isToday = day === today;
              return (
                <div key={day} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <div
                      className={cn(
                        "w-full max-w-[34px] rounded-md transition-all duration-300",
                        isToday
                          ? "bg-accent shadow-[0_0_18px_-4px_rgb(var(--accent)/0.55)]"
                          : "bg-accent/30 group-hover:bg-accent/50",
                        count === 0 && "bg-white/[0.055] group-hover:bg-white/[0.09]",
                      )}
                      style={{ height: `${height}%` }}
                      title={`${count} completed`}
                    />
                  </div>
                  <span
                    className={cn(
                      "font-mono text-[9.5px]",
                      isToday ? "text-accent" : "text-faint",
                    )}
                  >
                    {new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { weekday: "narrow" })}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-faint">
            <span>
              <span className="text-muted">{total}</span> completed this week
            </span>
            <span className="hidden h-3 w-px bg-line/10 sm:block" />
            <span>
              {delta === 0
                ? "Even with last week"
                : delta > 0
                  ? `${delta} more than last week`
                  : `${Math.abs(delta)} fewer than last week`}
            </span>
          </div>
        </div>
        <div className="shrink-0 self-center border-t border-line/[0.07] pt-4 sm:self-auto sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <CompletionRing
            value={todayPercent}
            label={`${doneToday} of ${dueToday.length} due today`}
          />
        </div>
      </div>
    </Card>
  );
}
