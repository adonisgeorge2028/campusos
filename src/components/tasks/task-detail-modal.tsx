"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  Pencil,
  Plus,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { Task } from "@/types";
import {
  PRIORITY_META,
  STATUS_META,
  cn,
  formatDate,
  formatDuration,
  formatFullDate,
  relativeDue,
  subjectProgress,
  todayISO,
  uid,
} from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/form";

export function TaskDetailModal({
  open,
  task,
  onClose,
  onEdit,
}: {
  open: boolean;
  task: Task | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
}) {
  const { data, actions } = useCampus();
  const toast = useToast();
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newSubtask, setNewSubtask] = useState("");

  useEffect(() => {
    if (!open) {
      setConfirmDelete(false);
      setNewSubtask("");
    }
  }, [open]);

  if (!data || !task) return null;

  const subject = data.subjects.find((item) => item.id === task.subjectId);
  const project = data.projects.find((item) => item.id === task.projectId);
  const completedSubtasks = task.subtasks.filter((subtask) => subtask.done).length;
  const overdue = task.dueDate !== null && task.dueDate < todayISO() && task.status !== "completed";
  const priority = PRIORITY_META[task.priority];
  const status = STATUS_META[task.status];

  const toggleSubtask = (id: string) => {
    actions.updateTask(task.id, {
      subtasks: task.subtasks.map((subtask) =>
        subtask.id === id ? { ...subtask, done: !subtask.done } : subtask,
      ),
    });
  };

  const addSubtask = () => {
    const title = newSubtask.trim();
    if (!title) return;
    actions.updateTask(task.id, {
      subtasks: [...task.subtasks, { id: uid("st"), title, done: false }],
    });
    setNewSubtask("");
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={task.archived ? "Archived task" : "Task details"}
        description={task.archived ? "This task is in your archive." : "Everything about this task in one place."}
        size="lg"
        footer={
          <>
            <div className="mr-auto flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="text-danger hover:bg-danger/10 hover:text-danger"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
              {task.status === "completed" && !task.archived ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    actions.archiveTask(task.id);
                    toast.success("Task archived", "Restore it anytime from the Archived tab.");
                    onClose();
                  }}
                >
                  <Archive className="h-3.5 w-3.5" />
                  Archive
                </Button>
              ) : null}
              {task.archived ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    actions.restoreTask(task.id);
                    toast.success("Task restored");
                    onClose();
                  }}
                >
                  <ArchiveRestore className="h-3.5 w-3.5" />
                  Restore
                </Button>
              ) : null}
            </div>
            <Button variant="secondary" size="sm" onClick={() => onEdit(task)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              variant={task.status === "completed" ? "secondary" : "primary"}
              size="sm"
              onClick={() => {
                actions.toggleTask(task.id);
                toast.success(
                  task.status === "completed" ? "Task reopened" : "Task completed",
                  task.title,
                );
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {task.status === "completed" ? "Reopen" : "Complete"}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className={priority.badge}>{priority.label} priority</Badge>
              <Badge className={status.badge}>{status.label}</Badge>
              {task.archived ? <Badge variant="outline">Archived</Badge> : null}
              <span
                className={cn(
                  "ml-auto inline-flex items-center gap-1.5 text-[11px]",
                  overdue ? "text-danger" : "text-faint",
                )}
              >
                <Calendar className="h-3.5 w-3.5" />
                {task.dueDate ? formatFullDate(task.dueDate) : "No due date"}
                {task.dueDate ? <span className="text-faint/60">· {relativeDue(task.dueDate)}</span> : null}
              </span>
            </div>
            <h2 className="mt-3 text-xl font-semibold leading-snug tracking-[-0.02em] text-fg">
              {task.title}
            </h2>
            {task.description ? (
              <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-muted">
                {task.description}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em] text-faint">
                <Tag className="h-3 w-3" /> Category
              </p>
              <p className="mt-1.5 truncate text-[12px] text-fg">{task.category}</p>
            </div>
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em] text-faint">
                <Clock className="h-3 w-3" /> Estimate
              </p>
              <p className="mt-1.5 text-[12px] text-fg">{formatDuration(task.estimatedMinutes)}</p>
            </div>
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <p className="text-[10px] uppercase tracking-[0.08em] text-faint">Created</p>
              <p className="mt-1.5 text-[12px] text-fg">{formatDate(task.createdAt.slice(0, 10))}</p>
            </div>
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <p className="text-[10px] uppercase tracking-[0.08em] text-faint">Subject</p>
              {subject ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/subjects?subject=${subject.id}`);
                  }}
                  className="mt-1.5 flex items-center gap-1.5 text-left text-[12px] text-fg hover:text-accent"
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subject.color }} />
                  <span className="truncate">{subject.code || subject.name}</span>
                </button>
              ) : (
                <p className="mt-1.5 text-[12px] text-faint">None</p>
              )}
            </div>
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <p className="text-[10px] uppercase tracking-[0.08em] text-faint">Project</p>
              {project ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/projects?project=${project.id}`);
                  }}
                  className="mt-1.5 flex items-center gap-1.5 text-left text-[12px] text-fg hover:text-accent"
                >
                  <FolderKanban className="h-3 w-3 shrink-0 text-faint" />
                  <span className="truncate">{project.name}</span>
                </button>
              ) : (
                <p className="mt-1.5 text-[12px] text-faint">None</p>
              )}
            </div>
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <p className="text-[10px] uppercase tracking-[0.08em] text-faint">Completed</p>
              <p className="mt-1.5 text-[12px] text-fg">
                {task.completedAt ? formatDate(task.completedAt.slice(0, 10)) : "Not yet"}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-line/[0.08] bg-white/[0.015] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted">Checklist</p>
              <span className="font-mono text-[10px] text-faint">
                {completedSubtasks}/{task.subtasks.length}
              </span>
            </div>
            {task.subtasks.length > 0 ? (
              <>
                <Progress
                  value={task.subtasks.length ? (completedSubtasks / task.subtasks.length) * 100 : 0}
                  className="mt-2"
                  tone={completedSubtasks === task.subtasks.length ? "success" : "accent"}
                />
                <ul className="mt-3 space-y-0.5">
                  {task.subtasks.map((subtask) => (
                    <li key={subtask.id} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5 hover:bg-white/[0.02]">
                      <Checkbox
                        checked={subtask.done}
                        onChange={() => toggleSubtask(subtask.id)}
                        label={`Toggle ${subtask.title}`}
                        size="sm"
                      />
                      <span
                        className={cn(
                          "flex-1 text-[12px]",
                          subtask.done ? "text-faint line-through" : "text-muted",
                        )}
                      >
                        {subtask.title}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          actions.updateTask(task.id, {
                            subtasks: task.subtasks.filter((item) => item.id !== subtask.id),
                          })
                        }
                        className="rounded p-1 text-faint opacity-0 transition-opacity hover:bg-white/[0.05] hover:text-danger focus:opacity-100 group-hover:opacity-100"
                        aria-label={`Remove subtask ${subtask.title}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-[11.5px] text-faint">No subtasks yet. Break the task into smaller steps.</p>
            )}
            <div className="mt-2.5 flex gap-2">
              <Input
                value={newSubtask}
                onChange={(event) => setNewSubtask(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSubtask();
                  }
                }}
                placeholder="Add a subtask…"
                className="h-8 text-xs"
                aria-label="New subtask"
              />
              <Button type="button" size="sm" variant="secondary" onClick={addSubtask} disabled={!newSubtask.trim()}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>
          </div>

          {task.notes ? (
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-faint">Notes</p>
              <p className="mt-1.5 whitespace-pre-line rounded-xl border border-line/[0.07] bg-white/[0.015] p-3.5 text-[12px] leading-relaxed text-muted">
                {task.notes}
              </p>
            </div>
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          actions.deleteTask(task.id);
          toast.success("Task deleted", task.title);
          setConfirmDelete(false);
          onClose();
        }}
        title="Delete this task?"
        description={`“${task.title}” will be permanently deleted. This cannot be undone. Consider archiving it instead if you may need it later.`}
        confirmLabel="Delete task"
      />
    </>
  );
}
