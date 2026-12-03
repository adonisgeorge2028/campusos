"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Code2,
  ExternalLink,
  FileText,
  FolderKanban,
  Library,
  Link2,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  Video,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Resource, ResourceType } from "@/types";
import { RESOURCE_TYPE_META, cn, safeHttpUrl } from "@/lib/utils";
import { formatBytes } from "@/lib/storage";
import { deleteResourceFile } from "@/lib/resource-files";
import { useCampus, useCampusData } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ResourceFormModal } from "@/components/resources/resource-form-modal";
import { ResourceFilePreview } from "@/components/resources/resource-file-preview";

const TYPE_ICONS: Record<ResourceType, LucideIcon> = {
  link: Link2,
  pdf: FileText,
  video: Video,
  book: BookOpen,
  code: Code2,
  other: Paperclip,
};

const TYPE_TONES: Record<ResourceType, string> = {
  link: "text-sky-300 bg-sky-400/10 border-sky-400/20",
  pdf: "text-rose-300 bg-rose-400/10 border-rose-400/20",
  video: "text-orange-300 bg-orange-400/10 border-orange-400/20",
  book: "text-amber-300 bg-amber-400/10 border-amber-400/20",
  code: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20",
  other: "text-muted bg-white/[0.05] border-line/10",
};

