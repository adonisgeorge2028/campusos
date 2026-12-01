"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Subject } from "@/types";
import { RESOURCE_TYPE_META, cn, formatDate, subjectProgress, todayISO } from "@/lib/utils";
import { renderMarkdown } from "@/lib/markdown";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function SubjectDetailModal({
  open,
  subject,
  onClose,
  onEdit,
}: {
  open: boolean;
  subject: Subject | null;
  onClose: () => void;
  onEdit: (subject: Subject) => void;
}) {
  const { data, actions } = useCampus();
  const toast = useToast();
  const router = useRouter();
  const [moduleTitle, setModuleTitle] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) {
      setModuleTitle("");
      setConfirmDelete(false);
    }
  }, [open]);

  if (!data || !subject) return null;

  const progress = subjectProgress(subject);
  const tasks = data.tasks.filter((task) => task.subjectId === subject.id);
  const activeTasks = tasks.filter((task) => !task.archived && task.status !== "completed");
  const resources = data.resources.filter((resource) => resource.subjectId === subject.id);
  const notes = data.notes.filter((note) => note.subjectId === subject.id);
  const projects = data.projects.filter((project) =>
    tasks.some((task) => task.projectId === project.id),
  );

  const addModule = () => {
    const title = moduleTitle.trim();
    if (!title) return;
    actions.addModule(subject.id, title);
    setModuleTitle("");
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={subject.code ? `${subject.code} · ${subject.name}` : subject.name}
        description={`${subject.semester}${subject.faculty ? ` · ${subject.faculty}` : ""}`}
        size="xl"
        footer={
          <>
            <Button
              variant="ghost"
              className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete subject
            </Button>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button variant="secondary" onClick={() => onEdit(subject)}>
              <Pencil className="h-4 w-4" />
              Edit details
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <div className="flex flex-col gap-4 rounded-xl border border-line/[0.07] bg-white/[0.015] p-4 sm:flex-row sm:items-center">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-semibold text-[#0a0a0c]"
              style={{ backgroundColor: subject.color }}
            >
              {subject.code ? subject.code.slice(-3) : subject.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold tracking-[-0.02em] text-fg">{subject.name}</h2>
                {subject.code ? <Badge variant="outline">{subject.code}</Badge> : null}
                <Badge variant="neutral">{subject.semester}</Badge>
              </div>
              {subject.description ? (
                <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">{subject.description}</p>
              ) : null}
            </div>
            <div className="w-full shrink-0 sm:w-40">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-faint">Course progress</span>
                <span className="font-mono text-fg">{progress}%</span>
              </div>
              <Progress value={progress} className="mt-2" />
              <p className="mt-1.5 text-[10px] text-faint">
                {subject.modules.length > 0
                  ? `${subject.modules.filter((module) => module.done).length} of ${subject.modules.length} modules`
                  : "Manual progress"}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-fg">Modules</h3>
                <span className="font-mono text-[10px] text-faint">{subject.modules.length}</span>
              </div>
              <div className="mt-2.5 space-y-1">
                {subject.modules.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line/10 px-3 py-6 text-center text-[11.5px] text-faint">
                    No modules yet. Add the units you need to cover.
                  </p>
                ) : (
                  subject.modules.map((module) => (
                    <div
                      key={module.id}
                      className="group flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-2 transition-colors hover:border-line/[0.07] hover:bg-white/[0.02]"
                    >
                      <Checkbox
                        checked={module.done}
                        onChange={() => actions.toggleModule(subject.id, module.id)}
                        label={`Toggle ${module.title}`}
                        size="sm"
                      />
                      <span
                        className={cn(
                          "flex-1 text-[12px]",
                          module.done ? "text-faint line-through" : "text-muted",
                        )}
                      >
                        {module.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => actions.deleteModule(subject.id, module.id)}
                        className="rounded p-1 text-faint opacity-0 transition-opacity hover:bg-white/[0.05] hover:text-danger group-hover:opacity-100"
                        aria-label={`Delete module ${module.title}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-2 flex gap-2">
                <Input
                  value={moduleTitle}
                  onChange={(event) => setModuleTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addModule();
                    }
                  }}
                  placeholder="Add a module…"
                  className="h-8 text-xs"
                  aria-label="New module title"
                />
                <Button type="button" size="sm" variant="secondary" onClick={addModule} disabled={!moduleTitle.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </section>

            <section>
              <h3 className="text-xs font-semibold text-fg">Open tasks</h3>
              <div className="mt-2.5 space-y-1">
                {activeTasks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line/10 px-3 py-6 text-center text-[11.5px] text-faint">
                    No open tasks for this subject.
                  </p>
                ) : (
                  activeTasks.slice(0, 6).map((task) => {
                    const overdue = task.dueDate !== null && task.dueDate < todayISO();
                    return (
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
                          <p className={cn("mt-0.5 text-[10px]", overdue ? "text-danger" : "text-faint")}>
                            {task.dueDate ? formatDate(task.dueDate) : "No due date"} · {task.category}
                          </p>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-line/[0.07] bg-white/[0.015] p-2.5">
                  <p className="font-mono text-[15px] text-fg">{activeTasks.length}</p>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-faint">Open tasks</p>
                </div>
                <div className="rounded-lg border border-line/[0.07] bg-white/[0.015] p-2.5">
                  <p className="font-mono text-[15px] text-fg">{resources.length}</p>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-faint">Resources</p>
                </div>
                <div className="rounded-lg border border-line/[0.07] bg-white/[0.015] p-2.5">
                  <p className="font-mono text-[15px] text-fg">{notes.length}</p>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-faint">Notes</p>
                </div>
              </div>
            </section>
          </div>

          {projects.length > 0 ? (
            <section>
              <h3 className="text-xs font-semibold text-fg">Linked projects</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {projects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      router.push(`/projects?project=${project.id}`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line/[0.08] bg-white/[0.02] px-2.5 py-1.5 text-[11px] text-muted transition-colors hover:border-line/[0.15] hover:text-fg"
                  >
                    <FolderKanban className="h-3 w-3" />
                    {project.name}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            <section>
              <h3 className="text-xs font-semibold text-fg">Resources</h3>
              <div className="mt-2.5 space-y-1">
                {resources.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line/10 px-3 py-5 text-center text-[11.5px] text-faint">
                    No resources linked yet.
                  </p>
                ) : (
                  resources.map((resource) => (
                    <a
                      key={resource.id}
                      href={resource.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-[11.5px] text-muted transition-colors hover:bg-white/[0.03] hover:text-fg"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0 text-faint" />
                      <span className="min-w-0 flex-1 truncate">{resource.name}</span>
                      <span className="shrink-0 text-[9.5px] text-faint">
                        {RESOURCE_TYPE_META[resource.type].label}
                      </span>
                    </a>
                  ))
                )}
              </div>
            </section>

            <section>
              <h3 className="text-xs font-semibold text-fg">Notes</h3>
              <div className="mt-2.5 space-y-1">
                {notes.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line/10 px-3 py-5 text-center text-[11.5px] text-faint">
                    No notes for this subject.
                  </p>
                ) : (
                  notes.map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push(`/notes?note=${note.id}`);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[11.5px] text-muted transition-colors hover:bg-white/[0.03] hover:text-fg"
                    >
                      <FileText className="h-3 w-3 shrink-0 text-faint" />
                      <span className="min-w-0 flex-1 truncate">{note.title}</span>
                    </button>
                  ))
                )}
              </div>
            </section>
          </div>

          <section>
            <h3 className="text-xs font-semibold text-fg">Syllabus</h3>
            {subject.syllabus.trim() ? (
              <div
                className="md-content mt-2 rounded-xl border border-line/[0.07] bg-white/[0.012] p-4"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(subject.syllabus) }}
              />
            ) : (
              <p className="mt-2 rounded-xl border border-dashed border-line/10 px-3 py-6 text-center text-[11.5px] text-faint">
                No syllabus added. Use Edit details to paste the course outline.
              </p>
            )}
          </section>

          {subject.modules.length === 0 ? (
            <p className="flex items-center gap-2 rounded-lg border border-line/[0.07] bg-white/[0.015] px-3 py-2 text-[10.5px] text-faint">
              <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
              Add modules to switch from manual progress to automatic module tracking.
            </p>
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          actions.deleteSubject(subject.id);
          toast.success("Subject deleted", "Linked tasks, notes, and resources were unlinked.");
          setConfirmDelete(false);
          onClose();
        }}
        title="Delete this subject?"
        description={`“${subject.name}” will be deleted. Tasks, notes, resources, and events linked to it will stay, but their subject association will be cleared. This cannot be undone.`}
        confirmLabel="Delete subject"
      />
    </>
  );
}
