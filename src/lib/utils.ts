import type {
  AccentKey,
  EventType,
  Priority,
  ProjectStatus,
  ResourceType,
  TaskStatus,
  ThemeName,
} from "@/types";

/** Join class names, dropping falsey values. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function uid(prefix = ""): string {
  const value =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}_${value}` : value;
}

export function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CS";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

// ---------------------------------------------------------------------------
// Dates — all helpers operate in the user's local timezone. ISO dates are
// stored as YYYY-MM-DD, ISO timestamps as full ISO strings.
// ---------------------------------------------------------------------------

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(value: string | Date, days: number): string {
  const date = typeof value === "string" ? parseISODate(value) : new Date(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function startOfWeek(value: Date = new Date()): Date {
  const date = new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  date.setDate(date.getDate() + diff);
  return date;
}

export function daysBetween(fromISO: string, toISO: string): number {
  const from = parseISODate(fromISO).getTime();
  const to = parseISODate(toISO).getTime();
  return Math.round((to - from) / 86_400_000);
}

export function isToday(iso: string | null | undefined): boolean {
  return !!iso && iso === todayISO();
}

export function isPastDate(iso: string | null | undefined): boolean {
  return !!iso && daysBetween(todayISO(), iso) < 0;
}

export function isWithinDays(iso: string | null | undefined, days: number): boolean {
  if (!iso) return false;
  const diff = daysBetween(todayISO(), iso);
  return diff >= 0 && diff <= days;
}

export function formatDate(iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return "No date";
  return parseISODate(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...opts,
  });
}

export function formatFullDate(iso: string | null | undefined): string {
  if (!iso) return "No date";
  return parseISODate(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateRange(from: string | null, to: string | null): string {
  if (from && to) return `${formatDate(from)} – ${formatDate(to, { year: "numeric" })}`;
  if (from) return `From ${formatDate(from)}`;
  if (to) return `Due ${formatDate(to)}`;
  return "No dates set";
}

export function relativeDue(iso: string | null | undefined): string {
  if (!iso) return "No due date";
  const diff = daysBetween(todayISO(), iso);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  if (diff <= 7) return `In ${diff} days`;
  return formatDate(iso);
}

export function formatTime(time: string | null | undefined): string {
  if (!time) return "";
  const [hourRaw, minute] = time.split(":").map(Number);
  const suffix = hourRaw >= 12 ? "PM" : "AM";
  const hour = hourRaw % 12 === 0 ? 12 : hourRaw % 12;
  return `${hour}:${String(minute ?? 0).padStart(2, "0")} ${suffix}`;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (!minutes) return "—";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function monthLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/** 6x7 grid of dates for a month view, Monday-first. */
export function monthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function getWeekDays(anchor: Date): Date[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : plural ?? `${singular}s`;
}

export function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function accentRgbForTheme(accent: AccentKey, theme: ThemeName): string {
  if (theme === "dark" || theme === "midnight") {
    return ACCENT_OPTIONS.find((option) => option.key === accent)?.rgb ?? "139 124 255";
  }
  const lightMap: Record<AccentKey, string> = {
    iris: "99 82 220",
    sky: "30 112 210",
    mint: "5 140 90",
    ember: "196 92 20",
    rose: "205 48 90",
  };
  if (theme === "sand") {
    const sandMap: Record<AccentKey, string> = {
      iris: "128 88 176",
      sky: "36 104 150",
      mint: "16 126 92",
      ember: "176 82 24",
      rose: "180 58 92",
    };
    return sandMap[accent];
  }
  return lightMap[accent];
}

export function percent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

// ---------------------------------------------------------------------------
// Display metadata
// ---------------------------------------------------------------------------

export const PRIORITY_META: Record<
  Priority,
  { label: string; dot: string; text: string; badge: string }
> = {
  low: { label: "Low", dot: "bg-sky-400", text: "text-sky-300", badge: "bg-sky-400/10 text-sky-300 border-sky-400/20" },
  medium: { label: "Medium", dot: "bg-amber-400", text: "text-amber-300", badge: "bg-amber-400/10 text-amber-300 border-amber-400/20" },
  high: { label: "High", dot: "bg-orange-400", text: "text-orange-300", badge: "bg-orange-400/10 text-orange-300 border-orange-400/20" },
  urgent: { label: "Urgent", dot: "bg-rose-400", text: "text-rose-300", badge: "bg-rose-400/10 text-rose-300 border-rose-400/20" },
};

