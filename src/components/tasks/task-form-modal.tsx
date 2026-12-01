"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import type { Subtask, Task } from "@/types";
import type { TaskFormValues } from "@/lib/validation";
import { parseWithSchema, taskFormSchema } from "@/lib/validation";
import { TASK_CATEGORIES, cn, todayISO, uid } from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";

function emptyValues(
  initialDate: string | null,
  initialProjectId: string | null,
  initialSubjectId: string | null,
): TaskFormValues {
  return {
    title: "",
    description: "",
    priority: "medium",
    status: "todo",
    dueDate: initialDate,
    category: initialProjectId ? "Project" : "Assignment",
    subjectId: initialSubjectId,
    projectId: initialProjectId,
    estimatedMinutes: null,
    notes: "",
  };
}

export function TaskFormModal({
  open,
  onClose,
  task = null,
  initialDate = null,
  initialProjectId = null,
  initialSubjectId = null,
}: {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  initialDate?: string | null;
  initialProjectId?: string | null;
  initialSubjectId?: string | null;
}) {
  const { data, actions } = useCampus();
  const toast = useToast();
  const [values, setValues] = useState<TaskFormValues>(() =>
    emptyValues(initialDate, initialProjectId, initialSubjectId),
  );
  const [estimate, setEstimate] = useState("");
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const subjects = useMemo(() => data?.subjects ?? [], [data?.subjects]);
  const projects = useMemo(() => data?.projects ?? [], [data?.projects]);

  useEffect(() => {
    if (!open) return;
    if (task) {
      setValues({
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: task.status,
        dueDate: task.dueDate,
        category: task.category,
        subjectId: task.subjectId,
        projectId: task.projectId,
        estimatedMinutes: task.estimatedMinutes,
        notes: task.notes,
      });
      setEstimate(task.estimatedMinutes ? String(task.estimatedMinutes) : "");
      setSubtasks(task.subtasks);
    } else {
      setValues(emptyValues(initialDate, initialProjectId, initialSubjectId));
      setEstimate("");
      setSubtasks([]);
    }
    setSubtaskTitle("");
    setErrors({});
  }, [open, task, initialDate, initialProjectId, initialSubjectId]);

  const update = <K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const addSubtask = () => {
    const title = subtaskTitle.trim();
    if (!title) return;
    setSubtasks((current) => [...current, { id: uid("st"), title, done: false }]);
    setSubtaskTitle("");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const estimateValue =
      estimate.trim() === "" ? null : Number.isFinite(Number(estimate)) ? Number(estimate) : Number.NaN;
    const payload = { ...values, estimatedMinutes: estimateValue };
    const result = parseWithSchema(taskFormSchema, payload);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    const clean = result.data;
    if (task) {
      actions.updateTask(task.id, { ...clean, subtasks });
      toast.success("Task updated", clean.title);
    } else {
      actions.addTask({ ...clean, subtasks, archived: false });
      toast.success("Task created", clean.title);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? "Edit task" : "New task"}
      description={
        task
          ? "Update details, schedule, or checklist."
          : "Capture the work now. You can refine the details later."
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="task-form">
            {task ? "Save changes" : "Create task"}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} className="space-y-4">
        {errors._form ? (
          <p className="rounded-lg border border-danger/20 bg-danger/[0.06] px-3 py-2 text-xs text-danger">
            {errors._form}
          </p>
        ) : null}

        <Field label="Task title" htmlFor="task-title" error={errors.title}>
          <Input
            id="task-title"
            value={values.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="e.g. Finish OS Lab 3 write-up"
            invalid={!!errors.title}
            maxLength={160}
          />
        </Field>

        <Field label="Description" htmlFor="task-description" optional>
          <Textarea
            id="task-description"
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="What exactly needs to be done?"
            rows={2}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority" htmlFor="task-priority">
            <Select
              id="task-priority"
              value={values.priority}
              onChange={(event) => update("priority", event.target.value as TaskFormValues["priority"])}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
          </Field>
          <Field label="Status" htmlFor="task-status">
            <Select
              id="task-status"
              value={values.status}
              onChange={(event) => update("status", event.target.value as TaskFormValues["status"])}
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </Select>
          </Field>
          <Field label="Due date" htmlFor="task-due" error={errors.dueDate}>
            <div className="flex gap-2">
              <Input
                id="task-due"
                type="date"
                value={values.dueDate ?? ""}
                onChange={(event) => update("dueDate", event.target.value || null)}
                invalid={!!errors.dueDate}
              />
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => update("dueDate", todayISO())}
                className="shrink-0 px-2.5 text-[11px]"
              >
                Today
              </Button>
            </div>
          </Field>
          <Field label="Estimated minutes" htmlFor="task-estimate" error={errors.estimatedMinutes} optional>
            <Input
              id="task-estimate"
              type="number"
              min={0}
              max={1440}
              step={5}
              value={estimate}
              onChange={(event) => {
                setEstimate(event.target.value);
                setErrors((current) => {
                  if (!current.estimatedMinutes) return current;
                  const next = { ...current };
                  delete next.estimatedMinutes;
                  return next;
                });
              }}
              placeholder="e.g. 90"
              invalid={!!errors.estimatedMinutes}
            />
          </Field>
          <Field label="Category" htmlFor="task-category">
            <Select
              id="task-category"
              value={values.category}
              onChange={(event) => update("category", event.target.value)}
            >
              {TASK_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Subject" htmlFor="task-subject" optional>
            <Select
              id="task-subject"
              value={values.subjectId ?? ""}
              onChange={(event) => update("subjectId", event.target.value || null)}
            >
              <option value="">No subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code ? `${subject.code} — ${subject.name}` : subject.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Project" htmlFor="task-project" optional className="sm:col-span-2">
            <Select
              id="task-project"
              value={values.projectId ?? ""}
              onChange={(event) => update("projectId", event.target.value || null)}
            >
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="rounded-xl border border-line/[0.08] bg-white/[0.015] p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Subtasks</p>
            <span className="font-mono text-[10px] text-faint">
              {subtasks.filter((subtask) => subtask.done).length}/{subtasks.length}
            </span>
          </div>
          {subtasks.length > 0 ? (
            <ul className="mt-2.5 space-y-1">
              {subtasks.map((subtask) => (
                <li key={subtask.id} className="flex items-center gap-2.5 rounded-lg px-1 py-1">
                  <Checkbox
                    checked={subtask.done}
                    onChange={(checked) =>
                      setSubtasks((current) =>
                        current.map((item) =>
                          item.id === subtask.id ? { ...item, done: checked } : item,
                        ),
                      )
                    }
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
                      setSubtasks((current) => current.filter((item) => item.id !== subtask.id))
                    }
                    className="rounded p-1 text-faint hover:bg-white/[0.05] hover:text-danger"
                    aria-label={`Remove subtask ${subtask.title}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-2 flex gap-2">
            <Input
              value={subtaskTitle}
              onChange={(event) => setSubtaskTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="Add a subtask…"
              className="h-8 text-xs"
              aria-label="New subtask title"
            />
            <Button type="button" size="sm" variant="secondary" onClick={addSubtask} disabled={!subtaskTitle.trim()}>
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>
        </div>

        <Field label="Notes" htmlFor="task-notes" optional>
          <Textarea
            id="task-notes"
            value={values.notes}
            onChange={(event) => update("notes", event.target.value)}
            placeholder="Links, context, reminders…"
            rows={2}
          />
        </Field>
      </form>
    </Modal>
  );
}
