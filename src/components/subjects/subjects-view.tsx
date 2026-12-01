"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  Layers,
} from "lucide-react";
import type { Subject } from "@/types";
import { cn, subjectProgress } from "@/lib/utils";
import { useCampusData, useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SubjectFormModal } from "@/components/subjects/subject-form-modal";
import { SubjectDetailModal } from "@/components/subjects/subject-detail-modal";

export function SubjectsView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const toast = useToast();
  const searchParams = useSearchParams();
  const sp = searchParams.toString();

  const [search, setSearch] = useState("");
  const [semester, setSemester] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  useEffect(() => {
    if (!sp) return;
    const params = new URLSearchParams(sp);
    if (params.get("new")) {
      setEditing(null);
      setFormOpen(true);
    }
    const subjectParam = params.get("subject");
    if (subjectParam) setDetailId(subjectParam);
  }, [sp]);

  const semesters = useMemo(
    () => Array.from(new Set(data.subjects.map((subject) => subject.semester))).filter(Boolean),
    [data.subjects],
  );

  const filtered = data.subjects.filter((subject) => {
    const query = search.trim().toLowerCase();
    if (query) {
      const haystack = `${subject.name} ${subject.code} ${subject.faculty} ${subject.description}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (semester !== "all" && subject.semester !== semester) return false;
    return true;
  });

  const detailSubject = detailId ? data.subjects.find((subject) => subject.id === detailId) ?? null : null;
  const openTasks = data.tasks.filter((task) => !task.archived && task.status !== "completed" && task.subjectId);
  const averageProgress = data.subjects.length
    ? Math.round(data.subjects.reduce((sum, subject) => sum + subjectProgress(subject), 0) / data.subjects.length)
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subjects"
        description="Your courses for the semester, with modules, syllabus, progress, and everything linked to them."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            New subject
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Subjects</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{data.subjects.length}</p>
          <p className="mt-0.5 text-[10px] text-faint">{semesters.length || 0} semester{semesters.length === 1 ? "" : "s"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Average progress</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{averageProgress}%</p>
          <Progress value={averageProgress} className="mt-2 h-1" />
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Open subject tasks</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{openTasks.length}</p>
          <p className="mt-0.5 text-[10px] text-faint">across all courses</p>
        </Card>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, code, or faculty…"
            className="h-9 pl-9"
            aria-label="Search subjects"
          />
        </div>
        <Select
          value={semester}
          onChange={(event) => setSemester(event.target.value)}
          className="h-9 sm:w-[190px]"
          aria-label="Filter by semester"
        >
          <option value="all">All semesters</option>
          {semesters.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-4">
          <EmptyState
            icon={BookOpen}
            title={data.subjects.length === 0 ? "No subjects yet" : "No subjects match"}
            description={
              data.subjects.length === 0
                ? "Add your courses to connect tasks, notes, resources, and calendar events."
                : "Try a different search or semester."
            }
            action={
              data.subjects.length === 0 ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add your first subject
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setSemester("all");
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
          {filtered.map((subject) => {
            const progress = subjectProgress(subject);
            const subjectTasks = data.tasks.filter(
              (task) => task.subjectId === subject.id && !task.archived && task.status !== "completed",
            );
            const resources = data.resources.filter((resource) => resource.subjectId === subject.id);
            const notes = data.notes.filter((note) => note.subjectId === subject.id);
            return (
              <Card
                key={subject.id}
                className="group relative overflow-hidden p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-line/[0.14]"
              >
                <button
                  type="button"
                  onClick={() => setDetailId(subject.id)}
                  className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                  aria-label={`Open ${subject.name}`}
                />
                <div className="pointer-events-none relative z-[1]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold text-[#0a0a0c]"
                        style={{ backgroundColor: subject.color }}
                      >
                        {subject.code ? subject.code.slice(-3) : subject.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {subject.code ? (
                            <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-faint">
                              {subject.code}
                            </span>
                          ) : null}
                          <span className="text-[9px] text-faint/50">·</span>
                          <span className="truncate text-[9.5px] text-faint">{subject.semester}</span>
                        </div>
                        <h3 className="truncate text-[13px] font-semibold text-fg group-hover:text-accent">
                          {subject.name}
                        </h3>
                      </div>
                    </div>
                    <div className="pointer-events-auto relative z-10" onClick={(event) => event.stopPropagation()}>
                      <Dropdown
                        align="end"
                        label={`Actions for ${subject.name}`}
                        trigger={
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg text-faint hover:bg-white/[0.06] hover:text-fg">
                            <MoreHorizontal className="h-4 w-4" />
                          </span>
                        }
                      >
                        <DropdownItem
                          icon={<Pencil />}
                          onClick={() => {
                            setEditing(subject);
                            setFormOpen(true);
                          }}
                        >
                          Edit subject
                        </DropdownItem>
                        <DropdownItem icon={<BookOpen />} onClick={() => setDetailId(subject.id)}>
                          Open details
                        </DropdownItem>
                        <DropdownSeparator />
                        <DropdownItem icon={<Trash2 />} danger onClick={() => setDeleteTarget(subject)}>
                          Delete subject
                        </DropdownItem>
                      </Dropdown>
                    </div>
                  </div>

                  {subject.faculty ? (
                    <p className="mt-2 flex items-center gap-1.5 truncate text-[10.5px] text-faint">
                      <Users className="h-3 w-3" />
                      {subject.faculty}
                    </p>
                  ) : null}
                  {subject.description ? (
                    <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted/80">
                      {subject.description}
                    </p>
                  ) : null}

                  <div className="mt-3.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-faint">
                        {subject.modules.length > 0
                          ? `${subject.modules.filter((module) => module.done).length}/${subject.modules.length} modules`
                          : "Manual progress"}
                      </span>
                      <span className="font-mono text-muted">{progress}%</span>
                    </div>
                    <Progress value={progress} className="mt-1.5 h-1" />
                  </div>

                  <div className="mt-3.5 flex items-center gap-2 border-t border-line/[0.06] pt-3">
                    <Badge variant="outline">{subjectTasks.length} open</Badge>
                    <Badge variant="outline">{resources.length} resources</Badge>
                    <Badge variant="outline">{notes.length} notes</Badge>
                    <span className="ml-auto flex items-center gap-1 text-[10px] text-faint transition-colors group-hover:text-accent">
                      Open
                      <Layers className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <SubjectFormModal open={formOpen} onClose={() => setFormOpen(false)} subject={editing} />

      <SubjectDetailModal
        open={!!detailSubject}
        subject={detailSubject}
        onClose={() => setDetailId(null)}
        onEdit={(subject) => {
          setDetailId(null);
          setEditing(subject);
          setFormOpen(true);
        }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            actions.deleteSubject(deleteTarget.id);
            toast.success("Subject deleted", "Linked items were kept and unlinked.");
          }
          setDeleteTarget(null);
        }}
        title="Delete this subject?"
        description={
          deleteTarget
            ? `“${deleteTarget.name}” will be deleted. Its tasks, notes, resources, and events will stay, but their subject association will be cleared. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete subject"
      />
    </div>
  );
}
