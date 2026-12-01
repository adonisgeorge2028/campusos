"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import type { Project } from "@/types";
import type { ProjectFormValues } from "@/lib/validation";
import { parseWithSchema, projectFormSchema } from "@/lib/validation";
import { SUBJECT_COLORS, cn } from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

function defaultValues(): ProjectFormValues {
  return {
    name: "",
    description: "",
    status: "planning",
    priority: "medium",
    startDate: null,
    deadline: null,
    progress: 0,
    notes: "",
    color: SUBJECT_COLORS[0],
  };
}

export function ProjectFormModal({
  open,
  onClose,
  project = null,
}: {
  open: boolean;
  onClose: () => void;
  project?: Project | null;
}) {
  const { actions } = useCampus();
  const toast = useToast();
  const [values, setValues] = useState<ProjectFormValues>(defaultValues);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (project) {
      setValues({
        name: project.name,
        description: project.description,
        status: project.status,
        priority: project.priority,
        startDate: project.startDate,
        deadline: project.deadline,
        progress: project.progress,
        notes: project.notes,
        color: project.color,
      });
    } else {
      setValues(defaultValues());
    }
    setErrors({});
  }, [open, project]);

  const update = <K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = parseWithSchema(projectFormSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    if (project) {
      actions.updateProject(project.id, result.data);
      toast.success("Project updated", result.data.name);
    } else {
      actions.addProject({ ...result.data, milestones: [] });
      toast.success("Project created", result.data.name);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? "Edit project" : "New project"}
      description={
        project
          ? "Update scope, status, and timeline. Milestones live in the project view."
          : "Give the work a home. Tasks, milestones, and notes can be attached next."
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="project-form">
            {project ? "Save changes" : "Create project"}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} className="space-y-4">
        <Field label="Project name" htmlFor="project-name" error={errors.name}>
          <Input
            id="project-name"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            placeholder="e.g. Distributed Systems Lab"
            invalid={!!errors.name}
          />
        </Field>

        <Field label="Description" htmlFor="project-description" optional>
          <Textarea
            id="project-description"
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            rows={3}
            placeholder="What is this project trying to accomplish?"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status" htmlFor="project-status">
            <Select
              id="project-status"
              value={values.status}
              onChange={(event) => update("status", event.target.value as ProjectFormValues["status"])}
            >
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on_hold">On hold</option>
              <option value="completed">Completed</option>
            </Select>
          </Field>
          <Field label="Priority" htmlFor="project-priority">
            <Select
              id="project-priority"
              value={values.priority}
              onChange={(event) => update("priority", event.target.value as ProjectFormValues["priority"])}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
          </Field>
          <Field label="Start date" htmlFor="project-start" optional>
            <Input
              id="project-start"
              type="date"
              value={values.startDate ?? ""}
              onChange={(event) => update("startDate", event.target.value || null)}
            />
          </Field>
          <Field label="Deadline" htmlFor="project-deadline" optional>
            <Input
              id="project-deadline"
              type="date"
              value={values.deadline ?? ""}
              onChange={(event) => update("deadline", event.target.value || null)}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted">Project color</p>
            <div className="flex flex-wrap items-center gap-2">
              {SUBJECT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => update("color", color)}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full border transition-transform hover:scale-105",
                    values.color === color ? "border-white/40 ring-2 ring-white/10" : "border-transparent",
                  )}
                  style={{ backgroundColor: color }}
                  aria-label={`Use color ${color}`}
                  aria-pressed={values.color === color}
                >
                  {values.color === color ? <Check className="h-3.5 w-3.5 text-[#0a0a0c]" strokeWidth={3} /> : null}
                </button>
              ))}
            </div>
          </div>
          <Field
            label="Manual progress"
            htmlFor="project-progress"
            hint="Used when the project has no tasks or milestones."
          >
            <div className="flex items-center gap-3">
              <input
                id="project-progress"
                type="range"
                min={0}
                max={100}
                step={5}
                value={values.progress}
                onChange={(event) => update("progress", Number(event.target.value))}
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/[0.08] accent-[rgb(var(--accent))]"
              />
              <span className="w-10 text-right font-mono text-xs text-muted">{values.progress}%</span>
            </div>
          </Field>
        </div>

        <Field label="Project notes" htmlFor="project-notes" optional>
          <Textarea
            id="project-notes"
            value={values.notes}
            onChange={(event) => update("notes", event.target.value)}
            rows={3}
            placeholder="Decisions, constraints, links…"
          />
        </Field>
      </form>
    </Modal>
  );
}
