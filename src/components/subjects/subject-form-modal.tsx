"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import type { Subject } from "@/types";
import type { SubjectFormValues } from "@/lib/validation";
import { parseWithSchema, subjectFormSchema } from "@/lib/validation";
import { SEMESTER_SUGGESTIONS, SUBJECT_COLORS, cn } from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";

function defaultValues(semester: string): SubjectFormValues {
  return {
    name: "",
    code: "",
    faculty: "",
    description: "",
    color: SUBJECT_COLORS[0],
    semester,
    progress: 0,
    syllabus: "",
  };
}

export function SubjectFormModal({
  open,
  onClose,
  subject = null,
}: {
  open: boolean;
  onClose: () => void;
  subject?: Subject | null;
}) {
  const { data, actions } = useCampus();
  const toast = useToast();
  const [values, setValues] = useState<SubjectFormValues>(() =>
    defaultValues(data?.subjects[0]?.semester ?? SEMESTER_SUGGESTIONS[0]),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (subject) {
      setValues({
        name: subject.name,
        code: subject.code,
        faculty: subject.faculty,
        description: subject.description,
        color: subject.color,
        semester: subject.semester,
        progress: subject.progress,
        syllabus: subject.syllabus,
      });
    } else {
      setValues(defaultValues(data?.subjects[0]?.semester ?? SEMESTER_SUGGESTIONS[0]));
    }
    setErrors({});
  }, [open, subject, data?.subjects]);

  const update = <K extends keyof SubjectFormValues>(key: K, value: SubjectFormValues[K]) => {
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
    const result = parseWithSchema(subjectFormSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    if (subject) {
      actions.updateSubject(subject.id, result.data);
      toast.success("Subject updated", result.data.name);
    } else {
      actions.addSubject({ ...result.data, modules: [] });
      toast.success("Subject created", result.data.name);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={subject ? "Edit subject" : "New subject"}
      description={
        subject
          ? "Update course details. Modules are managed in the subject view."
          : "Add a course for the current semester. Modules and resources can be added next."
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="subject-form">
            {subject ? "Save changes" : "Create subject"}
          </Button>
        </>
      }
    >
      <form id="subject-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Field label="Subject name" htmlFor="subject-name" error={errors.name}>
            <Input
              id="subject-name"
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="e.g. Operating Systems"
              invalid={!!errors.name}
            />
          </Field>
          <Field label="Code" htmlFor="subject-code" error={errors.code} optional>
            <Input
              id="subject-code"
              value={values.code}
              onChange={(event) => update("code", event.target.value)}
              placeholder="CS 314"
              invalid={!!errors.code}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Faculty" htmlFor="subject-faculty" error={errors.faculty} optional>
            <Input
              id="subject-faculty"
              value={values.faculty}
              onChange={(event) => update("faculty", event.target.value)}
              placeholder="Prof. Dana Whitfield"
            />
          </Field>
          <Field label="Semester" htmlFor="subject-semester" error={errors.semester}>
            <Input
              id="subject-semester"
              value={values.semester}
              onChange={(event) => update("semester", event.target.value)}
              placeholder="Fall 2026"
              list="semester-suggestions"
              invalid={!!errors.semester}
            />
            <datalist id="semester-suggestions">
              {SEMESTER_SUGGESTIONS.map((semester) => (
                <option key={semester} value={semester} />
              ))}
            </datalist>
          </Field>
        </div>

        <Field label="Description" htmlFor="subject-description" optional>
          <Textarea
            id="subject-description"
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            rows={2}
            placeholder="What does this course cover?"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted">Course color</p>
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
              <label className="relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-dashed border-line/20 text-[10px] text-faint hover:border-line/40">
                +
                <input
                  type="color"
                  value={values.color}
                  onChange={(event) => update("color", event.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label="Choose a custom course color"
                />
              </label>
            </div>
          </div>

          <Field label="Manual progress" htmlFor="subject-progress" hint="Used when the subject has no modules.">
            <div className="flex items-center gap-3">
              <input
                id="subject-progress"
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

        <Field
          label="Syllabus"
          htmlFor="subject-syllabus"
          optional
          hint="Markdown supported: headings, lists, bold, links."
        >
          <Textarea
            id="subject-syllabus"
            value={values.syllabus}
            onChange={(event) => update("syllabus", event.target.value)}
            rows={6}
            placeholder={"# Course policies\n\n- Midterm: 30%\n- Labs: 40%"}
            className="font-mono text-[12px]"
          />
        </Field>
      </form>
    </Modal>
  );
}
