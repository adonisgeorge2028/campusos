"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CornerDownLeft,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LayoutGrid,
  Library,
  ListTodo,
  NotebookPen,
  Plus,
  Search,
  Settings,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCampus } from "@/hooks/use-campus-store";
import { cn, formatDate, relativeDue, todayISO } from "@/lib/utils";

interface PaletteItem {
  id: string;
  label: string;
  sublabel: string;
  group: string;
  icon: LucideIcon;
  href: string;
}

const PAGES: PaletteItem[] = [
  { id: "page-overview", label: "Overview", sublabel: "Dashboard", group: "Jump to", icon: LayoutDashboard, href: "/app" },
  { id: "page-tasks", label: "My Tasks", sublabel: "Tasks & assignments", group: "Jump to", icon: ListTodo, href: "/tasks" },
  { id: "page-calendar", label: "Calendar", sublabel: "Schedule & exams", group: "Jump to", icon: CalendarDays, href: "/calendar" },
  { id: "page-subjects", label: "Subjects", sublabel: "Academic management", group: "Jump to", icon: BookOpen, href: "/subjects" },
  { id: "page-projects", label: "Projects", sublabel: "Project boards", group: "Jump to", icon: FolderKanban, href: "/projects" },
  { id: "page-notes", label: "Notes", sublabel: "Markdown notes", group: "Jump to", icon: NotebookPen, href: "/notes" },
  { id: "page-resources", label: "Resources", sublabel: "Links & reading", group: "Jump to", icon: Library, href: "/resources" },
  { id: "page-widgets", label: "Widgets", sublabel: "Glass widgets & alerts", group: "Jump to", icon: LayoutGrid, href: "/widgets" },
  { id: "page-automations", label: "Automations", sublabel: "Trigger → condition → action", group: "Jump to", icon: Workflow, href: "/automations" },
  { id: "page-assistant", label: "AI Assistant", sublabel: "Local study assistant", group: "Jump to", icon: Sparkles, href: "/assistant" },
  { id: "page-settings", label: "Settings", sublabel: "Profile, appearance, data", group: "Jump to", icon: Settings, href: "/settings" },
];

const ACTIONS: PaletteItem[] = [
  { id: "action-task", label: "Create a task", sublabel: "Quick add", group: "Actions", icon: Plus, href: "/tasks?new=1" },
  { id: "action-event", label: "Create an event", sublabel: "Quick add", group: "Actions", icon: CalendarPlus, href: "/calendar?new=1" },
  { id: "action-note", label: "Create a note", sublabel: "Quick add", group: "Actions", icon: NotebookPen, href: "/notes?new=1" },
  { id: "action-subject", label: "Create a subject", sublabel: "Quick add", group: "Actions", icon: BookOpen, href: "/subjects?new=1" },
  { id: "action-project", label: "Create a project", sublabel: "Quick add", group: "Actions", icon: FolderKanban, href: "/projects?new=1" },
  { id: "action-resource", label: "Create a resource", sublabel: "Quick add", group: "Actions", icon: Library, href: "/resources?new=1" },
];

