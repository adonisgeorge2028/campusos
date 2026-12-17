import { z } from "zod";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
  .nullable();

const isoTime = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Use a valid time")
  .nullable();

export const subtaskSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  done: z.boolean(),
});

export const taskSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  status: z.enum(["todo", "in_progress", "completed"]),
  dueDate: isoDate,
  category: z.string(),
  subjectId: z.string().nullable(),
  projectId: z.string().nullable(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
  subtasks: z.array(subtaskSchema),
  estimatedMinutes: z.number().nullable(),
  notes: z.string(),
  archived: z.boolean(),
});

export const moduleSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  done: z.boolean(),
});

export const subjectSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  code: z.string(),
  faculty: z.string(),
  description: z.string(),
  color: z.string(),
  semester: z.string(),
  progress: z.number().min(0).max(100),
  modules: z.array(moduleSchema),
  syllabus: z.string(),
  createdAt: z.string(),
});

export const milestoneSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  dueDate: isoDate,
  done: z.boolean(),
});

export const projectSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  status: z.enum(["planning", "active", "on_hold", "completed"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  startDate: isoDate,
  deadline: isoDate,
  progress: z.number().min(0).max(100),
  milestones: z.array(milestoneSchema),
  notes: z.string(),
  color: z.string(),
  createdAt: z.string(),
});

export const noteSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  content: z.string(),
  subjectId: z.string().nullable(),
  projectId: z.string().nullable(),
  pinned: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const resourceFileSchema = z.object({
  name: z.string().min(1).max(240),
  size: z.number().int().min(0),
  mime: z.string().max(160),
  path: z.string().min(1).max(500),
  storage: z.enum(["supabase", "local"]),
});

export const resourceSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  url: z.string(),
  type: z.enum(["link", "pdf", "video", "book", "code", "other"]),
  description: z.string(),
  subjectId: z.string().nullable(),
  projectId: z.string().nullable(),
  createdAt: z.string(),
  file: resourceFileSchema.nullish(),
});

export const calendarEventSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  type: z.enum(["class", "exam", "deadline", "event", "study"]),
  date: z.string(),
  startTime: isoTime,
  endTime: isoTime,
  location: z.string(),
  description: z.string(),
  subjectId: z.string().nullable(),
  createdAt: z.string(),
});

export const automationSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  enabled: z.boolean(),
  trigger: z.enum(["task_overdue", "task_due_soon", "exam_soon", "project_all_tasks_done"]),
  condition: z.object({
    days: z.number().int().min(0).max(60),
    priority: z.enum(["low", "medium", "high", "urgent", "any"]),
    subjectId: z.string().nullable(),
  }),
  action: z.enum(["notify", "complete_project"]),
  createdAt: z.string(),
  lastRunAt: z.string().nullable(),
});

export const automationRunSchema = z.object({
  id: z.string(),
  automationId: z.string(),
  automationName: z.string(),
  status: z.enum(["success", "skipped", "error"]),
  message: z.string(),
  createdAt: z.string(),
});

export const notificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  kind: z.enum(["automation", "system"]),
  read: z.boolean(),
  href: z.string().nullable(),
  createdAt: z.string(),
  dedupeKey: z.string().nullable(),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email"),
  university: z.string().trim().max(120),
  major: z.string().trim().max(120),
  year: z.string().trim().max(40),
});

/**
 * Persisted profiles may be blank: a new account starts with an empty profile
 * and fills it in through the first-run screen. The stricter `profileSchema`
 * above is still used by the settings form before saving.
 */
const storedProfileSchema = z.object({
  name: z.string().max(80).default(""),
  email: z.string().max(200).default(""),
  university: z.string().max(120).default(""),
  major: z.string().max(120).default(""),
  year: z.string().max(40).default(""),
});

export const settingsSchema = z.object({
  profile: storedProfileSchema,
  appearance: z.object({
    theme: z.enum(["dark", "midnight", "light", "sand"]),
    accent: z.enum(["iris", "sky", "mint", "ember", "rose"]),
    reducedMotion: z.boolean(),
    sidebarCollapsed: z.boolean(),
  }),
  notifications: z.object({
    deadlineReminders: z.boolean(),
    automationAlerts: z.boolean(),
    weeklyDigest: z.boolean(),
  }),
  plan: z
    .object({
      tier: z.enum(["free", "pro"]),
      activatedAt: z.string().nullable(),
    })
    .default({ tier: "free", activatedAt: null }),
  /** Absent for workspaces created before the first-run screen existed. */
  onboardingComplete: z.boolean().optional(),
});

export const appDataSchema = z
  .object({
    version: z.number().int().default(1),
    tasks: z.array(taskSchema).default([]),
    subjects: z.array(subjectSchema).default([]),
    projects: z.array(projectSchema).default([]),
    notes: z.array(noteSchema).default([]),
    resources: z.array(resourceSchema).default([]),
    events: z.array(calendarEventSchema).default([]),
    automations: z.array(automationSchema).default([]),
    runs: z.array(automationRunSchema).default([]),
    notifications: z.array(notificationSchema).default([]),
    settings: settingsSchema,
  })
  .passthrough();

