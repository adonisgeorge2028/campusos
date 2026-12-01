import type {
  AppData,
  AppNotification,
  Automation,
  AutomationRun,
  Priority,
  Task,
} from "@/types";
import {
  daysBetween,
  formatDate,
  pluralize,
  todayISO,
  truncate,
  uid,
} from "@/lib/utils";

export interface AutomationEngineResult {
  data: AppData;
  changed: boolean;
  fired: number;
  newRuns: AutomationRun[];
}

function priorityMatches(task: Task, priority: Priority | "any"): boolean {
  return priority === "any" || task.priority === priority;
}

function subjectMatches(value: string | null, subjectId: string | null): boolean {
  return !subjectId || value === subjectId;
}

/**
 * Evaluates all enabled automations against the current snapshot.
 *
 * Important: this is intentionally a foreground engine. It runs when the app
 * opens, shortly after relevant data changes, and when the user presses "Run
 * now". It does not claim to run while CampusOS is closed. Notifications are
 * deduplicated by a stable key so re-evaluation is safe.
 */
export function runAutomationEngine(
  data: AppData,
  options: { manual?: boolean; now?: Date } = {},
): AutomationEngineResult {
  const now = options.now ?? new Date();
  const today = todayISO();
  const nowISO = now.toISOString();

  const notifications: AppNotification[] = [...data.notifications];
  const runs: AutomationRun[] = [...data.runs];
  const projects = data.projects.map((project) => ({ ...project }));
  const automations = data.automations.map((automation) => ({ ...automation }));
  const seen = new Set(notifications.map((item) => item.dedupeKey).filter(Boolean) as string[]);
  const canNotify = data.settings.notifications.automationAlerts;

  let fired = 0;
  const newRuns: AutomationRun[] = [];

  const recordRun = (
    automation: Automation,
    status: AutomationRun["status"],
    message: string,
  ) => {
    const run: AutomationRun = {
      id: uid("run"),
      automationId: automation.id,
      automationName: automation.name,
      status,
      message,
      createdAt: nowISO,
    };
    runs.unshift(run);
    newRuns.push(run);
  };

  const pushNotification = (
    automation: Automation,
    dedupeKey: string,
    title: string,
    body: string,
    href: string,
  ) => {
    if (!canNotify || seen.has(dedupeKey)) return false;
    seen.add(dedupeKey);
    notifications.unshift({
      id: uid("notif"),
      title,
      body,
      kind: "automation",
      read: false,
      href,
      createdAt: nowISO,
      dedupeKey,
    });
    return true;
  };

  for (const automation of automations) {
    if (!automation.enabled) continue;
    const condition = automation.condition;

    if (automation.trigger === "task_overdue") {
      const targets = data.tasks.filter(
        (task) =>
          !task.archived &&
          task.status !== "completed" &&
          task.dueDate !== null &&
          task.dueDate < today &&
          priorityMatches(task, condition.priority) &&
          subjectMatches(task.subjectId, condition.subjectId),
      );

      if (targets.length === 0) {
        if (options.manual) recordRun(automation, "skipped", "No overdue tasks matched.");
        continue;
      }

      let created = 0;
      for (const task of targets) {
        const key = `${automation.id}:overdue:${task.id}`;
        const added = pushNotification(
          automation,
          key,
          "Task overdue",
          `${truncate(task.title, 70)} was due ${formatDate(task.dueDate)}.`,
          "/tasks?filter=overdue",
        );
        if (added) created += 1;
      }

      if (created > 0) {
        fired += 1;
        automation.lastRunAt = nowISO;
        recordRun(
          automation,
          "success",
          `Flagged ${created} overdue ${pluralize(created, "task")}.`,
        );
      } else if (options.manual) {
        recordRun(automation, "skipped", "Overdue tasks were already flagged.");
      }
    }

    if (automation.trigger === "task_due_soon") {
      const days = Math.max(0, condition.days);
      const targets = data.tasks.filter((task) => {
        if (task.archived || task.status === "completed" || !task.dueDate) return false;
        const diff = daysBetween(today, task.dueDate);
        return (
          diff >= 0 &&
          diff <= days &&
          priorityMatches(task, condition.priority) &&
          subjectMatches(task.subjectId, condition.subjectId)
        );
      });

      if (targets.length === 0) {
        if (options.manual) recordRun(automation, "skipped", "No tasks inside the deadline window.");
        continue;
      }

      let created = 0;
      for (const task of targets) {
        const key = `${automation.id}:due:${task.id}`;
        const added = pushNotification(
          automation,
          key,
          "Deadline approaching",
          `${truncate(task.title, 70)} is due ${formatDate(task.dueDate)}.`,
          "/tasks",
        );
        if (added) created += 1;
      }

      if (created > 0) {
        fired += 1;
        automation.lastRunAt = nowISO;
        recordRun(
          automation,
          "success",
          `Flagged ${created} upcoming ${pluralize(created, "deadline")} within ${days} ${pluralize(days, "day")}.`,
        );
      } else if (options.manual) {
        recordRun(automation, "skipped", "Upcoming deadlines were already flagged.");
      }
    }

    if (automation.trigger === "exam_soon") {
      const days = Math.max(0, condition.days);
      const exams = data.events.filter((event) => {
        if (event.type !== "exam") return false;
        const diff = daysBetween(today, event.date);
        return diff >= 0 && diff <= days;
      });

      if (exams.length === 0) {
        if (options.manual) recordRun(automation, "skipped", "No exams inside the reminder window.");
        continue;
      }

      let created = 0;
      for (const exam of exams) {
        const key = `${automation.id}:exam:${exam.id}`;
        const diff = daysBetween(today, exam.date);
        const when = diff === 0 ? "today" : `in ${diff} ${pluralize(diff, "day")}`;
        const added = pushNotification(
          automation,
          key,
          "Exam approaching",
          `${exam.title} is ${when}. Block a revision session.`,
          "/calendar",
        );
        if (added) created += 1;
      }

      if (created > 0) {
        fired += 1;
        automation.lastRunAt = nowISO;
        recordRun(
          automation,
          "success",
          `Flagged ${created} upcoming ${pluralize(created, "exam")} within ${days} ${pluralize(days, "day")}.`,
        );
      } else if (options.manual) {
        recordRun(automation, "skipped", "Exams were already flagged.");
      }
    }

    if (automation.trigger === "project_all_tasks_done") {
      const candidates = projects.filter((project) => {
        if (project.status === "completed") return false;
        const related = data.tasks.filter(
          (task) => task.projectId === project.id && !task.archived,
        );
        return related.length > 0 && related.every((task) => task.status === "completed");
      });

      if (candidates.length === 0) {
        if (options.manual) recordRun(automation, "skipped", "No projects are fully complete yet.");
        continue;
      }

      for (const project of candidates) {
        if (automation.action === "complete_project") {
          project.status = "completed";
          project.progress = 100;
          fired += 1;
          automation.lastRunAt = nowISO;
          pushNotification(
            automation,
            `${automation.id}:project:${project.id}`,
            "Project completed",
            `${project.name} has no open tasks. It was marked complete automatically.`,
            "/projects",
          );
          recordRun(automation, "success", `Marked "${project.name}" as completed.`);
        } else {
          const added = pushNotification(
            automation,
            `${automation.id}:project:${project.id}`,
            "Project ready to close",
            `All tasks in ${project.name} are complete.`,
            "/projects",
          );
          if (added) {
            fired += 1;
            automation.lastRunAt = nowISO;
            recordRun(automation, "success", `Flagged "${project.name}" as ready to close.`);
          }
        }
      }
    }
  }

  const changed = fired > 0 || newRuns.length > 0;
  return {
    changed,
    fired,
    newRuns,
    data: changed
      ? {
          ...data,
          notifications: notifications.slice(0, 100),
          runs: runs.slice(0, 150),
          projects,
          automations,
        }
      : data,
  };
}

export const TRIGGER_LABELS: Record<Automation["trigger"], string> = {
  task_overdue: "A task becomes overdue",
  task_due_soon: "A task deadline is approaching",
  exam_soon: "An exam is approaching",
  project_all_tasks_done: "All tasks in a project are completed",
};

export const ACTION_LABELS: Record<Automation["action"], string> = {
  notify: "Send an in-app notification",
  complete_project: "Mark the project as completed",
};
