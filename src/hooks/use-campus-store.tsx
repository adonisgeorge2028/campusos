"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  AppData,
  AppNotification,
  AppSettings,
  Automation,
  AutomationInput,
  CalendarEvent,
  CalendarEventInput,
  Milestone,
  Module,
  Note,
  NoteInput,
  Profile,
  Project,
  ProjectInput,
  Resource,
  ResourceInput,
  Subject,
  SubjectInput,
  Task,
  TaskInput,
} from "@/types";
import { repositoryFor, LOCAL_USER_ID } from "@/lib/services/repository";
import {
  createBlankWorkspace,
  createSeedData,
  emptyData,
  getDefaultSettings,
} from "@/lib/seed";
import { FREE_ENTITLEMENTS, type AutomationEntitlements } from "@/lib/app-config";
import { runAutomationEngine } from "@/lib/services/automation-engine";
import { clearLocalResourceFiles, deleteResourceFile } from "@/lib/resource-files";
import { appDataSchema } from "@/lib/validation";
import { addDays, startOfWeek, toISODate, todayISO, uid } from "@/lib/utils";
import { useToast } from "@/components/providers/toast-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { trackEvent } from "@/lib/analytics";

/**
 * Pre-fill the first-run profile from the Supabase account so the student only
 * has to add their study details.
 */
function profileSeedFromUser(
  user: { email?: string | null; user_metadata?: Record<string, unknown> } | null,
): { name: string; email: string } {
  const email = user?.email ?? "";
  const meta = user?.user_metadata ?? {};
  const metaName =
    typeof meta.full_name === "string"
      ? meta.full_name
      : typeof meta.name === "string"
        ? meta.name
        : "";
  const fallbackName = email
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
  return { name: metaName.trim() || fallbackName, email };
}

interface CampusActions {
  addTask: (input: TaskInput) => string;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTask: (id: string) => void;
  archiveTask: (id: string) => void;
  restoreTask: (id: string) => void;
  archiveCompleted: () => number;
  deleteTask: (id: string) => void;

  addSubject: (input: SubjectInput) => string;
  updateSubject: (id: string, patch: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  addModule: (subjectId: string, title: string) => void;
  toggleModule: (subjectId: string, moduleId: string) => void;
  deleteModule: (subjectId: string, moduleId: string) => void;

  addProject: (input: ProjectInput) => string;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addMilestone: (projectId: string, milestone: Omit<Milestone, "id">) => void;
  toggleMilestone: (projectId: string, milestoneId: string) => void;
  deleteMilestone: (projectId: string, milestoneId: string) => void;

  addNote: (input: NoteInput) => string;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;

  addResource: (input: ResourceInput) => string;
  updateResource: (id: string, patch: Partial<Resource>) => void;
  deleteResource: (id: string) => void;

  addEvent: (input: CalendarEventInput) => string;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;

  addAutomation: (
    input: AutomationInput,
    entitlements?: AutomationEntitlements,
  ) => string | null;
  updateAutomation: (id: string, patch: Partial<Automation>) => void;
  deleteAutomation: (id: string) => void;
  runAutomations: (manual?: boolean) => { fired: number; changed: boolean };

  addNotification: (input: Omit<AppNotification, "id" | "createdAt" | "read">) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearReadNotifications: () => void;

  updateProfile: (profile: Profile) => void;
  completeOnboarding: (profile: Profile) => void;
  updateAppearance: (patch: Partial<AppSettings["appearance"]>) => void;
  updateNotificationPrefs: (patch: Partial<AppSettings["notifications"]>) => void;
  upgradeToPro: () => void;
  downgradeToFree: () => void;

  resetDemoData: () => Promise<void>;
  clearWorkspace: () => Promise<void>;
  importData: (raw: unknown) => { ok: boolean; error?: string };
}

interface CampusContextValue {
  data: AppData | null;
  ready: boolean;
  loadError: string | null;
  actions: CampusActions;
}

const CampusContext = createContext<CampusContextValue | null>(null);

export function CampusProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const auth = useAuth();
  const [data, setData] = useState<AppData | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const dataRef = useRef<AppData | null>(null);
  const saveFailureRef = useRef(false);
  const saveBlockedRef = useRef(false);
  /** JSON of the last loaded/persisted document, to skip redundant writes. */
  const lastPersistedRef = useRef<string | null>(null);