// ---------------------------------------------------------------------------
// Form schemas — forms keep nullable values in state, then parse before saving.
// ---------------------------------------------------------------------------

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, "Give the task a title").max(160, "Keep it under 160 characters"),
  description: z.string().max(4000),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  status: z.enum(["todo", "in_progress", "completed"]),
  dueDate: isoDate,
  category: z.string().min(1),
  subjectId: z.string().nullable(),
  projectId: z.string().nullable(),
  estimatedMinutes: z
    .number({ invalid_type_error: "Use a number of minutes" })
    .int()
    .min(0)
    .max(1440, "Keep estimates under 24 hours")
    .nullable(),
  notes: z.string().max(4000),
});

export const subjectFormSchema = z.object({
  name: z.string().trim().min(1, "Subject name is required").max(120),
  code: z.string().trim().max(24),
  faculty: z.string().trim().max(120),
  description: z.string().max(2000),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a color"),
  semester: z.string().trim().min(1, "Semester is required").max(40),
  progress: z.number().min(0).max(100),
  syllabus: z.string().max(8000),
});

export const projectFormSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(120),
  description: z.string().max(2000),
  status: z.enum(["planning", "active", "on_hold", "completed"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  startDate: isoDate,
  deadline: isoDate,
  progress: z.number().min(0).max(100),
  notes: z.string().max(8000),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a color"),
});

export const noteFormSchema = z.object({
  title: z.string().trim().min(1, "Give the note a title").max(160),
  content: z.string().max(50000),
  subjectId: z.string().nullable(),
  projectId: z.string().nullable(),
  pinned: z.boolean(),
});

export const resourceFormSchema = z.object({
  name: z.string().trim().min(1, "Resource name is required").max(160),
  url: z
    .string()
    .trim()
    .refine((value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    }, "Enter a valid http(s) URL"),
  type: z.enum(["link", "pdf", "video", "book", "code", "other"]),
  description: z.string().max(2000),
  subjectId: z.string().nullable(),
  projectId: z.string().nullable(),
});

export const eventFormSchema = z
  .object({
    title: z.string().trim().min(1, "Event title is required").max(160),
    type: z.enum(["class", "exam", "deadline", "event", "study"]),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    startTime: isoTime,
    endTime: isoTime,
    location: z.string().max(160),
    description: z.string().max(2000),
    subjectId: z.string().nullable(),
  })
  .refine(
    (value) => !value.startTime || !value.endTime || value.endTime > value.startTime,
    { message: "End time must be after start time", path: ["endTime"] },
  );

export const automationFormSchema = z
  .object({
    name: z.string().trim().min(1, "Name the automation").max(120),
    trigger: z.enum(["task_overdue", "task_due_soon", "exam_soon", "project_all_tasks_done"]),
    action: z.enum(["notify", "complete_project"]),
    days: z.number().int().min(0, "Days cannot be negative").max(60, "Keep it within 60 days"),
    priority: z.enum(["low", "medium", "high", "urgent", "any"]),
    subjectId: z.string().nullable(),
    enabled: z.boolean(),
  })
  .refine((value) => value.action !== "complete_project" || value.trigger === "project_all_tasks_done", {
    message: "Only the project trigger can complete a project",
    path: ["action"],
  });

export type TaskFormValues = z.infer<typeof taskFormSchema>;
export type SubjectFormValues = z.infer<typeof subjectFormSchema>;
export type ProjectFormValues = z.infer<typeof projectFormSchema>;
export type NoteFormValues = z.infer<typeof noteFormSchema>;
export type ResourceFormValues = z.infer<typeof resourceFormSchema>;
export type EventFormValues = z.infer<typeof eventFormSchema>;
export type AutomationFormValues = z.infer<typeof automationFormSchema>;

// ---------------------------------------------------------------------------
// Contact / report submissions
// ---------------------------------------------------------------------------

export const reportKinds = ["contact", "bug", "feature", "feedback", "other"] as const;

export const reportSchema = z.object({
  kind: z.enum(reportKinds),
  name: z.string().trim().max(120, "Keep the name under 120 characters").default(""),
  email: z
    .string()
    .trim()
    .max(200, "Keep the email under 200 characters")
    .default("")
    .refine(
      (value) => value === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value),
      "Enter a valid email address",
    ),
  message: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters so the report is useful")
    .max(4000, "Keep the message under 4,000 characters"),
  page: z.string().trim().max(300, "Keep the page name under 300 characters").default(""),
});

export type ReportInput = z.infer<typeof reportSchema>;

// ---------------------------------------------------------------------------
// Anonymous product analytics
// ---------------------------------------------------------------------------

const analyticsValue = z.union([
  z.string().max(200),
  z.number(),
  z.boolean(),
  z.null(),
]);

export const analyticsEventSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(/^[a-z0-9_]{2,48}$/, "Invalid event name"),
  path: z.string().trim().max(200).default("/"),
  sessionId: z.string().trim().max(80).default("anonymous"),
  device: z.enum(["phone", "tablet", "desktop"]).default("desktop"),
  referrer: z.string().trim().max(200).nullable().default(null),
  ref: z
    .string()
    .trim()
    .regex(/^[a-z0-9_-]{1,40}$/)
    .nullable()
    .default(null),
  metadata: z
    .record(analyticsValue)
    .default({})
    .refine((value) => Object.keys(value).length <= 12, "Too many metadata fields"),
});

export type AnalyticsEventInput = z.infer<typeof analyticsEventSchema>;


/** Parse a FormData-like object and return a flat error map. */
export function parseWithSchema<T>(
  schema: z.ZodType<T>,
  values: unknown,
): { success: true; data: T } | { success: false; errors: Record<string, string> } {
  const result = schema.safeParse(values);
  if (result.success) return { success: true, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return { success: false, errors };
}
