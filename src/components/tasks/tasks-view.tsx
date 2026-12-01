"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  CalendarDays,
  Columns3,
  FilterX,
  List,
  ListTodo,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import type { Task } from "@/types";
import {
  PRIORITY_ORDER,
  TASK_CATEGORIES,
  addDays,
  cn,
  isWithinDays,
  relativeDue,
  todayISO,
} from "@/lib/utils";
import { useCampusData } from "@/hooks/use-campus-store";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { Input, Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TaskRow } from "@/components/tasks/task-row";
import { TaskFormModal } from "@/components/tasks/task-form-modal";
import { TaskDetailModal } from "@/components/tasks/task-detail-modal";
import { TaskKanban } from "@/components/tasks/task-kanban";
import { TaskCalendar } from "@/components/tasks/task-calendar";

type Tab = "active" | "completed" | "archived";
type View = "list" | "board" | "calendar";
type DateFilter = "all" | "today" | "week" | "overdue" | "month";
type SortKey = "due" | "priority" | "created" | "title";

const VIEW_OPTIONS: Array<{ value: View; label: string; icon: typeof List }> = [
  { value: "list", label: "List", icon: List },
  { value: "board", label: "Board", icon: Columns3 },
  { value: "calendar", label: "Calendar", icon: CalendarDays },
];

