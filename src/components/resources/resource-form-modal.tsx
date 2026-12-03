"use client";

import { useEffect, useRef, useState } from "react";
import {
  Download,
  FileText,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Resource } from "@/types";
import type { ResourceFormValues } from "@/lib/validation";
import { parseWithSchema, resourceFormSchema } from "@/lib/validation";
import { RESOURCE_TYPE_META, cn } from "@/lib/utils";
import { formatBytes } from "@/lib/storage";
import {
  MAX_RESOURCE_FILE_BYTES,
  RESOURCE_FILE_ACCEPT,
} from "@/lib/resource-file-config";
import {
  deleteResourceFile,
  downloadResourceFile,
  resourceTypeForFile,
  uploadResourceFile,
  validateResourceFile,
} from "@/lib/resource-files";
import { useCampus } from "@/hooks/use-campus-store";
import { useAuth } from "@/components/providers/auth-provider";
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
  const auth = useAuth();
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<ResourceFormValues>(() => defaultValues(null));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stagedFile, setStagedFile] = useState<File | null>(null);
  const [removeExisting, setRemoveExisting] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const existingFile = resource?.file && !removeExisting ? resource.file : null;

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
    setStagedFile(null);
    setRemoveExisting(false);
    setFileError(null);
    setDragActive(false);
    setBusy(false);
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

  const chooseFile = (file: File | null | undefined) => {
    if (!file) return;
    const invalid = validateResourceFile(file);
    if (invalid) {
      setFileError(invalid);
      return;
    }
    setStagedFile(file);
    setRemoveExisting(false);
    setFileError(null);
    update("type", resourceTypeForFile(file));
    if (!values.name.trim()) {
      update("name", file.name.replace(/\.[^.]+$/, "").slice(0, 160));
    }
  };

  const saveFile = async (file: NonNullable<Resource["file"]>) => {
    try {
      await downloadResourceFile(file);
    } catch (cause) {
      toast.error(
        "Could not download the file",
        cause instanceof Error ? cause.message : "The file is unavailable.",
      );
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;

    const result = parseWithSchema(resourceFormSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }

    const hasFile = Boolean(stagedFile || existingFile);
    if (!result.data.url && !hasFile) {
      setErrors({ url: "Add a link or attach a file." });
      return;
    }

    setBusy(true);
    setFileError(null);
    try {
      if (resource) {
        actions.updateResource(resource.id, result.data);

        if (stagedFile) {
          const uploaded = await uploadResourceFile(stagedFile, resource.id, auth.mode);
          actions.updateResource(resource.id, { file: uploaded });
          if (resource.file) {
            void deleteResourceFile(resource.file).catch(() => undefined);
          }
        } else if (removeExisting && resource.file) {
          actions.updateResource(resource.id, { file: null });
          void deleteResourceFile(resource.file).catch(() => undefined);
        }

        toast.success("Resource updated", result.data.name);
      } else {
        const id = actions.addResource(result.data);
        if (stagedFile) {
          try {
            const uploaded = await uploadResourceFile(stagedFile, id, auth.mode);
            actions.updateResource(id, { file: uploaded });
          } catch (cause) {
            toast.error(
              "Resource saved without the file",
              `${
                cause instanceof Error ? cause.message : "The upload failed."
              } Edit the resource to try attaching it again.`,
            );
            onClose();
            return;
          }
        }
        toast.success("Resource saved", result.data.name);
      }
      onClose();
    } catch (cause) {
      setFileError(
        cause instanceof Error ? cause.message : "Could not process the file.",
      );
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    if (!busy) onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={close}
        title={resource ? "Edit resource" : "New resource"}
        description="Keep readings, recordings, repos, and references attached to the right course or project. You can attach a file, save a link, or both."
        size="lg"
        footer={
          <>
            {resource ? (
              <Button
                variant="ghost"
                className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            ) : null}
            <Button variant="ghost" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="resource-form" loading={busy}>
              {busy ? "Saving…" : resource ? "Save changes" : "Add resource"}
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

          <Field
            label="Attached file"
            optional
            hint={`PDF, slides, images, code, audio, or video — up to ${formatBytes(
              MAX_RESOURCE_FILE_BYTES,
            )}.`}
          >
            <input
              ref={fileInput}
              type="file"
              accept={RESOURCE_FILE_ACCEPT}
              className="hidden"
              onChange={(event) => {
                chooseFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />

            {stagedFile ? (
              <div className="flex items-center gap-3 rounded-xl border border-accent/25 bg-accent/[0.06] px-3 py-2.5">
                <FileText className="h-4 w-4 shrink-0 text-accent" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-fg">{stagedFile.name}</p>
                  <p className="text-[10.5px] text-faint">
                    {formatBytes(stagedFile.size)} · will upload when you save
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Remove file"
                  className="rounded-md p-1 text-faint transition-colors hover:bg-white/[0.06] hover:text-fg"
                  onClick={() => setStagedFile(null)}
                  disabled={busy}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : existingFile ? (
              <div className="flex items-center gap-3 rounded-xl border border-line/12 bg-surface-2/50 px-3 py-2.5">
                <FileText className="h-4 w-4 shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-fg">{existingFile.name}</p>
                  <p className="text-[10.5px] text-faint">
                    {formatBytes(existingFile.size)} · attached
                  </p>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium text-muted transition-colors hover:bg-white/[0.05] hover:text-accent"
                  onClick={() => void saveFile(existingFile)}
                  disabled={busy}
                >
                  Download
                  <Download className="h-2.5 w-2.5" />
                </button>
                <button
                  type="button"
                  aria-label="Remove attached file"
                  className="rounded-md p-1 text-faint transition-colors hover:bg-danger/10 hover:text-danger"
                  onClick={() => {
                    setRemoveExisting(true);
                    setFileError(null);
                  }}
                  disabled={busy}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  chooseFile(event.dataTransfer.files?.[0]);
                }}
                disabled={busy}
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 py-5 text-center transition-colors",
                  dragActive
                    ? "border-accent/50 bg-accent/[0.08]"
                    : "border-line/15 bg-surface-2/30 hover:border-accent/35 hover:bg-surface-2/60",
                )}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] text-muted">
                  <Upload className="h-4 w-4" />
                </span>
                <span className="text-[12px] font-medium text-fg">Choose a file or drag it here</span>
                <span className="text-[10.5px] text-faint">One file per resource</span>
              </button>
            )}

            {existingFile || stagedFile ? (
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[10.5px] text-faint">
                  {existingFile ? "Replace it by choosing another file." : ""}
                </p>
                <button
                  type="button"
                  className="text-[10.5px] font-medium text-muted hover:text-fg"
                  onClick={() => fileInput.current?.click()}
                  disabled={busy}
                >
                  {existingFile ? "Replace file" : "Choose a different file"}
                </button>
              </div>
            ) : null}

            {fileError ? (
              <p className="mt-1.5 text-[11px] text-danger" role="alert">
                {fileError}
              </p>
            ) : null}
          </Field>

          <Field
            label="URL"
            htmlFor="resource-url"
            error={errors.url}
            optional
            hint="Optional when you attach a file. Must start with http:// or https://"
          >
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
            if (resource.file) {
              void deleteResourceFile(resource.file).catch(() => undefined);
            }
            toast.success("Resource deleted", resource.name);
            setConfirmDelete(false);
            onClose();
          }}
          title="Delete this resource?"
          description={
            resource.file
              ? `“${resource.name}” and its attached file will be removed from your library. This cannot be undone.`
              : `“${resource.name}” will be removed from your library. The original link is not affected. This cannot be undone.`
          }
          confirmLabel="Delete resource"
        />
      ) : null}
    </>
  );
}
