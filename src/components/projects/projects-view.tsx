"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
} from "lucide-react";
import type { Project } from "@/types";
import {
  PROJECT_STATUS_META,
  cn,
  formatDate,
  projectProgress,
  relativeDue,
  todayISO,
} from "@/lib/utils";
import { useCampusData, useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ProjectFormModal } from "@/components/projects/project-form-modal";
import { ProjectDetailModal } from "@/components/projects/project-detail-modal";

type ProjectFilter = "all" | "active" | "planning" | "on_hold" | "completed";

export function ProjectsView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const toast = useToast();
  const searchParams = useSearchParams();
  const sp = searchParams.toString();

  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  useEffect(() => {
    if (!sp) return;
    const params = new URLSearchParams(sp);
    if (params.get("new")) {
      setEditing(null);
      setFormOpen(true);
    }
    const projectParam = params.get("project");
    if (projectParam) setDetailId(projectParam);
  }, [sp]);

  const counts = useMemo(
    () => ({
      all: data.projects.length,
      active: data.projects.filter((project) => project.status === "active").length,
      planning: data.projects.filter((project) => project.status === "planning").length,
      on_hold: data.projects.filter((project) => project.status === "on_hold").length,
      completed: data.projects.filter((project) => project.status === "completed").length,
    }),
    [data.projects],
  );

  const filtered = data.projects.filter((project) => {
    if (filter !== "all" && project.status !== filter) return false;
    const query = search.trim().toLowerCase();
    if (query) {
      const haystack = `${project.name} ${project.description} ${project.notes}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const detailProject = detailId ? data.projects.find((project) => project.id === detailId) ?? null : null;
  const allProjectTasks = data.tasks.filter((task) => task.projectId && !task.archived);
  const openProjectTasks = allProjectTasks.filter((task) => task.status !== "completed");
  const milestones = data.projects.flatMap((project) => project.milestones);
  const dueMilestones = milestones.filter(
    (milestone) => !milestone.done && milestone.dueDate && milestone.dueDate <= todayISO(),
  ).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Projects"
        description="Multi-step work with a board, milestones, and notes. Keep every build moving."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            New project
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.09em] text-faint">
            <FolderKanban className="h-3 w-3" /> Active
          </p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{counts.active}</p>
          <p className="mt-0.5 text-[10px] text-faint">of {counts.all} total projects</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Open project tasks</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{openProjectTasks.length}</p>
          <p className="mt-0.5 text-[10px] text-faint">{allProjectTasks.length - openProjectTasks.length} completed</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.09em] text-faint">
            <Target className="h-3 w-3" /> Milestones
          </p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">
            {milestones.filter((milestone) => milestone.done).length}/{milestones.length}
          </p>
          <p className={cn("mt-0.5 text-[10px]", dueMilestones > 0 ? "text-warning" : "text-faint")}>
            {dueMilestones > 0 ? `${dueMilestones} overdue` : "on track"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.09em] text-faint">
            <CheckCircle2 className="h-3 w-3" /> Completed
          </p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{counts.completed}</p>
          <p className="mt-0.5 text-[10px] text-faint">finished projects</p>
        </Card>
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="overflow-x-auto hide-scrollbar">
          <Tabs
            value={filter}
            onChange={(value) => setFilter(value as ProjectFilter)}
            tabs={[
              { value: "all", label: "All", count: counts.all },
              { value: "active", label: "Active", count: counts.active },
              { value: "planning", label: "Planning", count: counts.planning },
              { value: "on_hold", label: "On hold", count: counts.on_hold },
              { value: "completed", label: "Completed", count: counts.completed },
            ]}
          />
        </div>
        <div className="relative w-full xl:w-[300px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects…"
            className="h-9 pl-9"
            aria-label="Search projects"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-4">
          <EmptyState
            icon={FolderKanban}
            title={data.projects.length === 0 ? "No projects yet" : "No projects match"}
            description={
              data.projects.length === 0
                ? "Group multi-step work into a project with tasks, milestones, and notes."
                : "Try another status or clear the search."
            }
            action={
              data.projects.length === 0 ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create your first project
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => {
            const progress = projectProgress(project, data.tasks);
            const tasks = data.tasks.filter((task) => task.projectId === project.id && !task.archived);
            const open = tasks.filter((task) => task.status !== "completed").length;
            const status = PROJECT_STATUS_META[project.status];
            const nextMilestone = project.milestones
              .filter((milestone) => !milestone.done)
              .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"))[0];
            const overdue = project.deadline !== null && project.deadline < todayISO() && project.status !== "completed";
            return (
              <Card
                key={project.id}
                className="group relative overflow-hidden p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-line/[0.14]"
              >
                <button
                  type="button"
                  onClick={() => setDetailId(project.id)}
                  className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                  aria-label={`Open ${project.name}`}
                />
                <div className="pointer-events-none relative z-[1]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-8 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Badge className={status.badge} dot={status.dot}>
                            {status.label}
                          </Badge>
                          {project.deadline ? (
                            <span className={cn("text-[9.5px]", overdue ? "text-danger" : "text-faint")}>
                              {relativeDue(project.deadline)}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-1 truncate text-[13px] font-semibold text-fg group-hover:text-accent">
                          {project.name}
                        </h3>
                      </div>
                    </div>
                    <div className="pointer-events-auto relative z-10" onClick={(event) => event.stopPropagation()}>
                      <Dropdown
                        align="end"
                        label={`Actions for ${project.name}`}
                        trigger={
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg text-faint hover:bg-white/[0.06] hover:text-fg">
                            <MoreHorizontal className="h-4 w-4" />
                          </span>
                        }
                      >
                        <DropdownItem icon={<FolderKanban />} onClick={() => setDetailId(project.id)}>
                          Open project
                        </DropdownItem>
                        <DropdownItem
                          icon={<Pencil />}
                          onClick={() => {
                            setEditing(project);
                            setFormOpen(true);
                          }}
                        >
                          Edit project
                        </DropdownItem>
                        <DropdownSeparator />
                        <DropdownItem icon={<Trash2 />} danger onClick={() => setDeleteTarget(project)}>
                          Delete project
                        </DropdownItem>
                      </Dropdown>
                    </div>
                  </div>

                  {project.description ? (
                    <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-muted/80">
                      {project.description}
                    </p>
                  ) : null}

                  <div className="mt-3.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-faint">
                        {tasks.length > 0
                          ? `${tasks.length - open}/${tasks.length} tasks`
                          : project.milestones.length > 0
                            ? `${project.milestones.filter((milestone) => milestone.done).length}/${project.milestones.length} milestones`
                            : "Manual progress"}
                      </span>
                      <span className="font-mono text-muted">{progress}%</span>
                    </div>
                    <Progress
                      value={progress}
                      className="mt-1.5 h-1"
                      tone={progress === 100 ? "success" : "accent"}
                    />
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line/[0.06] pt-3 text-[10px] text-faint">
                    <span>{open} open tasks</span>
                    <span className="inline-flex items-center gap-1">
                      <Target className="h-2.5 w-2.5" />
                      {project.milestones.filter((milestone) => milestone.done).length}/{project.milestones.length}
                    </span>
                    {nextMilestone ? (
                      <span className="inline-flex min-w-0 items-center gap-1">
                        <CalendarDays className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{nextMilestone.title}</span>
                      </span>
                    ) : project.deadline ? (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-2.5 w-2.5" />
                        {formatDate(project.deadline)}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ProjectFormModal open={formOpen} onClose={() => setFormOpen(false)} project={editing} />

      <ProjectDetailModal
        open={!!detailProject}
        project={detailProject}
        onClose={() => setDetailId(null)}
        onEdit={(project) => {
          setDetailId(null);
          setEditing(project);
          setFormOpen(true);
        }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            actions.deleteProject(deleteTarget.id);
            toast.success("Project deleted", "Linked tasks and notes were kept and unlinked.");
          }
          setDeleteTarget(null);
        }}
        title="Delete this project?"
        description={
          deleteTarget
            ? `“${deleteTarget.name}” will be deleted. Its tasks, notes, and resources will stay, but their project association will be cleared. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete project"
      />
    </div>
  );
}
