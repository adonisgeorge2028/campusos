"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  FolderKanban,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Project } from "@/types";
import {
  PRIORITY_META,
  PROJECT_STATUS_META,
  cn,
  formatDate,
  formatDateRange,
  projectProgress,
  relativeDue,
  todayISO,
} from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TaskKanban } from "@/components/tasks/task-kanban";
import { TaskFormModal } from "@/components/tasks/task-form-modal";

type ProjectTab = "overview" | "board" | "milestones" | "notes";

export function ProjectDetailModal({
  open,
  project,
  onClose,
  onEdit,
}: {
  open: boolean;
  project: Project | null;
  onClose: () => void;
  onEdit: (project: Project) => void;
}) {
  const { data, actions } = useCampus();
  const toast = useToast();
  const router = useRouter();
  const [tab, setTab] = useState<ProjectTab>("overview");
  const [notesDraft, setNotesDraft] = useState("");
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDate, setMilestoneDate] = useState("");
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) {
      setTab("overview");
      setMilestoneTitle("");
      setMilestoneDate("");
      setTaskFormOpen(false);
      setConfirmDelete(false);
    }
  }, [open]);

  useEffect(() => {
    if (project) setNotesDraft(project.notes);
  }, [project?.id, project?.notes]);

  const projectTasks = useMemo(
    () => (project && data ? data.tasks.filter((task) => task.projectId === project.id && !task.archived) : []),
    [data, project],
  );

  if (!data || !project) return null;

  const activeTasks = projectTasks.filter((task) => task.status !== "completed");
  const completedTasks = projectTasks.filter((task) => task.status === "completed");
  const progress = projectProgress(project, data.tasks);
  const status = PROJECT_STATUS_META[project.status];
  const priority = PRIORITY_META[project.priority];
  const linkedNotes = data.notes.filter((note) => note.projectId === project.id);
  const notesDirty = notesDraft !== project.notes;
  const daysLeft = project.deadline
    ? Math.round(
        (new Date(`${project.deadline}T12:00:00`).getTime() - new Date(`${todayISO()}T12:00:00`).getTime()) /
          86_400_000,
      )
    : null;

  const addMilestone = () => {
    const title = milestoneTitle.trim();
    if (!title) return;
    actions.addMilestone(project.id, {
      title,
      dueDate: milestoneDate || null,
      done: false,
    });
    setMilestoneTitle("");
    setMilestoneDate("");
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={project.name}
        description={`${status.label} · ${projectTasks.length} tasks · ${project.milestones.length} milestones`}
        size="2xl"
        footer={
          <>
            <Button
              variant="ghost"
              className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete project
            </Button>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button variant="secondary" onClick={() => onEdit(project)}>
              <Pencil className="h-4 w-4" />
              Edit project
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: project.color }} />
              <Badge className={status.badge} dot={status.dot}>
                {status.label}
              </Badge>
              <Badge className={priority.badge}>{priority.label} priority</Badge>
              {project.deadline ? (
                <Badge variant={daysLeft !== null && daysLeft < 0 ? "danger" : daysLeft !== null && daysLeft <= 7 ? "warning" : "neutral"}>
                  <CalendarDays className="h-2.5 w-2.5" />
                  {daysLeft !== null && daysLeft < 0
                    ? `${Math.abs(daysLeft)}d overdue`
                    : daysLeft === 0
                      ? "Due today"
                      : `${daysLeft} days left`}
                </Badge>
              ) : null}
              <div className="ml-auto w-full sm:w-48">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-faint">Progress</span>
                  <span className="font-mono text-fg">{progress}%</span>
                </div>
                <Progress value={progress} className="mt-1.5 h-1.5" tone={progress === 100 ? "success" : "accent"} />
              </div>
            </div>
            {project.description ? (
              <p className="mt-3 max-w-3xl text-[12.5px] leading-relaxed text-muted">{project.description}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[10.5px] text-faint">
              <span>{formatDateRange(project.startDate, project.deadline)}</span>
              <span>
                {activeTasks.length} open · {completedTasks.length} done
              </span>
              <span>
                {project.milestones.filter((milestone) => milestone.done).length}/{project.milestones.length} milestones
              </span>
              <span>{linkedNotes.length} linked notes</span>
            </div>
          </div>

          <Tabs
            value={tab}
            onChange={(value) => setTab(value as ProjectTab)}
            tabs={[
              { value: "overview", label: "Overview" },
              { value: "board", label: "Board", count: activeTasks.length },
              { value: "milestones", label: "Milestones", count: project.milestones.length },
              { value: "notes", label: "Notes", count: linkedNotes.length },
            ]}
          />

          {tab === "overview" ? (
            <div className="grid gap-5 lg:grid-cols-2">
              <section>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-fg">Open tasks</h3>
                  <Button variant="ghost" size="sm" onClick={() => setTaskFormOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    Add task
                  </Button>
                </div>
                <div className="mt-2 space-y-1">
                  {activeTasks.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-line/10 px-3 py-8 text-center text-[11.5px] text-faint">
                      No open tasks. Add the next concrete step.
                    </p>
                  ) : (
                    activeTasks.slice(0, 8).map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-2 transition-colors hover:border-line/[0.07] hover:bg-white/[0.02]"
                      >
                        <Checkbox
                          checked={false}
                          onChange={() => {
                            actions.toggleTask(task.id);
                            toast.success("Task completed", task.title);
                          }}
                          label={`Complete ${task.title}`}
                          size="sm"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            router.push(`/tasks?task=${task.id}`);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-[11.5px] text-muted hover:text-fg">{task.title}</p>
                          <p className="mt-0.5 text-[9.5px] text-faint">
                            {task.dueDate ? relativeDue(task.dueDate) : "No due date"} · {task.category}
                          </p>
                        </button>
                        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", PRIORITY_META[task.priority].dot)} />
                      </div>
                    ))
                  )}
                </div>
                {completedTasks.length > 0 ? (
                  <p className="mt-3 text-[10px] text-faint">
                    {completedTasks.length} completed {completedTasks.length === 1 ? "task" : "tasks"} on this project.
                  </p>
                ) : null}
              </section>

              <section>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-fg">Milestones</h3>
                  <Button variant="ghost" size="sm" onClick={() => setTab("milestones")}>
                    Manage
                  </Button>
                </div>
                <div className="mt-2 space-y-1">
                  {project.milestones.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-line/10 px-3 py-8 text-center text-[11.5px] text-faint">
                      No milestones yet. Break the project into checkpoints.
                    </p>
                  ) : (
                    project.milestones.slice(0, 6).map((milestone) => (
                      <div
                        key={milestone.id}
                        className="flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-2 hover:bg-white/[0.02]"
                      >
                        {milestone.done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-faint" />
                        )}
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-[11.5px]",
                            milestone.done ? "text-faint line-through" : "text-muted",
                          )}
                        >
                          {milestone.title}
                        </span>
                        <span className="shrink-0 text-[9.5px] text-faint">
                          {milestone.dueDate ? formatDate(milestone.dueDate) : "No date"}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-5 rounded-xl border border-line/[0.07] bg-white/[0.015] p-3.5">
                  <h3 className="text-xs font-semibold text-fg">Linked notes</h3>
                  <div className="mt-2 space-y-1">
                    {linkedNotes.length === 0 ? (
                      <p className="text-[11px] text-faint">No notes linked to this project yet.</p>
                    ) : (
                      linkedNotes.map((note) => (
                        <button
                          key={note.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            router.push(`/notes?note=${note.id}`);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-[11.5px] text-muted hover:bg-white/[0.03] hover:text-fg"
                        >
                          <FileText className="h-3 w-3 shrink-0 text-faint" />
                          <span className="truncate">{note.title}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </section>
            </div>
          ) : null}

          {tab === "board" ? (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[11px] text-faint">
                  Drag project tasks between columns. Completed tasks leave the board.
                </p>
                <Button variant="secondary" size="sm" onClick={() => setTaskFormOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  New task
                </Button>
              </div>
              {projectTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line/10 px-4 py-12 text-center">
                  <FolderKanban className="mx-auto h-5 w-5 text-faint" />
                  <p className="mt-2 text-[12px] font-medium text-fg">This project has no tasks</p>
                  <p className="mt-1 text-[11px] text-faint">Add a task to start the board.</p>
                  <Button className="mt-3" variant="secondary" size="sm" onClick={() => setTaskFormOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    Add first task
                  </Button>
                </div>
              ) : (
                <TaskKanban
                  tasks={projectTasks.filter((task) => task.status !== "completed")}
                  subjects={data.subjects}
                  projects={data.projects}
                  onOpen={(task) => {
                    onClose();
                    router.push(`/tasks?task=${task.id}`);
                  }}
                />
              )}
            </div>
          ) : null}

          {tab === "milestones" ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3.5">
                <p className="text-xs font-medium text-muted">Add a milestone</p>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={milestoneTitle}
                    onChange={(event) => setMilestoneTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addMilestone();
                      }
                    }}
                    placeholder="e.g. Finish evaluation section"
                    className="h-9 flex-1"
                    aria-label="Milestone title"
                  />
                  <Input
                    type="date"
                    value={milestoneDate}
                    onChange={(event) => setMilestoneDate(event.target.value)}
                    className="h-9 sm:w-[160px]"
                    aria-label="Milestone due date"
                  />
                  <Button variant="secondary" size="md" onClick={addMilestone} disabled={!milestoneTitle.trim()}>
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                {project.milestones.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line/10 px-4 py-10 text-center text-[11.5px] text-faint">
                    No milestones yet. Add checkpoints to make progress visible.
                  </p>
                ) : (
                  project.milestones.map((milestone) => {
                    const overdue =
                      milestone.dueDate !== null && milestone.dueDate < todayISO() && !milestone.done;
                    return (
                      <div
                        key={milestone.id}
                        className="group flex items-center gap-3 rounded-xl border border-line/[0.07] bg-white/[0.015] px-3 py-2.5"
                      >
                        <Checkbox
                          checked={milestone.done}
                          onChange={() => actions.toggleMilestone(project.id, milestone.id)}
                          label={`Toggle ${milestone.title}`}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "text-[12px]",
                              milestone.done ? "text-faint line-through" : "text-muted",
                            )}
                          >
                            {milestone.title}
                          </p>
                          <p className={cn("mt-0.5 text-[9.5px]", overdue ? "text-danger" : "text-faint")}>
                            {milestone.dueDate ? relativeDue(milestone.dueDate) : "No due date"}
                          </p>
                        </div>
                        <Badge variant={milestone.done ? "success" : overdue ? "danger" : "outline"}>
                          {milestone.done ? "Done" : overdue ? "Overdue" : "Open"}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => actions.deleteMilestone(project.id, milestone.id)}
                          className="rounded p-1 text-faint opacity-0 transition-opacity hover:bg-white/[0.05] hover:text-danger group-hover:opacity-100"
                          aria-label={`Delete milestone ${milestone.title}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}

          {tab === "notes" ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <section>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-fg">Project notes</h3>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!notesDirty}
                    onClick={() => {
                      actions.updateProject(project.id, { notes: notesDraft });
                      toast.success("Project notes saved");
                    }}
                  >
                    {notesDirty ? "Save notes" : "Saved"}
                  </Button>
                </div>
                <textarea
                  value={notesDraft}
                  onChange={(event) => setNotesDraft(event.target.value)}
                  rows={12}
                  placeholder="Decisions, constraints, links, and next-step thinking…"
                  className="mt-2 w-full resize-y rounded-xl border border-line/10 bg-surface-2/60 px-3 py-2.5 text-[12.5px] leading-relaxed text-fg placeholder:text-faint focus:border-accent/45 focus:outline-none focus:ring-2 focus:ring-accent/15"
                  aria-label="Project notes"
                />
              </section>
              <section>
                <h3 className="text-xs font-semibold text-fg">Linked notes</h3>
                <div className="mt-2 space-y-1.5">
                  {linkedNotes.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-line/10 px-3 py-8 text-center text-[11.5px] text-faint">
                      No linked notes. Create a note and assign this project to see it here.
                    </p>
                  ) : (
                    linkedNotes.map((note) => (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push(`/notes?note=${note.id}`);
                        }}
                        className="flex w-full items-start gap-2 rounded-xl border border-line/[0.07] bg-white/[0.015] p-2.5 text-left transition-colors hover:border-line/[0.14]"
                      >
                        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11.5px] text-fg">{note.title}</span>
                          <span className="mt-0.5 block text-[9.5px] text-faint">
                            Updated {formatDate(note.updatedAt.slice(0, 10))}
                          </span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-faint" />
                      </button>
                    ))
                  )}
                </div>
              </section>
            </div>
          ) : null}
        </div>
      </Modal>

      <TaskFormModal
        open={taskFormOpen}
        onClose={() => setTaskFormOpen(false)}
        initialProjectId={project.id}
      />

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          actions.deleteProject(project.id);
          toast.success("Project deleted", "Linked tasks and notes were kept and unlinked.");
          setConfirmDelete(false);
          onClose();
        }}
        title="Delete this project?"
        description={`“${project.name}” will be deleted. Its tasks, notes, and resources will stay, but their project association will be cleared. This cannot be undone.`}
        confirmLabel="Delete project"
      />
    </>
  );
}