export function ResourcesView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const toast = useToast();
  const searchParams = useSearchParams();
  const sp = searchParams.toString();
  const handledParam = useRef("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | ResourceType>("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Resource | null>(null);
  const [preview, setPreview] = useState<Resource | null>(null);

  useEffect(() => {
    if (!sp || handledParam.current === sp) return;
    handledParam.current = sp;
    const params = new URLSearchParams(sp);
    if (params.get("new")) {
      setEditing(null);
      setFormOpen(true);
    }
    const resourceParam = params.get("resource");
    if (resourceParam) {
      const resource = data.resources.find((item) => item.id === resourceParam);
      if (resource) {
        setEditing(resource);
        setFormOpen(true);
      }
    }
  }, [sp, data.resources]);

  const counts = useMemo(() => {
    const map = new Map<ResourceType, number>();
    for (const resource of data.resources) {
      map.set(resource.type, (map.get(resource.type) ?? 0) + 1);
    }
    return map;
  }, [data.resources]);

  const filtered = data.resources.filter((resource) => {
    if (typeFilter !== "all" && resource.type !== typeFilter) return false;
    if (subjectFilter !== "all" && resource.subjectId !== subjectFilter) return false;
    const q = search.trim().toLowerCase();
    if (q) {
      return `${resource.name} ${resource.description} ${resource.url} ${resource.file?.name ?? ""}`
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  const filtersActive = search.trim() !== "" || typeFilter !== "all" || subjectFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setSubjectFilter("all");
  };

  const openAttachedFile = (resource: Resource) => {
    if (!resource.file) return;
    setPreview(resource);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Resources"
        description="A single library for readings, lecture recordings, repositories, and reference material."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Add resource
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Total</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{data.resources.length}</p>
          <p className="mt-0.5 text-[10px] text-faint">saved resources</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Readings</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">
            {(counts.get("pdf") ?? 0) + (counts.get("book") ?? 0)}
          </p>
          <p className="mt-0.5 text-[10px] text-faint">PDFs and books</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Watch</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">
            {counts.get("video") ?? 0}
          </p>
          <p className="mt-0.5 text-[10px] text-faint">video resources</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Code</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">
            {counts.get("code") ?? 0}
          </p>
          <p className="mt-0.5 text-[10px] text-faint">repos and snippets</p>
        </Card>
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="overflow-x-auto hide-scrollbar">
          <Tabs
            value={typeFilter}
            onChange={(value) => setTypeFilter(value as "all" | ResourceType)}
            tabs={[
              { value: "all", label: "All", count: data.resources.length },
              ...(Object.keys(RESOURCE_TYPE_META) as ResourceType[]).map((type) => ({
                value: type,
                label: RESOURCE_TYPE_META[type].label,
                count: counts.get(type) ?? 0,
              })),
            ]}
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 sm:w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search library…"
              className="h-9 pl-9"
              aria-label="Search resources"
            />
          </div>
          <Select
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
            className="h-9 sm:w-[180px]"
            aria-label="Filter resources by subject"
          >
            <option value="all">All subjects</option>
            {data.subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.code || subject.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-4">
          <EmptyState
            icon={Library}
            title={data.resources.length === 0 ? "Your library is empty" : "No resources match"}
            description={
              data.resources.length === 0
                ? "Save the readings, recordings, and repos you keep reopening."
                : "Try a different type, subject, or search term."
            }
            action={
              data.resources.length === 0 ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add your first resource
                </Button>
              ) : (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((resource) => {
            const Icon = TYPE_ICONS[resource.type];
            const subject = data.subjects.find((item) => item.id === resource.subjectId);
            const project = data.projects.find((item) => item.id === resource.projectId);
            const href = safeHttpUrl(resource.url);
            return (
              <Card key={resource.id} className="group flex flex-col p-4 transition-colors hover:border-line/[0.14]">
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                      TYPE_TONES[resource.type],
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-fg">
                      {resource.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{RESOURCE_TYPE_META[resource.type].label}</Badge>
                      {subject ? (
                        <Badge variant="outline">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: subject.color }}
                          />
                          {subject.code || subject.name}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <Dropdown
                    align="end"
                    label={`Actions for ${resource.name}`}
                    trigger={
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg text-faint hover:bg-white/[0.06] hover:text-fg">
                        <MoreHorizontal className="h-4 w-4" />
                      </span>
                    }
                  >
                    {resource.file ? (
                      <DropdownItem
                        icon={<Paperclip />}
                        onClick={() => void openAttachedFile(resource)}
                      >
                        Open attached file
                      </DropdownItem>
                    ) : null}
                    {href ? (
                      <DropdownItem
                        icon={<ExternalLink />}
                        onClick={() => window.open(href, "_blank", "noopener,noreferrer")}
                      >
                        Open link
                      </DropdownItem>
                    ) : null}
                    {resource.file || href ? <DropdownSeparator /> : null}
                    <DropdownItem
                      icon={<Pencil />}
                      onClick={() => {
                        setEditing(resource);
                        setFormOpen(true);
                      }}
                    >
                      Edit details
                    </DropdownItem>
                    <DropdownSeparator />
                    <DropdownItem icon={<Trash2 />} danger onClick={() => setDeleteTarget(resource)}>
                      Delete resource
                    </DropdownItem>
                  </Dropdown>
                </div>

                {resource.description ? (
                  <p className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted/80">
                    {resource.description}
                  </p>
                ) : null}

                {project ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] text-faint">
                    <FolderKanban className="h-2.5 w-2.5" />
                    {project.name}
                  </p>
                ) : null}

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/[0.06] pt-3">
                  <span className="min-w-0 truncate font-mono text-[9.5px] text-faint/80">
                    {resource.file
                      ? `${resource.file.name} · ${formatBytes(resource.file.size)}`
                      : resource.url.replace(/^https?:\/\//, "").slice(0, 42)}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {resource.file ? (
                      <button
                        type="button"
                        onClick={() => void openAttachedFile(resource)}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium text-muted transition-colors hover:bg-white/[0.05] hover:text-accent"
                      >
                        <Paperclip className="h-2.5 w-2.5" />
                        Open file
                      </button>
                    ) : null}
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium text-muted transition-colors hover:bg-white/[0.05] hover:text-accent"
                      >
                        {resource.file ? "Link" : "Open"}
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ) : !resource.file ? (
                      <span className="text-[10px] text-danger">No link or file</span>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {filtersActive && filtered.length > 0 ? (
        <div className="flex items-center justify-between text-[10.5px] text-faint">
          <span>
            Showing {filtered.length} of {data.resources.length} resources
          </span>
          <button type="button" onClick={clearFilters} className="hover:text-fg">
            Clear filters
          </button>
        </div>
      ) : null}

      <ResourceFormModal open={formOpen} onClose={() => setFormOpen(false)} resource={editing} />

      <ResourceFilePreview
        file={preview?.file ?? null}
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            actions.deleteResource(deleteTarget.id);
            if (deleteTarget.file) {
              void deleteResourceFile(deleteTarget.file).catch(() => {
                toast.error(
                  "Resource removed, but not the file",
                  "The attached file could not be deleted. Try again after signing in.",
                );
              });
            }
            toast.success("Resource deleted", deleteTarget.name);
          }
          setDeleteTarget(null);
        }}
        title="Delete this resource?"
        description={
          deleteTarget
            ? deleteTarget.file
              ? `“${deleteTarget.name}” and its attached file will be removed from your library. This cannot be undone.`
              : `“${deleteTarget.name}” will be removed from your library. The original link is not affected. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete resource"
      />
    </div>
  );
}
