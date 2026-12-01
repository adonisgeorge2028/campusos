"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import type { Resource } from "@/types";
import type { ResourceFormValues } from "@/lib/validation";
import { parseWithSchema, resourceFormSchema } from "@/lib/validation";
import { RESOURCE_TYPE_META } from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

function defaultValues(subjectId: string | null): ResourceFormValues {
  return {
    name: "",
    url: "",
    type: "link",
    description: "",
    subjectId,
    projectId: null,
  };
}

export function ResourceFormModal({
  open,
  onClose,
  resource = null,
}: {
  open: boolean;
  onClose: () => void;
  resource?: Resource | null;
}) {
  const { data, actions } = useCampus();
  const toast = useToast();
  const [values, setValues] = useState<ResourceFormValues>(() => defaultValues(null));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (resource) {
      setValues({
        name: resource.name,
        url: resource.url,
        type: resource.type,
        description: resource.description,
        subjectId: resource.subjectId,
        projectId: resource.projectId,
      });
    } else {
      setValues(defaultValues(null));
    }
    setErrors({});
    setConfirmDelete(false);
  }, [open, resource]);

  const update = <K extends keyof ResourceFormValues>(key: K, value: ResourceFormValues[K]) => {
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
    const result = parseWithSchema(resourceFormSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    if (resource) {
      actions.updateResource(resource.id, result.data);
      toast.success("Resource updated", result.data.name);
    } else {
      actions.addResource(result.data);
      toast.success("Resource saved", result.data.name);
    }
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={resource ? "Edit resource" : "New resource"}
        description="Keep readings, recordings, repos, and references attached to the right course or project."
        size="lg"
        footer={
          <>
            {resource ? (
              <Button
                variant="ghost"
                className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            ) : null}
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="resource-form">
              {resource ? "Save changes" : "Add resource"}
            </Button>
          </>
        }
      >
        <form id="resource-form" onSubmit={submit} className="space-y-4">
          <Field label="Resource name" htmlFor="resource-name" error={errors.name}>
            <Input
              id="resource-name"
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="e.g. OS Lecture 12 — Virtual Memory"
              invalid={!!errors.name}
            />
          </Field>

          <Field label="URL" htmlFor="resource-url" error={errors.url} hint="Must start with http:// or https://">
            <Input
              id="resource-url"
              value={values.url}
              onChange={(event) => update("url", event.target.value)}
              placeholder="https://…"
              invalid={!!errors.url}
              inputMode="url"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" htmlFor="resource-type">
              <Select
                id="resource-type"
                value={values.type}
                onChange={(event) => update("type", event.target.value as ResourceFormValues["type"])}
              >
                {(Object.keys(RESOURCE_TYPE_META) as Array<keyof typeof RESOURCE_TYPE_META>).map(
                  (type) => (
                    <option key={type} value={type}>
                      {RESOURCE_TYPE_META[type].label}
                    </option>
                  ),
                )}
              </Select>
            </Field>
            <Field label="Subject" htmlFor="resource-subject" optional>
              <Select
                id="resource-subject"
                value={values.subjectId ?? ""}
                onChange={(event) => update("subjectId", event.target.value || null)}
              >
                <option value="">No subject</option>
                {data?.subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code ? `${subject.code} — ${subject.name}` : subject.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Project" htmlFor="resource-project" optional>
            <Select
              id="resource-project"
              value={values.projectId ?? ""}
              onChange={(event) => update("projectId", event.target.value || null)}
            >
              <option value="">No project</option>
              {data?.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Description" htmlFor="resource-description" optional>
            <Textarea
              id="resource-description"
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              rows={3}
              placeholder="Why is this useful? Which chapters or sections?"
            />
          </Field>
        </form>
      </Modal>

      {resource ? (
        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => {
            actions.deleteResource(resource.id);
            toast.success("Resource deleted", resource.name);
            setConfirmDelete(false);
            onClose();
          }}
          title="Delete this resource?"
          description={`“${resource.name}” will be removed from your library. The original link is not affected. This cannot be undone.`}
          confirmLabel="Delete resource"
        />
      ) : null}
    </>
  );
}