  const activeRepository = useMemo(() => repositoryFor(auth.mode), [auth.mode]);
  const activeUserId = auth.mode === "cloud" && auth.user ? auth.user.id : LOCAL_USER_ID;
  const cloudWaitingForUser = auth.mode === "cloud" && !auth.user;

  useEffect(() => {
    let cancelled = false;
    dataRef.current = null;
    setData(null);
    setReady(false);
    saveFailureRef.current = false;
    saveBlockedRef.current = false;
    lastPersistedRef.current = null;

    if (!auth.ready) return;
    if (cloudWaitingForUser) {
      return;
    }

    (async () => {
      try {
        let loaded = await activeRepository.load(activeUserId);
        if (!loaded) {
          // A fresh cloud account starts clean and sees the profile setup
          // screen. The local demo keeps its sample workspace.
          loaded =
            auth.mode === "cloud"
              ? createBlankWorkspace(profileSeedFromUser(auth.user))
              : createSeedData();
          await activeRepository.save(activeUserId, loaded);
        }
        if (!cancelled) {
          dataRef.current = loaded;
          lastPersistedRef.current = JSON.stringify(loaded);
          setData(loaded);
          setReady(true);
        }
      } catch (error) {
        console.error("[CampusOS] Failed to load data", error);
        const fallback = createSeedData();
        if (!cancelled) {
          saveBlockedRef.current = true;
          dataRef.current = fallback;
          lastPersistedRef.current = JSON.stringify(fallback);
          setData(fallback);
          setReady(true);
          setLoadError(
            auth.mode === "cloud"
              ? "Your cloud workspace could not be loaded, so a read-only demo is shown. Changes will not be saved until the connection is restored."
              : "Stored data could not be read, so a fresh demo workspace was loaded.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [auth.ready, auth.mode, auth.user?.id, activeRepository, activeUserId, cloudWaitingForUser]);

  // Persist after hydration. The repository is the only module that touches
  // localStorage or Supabase, keeping storage concerns contained. Comparing
  // with the last persisted document keeps an idle second tab from re-saving
  // the copy it loaded and overwriting newer changes from another tab.
  useEffect(() => {
    if (!ready || !data || cloudWaitingForUser || saveBlockedRef.current) return;
    const serialized = JSON.stringify(data);
    if (serialized === lastPersistedRef.current) return;
    lastPersistedRef.current = serialized;
    dataRef.current = data;
    activeRepository.save(activeUserId, data).catch((error: unknown) => {
      if (!saveFailureRef.current) {
        saveFailureRef.current = true;
        toast.error(
          "Changes are not being saved",
          error instanceof Error ? error.message : "Storage may be unavailable.",
        );
      }
    });
  }, [data, ready, toast, activeRepository, activeUserId, cloudWaitingForUser]);

  const mutate = useCallback((updater: (current: AppData) => AppData) => {
    setData((current) => {
      if (!current) return current;
      const next = updater(current);
      dataRef.current = next;
      return next;
    });
  }, []);

  const actions = useMemo<CampusActions>(() => {
    const now = () => new Date().toISOString();

    return {
      addTask: (input) => {
        const id = uid("task");
        const task: Task = {
          ...input,
          id,
          createdAt: now(),
          completedAt: input.status === "completed" ? now() : null,
          archived: input.archived ?? false,
        };
        const wasEmpty = (dataRef.current?.tasks.length ?? 0) === 0;
        mutate((current) => ({ ...current, tasks: [task, ...current.tasks] }));
        if (wasEmpty) trackEvent("first_task_created");
        return id;
      },
      updateTask: (id, patch) => {
        mutate((current) => ({
          ...current,
          tasks: current.tasks.map((task) => {
            if (task.id !== id) return task;
            const nextStatus = patch.status ?? task.status;
            let completedAt = task.completedAt;
            if (nextStatus === "completed" && task.status !== "completed") {
              completedAt = now();
            } else if (nextStatus !== "completed") {
              completedAt = null;
            }
            return { ...task, ...patch, completedAt };
          }),
        }));
      },
      toggleTask: (id) => {
        mutate((current) => ({
          ...current,
          tasks: current.tasks.map((task) => {
            if (task.id !== id) return task;
            const completed = task.status !== "completed";
            return {
              ...task,
              status: completed ? "completed" : "todo",
              completedAt: completed ? now() : null,
            };
          }),
        }));
      },
      archiveTask: (id) => {
        mutate((current) => ({
          ...current,
          tasks: current.tasks.map((task) =>
            task.id === id ? { ...task, archived: true } : task,
          ),
        }));
      },
      restoreTask: (id) => {
        mutate((current) => ({
          ...current,
          tasks: current.tasks.map((task) =>
            task.id === id ? { ...task, archived: false } : task,
          ),
        }));
      },
      archiveCompleted: () => {
        const current = dataRef.current;
        const count = current
          ? current.tasks.filter((task) => task.status === "completed" && !task.archived).length
          : 0;
        mutate((state) => {
          const tasks = state.tasks.map((task) => {
            if (task.status === "completed" && !task.archived) {
              return { ...task, archived: true };
            }
            return task;
          });
          return { ...state, tasks };
        });
        return count;
      },
      deleteTask: (id) => {
        mutate((current) => ({
          ...current,
          tasks: current.tasks.filter((task) => task.id !== id),
        }));
      },

      addSubject: (input) => {
        const id = uid("sub");
        const subject: Subject = { ...input, id, createdAt: now() };
        mutate((current) => ({ ...current, subjects: [...current.subjects, subject] }));
        return id;
      },
      updateSubject: (id, patch) => {
        mutate((current) => ({
          ...current,
          subjects: current.subjects.map((subject) =>
            subject.id === id ? { ...subject, ...patch } : subject,
          ),
        }));
      },
      deleteSubject: (id) => {
        mutate((current) => ({
          ...current,
          subjects: current.subjects.filter((subject) => subject.id !== id),
          tasks: current.tasks.map((task) =>
            task.subjectId === id ? { ...task, subjectId: null } : task,
          ),
          notes: current.notes.map((note) =>
            note.subjectId === id ? { ...note, subjectId: null } : note,
          ),
          resources: current.resources.map((resource) =>
            resource.subjectId === id ? { ...resource, subjectId: null } : resource,
          ),
          events: current.events.map((event) =>
            event.subjectId === id ? { ...event, subjectId: null } : event,
          ),
        }));
      },
      addModule: (subjectId, title) => {
        const module: Module = { id: uid("mod"), title, done: false };
        mutate((current) => ({
          ...current,
          subjects: current.subjects.map((subject) =>
            subject.id === subjectId
              ? { ...subject, modules: [...subject.modules, module] }
              : subject,
          ),
        }));
      },
      toggleModule: (subjectId, moduleId) => {
        mutate((current) => ({
          ...current,
          subjects: current.subjects.map((subject) =>
            subject.id === subjectId
              ? {
                  ...subject,
                  modules: subject.modules.map((module) =>
                    module.id === moduleId ? { ...module, done: !module.done } : module,
                  ),
                }
              : subject,
          ),
        }));
      },
      deleteModule: (subjectId, moduleId) => {
        mutate((current) => ({
          ...current,
          subjects: current.subjects.map((subject) =>
            subject.id === subjectId
              ? { ...subject, modules: subject.modules.filter((module) => module.id !== moduleId) }
              : subject,
          ),
        }));
      },

      addProject: (input) => {
        const id = uid("proj");
        const project: Project = { ...input, id, createdAt: now() };
        mutate((current) => ({ ...current, projects: [project, ...current.projects] }));
        return id;
      },
      updateProject: (id, patch) => {
        mutate((current) => ({
          ...current,
          projects: current.projects.map((project) =>
            project.id === id ? { ...project, ...patch } : project,
          ),
        }));
      },
      deleteProject: (id) => {
        mutate((current) => ({
          ...current,
          projects: current.projects.filter((project) => project.id !== id),
          tasks: current.tasks.map((task) =>
            task.projectId === id ? { ...task, projectId: null } : task,
          ),
          notes: current.notes.map((note) =>
            note.projectId === id ? { ...note, projectId: null } : note,
          ),
          resources: current.resources.map((resource) =>
            resource.projectId === id ? { ...resource, projectId: null } : resource,
          ),
        }));
      },
      addMilestone: (projectId, milestone) => {
        const record: Milestone = { ...milestone, id: uid("ms") };
        mutate((current) => ({
          ...current,
          projects: current.projects.map((project) =>
            project.id === projectId
              ? { ...project, milestones: [...project.milestones, record] }
              : project,
          ),
        }));
      },
      toggleMilestone: (projectId, milestoneId) => {
        mutate((current) => ({
          ...current,
          projects: current.projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  milestones: project.milestones.map((milestone) =>
                    milestone.id === milestoneId
                      ? { ...milestone, done: !milestone.done }
                      : milestone,
                  ),
                }
              : project,
          ),
        }));
      },
      deleteMilestone: (projectId, milestoneId) => {
        mutate((current) => ({
          ...current,
          projects: current.projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  milestones: project.milestones.filter(
                    (milestone) => milestone.id !== milestoneId,
                  ),
                }
              : project,
          ),
        }));
      },

      addNote: (input) => {
        const id = uid("note");
        const note: Note = { ...input, id, createdAt: now(), updatedAt: now() };
        mutate((current) => ({ ...current, notes: [note, ...current.notes] }));
        return id;
      },
      updateNote: (id, patch) => {
        mutate((current) => ({
          ...current,
          notes: current.notes.map((note) =>
            note.id === id ? { ...note, ...patch, updatedAt: now() } : note,
          ),
        }));
      },
      deleteNote: (id) => {
        mutate((current) => ({
          ...current,
          notes: current.notes.filter((note) => note.id !== id),
        }));
      },

      addResource: (input) => {
        const id = uid("res");
        const resource: Resource = { ...input, id, createdAt: now() };
        mutate((current) => ({ ...current, resources: [resource, ...current.resources] }));
        return id;
      },
      updateResource: (id, patch) => {
        mutate((current) => ({
          ...current,
          resources: current.resources.map((resource) =>
            resource.id === id ? { ...resource, ...patch } : resource,
          ),
        }));
      },
      deleteResource: (id) => {
        mutate((current) => ({
          ...current,
          resources: current.resources.filter((resource) => resource.id !== id),
        }));
      },

      addEvent: (input) => {
        const id = uid("ev");
        const event: CalendarEvent = { ...input, id, createdAt: now() };
        mutate((current) => ({ ...current, events: [...current.events, event] }));
        return id;
      },
      updateEvent: (id, patch) => {
        mutate((current) => ({
          ...current,
          events: current.events.map((event) =>
            event.id === id ? { ...event, ...patch } : event,
          ),
        }));
      },
      deleteEvent: (id) => {
        mutate((current) => ({
          ...current,
          events: current.events.filter((event) => event.id !== id),
        }));
      },

      addAutomation: (input, entitlements = FREE_ENTITLEMENTS) => {
        const current = dataRef.current;
        if (!current) return null;
        if (!entitlements.enabled) return null;
        if (
          entitlements.limit > 0 &&
          current.automations.length >= entitlements.limit
        ) {
          return null;
        }
        if (
          !entitlements.projectCompletion &&
          (input.action === "complete_project" ||
            input.trigger === "project_all_tasks_done")
        ) {
          return null;
        }
        if (!entitlements.examRadar && input.trigger === "exam_soon") return null;
        if (!entitlements.priorityFilter && input.condition.priority !== "any") {
          return null;
        }
        if (!entitlements.subjectFilter && input.condition.subjectId !== null) {
          return null;
        }
        const id = uid("auto");
        const automation: Automation = { ...input, id, createdAt: now(), lastRunAt: null };
        mutate((state) => ({ ...state, automations: [...state.automations, automation] }));
        return id;
      },
      updateAutomation: (id, patch) => {
        mutate((current) => ({
          ...current,
          automations: current.automations.map((automation) =>
            automation.id === id ? { ...automation, ...patch } : automation,
          ),
        }));
      },
      deleteAutomation: (id) => {
        mutate((current) => ({
          ...current,
          automations: current.automations.filter((automation) => automation.id !== id),
          runs: current.runs.filter((run) => run.automationId !== id),
        }));
      },
      runAutomations: (manual = false) => {
        const current = dataRef.current;
        if (!current) return { fired: 0, changed: false };
        const result = runAutomationEngine(current, { manual });
        if (result.changed) {
          dataRef.current = result.data;
          setData(result.data);
        }
        return { fired: result.fired, changed: result.changed };
      },

      addNotification: (input) => {
        mutate((current) => ({
          ...current,
          notifications: [
            {
              ...input,
              id: uid("notif"),
              createdAt: now(),
              read: false,
            },
            ...current.notifications,
          ].slice(0, 100),
        }));
      },
      markNotificationRead: (id) => {
        mutate((current) => ({
          ...current,
          notifications: current.notifications.map((notification) =>
            notification.id === id ? { ...notification, read: true } : notification,
          ),
        }));
      },
      markAllNotificationsRead: () => {
        mutate((current) => ({
          ...current,
          notifications: current.notifications.map((notification) => ({
            ...notification,
            read: true,
          })),
        }));
      },
      clearReadNotifications: () => {
        mutate((current) => ({
          ...current,
          notifications: current.notifications.filter((notification) => !notification.read),
        }));
      },

      updateProfile: (profile) => {
        mutate((current) => ({
          ...current,
          settings: { ...current.settings, profile },
        }));
      },
      completeOnboarding: (profile) => {
        const firstTime = dataRef.current?.settings.onboardingComplete === false;
        mutate((current) => ({
          ...current,
          settings: {
            ...current.settings,
            profile,
            onboardingComplete: true,
          },
        }));
        if (firstTime) trackEvent("onboarding_completed");
      },
      updateAppearance: (patch) => {
        mutate((current) => ({
          ...current,
          settings: {
            ...current.settings,
            appearance: { ...current.settings.appearance, ...patch },
          },
        }));
      },
      updateNotificationPrefs: (patch) => {
        mutate((current) => ({
          ...current,
          settings: {
            ...current.settings,
            notifications: { ...current.settings.notifications, ...patch },
          },
        }));
      },
      upgradeToPro: () => {
        mutate((current) => ({
          ...current,
          settings: {
            ...current.settings,
            plan: { tier: "pro", activatedAt: now() },
          },
        }));
      },
      downgradeToFree: () => {
        mutate((current) => ({
          ...current,
          automations: current.automations.map((automation) => ({
            ...automation,
            enabled: false,
          })),
          settings: {
            ...current.settings,
            plan: { tier: "free", activatedAt: null },
          },
        }));
      },

      resetDemoData: async () => {
        if (saveBlockedRef.current) {
          throw new Error("The cloud workspace is read-only until it reconnects.");
        }
        const previous = dataRef.current;
        const next = createSeedData();
        await activeRepository.save(activeUserId, next);
        if (auth.mode === "local") {
          await clearLocalResourceFiles().catch(() => undefined);
        } else {
          await Promise.allSettled(
            (previous?.resources ?? [])
              .flatMap((resource) => (resource.file ? [resource.file] : []))
              .map((file) => deleteResourceFile(file)),
          );
        }
        dataRef.current = next;
        lastPersistedRef.current = JSON.stringify(next);
        setData(next);
      },
      clearWorkspace: async () => {
        if (saveBlockedRef.current) {
          throw new Error("The cloud workspace is read-only until it reconnects.");
        }
        const previous = dataRef.current;
        const next: AppData = {
          ...emptyData(),
          settings: dataRef.current?.settings ?? getDefaultSettings(),
        };
        await activeRepository.save(activeUserId, next);
        if (auth.mode === "local") {
          await clearLocalResourceFiles().catch(() => undefined);
        } else {
          await Promise.allSettled(
            (previous?.resources ?? [])
              .flatMap((resource) => (resource.file ? [resource.file] : []))
              .map((file) => deleteResourceFile(file)),
          );
        }
        dataRef.current = next;
        lastPersistedRef.current = JSON.stringify(next);
        setData(next);
      },
      importData: (raw) => {
        const parsed = appDataSchema.safeParse(raw);
        if (!parsed.success) {
          const first = parsed.error.issues[0];
          return {
            ok: false,
            error: first
              ? `${first.path.join(".") || "File"}: ${first.message}`
              : "The file does not match the CampusOS data format.",
          };
        }
        const imported = parsed.data as AppData;
        // Keep settings safe if a file omits them, and force a valid version.
        const next: AppData = {
          ...imported,
          version: 1,
          settings: imported.settings ?? getDefaultSettings(),
          notifications: imported.notifications ?? [],
          runs: imported.runs ?? [],
        };
        dataRef.current = next;
        setData(next);
        return { ok: true };
      },
    };
  }, [mutate, activeRepository, activeUserId, auth.mode]);

  // Foreground automation pass. Debounced, deduplicated, and only triggered by
  // data the rules actually inspect. It never claims to run in the background.
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      const current = dataRef.current;
      if (!current) return;
      const result = runAutomationEngine(current);
      if (result.changed) {
        dataRef.current = result.data;
        setData(result.data);
      }
    }, 1400);
    return () => clearTimeout(timer);
  }, [
    ready,
    data?.tasks,
    data?.events,
    data?.projects,
    data?.automations,
    data?.settings.notifications.automationAlerts,
  ]);

  // Lightweight reminder pass for the notification preferences. Like the
  // automation engine, this only runs in the foreground and deduplicates by a
  // stable key so reopening the app does not create duplicate reminders.
  useEffect(() => {
    if (!ready) return;
    const current = dataRef.current;
    if (!current) return;
    const prefs = current.settings.notifications;
    if (!prefs.deadlineReminders && !prefs.weeklyDigest) return;

    const today = todayISO();
    const existing = new Set(
      current.notifications
        .map((notification) => notification.dedupeKey)
        .filter(Boolean) as string[],
    );
    const additions: AppNotification[] = [];
    const nowISO = new Date().toISOString();

    if (prefs.deadlineReminders) {
      for (const task of current.tasks) {
        if (task.archived || task.status === "completed" || task.dueDate !== today) continue;
        const key = `reminder:due-today:${task.id}:${today}`;
        if (existing.has(key)) continue;
        existing.add(key);
        additions.push({
          id: uid("notif"),
          title: "Due today",
          body: task.title,
          kind: "system",
          read: false,
          href: "/tasks?filter=today",
          createdAt: nowISO,
          dedupeKey: key,
        });
      }
    }

    if (prefs.weeklyDigest) {
      const weekKey = `digest:week:${toISODate(startOfWeek())}`;
      if (!existing.has(weekKey)) {
        existing.add(weekKey);
        const active = current.tasks.filter(
          (task) => !task.archived && task.status !== "completed",
        );
        const dueSoon = active.filter(
          (task) => task.dueDate && task.dueDate <= addDays(today, 7),
        );
        additions.push({
          id: uid("notif"),
          title: "Weekly digest",
          body: `${active.length} active tasks · ${dueSoon.length} due within 7 days · ${current.projects.filter((project) => project.status === "active").length} active projects.`,
          kind: "system",
          read: false,
          href: "/tasks",
          createdAt: nowISO,
          dedupeKey: weekKey,
        });
      }
    }

    if (additions.length === 0) return;
    const next: AppData = {
      ...current,
      notifications: [...additions, ...current.notifications].slice(0, 100),
    };
    dataRef.current = next;
    setData(next);
  }, [
    ready,
    data?.tasks,
    data?.settings.notifications.deadlineReminders,
    data?.settings.notifications.weeklyDigest,
  ]);

  const value = useMemo<CampusContextValue>(
    () => ({ data, ready, loadError, actions }),
    [data, ready, loadError, actions],
  );

  return <CampusContext.Provider value={value}>{children}</CampusContext.Provider>;
}

export function useCampus(): CampusContextValue {
  const context = useContext(CampusContext);
  if (!context) throw new Error("useCampus must be used inside CampusProvider");
  return context;
}

/** For pages rendered behind the app shell's ready guard. */
export function useCampusData(): AppData {
  const { data } = useCampus();
  if (!data) throw new Error("Campus data is not ready yet");
  return data;
}

export function useToday(): string {
  return todayISO();
}