export function TasksView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const toast = useToast();
  const searchParams = useSearchParams();
  const sp = searchParams.toString();

  const [tab, setTab] = useState<Tab>("active");
  const [view, setView] = useState<View>("list");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [subjectId, setSubjectId] = useState("all");
  const [projectId, setProjectId] = useState("all");
  const [category, setCategory] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [sort, setSort] = useState<SortKey>("due");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [initialDate, setInitialDate] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  useEffect(() => {
    if (!sp) return;
    const params = new URLSearchParams(sp);
    const tabParam = params.get("tab");
    if (tabParam === "active" || tabParam === "completed" || tabParam === "archived") {
      setTab(tabParam);
    }
    const viewParam = params.get("view");
    if (viewParam === "list" || viewParam === "board" || viewParam === "calendar") {
      setView(viewParam);
    }
    const filterParam = params.get("filter");
    if (filterParam === "overdue" || filterParam === "today" || filterParam === "week" || filterParam === "month") {
      setDateFilter(filterParam);
    }
    const categoryParam = params.get("category");
    if (categoryParam) setCategory(categoryParam);
    if (params.get("new")) {
      setEditingTask(null);
      setInitialDate(params.get("date"));
      setFormOpen(true);
    }
    const taskParam = params.get("task");
    if (taskParam) setDetailId(taskParam);
  }, [sp]);

  const today = todayISO();
  const activeTasks = data.tasks.filter((task) => !task.archived && task.status !== "completed");
  const completedTasks = data.tasks.filter((task) => !task.archived && task.status === "completed");
  const archivedTasks = data.tasks.filter((task) => task.archived);

  const baseTasks = tab === "active" ? activeTasks : tab === "completed" ? completedTasks : archivedTasks;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const monthPrefix = today.slice(0, 7);
    const weekEnd = addDays(today, 7);
    return baseTasks
      .filter((task) => {
        if (query) {
          const haystack = `${task.title} ${task.description} ${task.category} ${task.notes}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        if (priority !== "all" && task.priority !== priority) return false;
        if (status !== "all" && task.status !== status) return false;
        if (subjectId !== "all" && task.subjectId !== subjectId) return false;
        if (projectId !== "all" && task.projectId !== projectId) return false;
        if (category !== "all" && task.category !== category) return false;
        if (dateFilter === "today" && task.dueDate !== today) return false;
        if (dateFilter === "week" && (!task.dueDate || task.dueDate < today || task.dueDate > weekEnd)) return false;
        if (dateFilter === "overdue" && (!task.dueDate || task.dueDate >= today)) return false;
        if (dateFilter === "month" && (!task.dueDate || !task.dueDate.startsWith(monthPrefix))) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === "priority") return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        if (sort === "created") return b.createdAt.localeCompare(a.createdAt);
        if (sort === "title") return a.title.localeCompare(b.title);
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        if (a.dueDate === b.dueDate) return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [
    baseTasks,
    search,
    priority,
    status,
    subjectId,
    projectId,
    category,
    dateFilter,
    sort,
    today,
  ]);

  const detailTask = detailId ? data.tasks.find((task) => task.id === detailId) ?? null : null;

  const openCreate = (date: string | null = null) => {
    setEditingTask(null);
    setInitialDate(date);
    setFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setDetailId(null);
    setEditingTask(task);
    setInitialDate(null);
    setFormOpen(true);
  };

  const toggleTask = (task: Task) => {
    actions.toggleTask(task.id);
    if (task.status === "completed") {
      toast.success("Task reopened", task.title);
    } else {
      toast.success("Task completed", "It moved to the Completed tab.");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setPriority("all");
    setStatus("all");
    setSubjectId("all");
    setProjectId("all");
    setCategory("all");
    setDateFilter("all");
    setSort("due");
  };

  const filtersActive =
    search.trim() !== "" ||
    priority !== "all" ||
    status !== "all" ||
    subjectId !== "all" ||
    projectId !== "all" ||
    category !== "all" ||
    dateFilter !== "all";

  const showTask = (task: Task) => setDetailId(task.id);

  const renderEmpty = () => {
    if (filtersActive) {
      return (
        <EmptyState
          icon={FilterX}
          title="No matching tasks"
          description="Try widening your search or clearing one of the filters."
          action={
            <Button variant="secondary" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      );
    }
    if (tab === "completed") {
      return (
        <EmptyState
          icon={ListTodo}
          title="No completed tasks"
          description="Finish a task and it will land here, ready to archive when you are done reviewing it."
          action={
            <Button variant="secondary" size="sm" onClick={() => setTab("active")}>
              View active tasks
            </Button>
          }
        />
      );
    }
    if (tab === "archived") {
      return (
        <EmptyState
          icon={Archive}
          title="Archive is empty"
          description="Archive completed tasks to keep your active list focused. You can restore them anytime."
          action={
            <Button variant="secondary" size="sm" onClick={() => setTab("completed")}>
              View completed tasks
            </Button>
          }
        />
      );
    }
    return (
      <EmptyState
        icon={ListTodo}
        title="No tasks yet"
        description="Capture the next thing you need to do. Everything else can wait."
        action={
          <Button variant="primary" size="sm" onClick={() => openCreate()}>
            <Plus className="h-3.5 w-3.5" />
            Create your first task
          </Button>
        }
      />
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Tasks"
        description="One trusted list for coursework, projects, and life. Completed work moves out of the active list automatically."
        actions={
          <>
            {tab === "completed" && completedTasks.length > 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  const count = actions.archiveCompleted();
                  toast.success(`${count} ${count === 1 ? "task" : "tasks"} archived`);
                }}
              >
                <Archive className="h-4 w-4" />
                Archive all completed
              </Button>
            ) : null}
            <Button variant="primary" onClick={() => openCreate()}>
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              New task
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={tab}
          onChange={(value) => setTab(value as Tab)}
          tabs={[
            { value: "active", label: "Active", count: activeTasks.length },
            { value: "completed", label: "Completed", count: completedTasks.length },
            { value: "archived", label: "Archived", count: archivedTasks.length },
          ]}
        />
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-xl border border-line/[0.08] bg-surface-2/60 p-1">
            {VIEW_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setView(option.value);
                    if (option.value !== "list" && tab !== "active") setTab("active");
                  }}
                  className={cn(
                    "flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-medium transition-colors",
                    view === option.value
                      ? "bg-surface-3 text-fg shadow-sm"
                      : "text-faint hover:text-muted",
                  )}
                  aria-pressed={view === option.value}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Card className="p-3">
        <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tasks by title, notes, or category…"
              className="h-9 pl-9"
              aria-label="Search tasks"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:flex xl:flex-wrap">
            <Select
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className="h-9 text-[11.5px]"
              aria-label="Filter by priority"
            >
              <option value="all">All priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-9 text-[11.5px]"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </Select>
            <Select
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              className="h-9 text-[11.5px]"
              aria-label="Filter by subject"
            >
              <option value="all">All subjects</option>
              {data.subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code || subject.name}
                </option>
              ))}
            </Select>
            <Select
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              className="h-9 text-[11.5px]"
              aria-label="Filter by project"
            >
              <option value="all">All projects</option>
              {data.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
            <Select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="h-9 text-[11.5px]"
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {TASK_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
            <Select
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value as DateFilter)}
              className="h-9 text-[11.5px]"
              aria-label="Filter by date"
            >
              <option value="all">Any date</option>
              <option value="today">Due today</option>
              <option value="week">Next 7 days</option>
              <option value="overdue">Overdue</option>
              <option value="month">This month</option>
            </Select>
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="h-9 text-[11.5px]"
              aria-label="Sort tasks"
            >
              <option value="due">Sort: due date</option>
              <option value="priority">Sort: priority</option>
              <option value="created">Sort: newest</option>
              <option value="title">Sort: title</option>
            </Select>
          </div>
          {filtersActive ? (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="shrink-0 text-[11px]">
              <FilterX className="h-3.5 w-3.5" />
              Clear
            </Button>
          ) : null}
        </div>
        {filtersActive ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-line/[0.06] pt-2 text-[10px] text-faint">
            <SlidersHorizontal className="h-3 w-3" />
            <span>
              Showing {filtered.length} of {baseTasks.length} {tab} tasks
            </span>
            {dateFilter !== "all" ? (
              <span className="rounded bg-white/[0.05] px-1.5 py-0.5">
                {dateFilter === "today"
                  ? "Due today"
                  : dateFilter === "week"
                    ? "Next 7 days"
                    : dateFilter === "overdue"
                      ? "Overdue"
                      : "This month"}
              </span>
            ) : null}
          </div>
        ) : null}
      </Card>

      {view === "list" ? (
        filtered.length === 0 ? (
          <Card className="p-4">{renderEmpty()}</Card>
        ) : (
          <Card className="overflow-hidden p-2">
            <div className="flex items-center justify-between px-3 pb-2 pt-1.5">
              <p className="text-[10.5px] text-faint">
                {filtered.length} {filtered.length === 1 ? "task" : "tasks"}
                {tab === "active" ? " · completed tasks are hidden automatically" : ""}
              </p>
              {tab === "active" ? (
                <p className="hidden text-[10px] text-faint sm:block">
                  {filtered.filter((task) => task.dueDate && task.dueDate < today).length} overdue
                </p>
              ) : null}
            </div>
            <div className="divide-y divide-line/[0.05]">
              {filtered.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  subject={data.subjects.find((subject) => subject.id === task.subjectId)}
                  project={data.projects.find((project) => project.id === task.projectId)}
                  onOpen={() => showTask(task)}
                  onToggle={() => toggleTask(task)}
                  onEdit={() => openEdit(task)}
                  onArchive={() => {
                    actions.archiveTask(task.id);
                    toast.success("Task archived", "Restore it anytime from the Archived tab.");
                  }}
                  onRestore={() => {
                    actions.restoreTask(task.id);
                    toast.success("Task restored", "It is back in the Completed tab.");
                  }}
                  onDelete={() => setDeleteTarget(task)}
                />
              ))}
            </div>
          </Card>
        )
      ) : view === "board" ? (
        filtered.length === 0 ? (
          <Card className="p-4">{renderEmpty()}</Card>
        ) : (
          <TaskKanban
            tasks={filtered}
            subjects={data.subjects}
            projects={data.projects}
            onOpen={showTask}
          />
        )
      ) : (
        <TaskCalendar
          tasks={filtered.filter((task) => task.status !== "completed")}
          onOpen={showTask}
          onAddTask={(date) => openCreate(date)}
        />
      )}

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        task={editingTask}
        initialDate={initialDate}
      />

      <TaskDetailModal
        open={!!detailTask}
        task={detailTask}
        onClose={() => setDetailId(null)}
        onEdit={openEdit}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            actions.deleteTask(deleteTarget.id);
            toast.success("Task deleted", deleteTarget.title);
          }
          setDeleteTarget(null);
        }}
        title="Delete this task?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” will be permanently deleted. This cannot be undone. Archive it instead if you might need it later.`
            : ""
        }
        confirmLabel="Delete task"
      />
    </div>
  );
}