const GROUP_ORDER = ["Jump to", "Actions", "Tasks", "Subjects", "Projects", "Notes", "Resources", "Events"];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useCampus();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const items = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const matches = (value: string) => !q || value.toLowerCase().includes(q);
    const results: PaletteItem[] = [];

    if (!q) {
      results.push(...PAGES, ...ACTIONS);
      const due = data.tasks
        .filter((task) => !task.archived && task.status !== "completed" && task.dueDate)
        .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
        .slice(0, 3);
      for (const task of due) {
        results.push({
          id: `task-${task.id}`,
          label: task.title,
          sublabel: `Task · ${relativeDue(task.dueDate)}`,
          group: "Tasks",
          icon: ListTodo,
          href: `/tasks?task=${task.id}`,
        });
      }
      return results;
    }

    results.push(...PAGES.filter((page) => matches(page.label) || matches(page.sublabel)));
    results.push(...ACTIONS.filter((action) => matches(action.label) || matches(action.sublabel)));

    data.tasks
      .filter(
        (task) =>
          !task.archived &&
          (matches(task.title) || matches(task.category) || matches(task.description)),
      )
      .slice(0, 5)
      .forEach((task) => {
        results.push({
          id: `task-${task.id}`,
          label: task.title,
          sublabel: `Task · ${task.status === "completed" ? "Completed" : relativeDue(task.dueDate)}`,
          group: "Tasks",
          icon: ListTodo,
          href: `/tasks?task=${task.id}`,
        });
      });

    data.subjects
      .filter((subject) => matches(subject.name) || matches(subject.code) || matches(subject.faculty))
      .slice(0, 4)
      .forEach((subject) => {
        results.push({
          id: `subject-${subject.id}`,
          label: subject.name,
          sublabel: `Subject · ${subject.code || subject.semester}`,
          group: "Subjects",
          icon: BookOpen,
          href: `/subjects?subject=${subject.id}`,
        });
      });

    data.projects
      .filter((project) => matches(project.name) || matches(project.description))
      .slice(0, 4)
      .forEach((project) => {
        results.push({
          id: `project-${project.id}`,
          label: project.name,
          sublabel: `Project · ${project.status.replace("_", " ")}`,
          group: "Projects",
          icon: FolderKanban,
          href: `/projects?project=${project.id}`,
        });
      });

    data.notes
      .filter((note) => matches(note.title) || matches(note.content))
      .slice(0, 4)
      .forEach((note) => {
        results.push({
          id: `note-${note.id}`,
          label: note.title,
          sublabel: `Note · updated ${formatDate(note.updatedAt.slice(0, 10))}`,
          group: "Notes",
          icon: FileText,
          href: `/notes?note=${note.id}`,
        });
      });

    data.resources
      .filter((resource) => matches(resource.name) || matches(resource.description))
      .slice(0, 4)
      .forEach((resource) => {
        results.push({
          id: `resource-${resource.id}`,
          label: resource.name,
          sublabel: `Resource · ${resource.type}`,
          group: "Resources",
          icon: Library,
          href: `/resources?resource=${resource.id}`,
        });
      });

    data.events
      .filter((event) => matches(event.title) || matches(event.location))
      .slice(0, 4)
      .forEach((event) => {
        results.push({
          id: `event-${event.id}`,
          label: event.title,
          sublabel: `Event · ${formatDate(event.date)}`,
          group: "Events",
          icon: CalendarDays,
          href: `/calendar?date=${event.date}`,
        });
      });

    return results;
  }, [data, query]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const select = (item: PaletteItem) => {
    const href = item.href.startsWith("/") ? `${item.href}${item.href.includes("?") ? "&" : "?"}t=${Date.now()}` : item.href;
    router.push(href);
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => (items.length ? (value + 1) % items.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => (items.length ? (value - 1 + items.length) % items.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = items[active];
      if (item) select(item);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  };

  const grouped = GROUP_ORDER.map((group) => ({
    group,
    entries: items.filter((item) => item.group === group),
  })).filter((entry) => entry.entries.length > 0);

  let flatIndex = 0;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 p-4 pt-[9vh] backdrop-blur-[3px] animate-fade-in sm:pt-[12vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search CampusOS"
        className="w-full max-w-[660px] overflow-hidden rounded-2xl border border-line/10 bg-surface-3 shadow-popover animate-scale-in"
      >
        <div className="flex h-14 items-center gap-3 border-b border-line/[0.07] px-4">
          <Search className="h-[17px] w-[17px] shrink-0 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search tasks, notes, subjects, or jump to a page…"
            className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] text-fg placeholder:text-faint focus:outline-none"
            aria-label="Search CampusOS"
            autoComplete="off"
            spellCheck={false}
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-md p-1 text-faint hover:bg-white/[0.06] hover:text-fg"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="rounded border border-line/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-faint">
              ESC
            </kbd>
          )}
        </div>

        <div ref={listRef} className="max-h-[min(56vh,460px)] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-[13px] font-medium text-fg">No results for “{query}”</p>
              <p className="mt-1 text-xs text-faint">Try a task title, subject code, or page name.</p>
            </div>
          ) : (
            grouped.map(({ group, entries }) => (
              <div key={group} className="mb-1">
                <p className="px-2.5 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.1em] text-faint/80">
                  {group}
                </p>
                {entries.map((item) => {
                  const index = flatIndex;
                  flatIndex += 1;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-index={index}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => select(item)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
                        active === index ? "bg-accent/10" : "hover:bg-white/[0.04]",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
                          active === index
                            ? "border-accent/20 bg-accent/10 text-accent"
                            : "border-line/[0.08] bg-white/[0.025] text-faint",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium text-fg">{item.label}</span>
                        <span className="block truncate text-[10.5px] text-faint">{item.sublabel}</span>
                      </span>
                      {active === index ? (
                        <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-faint" />
                      ) : (
                        <ArrowRight className="h-3 w-3 shrink-0 text-transparent" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line/[0.07] px-4 py-2 text-[10px] text-faint">
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-line/10 px-1 font-mono">↑</kbd>
              <kbd className="rounded border border-line/10 px-1 font-mono">↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-line/10 px-1 font-mono">↵</kbd>
              open
            </span>
          </span>
          <span className="flex items-center gap-1">
            <span className="font-mono">{todayISO()}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
