"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
} from "lucide-react";
import type { CalendarEvent, Task } from "@/types";
import {
  EVENT_TYPE_META,
  PRIORITY_META,
  addDays,
  cn,
  formatFullDate,
  formatTime,
  getWeekDays,
  isSameDay,
  monthGrid,
  monthLabel,
  parseISODate,
  relativeDue,
  todayISO,
  toISODate,
} from "@/lib/utils";
import { useCampusData, useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { EventFormModal } from "@/components/calendar/event-form-modal";

type CalendarViewMode = "month" | "week";

interface DayItem {
  key: string;
  kind: "event" | "task" | "project";
  title: string;
  time: string | null;
  color: string;
  event?: CalendarEvent;
  task?: Task;
  projectId?: string;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sp = searchParams.toString();
  const handledParam = useRef("");
  const today = todayISO();

  const [cursor, setCursor] = useState(() => {
    const now = parseISODate(today);
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState<CalendarViewMode>("month");
  const [formOpen, setFormOpen] = useState(false);
  const [formDate, setFormDate] = useState(today);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    if (!sp || handledParam.current === sp) return;
    handledParam.current = sp;
    const params = new URLSearchParams(sp);
    const dateParam = params.get("date");
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      setSelected(dateParam);
      const parsed = parseISODate(dateParam);
      setCursor(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
    if (params.get("new")) {
      setEditingEvent(null);
      setFormDate(dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : selected);
      setFormOpen(true);
    }
    const eventParam = params.get("event");
    if (eventParam) {
      const event = data.events.find((item) => item.id === eventParam);
      if (event) {
        setEditingEvent(event);
        setFormDate(event.date);
        setFormOpen(true);
      }
    }
  }, [sp, data.events, selected]);

  const itemsForDate = (iso: string): DayItem[] => {
    const events: DayItem[] = data.events
      .filter((event) => event.date === iso)
      .map((event) => ({
        key: `event-${event.id}`,
        kind: "event",
        title: event.title,
        time: event.startTime,
        color: EVENT_TYPE_META[event.type].color,
        event,
      }));
    const tasks: DayItem[] = data.tasks
      .filter((task) => !task.archived && task.dueDate === iso)
      .map((task) => ({
        key: `task-${task.id}`,
        kind: "task",
        title: task.title,
        time: null,
        color: task.status === "completed" ? "rgb(var(--faint))" : task.priority === "urgent" ? "#fb7185" : task.priority === "high" ? "#fb923c" : "#8b7cff",
        task,
      }));
    const projects: DayItem[] = data.projects
      .filter((project) => project.deadline === iso && project.status !== "completed")
      .map((project) => ({
        key: `project-${project.id}`,
        kind: "project",
        title: `${project.name} — deadline`,
        time: null,
        color: project.color,
        projectId: project.id,
      }));
    return [...events, ...tasks, ...projects].sort((a, b) => {
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return a.title.localeCompare(b.title);
    });
  };

  const selectedItems = itemsForDate(selected);
  const selectedEvents = selectedItems.filter((item) => item.kind === "event" && item.event);
  const selectedTasks = selectedItems.filter((item) => item.kind === "task" && item.task);
  const selectedProjects = selectedItems.filter((item) => item.kind === "project");
  const weekDays = getWeekDays(parseISODate(selected));
  const grid = monthGrid(cursor.getFullYear(), cursor.getMonth());

  const openNew = (date: string) => {
    setEditingEvent(null);
    setFormDate(date);
    setFormOpen(true);
  };

  const openEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setFormDate(event.date);
    setFormOpen(true);
  };

  const shift = (delta: number) => {
    if (view === "month") {
      const next = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
      setCursor(next);
      setSelected(
        next.getFullYear() === new Date().getFullYear() && next.getMonth() === new Date().getMonth()
          ? today
          : toISODate(next),
      );
    } else {
      const nextDate = addDays(selected, delta * 7);
      setSelected(nextDate);
      const parsed = parseISODate(nextDate);
      setCursor(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
  };

  const goToday = () => {
    const now = parseISODate(today);
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(today);
  };

  const switchView = (next: CalendarViewMode) => {
    setView(next);
    if (next === "week") {
      const parsed = parseISODate(selected);
      setCursor(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
  };

  const openTask = (task: Task) => router.push(`/tasks?task=${task.id}`);

  const renderChip = (item: DayItem, compact = false) => {
    const subject =
      item.kind === "event" && item.event?.subjectId
        ? data.subjects.find((s) => s.id === item.event?.subjectId)
        : item.task?.subjectId
          ? data.subjects.find((s) => s.id === item.task?.subjectId)
          : null;
    return (
      <button
        key={item.key}
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setSelected(item.event?.date ?? item.task?.dueDate ?? selected);
          if (item.kind === "event" && item.event) {
            setSelected(item.event.date);
          }
        }}
        className={cn(
          "flex w-full items-center gap-1.5 rounded-md border border-transparent px-1.5 py-1 text-left transition-colors hover:border-line/[0.08] hover:bg-white/[0.04]",
          compact && "py-0.5",
        )}
        title={item.title}
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[9.5px] leading-tight",
            item.kind === "event" ? "text-muted" : "text-faint",
            item.task?.status === "completed" && "line-through opacity-60",
          )}
        >
          {item.title}
        </span>
        {!compact && item.time ? (
          <span className="shrink-0 font-mono text-[8.5px] text-faint/80">{formatTime(item.time)}</span>
        ) : null}
        {subject && !compact ? (
          <span className="h-1 w-1 shrink-0 rounded-full" style={{ backgroundColor: subject.color }} />
        ) : null}
      </button>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Calendar"
        description="Classes, exams, study blocks, task deadlines, and project dates in one view."
        actions={
          <Button variant="primary" onClick={() => openNew(selected)}>
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            New event
          </Button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="overflow-hidden rounded-2xl border border-line/[0.08] bg-surface/50">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/[0.07] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-fg">
                {view === "month" ? monthLabel(cursor) : `${monthLabel(parseISODate(selected))}`}
              </h2>
              <div className="flex items-center gap-0.5 rounded-lg border border-line/[0.08] bg-surface-2/60 p-0.5">
                {(["month", "week"] as CalendarViewMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => switchView(mode)}
                    className={cn(
                      "rounded-md px-2 py-1 text-[10.5px] font-medium capitalize transition-colors",
                      view === mode ? "bg-surface-3 text-fg" : "text-faint hover:text-muted",
                    )}
                    aria-pressed={view === mode}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" onClick={() => shift(-1)} aria-label={`Previous ${view}`}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="sm" onClick={goToday}>
                Today
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => shift(1)} aria-label={`Next ${view}`}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {view === "month" ? (
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-7 border-b border-line/[0.06]">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="px-2 py-2 text-center font-mono text-[9px] uppercase tracking-[0.1em] text-faint"
                    >
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {grid.map((date, index) => {
                    const iso = toISODate(date);
                    const inMonth = date.getMonth() === cursor.getMonth();
                    const isTodayCell = iso === today;
                    const isSelected = iso === selected;
                    const items = itemsForDate(iso);
                    return (
                      <div
                        key={`${iso}-${index}`}
                        onClick={() => setSelected(iso)}
                        className={cn(
                          "group relative min-h-[108px] cursor-pointer border-b border-r border-line/[0.05] p-1.5 transition-colors hover:bg-white/[0.02]",
                          !inMonth && "bg-black/10 opacity-45",
                          isSelected && "bg-accent/[0.045]",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelected(iso);
                            }}
                            className={cn(
                              "flex h-5 min-w-5 items-center justify-center rounded-md px-1 font-mono text-[10px] transition-colors",
                              isTodayCell
                                ? "bg-accent text-[#0a0a0c]"
                                : isSelected
                                  ? "bg-white/[0.08] text-fg"
                                  : "text-faint hover:text-fg",
                            )}
                            aria-label={`View ${formatFullDate(iso)}`}
                          >
                            {date.getDate()}
                          </button>
                          <div className="flex items-center gap-1">
                            {items.length > 0 ? (
                              <span className="font-mono text-[8.5px] text-faint/70">{items.length}</span>
                            ) : null}
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                openNew(iso);
                              }}
                              className="rounded p-0.5 text-faint opacity-0 transition-opacity hover:bg-white/[0.07] hover:text-fg focus:opacity-100 group-hover:opacity-100"
                              aria-label={`Add event on ${formatFullDate(iso)}`}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 space-y-0.5">
                          {items.slice(0, 3).map((item) => renderChip(item, true))}
                          {items.length > 3 ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelected(iso);
                              }}
                              className="px-1.5 text-[8.5px] text-faint hover:text-accent"
                            >
                              +{items.length - 3} more
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="grid min-w-[820px] grid-cols-7">
                {weekDays.map((date) => {
                  const iso = toISODate(date);
                  const items = itemsForDate(iso);
                  const isTodayCell = iso === today;
                  const isSelected = iso === selected;
                  return (
                    <div
                      key={iso}
                      className={cn(
                        "min-h-[460px] border-r border-line/[0.06]",
                        isSelected && "bg-accent/[0.03]",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setSelected(iso)}
                        className="flex w-full flex-col items-center gap-1 border-b border-line/[0.06] px-2 py-2.5 hover:bg-white/[0.02]"
                      >
                        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-faint">
                          {date.toLocaleDateString("en-US", { weekday: "short" })}
                        </span>
                        <span
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-lg font-mono text-[12px]",
                            isTodayCell
                              ? "bg-accent text-[#0a0a0c]"
                              : isSelected
                                ? "bg-white/[0.08] text-fg"
                                : "text-muted",
                          )}
                        >
                          {date.getDate()}
                        </span>
                        <span className="text-[8.5px] text-faint">{items.length || ""}</span>
                      </button>
                      <div className="space-y-1 p-1.5">
                        {items.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => openNew(iso)}
                            className="mt-2 w-full rounded-lg border border-dashed border-line/[0.07] py-4 text-[9px] text-faint/70 transition-colors hover:border-line/20 hover:text-faint"
                          >
                            + Add
                          </button>
                        ) : (
                          items.map((item) => {
                            if (item.kind === "event" && item.event) {
                              return (
                                <button
                                  key={item.key}
                                  type="button"
                                  onClick={() => {
                                    setSelected(iso);
                                    openEvent(item.event!);
                                  }}
                                  className="w-full rounded-lg border-l-2 bg-white/[0.025] px-2 py-1.5 text-left transition-colors hover:bg-white/[0.05]"
                                  style={{ borderLeftColor: item.color }}
                                >
                                  <p className="truncate text-[10px] font-medium leading-snug text-muted">
                                    {item.title}
                                  </p>
                                  <p className="mt-0.5 font-mono text-[8.5px] text-faint">
                                    {item.time ? formatTime(item.time) : EVENT_TYPE_META[item.event.type].label}
                                  </p>
                                </button>
                              );
                            }
                            if (item.kind === "task" && item.task) {
                              return (
                                <button
                                  key={item.key}
                                  type="button"
                                  onClick={() => openTask(item.task!)}
                                  className="flex w-full items-start gap-1.5 rounded-lg border-l-2 bg-white/[0.015] px-2 py-1.5 text-left transition-colors hover:bg-white/[0.04]"
                                  style={{ borderLeftColor: item.color }}
                                >
                                  <span
                                    className={cn(
                                      "mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full",
                                      PRIORITY_META[item.task.priority].dot,
                                    )}
                                  />
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[10px] leading-snug text-muted">
                                      {item.title}
                                    </span>
                                    <span className="mt-0.5 block text-[8.5px] text-faint">Task due</span>
                                  </span>
                                </button>
                              );
                            }
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() => router.push(`/projects?project=${item.projectId}`)}
                                className="w-full rounded-lg border-l-2 bg-white/[0.015] px-2 py-1.5 text-left transition-colors hover:bg-white/[0.04]"
                                style={{ borderLeftColor: item.color }}
                              >
                                <p className="truncate text-[10px] leading-snug text-muted">{item.title}</p>
                                <p className="mt-0.5 text-[8.5px] text-faint">Project deadline</p>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line/[0.06] px-4 py-2.5">
            {(Object.keys(EVENT_TYPE_META) as Array<keyof typeof EVENT_TYPE_META>).map((type) => (
              <span key={type} className="flex items-center gap-1.5 text-[9.5px] text-faint">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: EVENT_TYPE_META[type].color }} />
                {EVENT_TYPE_META[type].label}
              </span>
            ))}
            <span className="ml-auto hidden text-[9.5px] text-faint sm:block">
              Tasks and project deadlines appear alongside events
            </span>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-line/[0.08] bg-surface/60 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-faint">
                  {selected === today ? "Today" : "Selected day"}
                </p>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.015em] text-fg">
                  {parseISODate(selected).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </h2>
                <p className="mt-0.5 text-[10.5px] text-faint">
                  {selectedItems.length} {selectedItems.length === 1 ? "item" : "items"} scheduled
                </p>
              </div>
              <Button variant="secondary" size="icon-sm" onClick={() => openNew(selected)} aria-label="Add event on selected day">
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="mt-4 space-y-4">
              {selectedItems.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="Nothing scheduled"
                  description="Add an event or use the open space for a study block."
                  compact
                />
              ) : (
                <>
                  {selectedEvents.length > 0 ? (
                    <div>
                      <p className="mb-1.5 text-[9.5px] font-medium uppercase tracking-[0.08em] text-faint">Events</p>
                      <div className="space-y-1">
                        {selectedEvents.map((item) => {
                          const event = item.event!;
                          const meta = EVENT_TYPE_META[event.type];
                          const subject = data.subjects.find((s) => s.id === event.subjectId);
                          return (
                            <div
                              key={item.key}
                              className="group flex items-start gap-2.5 rounded-lg border border-line/[0.06] bg-white/[0.015] p-2.5"
                            >
                              <span
                                className="mt-1 h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: meta.color }}
                              />
                              <button
                                type="button"
                                onClick={() => openEvent(event)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <p className="truncate text-[11.5px] font-medium text-fg">{event.title}</p>
                                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] text-faint">
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-2.5 w-2.5" />
                                    {event.startTime ? formatTime(event.startTime) : "All day"}
                                    {event.endTime ? `–${formatTime(event.endTime)}` : ""}
                                  </span>
                                  {event.location ? (
                                    <span className="flex min-w-0 items-center gap-1">
                                      <MapPin className="h-2.5 w-2.5 shrink-0" />
                                      <span className="truncate">{event.location}</span>
                                    </span>
                                  ) : null}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-1">
                                  <Badge className={meta.badge}>{meta.label}</Badge>
                                  {subject ? <Badge variant="outline">{subject.code || subject.name}</Badge> : null}
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => openEvent(event)}
                                className="rounded p-1 text-faint opacity-0 transition-opacity hover:bg-white/[0.06] hover:text-fg group-hover:opacity-100"
                                aria-label={`Edit ${event.title}`}
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {selectedTasks.length > 0 ? (
                    <div>
                      <p className="mb-1.5 text-[9.5px] font-medium uppercase tracking-[0.08em] text-faint">Tasks due</p>
                      <div className="space-y-0.5">
                        {selectedTasks.map((item) => {
                          const task = item.task!;
                          return (
                            <div
                              key={item.key}
                              className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-white/[0.03]"
                            >
                              <Checkbox
                                checked={task.status === "completed"}
                                onChange={() => {
                                  actions.toggleTask(task.id);
                                  toast.success(
                                    task.status === "completed" ? "Task reopened" : "Task completed",
                                    task.title,
                                  );
                                }}
                                label={`Toggle ${task.title}`}
                                size="sm"
                              />
                              <button
                                type="button"
                                onClick={() => openTask(task)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <p
                                  className={cn(
                                    "truncate text-[11px]",
                                    task.status === "completed" ? "text-faint line-through" : "text-muted",
                                  )}
                                >
                                  {task.title}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1.5 text-[9px] text-faint">
                                  <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_META[task.priority].dot)} />
                                  {task.category} · {relativeDue(task.dueDate)}
                                </p>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {selectedProjects.length > 0 ? (
                    <div>
                      <p className="mb-1.5 text-[9.5px] font-medium uppercase tracking-[0.08em] text-faint">
                        Project deadlines
                      </p>
                      {selectedProjects.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => router.push(`/projects?project=${item.projectId}`)}
                          className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-white/[0.03]"
                        >
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="truncate text-[11px] text-muted">{item.title}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-line/[0.07] bg-surface/40 p-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Coming up</p>
            <div className="mt-2 space-y-1.5">
              {data.events
                .filter((event) => event.date > today)
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(0, 4)
                .map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => {
                      setSelected(event.date);
                      const parsed = parseISODate(event.date);
                      setCursor(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-1 py-1 text-left hover:bg-white/[0.03]"
                  >
                    <span className="w-10 shrink-0 font-mono text-[9px] text-faint">
                      {new Date(`${event.date}T12:00:00`).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <span className="truncate text-[10.5px] text-muted">{event.title}</span>
                  </button>
                ))}
              {data.events.filter((event) => event.date > today).length === 0 ? (
                <p className="text-[10px] text-faint">No upcoming events.</p>
              ) : null}
            </div>
          </div>
        </aside>
      </div>

      <EventFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        event={editingEvent}
        initialDate={formDate}
      />
    </div>
  );
}
