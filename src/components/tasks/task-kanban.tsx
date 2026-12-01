"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  FolderKanban,
  GripVertical,
  MoreHorizontal,
  MoveRight,
} from "lucide-react";
import type { Project, Subject, Task, TaskStatus } from "@/types";
import { PRIORITY_META, cn, formatDuration, relativeDue, todayISO } from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Dropdown, DropdownItem } from "@/components/ui/dropdown";

const COLUMNS: Array<{ status: TaskStatus; title: string; description: string }> = [
  { status: "todo", title: "To do", description: "Ready to start" },
  { status: "in_progress", title: "In progress", description: "Actively moving" },
];

function BoardCard({
  task,
  subject,
  project,
  onOpen,
  onMove,
  draggable,
  onDragStart,
  onDragEnd,
}: {
  task: Task;
  subject?: Subject;
  project?: Project;
  onOpen: () => void;
  onMove: (status: TaskStatus) => void;
  draggable: boolean;
  onDragStart: (event: React.DragEvent) => void;
  onDragEnd: () => void;
}) {
  const priority = PRIORITY_META[task.priority];
  const overdue = task.dueDate !== null && task.dueDate < todayISO();
  const subtaskDone = task.subtasks.filter((subtask) => subtask.done).length;

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="group cursor-grab rounded-xl border border-line/[0.08] bg-surface/80 p-3.5 transition-all hover:border-line/[0.15] hover:bg-surface-2/80 active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-1.5">
            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", priority.dot)} />
            <span className="truncate text-[10px] uppercase tracking-[0.07em] text-faint">
              {task.category}
            </span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-[12.5px] font-medium leading-snug text-fg group-hover:text-accent">
            {task.title}
          </p>
        </button>
        <div onClick={(event) => event.stopPropagation()} className="shrink-0">
          <Dropdown
            align="end"
            label={`Actions for ${task.title}`}
            trigger={
              <span className="flex h-6 w-6 items-center justify-center rounded-md text-faint hover:bg-white/[0.06] hover:text-fg">
                <MoreHorizontal className="h-3.5 w-3.5" />
              </span>
            }
          >
            <DropdownItem onClick={onOpen}>Open details</DropdownItem>
            {task.status === "todo" ? (
              <DropdownItem icon={<MoveRight />} onClick={() => onMove("in_progress")}>
                Move to In progress
              </DropdownItem>
            ) : (
              <DropdownItem icon={<MoveRight />} onClick={() => onMove("todo")}>
                Move to To do
              </DropdownItem>
            )}
            <DropdownItem icon={<CheckCircle2 />} onClick={() => onMove("completed")}>
              Mark complete
            </DropdownItem>
          </Dropdown>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {subject ? (
          <Badge variant="outline">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
            {subject.code || subject.name}
          </Badge>
        ) : null}
        {project ? (
          <Badge variant="outline">
            <FolderKanban className="h-2.5 w-2.5" />
            {project.name.length > 18 ? `${project.name.slice(0, 18)}…` : project.name}
          </Badge>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/[0.06] pt-2.5 text-[10px] text-faint">
        <span className={cn("flex items-center gap-1", overdue && "text-danger")}>
          <Clock className="h-2.5 w-2.5" />
          {relativeDue(task.dueDate)}
        </span>
        <span className="flex items-center gap-2">
          {task.subtasks.length > 0 ? (
            <span>
              {subtaskDone}/{task.subtasks.length}
            </span>
          ) : null}
          {task.estimatedMinutes ? <span>{formatDuration(task.estimatedMinutes)}</span> : null}
          <GripVertical className="h-3 w-3 text-faint/50" />
        </span>
      </div>
    </div>
  );
}

export function TaskKanban({
  tasks,
  subjects,
  projects,
  onOpen,
}: {
  tasks: Task[];
  subjects: Subject[];
  projects: Project[];
  onOpen: (task: Task) => void;
}) {
  const { actions } = useCampus();
  const toast = useToast();
  const [dragging, setDragging] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);

  const move = (task: Task, status: TaskStatus) => {
    if (task.status === status) return;
    actions.updateTask(task.id, { status });
    if (status === "completed") {
      toast.success("Task completed", task.title);
    } else {
      toast.success("Task moved", `${task.title} → ${status === "todo" ? "To do" : "In progress"}`);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {COLUMNS.map((column) => {
        const columnTasks = tasks.filter((task) => task.status === column.status);
        return (
          <div
            key={column.status}
            onDragOver={(event) => {
              event.preventDefault();
              setOverColumn(column.status);
            }}
            onDragLeave={(event) => {
              if (event.currentTarget === event.target) setOverColumn(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setOverColumn(null);
              const task = tasks.find((item) => item.id === dragging);
              if (task) move(task, column.status);
              setDragging(null);
            }}
            className={cn(
              "rounded-2xl border border-line/[0.07] bg-surface/40 p-3 transition-colors",
              overColumn === column.status && "border-accent/30 bg-accent/[0.035]",
            )}
          >
            <div className="flex items-center justify-between px-1 pb-3">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    column.status === "todo" ? "bg-faint" : "bg-accent",
                  )}
                />
                <h3 className="text-[12px] font-semibold text-fg">{column.title}</h3>
                <span className="rounded bg-white/[0.05] px-1.5 font-mono text-[10px] text-faint">
                  {columnTasks.length}
                </span>
              </div>
              <span className="text-[10px] text-faint">{column.description}</span>
            </div>

            <div className="min-h-[220px] space-y-2">
              {columnTasks.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title={column.status === "todo" ? "Nothing queued" : "Nothing in motion"}
                  description={
                    column.status === "todo"
                      ? "Add a task or move one back from In progress."
                      : "Drag a task here when you start working on it."
                  }
                  compact
                  className="h-[200px]"
                />
              ) : (
                columnTasks.map((task) => (
                  <BoardCard
                    key={task.id}
                    task={task}
                    subject={subjects.find((subject) => subject.id === task.subjectId)}
                    project={projects.find((project) => project.id === task.projectId)}
                    onOpen={() => onOpen(task)}
                    onMove={(status) => move(task, status)}
                    draggable
                    onDragStart={(event) => {
                      setDragging(task.id);
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", task.id);
                    }}
                    onDragEnd={() => {
                      setDragging(null);
                      setOverColumn(null);
                    }}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
      <p className="text-[10.5px] text-faint md:col-span-2">
        Drag cards between columns, or use a card's menu. Completed tasks leave the board and appear under the
        Completed tab.
      </p>
    </div>
  );
}
