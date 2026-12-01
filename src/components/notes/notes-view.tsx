"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Columns2,
  Eye,
  FileText,
  FolderKanban,
  NotebookPen,
  PenLine,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import type { Note } from "@/types";
import type { NoteFormValues } from "@/lib/validation";
import { noteFormSchema, parseWithSchema } from "@/lib/validation";
import { cn, timeAgo } from "@/lib/utils";
import { renderMarkdown } from "@/lib/markdown";
import { useCampus, useCampusData } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type EditorMode = "write" | "split" | "preview";

function toDraft(note: Note): NoteFormValues {
  return {
    title: note.title,
    content: note.content,
    subjectId: note.subjectId,
    projectId: note.projectId,
    pinned: note.pinned,
  };
}

const EMPTY_DRAFT: NoteFormValues = {
  title: "",
  content: "",
  subjectId: null,
  projectId: null,
  pinned: false,
};

function snippet(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`[\]()!-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function NotesView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const toast = useToast();
  const searchParams = useSearchParams();
  const sp = searchParams.toString();

  const firstNote = data.notes[0] ?? null;
  const [selectedId, setSelectedId] = useState<string | null>(firstNote?.id ?? null);
  const [isNew, setIsNew] = useState(false);
  const [draft, setDraft] = useState<NoteFormValues | null>(firstNote ? toDraft(firstNote) : null);
  const [mode, setMode] = useState<EditorMode>("split");
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handledParam = useRef("");

  const selectedNote = selectedId ? data.notes.find((note) => note.id === selectedId) ?? null : null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.notes
      .filter((note) => {
        if (subjectFilter !== "all" && note.subjectId !== subjectFilter) return false;
        if (!q) return true;
        return `${note.title} ${note.content}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [data.notes, query, subjectFilter]);

  const dirty = useMemo(() => {
    if (!draft) return false;
    if (isNew) return draft.title.trim() !== "" || draft.content.trim() !== "";
    if (!selectedNote) return false;
    return (
      selectedNote.title !== draft.title ||
      selectedNote.content !== draft.content ||
      selectedNote.subjectId !== draft.subjectId ||
      selectedNote.projectId !== draft.projectId ||
      selectedNote.pinned !== draft.pinned
    );
  }, [draft, isNew, selectedNote]);

  // Persist edits to an existing note after a short pause.
  useEffect(() => {
    if (!selectedId || isNew || !draft || !selectedNote) return;
    if (!draft.title.trim() || !dirty) return;
    const timer = setTimeout(() => {
      actions.updateNote(selectedId, { ...draft, title: draft.title.trim() });
    }, 850);
    return () => clearTimeout(timer);
  }, [draft, selectedId, isNew, selectedNote, dirty, actions]);

  // Flush the current draft before switching away.
  const flush = () => {
    if (!draft) return;
    if (!draft.title.trim()) return;
    if (isNew) {
      if (draft.title.trim() || draft.content.trim()) {
        actions.addNote({ ...draft, title: draft.title.trim() });
      }
      return;
    }
    if (selectedId && dirty) {
      actions.updateNote(selectedId, { ...draft, title: draft.title.trim() });
    }
  };

  const openNote = (note: Note) => {
    if (note.id === selectedId && !isNew) return;
    flush();
    setSelectedId(note.id);
    setIsNew(false);
    setDraft(toDraft(note));
    setError(null);
  };

  const startNew = () => {
    flush();
    setSelectedId(null);
    setIsNew(true);
    setDraft({ ...EMPTY_DRAFT });
    setMode("write");
    setError(null);
  };

  useEffect(() => {
    if (!sp || handledParam.current === sp) return;
    handledParam.current = sp;
    const params = new URLSearchParams(sp);
    if (params.get("new")) {
      startNew();
      return;
    }
    const noteParam = params.get("note");
    if (noteParam) {
      const note = data.notes.find((item) => item.id === noteParam);
      if (note) openNote(note);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const update = <K extends keyof NoteFormValues>(key: K, value: NoteFormValues[K]) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
    setError(null);
  };

  const save = () => {
    if (!draft) return;
    const result = parseWithSchema(noteFormSchema, {
      ...draft,
      title: draft.title.trim(),
    });
    if (!result.success) {
      setError(result.errors.title ?? result.errors.content ?? "Check the note fields.");
      return;
    }
    if (isNew) {
      const id = actions.addNote(result.data);
      setSelectedId(id);
      setIsNew(false);
      toast.success("Note created", result.data.title);
    } else if (selectedId) {
      actions.updateNote(selectedId, result.data);
      toast.success("Note saved", result.data.title);
    }
  };

  const togglePin = () => {
    if (!draft) return;
    const pinned = !draft.pinned;
    update("pinned", pinned);
    if (!isNew && selectedId) {
      actions.updateNote(selectedId, { pinned });
    }
    toast.success(pinned ? "Note pinned" : "Note unpinned");
  };

  const noteCount = data.notes.length;
  const pinnedCount = data.notes.filter((note) => note.pinned).length;
  const wordCount = draft ? draft.content.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notes"
        description="Long-form thinking, lecture notes, and project context. Markdown supported, saved on this device."
        actions={
          <Button variant="primary" onClick={startNew}>
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            New note
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[330px_minmax(0,1fr)]">
        <Card className="flex max-h-[calc(100dvh-190px)] min-h-[420px] flex-col overflow-hidden p-0">
          <div className="space-y-2.5 border-b border-line/[0.07] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search notes…"
                className="h-9 pl-9"
                aria-label="Search notes"
              />
            </div>
            <Select
              value={subjectFilter}
              onChange={(event) => setSubjectFilter(event.target.value)}
              className="h-8 text-[11.5px]"
              aria-label="Filter notes by subject"
            >
              <option value="all">All subjects</option>
              {data.subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code || subject.name}
                </option>
              ))}
            </Select>
            <div className="flex items-center justify-between px-0.5 text-[10px] text-faint">
              <span>
                {noteCount} {noteCount === 1 ? "note" : "notes"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Pin className="h-2.5 w-2.5" />
                {pinnedCount} pinned
              </span>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <div className="px-2 py-8 text-center">
                <p className="text-[11.5px] text-faint">
                  {data.notes.length === 0 ? "No notes yet. Start writing." : "No notes match this search."}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {filtered.map((note) => {
                  const subject = data.subjects.find((item) => item.id === note.subjectId);
                  const project = data.projects.find((item) => item.id === note.projectId);
                  const active = note.id === selectedId && !isNew;
                  return (
                    <div
                      key={note.id}
                      className={cn(
                        "group flex items-start gap-1 rounded-lg border border-transparent px-2 py-2 transition-colors",
                        active
                          ? "border-accent/20 bg-accent/[0.07]"
                          : "hover:border-line/[0.07] hover:bg-white/[0.025]",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => openNote(note)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          {note.pinned ? (
                            <Pin className="h-2.5 w-2.5 shrink-0 text-accent" />
                          ) : null}
                          <span
                            className={cn(
                              "truncate text-[12px] font-medium",
                              active ? "text-fg" : "text-muted group-hover:text-fg",
                            )}
                          >
                            {note.title}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-faint">
                          {snippet(note.content) || "Empty note"}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-faint/80">
                          <span>{timeAgo(note.updatedAt)}</span>
                          {subject ? (
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: subject.color }}
                              />
                              {subject.code || subject.name}
                            </span>
                          ) : null}
                          {project ? (
                            <span className="inline-flex items-center gap-1">
                              <FolderKanban className="h-2.5 w-2.5" />
                              {project.name}
                            </span>
                          ) : null}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          actions.updateNote(note.id, { pinned: !note.pinned });
                          toast.success(note.pinned ? "Note unpinned" : "Note pinned");
                        }}
                        className={cn(
                          "rounded p-1 transition-colors hover:bg-white/[0.06]",
                          note.pinned
                            ? "text-accent"
                            : "text-faint opacity-0 hover:text-fg group-hover:opacity-100",
                        )}
                        aria-label={note.pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                      >
                        {note.pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        <Card className="flex min-h-[520px] flex-col overflow-hidden p-0">
          {!draft ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState
                icon={NotebookPen}
                title={data.notes.length === 0 ? "Your notebook is empty" : "Select a note"}
                description={
                  data.notes.length === 0
                    ? "Capture a lecture, draft an essay, or keep project context in one place."
                    : "Pick a note from the list, or start a new one."
                }
                action={
                  <Button variant="primary" size="sm" onClick={startNew}>
                    <Plus className="h-3.5 w-3.5" />
                    New note
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <div className="border-b border-line/[0.07] px-4 py-3 sm:px-5">
                <div className="flex items-start gap-2">
                  <input
                    value={draft.title}
                    onChange={(event) => update("title", event.target.value)}
                    placeholder="Untitled note"
                    className="min-w-0 flex-1 bg-transparent text-[19px] font-semibold tracking-[-0.02em] text-fg placeholder:text-faint/60 focus:outline-none"
                    aria-label="Note title"
                  />
                  <button
                    type="button"
                    onClick={togglePin}
                    className={cn(
                      "rounded-lg p-1.5 transition-colors hover:bg-white/[0.06]",
                      draft.pinned ? "text-accent" : "text-faint hover:text-fg",
                    )}
                    aria-label={draft.pinned ? "Unpin note" : "Pin note"}
                    aria-pressed={draft.pinned}
                  >
                    {draft.pinned ? <Pin className="h-4 w-4" /> : <PinOff className="h-4 w-4" />}
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <Select
                    value={draft.subjectId ?? ""}
                    onChange={(event) => update("subjectId", event.target.value || null)}
                    className="h-8 w-auto min-w-[150px] text-[11px]"
                    aria-label="Note subject"
                  >
                    <option value="">No subject</option>
                    {data.subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.code ? `${subject.code} — ${subject.name}` : subject.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={draft.projectId ?? ""}
                    onChange={(event) => update("projectId", event.target.value || null)}
                    className="h-8 w-auto min-w-[150px] text-[11px]"
                    aria-label="Note project"
                  >
                    <option value="">No project</option>
                    {data.projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </Select>
                  <Badge variant="outline">{wordCount} words</Badge>
                  <span className="text-[10px] text-faint">
                    {isNew
                      ? "New note — not saved yet"
                      : dirty
                        ? "Saving changes…"
                        : `Saved ${selectedNote ? timeAgo(selectedNote.updatedAt) : ""}`}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/[0.06] px-3 py-2">
                <div className="flex items-center gap-0.5 rounded-lg border border-line/[0.08] bg-surface-2/60 p-0.5">
                  {(
                    [
                      { value: "write", label: "Write", icon: PenLine },
                      { value: "split", label: "Split", icon: Columns2 },
                      { value: "preview", label: "Preview", icon: Eye },
                    ] as Array<{ value: EditorMode; label: string; icon: typeof Eye }>
                  ).map((option) => {
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setMode(option.value)}
                        className={cn(
                          "flex h-7 items-center gap-1.5 rounded-md px-2 text-[10.5px] font-medium transition-colors",
                          mode === option.value
                            ? "bg-surface-3 text-fg shadow-sm"
                            : "text-faint hover:text-muted",
                        )}
                        aria-pressed={mode === option.value}
                      >
                        <Icon className="h-3 w-3" />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5">
                  {isNew || dirty ? (
                    <Button variant="primary" size="sm" onClick={save} disabled={!draft.title.trim()}>
                      {isNew ? "Create note" : "Save now"}
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger hover:bg-danger/10 hover:text-danger"
                    onClick={() => setConfirmDelete(true)}
                    disabled={isNew}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>

              {error ? (
                <p className="border-b border-danger/15 bg-danger/[0.05] px-4 py-2 text-[11px] text-danger">
                  {error}
                </p>
              ) : null}

              <div
                className={cn(
                  "grid min-h-0 flex-1",
                  mode === "split" ? "lg:grid-cols-2" : "grid-cols-1",
                )}
              >
                {mode !== "preview" ? (
                  <div className="flex min-h-[340px] flex-col border-line/[0.06] lg:border-r">
                    <textarea
                      value={draft.content}
                      onChange={(event) => update("content", event.target.value)}
                      placeholder={"Start writing…\n\n# Heading\n- a point\n- another point\n\n**Bold**, *italic*, `code`, and [links](https://example.com) all work."}
                      className="min-h-[340px] flex-1 resize-none bg-transparent px-4 py-4 font-mono text-[12.5px] leading-relaxed text-fg placeholder:text-faint/60 focus:outline-none sm:px-5"
                      aria-label="Note content"
                      spellCheck
                    />
                  </div>
                ) : null}
                {mode !== "write" ? (
                  <div className="max-h-[calc(100dvh-380px)] min-h-[340px] overflow-y-auto px-4 py-4 sm:px-5">
                    {draft.content.trim() ? (
                      <div
                        className="md-content"
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(draft.content) }}
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-center">
                        <FileText className="h-5 w-5 text-faint" />
                        <p className="mt-2 text-[11.5px] text-faint">
                          Nothing to preview yet. Start writing on the left.
                        </p>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (selectedId) {
            const title = selectedNote?.title ?? "Note";
            actions.deleteNote(selectedId);
            toast.success("Note deleted", title);
            const next = data.notes.find((note) => note.id !== selectedId) ?? null;
            setSelectedId(next?.id ?? null);
            setDraft(next ? toDraft(next) : null);
            setIsNew(false);
          }
          setConfirmDelete(false);
        }}
        title="Delete this note?"
        description={`“${selectedNote?.title ?? "This note"}” will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete note"
      />
    </div>
  );
}
