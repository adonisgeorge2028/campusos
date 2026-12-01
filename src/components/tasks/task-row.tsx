"use client";

import {
  Archive,
  ArchiveRestore,
  CheckCircle2,
  Clock,
  FolderKanban,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { Project, Subject, Task } from "@/types";
import {
  PRIORITY_META,
  cn,
  formatDuration,
  isToday,
  relativeDue,
  todayISO,
} from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";

export function TaskRow({
  task,
  subject,
  project,
  onOpen,
  onToggle,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: {
  task: Task;
  subject?: Subject;
  project?: Project;
  onOpen: () => void;
  onToggle: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  const overdue = task.dueDate !== null && task.dueDate < todayISO() && task.status !== "completed";
  const completed = task.status === "completed";
  const priority = PRIORITY_META[task.priority];
  const subtaskDone = task.subtasks.filter((subtask) => subtask.done).length;

  return (
    <div
      className={cn(
        "group flex items-start gap-3 rounded-xl border border-transparent px-3 py-3 transition-colors hover:border-line/[0.07] hover:bg-white/[0.025]",
        completed && "opacity-70 hover:opacity-100",
      )}
    >
      <div className="pt-0.5">
        <Checkbox
          checked={completed}
          onChange={onToggle}
          label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
        />
      </div>

      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left focus-visible:outline-none">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={cn(
              "text-[13px] font-medium leading-snug text-fg transition-colors group-hover:text-accent",
              completed && "line-through decoration-line/40",
            )}
          >
            {task.title}
          </span>
          <Badge className={priority.badge}>{priority.label}</Badge>
          {task.archived ? <Badge variant="outline">Archived</Badge> : null}
          {task.status === "in_progress" ? (
            <Badge variant="accent">In progress</Badge>
          ) : null}
        </div>
        {task.description ? (
          <p className="mt-1 line-clamp-1 text-[11.5px] text-faint">{task.description}</p>
        ) : null}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-faint">
          {subject ? (
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
              {subject.code || subject.name}
            </span>
          ) : null}
          {project ? (
            <span className="inline-flex items-center gap-1">
              <FolderKanban className="h-2.5 w-2.5" />
              {project.name}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <span className="h-1 w-1 rounded-full bg-faint/50" />
            {task.category}
          </span>
          {task.subtasks.length > 0 ? (
            <span>
              {subtaskDone}/{task.subtasks.length} subtasks
            </span>
          ) : null}
          {task.estimatedMinutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-2.5 w-2.5" />
              {formatDuration(task.estimatedMinutes)}
            </span>
          ) : null}
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
        <span
          className={cn(
            "hidden whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10.5px] font-medium sm:block",
            overdue
              ? "bg-danger/10 text-danger"
              : isToday(task.dueDate)
                ? "bg-accent/10 text-accent"
                : "text-faint",
          )}
        >
          {task.dueDate ? relativeDue(task.dueDate) : "No date"}
        </span>
        <div onClick={(event) => event.stopPropagation()}>
          <Dropdown
            align="end"
            label={`Actions for ${task.title}`}
            trigger={
              <span className="flex h-7 w-7 items-center justify-center rounded-lg text-faint transition-colors hover:bg-white/[0.06] hover:text-fg">
                <MoreHorizontal className="h-4 w-4" />
              </span>
            }
          >
            <DropdownItem icon={<Pencil />} onClick={onEdit}>
              Edit task
            </DropdownItem>
            <DropdownItem
              icon={completed ? <RotateCcw /> : <CheckCircle2 />}
              onClick={onToggle}
            >
              {completed ? "Reopen task" : "Mark complete"}
            </DropdownItem>
            {task.archived ? (
              <DropdownItem icon={<ArchiveRestore />} onClick={onRestore}>
                Restore from archive
              </DropdownItem>
            ) : completed ? (
              <DropdownItem icon={<Archive />} onClick={onArchive}>
                Archive task
              </DropdownItem>
            ) : null}
            <DropdownSeparator />
            <DropdownItem icon={<Trash2 />} onClick={onDelete} danger>
              Delete permanently
            </DropdownItem>
          </Dropdown>
        </div>
      </div>
    </div>
  );
}