export const PRIORITY_ORDER: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const STATUS_META: Record<TaskStatus, { label: string; badge: string }> = {
  todo: { label: "To do", badge: "bg-white/[0.06] text-muted border-line/10" },
  in_progress: { label: "In progress", badge: "bg-accent/10 text-accent border-accent/20" },
  completed: { label: "Completed", badge: "bg-success/10 text-success border-success/20" },
};

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; badge: string; dot: string }
> = {
  planning: { label: "Planning", badge: "bg-sky-400/10 text-sky-300 border-sky-400/20", dot: "bg-sky-400" },
  active: { label: "Active", badge: "bg-accent/10 text-accent border-accent/20", dot: "bg-accent" },
  on_hold: { label: "On hold", badge: "bg-amber-400/10 text-amber-300 border-amber-400/20", dot: "bg-amber-400" },
  completed: { label: "Completed", badge: "bg-success/10 text-success border-success/20", dot: "bg-success" },
};

export const RESOURCE_TYPE_META: Record<ResourceType, { label: string }> = {
  link: { label: "Link" },
  pdf: { label: "PDF" },
  video: { label: "Video" },
  book: { label: "Book" },
  code: { label: "Code" },
  other: { label: "Other" },
};

export const EVENT_TYPE_META: Record<
  EventType,
  { label: string; badge: string; dot: string; color: string }
> = {
  class: {
    label: "Class",
    badge: "bg-sky-400/10 text-sky-300 border-sky-400/20",
    dot: "bg-sky-400",
    color: "#5aa9ff",
  },
  exam: {
    label: "Exam",
    badge: "bg-rose-400/10 text-rose-300 border-rose-400/20",
    dot: "bg-rose-400",
    color: "#fb7185",
  },
  deadline: {
    label: "Deadline",
    badge: "bg-orange-400/10 text-orange-300 border-orange-400/20",
    dot: "bg-orange-400",
    color: "#fb923c",
  },
  event: {
    label: "Event",
    badge: "bg-accent/10 text-accent border-accent/20",
    dot: "bg-accent",
    color: "#8b7cff",
  },
  study: {
    label: "Study",
    badge: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
    dot: "bg-emerald-400",
    color: "#34d399",
  },
};

export const ACCENT_OPTIONS: Array<{ key: AccentKey; label: string; rgb: string; hex: string }> = [
  { key: "iris", label: "Iris", rgb: "139 124 255", hex: "#8b7cff" },
  { key: "sky", label: "Sky", rgb: "90 169 255", hex: "#5aa9ff" },
  { key: "mint", label: "Mint", rgb: "74 222 155", hex: "#4ade9b" },
  { key: "ember", label: "Ember", rgb: "255 159 90", hex: "#ff9f5a" },
  { key: "rose", label: "Rose", rgb: "255 122 156", hex: "#ff7a9c" },
];

export const THEME_OPTIONS: Array<{ key: ThemeName; label: string; description: string }> = [
  { key: "dark", label: "Graphite", description: "Balanced dark canvas" },
  { key: "midnight", label: "Midnight", description: "Deeper, low-light focus" },
  { key: "light", label: "Paper", description: "Warm daylight workspace" },
  { key: "sand", label: "Sand", description: "Soft beige, easy on the eyes" },
];

export const TASK_CATEGORIES = [
  "Assignment",
  "Reading",
  "Lab",
  "Exam prep",
  "Project",
  "Admin",
  "Personal",
  "Other",
];

export const SUBJECT_COLORS = [
  "#8b7cff",
  "#5aa9ff",
  "#4ade9b",
  "#ff9f5a",
  "#ff7a9c",
  "#e3c46a",
  "#8bd3dd",
  "#c084fc",
];

export const SEMESTER_SUGGESTIONS = ["Fall 2026", "Spring 2027", "Summer 2027"];

export function subjectProgress(subject: { modules: { done: boolean }[]; progress: number }): number {
  if (subject.modules.length === 0) return clamp(subject.progress);
  const done = subject.modules.filter((module) => module.done).length;
  return percent(done, subject.modules.length);
}

export function projectProgress(
  project: { id: string; progress: number; milestones: { done: boolean }[] },
  tasks: { projectId: string | null; status: TaskStatus }[],
): number {
  const related = tasks.filter((task) => task.projectId === project.id);
  if (related.length > 0) {
    const done = related.filter((task) => task.status === "completed").length;
    return percent(done, related.length);
  }
  if (project.milestones.length > 0) {
    const done = project.milestones.filter((milestone) => milestone.done).length;
    return percent(done, project.milestones.length);
  }
  return clamp(project.progress);
}

export function priorityRank(priority: Priority): number {
  return PRIORITY_ORDER[priority];
}

export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
    return null;
  } catch {
    return null;
  }
}

export function downloadJSON(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
