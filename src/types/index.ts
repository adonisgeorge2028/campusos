// ---------------------------------------------------------------------------
// CampusOS domain model
// Every record carries a string id. In a future multi-user deployment, these
// tables gain a `user_id` column; the repository layer already scopes reads and
// writes by user (see src/lib/services/repository.ts).
// ---------------------------------------------------------------------------

export type Priority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "todo" | "in_progress" | "completed";

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  /** ISO date: YYYY-MM-DD */
  dueDate: string | null;
  category: string;
  subjectId: string | null;
  projectId: string | null;
  /** ISO datetime */
  createdAt: string;
  /** ISO datetime */
  completedAt: string | null;
  subtasks: Subtask[];
  estimatedMinutes: number | null;
  notes: string;
  archived: boolean;
}

export type TaskInput = Omit<
  Task,
  "id" | "createdAt" | "completedAt" | "archived"
> & { archived?: boolean };

export interface Module {
  id: string;
  title: string;
  done: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  faculty: string;
  description: string;
  color: string;
  semester: string;
  /** Manual progress used when a subject has no modules. */
  progress: number;
  modules: Module[];
  syllabus: string;
  createdAt: string;
}

export type SubjectInput = Omit<Subject, "id" | "createdAt">;

export type ProjectStatus = "planning" | "active" | "on_hold" | "completed";

export interface Milestone {
  id: string;
  title: string;
  dueDate: string | null;
  done: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  priority: Priority;
  startDate: string | null;
  deadline: string | null;
  progress: number;
  milestones: Milestone[];
  notes: string;
  color: string;
  createdAt: string;
}

export type ProjectInput = Omit<Project, "id" | "createdAt">;

export interface Note {
  id: string;
  title: string;
  content: string;
  subjectId: string | null;
  projectId: string | null;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NoteInput = Omit<Note, "id" | "createdAt" | "updatedAt">;

export type ResourceType = "link" | "pdf" | "video" | "book" | "code" | "other";

export interface ResourceFile {
  name: string;
  size: number;
  mime: string;
  /** Supabase Storage object path, or the IndexedDB key for local files. */
  path: string;
  storage: "supabase" | "local";
}

export interface Resource {
  id: string;
  name: string;
  url: string;
  type: ResourceType;
  description: string;
  subjectId: string | null;
  projectId: string | null;
  createdAt: string;
  /** An uploaded file attached to this resource, if any. */
  file?: ResourceFile | null;
}

export type ResourceInput = Omit<Resource, "id" | "createdAt">;

export type EventType = "class" | "exam" | "deadline" | "event" | "study";

export interface CalendarEvent {
  id: string;
  title: string;
  type: EventType;
  /** ISO date: YYYY-MM-DD */
  date: string;
  startTime: string | null;
  endTime: string | null;
  location: string;
  description: string;
  subjectId: string | null;
  createdAt: string;
}

export type CalendarEventInput = Omit<CalendarEvent, "id" | "createdAt">;

export type TriggerType =
  | "task_overdue"
  | "task_due_soon"
  | "exam_soon"
  | "project_all_tasks_done";

export type ActionType = "notify" | "complete_project";

export interface AutomationCondition {
  /** Look-ahead window in days for *_soon triggers. */
  days: number;
  priority: Priority | "any";
  subjectId: string | null;
}

export interface Automation {
  id: string;
  name: string;
  enabled: boolean;
  trigger: TriggerType;
  condition: AutomationCondition;
  action: ActionType;
  createdAt: string;
  lastRunAt: string | null;
}

export type AutomationInput = Omit<Automation, "id" | "createdAt" | "lastRunAt">;

export type AutomationRunStatus = "success" | "skipped" | "error";

export interface AutomationRun {
  id: string;
  automationId: string;
  automationName: string;
  status: AutomationRunStatus;
  message: string;
  createdAt: string;
}

export type NotificationKind = "automation" | "system";

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  kind: NotificationKind;
  read: boolean;
  href: string | null;
  createdAt: string;
  dedupeKey: string | null;
}

export type ThemeName = "dark" | "midnight" | "light" | "sand";
export type AccentKey = "iris" | "sky" | "mint" | "ember" | "rose";
export type PlanTier = "free" | "pro";

export interface PlanSettings {
  tier: PlanTier;
  /** ISO datetime when Pro was activated, or null on the free plan. */
  activatedAt: string | null;
}

export interface Profile {
  name: string;
  email: string;
  university: string;
  major: string;
  year: string;
}

export interface AppearanceSettings {
  theme: ThemeName;
  accent: AccentKey;
  reducedMotion: boolean;
  sidebarCollapsed: boolean;
}

export interface NotificationSettings {
  deadlineReminders: boolean;
  automationAlerts: boolean;
  weeklyDigest: boolean;
}

export interface AppSettings {
  profile: Profile;
  appearance: AppearanceSettings;
  notifications: NotificationSettings;
  plan: PlanSettings;
  /** Absent means an existing workspace; false shows the first-run setup. */
  onboardingComplete?: boolean;
}

export interface AppData {
  version: number;
  tasks: Task[];
  subjects: Subject[];
  projects: Project[];
  notes: Note[];
  resources: Resource[];
  events: CalendarEvent[];
  automations: Automation[];
  runs: AutomationRun[];
  notifications: AppNotification[];
  settings: AppSettings;
}

export interface AssistantTaskDraft {
  title: string;
  description: string;
  priority: Priority;
  category: string;
  dueDate: string | null;
  estimatedMinutes: number | null;
  subjectId: string | null;
  projectId: string | null;
}

export interface AssistantAction {
  label: string;
  tasks: AssistantTaskDraft[];
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  action?: AssistantAction | null;
  actionApplied?: boolean;
}

export interface AssistantReply {
  content: string;
  action?: AssistantAction | null;
  followUps?: string[];
}
