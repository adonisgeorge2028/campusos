import type {
  AppData,
  AssistantAction,
  AssistantReply,
  AssistantTaskDraft,
  Project,
  Task,
} from "@/types";
import {
  addDays,
  daysBetween,
  formatDate,
  formatTime,
  percent,
  pluralize,
  relativeDue,
  todayISO,
  truncate,
} from "@/lib/utils";

/**
 * Local, deterministic assistant.
 *
 * This module intentionally does NOT call an AI provider. It derives useful
 * answers from the user's own data and returns optional actions (draft tasks)
 * the user can explicitly apply. A future server-side implementation can
 * replace `generateAssistantReply` with a fetch to `/api/assistant` while
 * keeping the same reply shape — API keys must stay on the server.
 */

function activeTasks(data: AppData): Task[] {
  return data.tasks.filter((task) => !task.archived && task.status !== "completed");
}

function upcomingExams(data: AppData, windowDays = 21) {
  return data.events
    .filter((event) => {
      if (event.type !== "exam") return false;
      const diff = daysBetween(todayISO(), event.date);
      return diff >= 0 && diff <= windowDays;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

function subjectName(data: AppData, subjectId: string | null): string | null {
  if (!subjectId) return null;
  return data.subjects.find((subject) => subject.id === subjectId)?.name ?? null;
}

function draftTask(
  title: string,
  description: string,
  dueDate: string | null,
  extra: Partial<AssistantTaskDraft> = {},
): AssistantTaskDraft {
  return {
    title,
    description,
    priority: "medium",
    category: "Assignment",
    dueDate,
    estimatedMinutes: 60,
    subjectId: null,
    projectId: null,
    ...extra,
  };
}

function planDay(data: AppData): AssistantReply {
  const today = todayISO();
  const events = data.events
    .filter((event) => event.date === today)
    .sort((a, b) => (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99"));
  const due = activeTasks(data)
    .filter((task) => task.dueDate && task.dueDate <= today)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  const inProgress = activeTasks(data).filter((task) => task.status === "in_progress");
  const completedToday = data.tasks.filter(
    (task) => task.completedAt && task.completedAt.slice(0, 10) === today,
  ).length;

  const lines: string[] = [];
  lines.push(`**Your day, ${new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}**`);

  if (events.length > 0) {
    lines.push("", "**On the calendar**");
    for (const event of events.slice(0, 5)) {
      const time = event.startTime ? `${formatTime(event.startTime)} · ` : "";
      lines.push(`- ${time}${event.title}${event.location ? ` — ${event.location}` : ""}`);
    }
  } else {
    lines.push("", "No classes or events are scheduled today — a good day for deep work.");
  }

  if (due.length > 0) {
    lines.push("", "**Priority focus**");
    due.slice(0, 5).forEach((task, index) => {
      const subject = subjectName(data, task.subjectId);
      lines.push(
        `${index + 1}. **${task.title}** — ${relativeDue(task.dueDate)}${subject ? ` · ${subject}` : ""}`,
      );
    });
  } else {
    lines.push("", "Nothing is due today. Pull forward a task from this week or take the breather.");
  }

  lines.push("", "**Suggested plan**");
  const firstEvent = events[0];
  if (firstEvent?.startTime && firstEvent.startTime > "09:00") {
    lines.push(`- 08:30–09:15 · Clear the most urgent overdue item before ${firstEvent.title}`);
  }
  if (due.length > 0) {
    lines.push(`- Late morning · Deep work on **${truncate(due[0].title, 60)}** with notifications off`);
  }
  if (inProgress.length > 0) {
    lines.push(`- Afternoon · Finish **${truncate(inProgress[0].title, 60)}** — it is already in progress`);
  }
  lines.push("- Evening · 20-minute review: archive done tasks and set tomorrow's top three");

  const overdue = activeTasks(data).filter((task) => task.dueDate && task.dueDate < today).length;
  lines.push(
    "",
    `You have **${activeTasks(data).length} active ${pluralize(activeTasks(data).length, "task")}**` +
      (overdue ? `, including **${overdue} overdue**.` : ".") +
      (completedToday ? ` ${completedToday} completed today — keep the streak.` : ""),
  );

  return { content: lines.join("\n") };
}

function deadlines(data: AppData): AssistantReply {
  const today = todayISO();
  const horizon = addDays(today, 14);
  const items: Array<{ date: string; label: string; detail: string }> = [];

  for (const task of activeTasks(data)) {
    if (!task.dueDate) continue;
    if (task.dueDate <= horizon) {
      items.push({
        date: task.dueDate,
        label: task.title,
        detail: `${task.dueDate < today ? "Overdue" : relativeDue(task.dueDate)} · ${task.category}`,
      });
    }
  }
  for (const project of data.projects) {
    if (project.status === "completed" || !project.deadline) continue;
    if (project.deadline <= horizon) {
      items.push({
        date: project.deadline,
        label: `${project.name} — project deadline`,
        detail: `${relativeDue(project.deadline)} · ${percent(project.progress, 100)}%`,
      });
    }
  }
  for (const exam of data.events.filter((event) => event.type === "exam")) {
    if (exam.date >= today && exam.date <= horizon) {
      items.push({
        date: exam.date,
        label: exam.title,
        detail: `${relativeDue(exam.date)}${exam.startTime ? ` · ${formatTime(exam.startTime)}` : ""}`,
      });
    }
  }

  items.sort((a, b) => a.date.localeCompare(b.date));

  if (items.length === 0) {
    return {
      content:
        "Nothing is due in the next two weeks. Good time to get ahead — pick a project milestone and schedule a focused session.",
    };
  }

  const lines = [`**${items.length} ${pluralize(items.length, "deadline")} in the next two weeks**`, ""];
  for (const item of items.slice(0, 12)) {
    lines.push(`- **${formatDate(item.date)}** · ${item.label} — ${item.detail}`);
  }
  const overdue = items.filter((item) => item.date < today).length;
  if (overdue > 0) {
    lines.push("", `⚠️ **${overdue}** ${pluralize(overdue, "item")} already overdue. Clear those first.`);
  } else {
    lines.push("", "Nothing overdue. Protect one deep-work block per day to stay ahead.");
  }
  return { content: lines.join("\n") };
}

function findProject(data: AppData, prompt: string): Project | null {
  const normalized = prompt.toLowerCase();
  return (
    data.projects.find(
      (project) =>
        project.status !== "completed" && normalized.includes(project.name.toLowerCase()),
    ) ??
    data.projects.find((project) => project.status === "active") ??
    null
  );
}

function breakProject(data: AppData, prompt: string): AssistantReply {
  const project = findProject(data, prompt);
  if (!project) {
    return {
      content:
        "You do not have any active projects yet. Create a project first, then ask me to break it into tasks.",
    };
  }

  const today = todayISO();
  const openMilestones = project.milestones.filter((milestone) => !milestone.done);
  const related = data.tasks.filter(
    (task) => task.projectId === project.id && task.status !== "completed",
  );
  const dueBase = project.deadline ?? addDays(today, 10);

  const drafts: AssistantTaskDraft[] = [];
  openMilestones.slice(0, 3).forEach((milestone, index) => {
    drafts.push(
      draftTask(
        milestone.title,
        `Milestone for ${project.name}. Break this down into the next concrete action.`,
        milestone.dueDate ?? addDays(today, 2 + index * 2),
        {
          category: "Project",
          projectId: project.id,
          priority: project.priority,
          estimatedMinutes: 90,
        },
      ),
    );
  });

  if (drafts.length < 4) {
    drafts.push(
      draftTask(
        `Define the next concrete step for ${project.name}`,
        "Write one sentence describing the smallest useful next action, then schedule it.",
        addDays(today, 1),
        { category: "Project", projectId: project.id, priority: "high", estimatedMinutes: 30 },
      ),
    );
  }
  if (drafts.length < 4) {
    drafts.push(
      draftTask(
        `Review ${project.name} scope and timeline`,
        `Deadline: ${formatDate(project.deadline)}. Cut anything that does not support the core outcome.`,
        addDays(today, 3),
        { category: "Project", projectId: project.id, estimatedMinutes: 45 },
      ),
    );
  }

  const lines = [
    `**Breaking down ${project.name}**`,
    "",
    `Status: ${project.status.replace("_", " ")} · Deadline: ${formatDate(project.deadline)} · ${openMilestones.length} open ${pluralize(openMilestones.length, "milestone")}.`,
    "",
    "**Suggested tasks**",
    ...drafts.map(
      (draft, index) => `${index + 1}. ${draft.title} — due ${formatDate(draft.dueDate)} (${draft.estimatedMinutes}m)`,
    ),
  ];

  if (related.length > 0) {
    lines.push(
      "",
      `You already have ${related.length} open ${pluralize(related.length, "task")} on this project, so I avoided duplicating their titles.`,
    );
  }

  lines.push("", "Apply the drafts and adjust dates or priorities in My Tasks.");

  const action: AssistantAction = {
    label: `Add ${drafts.length} tasks to ${project.name}`,
    tasks: drafts,
  };

  return { content: lines.join("\n"), action };
}

function revisionPlan(data: AppData): AssistantReply {
  const exams = upcomingExams(data, 21);
  if (exams.length === 0) {
    return {
      content:
        "No exams are scheduled in the next three weeks. If an exam is missing, add it in Calendar with the Exam type and I can build a revision plan.",
    };
  }

  const today = todayISO();
  const drafts: AssistantTaskDraft[] = [];
  const lines = ["**Revision plan — next three weeks**", ""];

  exams.slice(0, 3).forEach((exam, examIndex) => {
    const subject = subjectName(data, exam.subjectId);
    const daysAway = daysBetween(today, exam.date);
    lines.push(
      `**${exam.title}** — ${formatDate(exam.date)} (${daysAway} ${pluralize(daysAway, "day")} away)${subject ? ` · ${subject}` : ""}`,
    );

    const sessions = Math.min(2, Math.max(1, Math.ceil(daysAway / 4)));
    for (let index = 0; index < sessions; index += 1) {
      const due = addDays(today, Math.max(1, Math.floor((daysAway / (sessions + 1)) * (index + 1))));
      const title = `${exam.title} — revision session ${index + 1}`;
      lines.push(`- ${formatDate(due)} · ${title} (60m)`);
      drafts.push(
        draftTask(
          title,
          `Focused revision for ${exam.title}. Review notes, redo one practice problem, and list remaining gaps.`,
          due,
          {
            category: "Exam prep",
            priority: examIndex === 0 ? "high" : "medium",
            estimatedMinutes: 60,
            subjectId: exam.subjectId,
          },
        ),
      );
    }
    lines.push("");
  });

  lines.push(
    "**Rules for the plan**",
    "- Keep sessions to 60 minutes; short and repeatable beats one long cram.",
    "- End each session by writing the three things you still cannot explain.",
    "- Leave the day before each exam light — review only.",
  );

  const action: AssistantAction = {
    label: `Create ${drafts.length} revision tasks`,
    tasks: drafts,
  };

  return { content: lines.join("\n"), action };
}

function workloadSummary(data: AppData): AssistantReply {
  const today = todayISO();
  const active = activeTasks(data);
  const overdue = active.filter((task) => task.dueDate && task.dueDate < today);
  const dueThisWeek = active.filter(
    (task) => task.dueDate && task.dueDate >= today && task.dueDate <= addDays(today, 7),
  );
  const inProgress = active.filter((task) => task.status === "in_progress");
  const completedWeek = data.tasks.filter(
    (task) =>
      task.completedAt &&
      task.completedAt.slice(0, 10) >= addDays(today, -6) &&
      task.completedAt.slice(0, 10) <= today,
  );

  const bySubject = new Map<string, number>();
  for (const task of active) {
    if (!task.subjectId) continue;
    bySubject.set(task.subjectId, (bySubject.get(task.subjectId) ?? 0) + 1);
  }
  const busiest = [...bySubject.entries()].sort((a, b) => b[1] - a[1])[0];

  const lines = [
    "**Workload snapshot**",
    "",
    `- **${active.length}** active ${pluralize(active.length, "task")} across ${data.subjects.length} subjects`,
    `- **${overdue.length}** overdue${overdue.length ? " — clear these first" : ""}`,
    `- **${dueThisWeek.length}** due in the next 7 days`,
    `- **${inProgress.length}** currently in progress`,
    `- **${completedWeek.length}** completed in the last 7 days`,
    `- **${data.projects.filter((project) => project.status === "active").length}** active projects`,
  ];

  if (busiest) {
    const name = subjectName(data, busiest[0]) ?? "a subject";
    lines.push("", `**Heaviest subject:** ${name} with ${busiest[1]} open ${pluralize(busiest[1], "task")}.`);
  }

  lines.push("", "**Recommended next move**");
  if (overdue.length > 0) {
    lines.push(
      `Start with **${overdue[0].title}**. It is ${relativeDue(overdue[0].dueDate)} and dragging it forward adds stress to everything else.`,
    );
  } else if (dueThisWeek.length > 0) {
    lines.push(
      `Block 90 minutes for **${dueThisWeek[0].title}** today, then reassess. You are not overloaded — just spread thin.`,
    );
  } else {
    lines.push("You are in good shape. Use the slack to advance a project milestone.");
  }

  return { content: lines.join("\n") };
}

function fallback(data: AppData): AssistantReply {
  const active = activeTasks(data).length;
  return {
    content: [
      "I am the **local CampusOS assistant**. I work from your own workspace data and never send it anywhere.",
      "",
      "I can help with:",
      "- **Plan my day** — a realistic plan around today's classes and deadlines",
      "- **What deadlines are approaching?** — a two-week deadline scan",
      "- **Break this project into tasks** — draft tasks from a project's milestones",
      "- **Create a revision timetable** — study sessions for upcoming exams",
      "- **Summarize my workload** — where your time is actually going",
      "",
      `Right now you have **${active} active ${pluralize(active, "task")}** and **${upcomingExams(data).length} upcoming ${pluralize(upcomingExams(data).length, "exam")}**.`,
      "",
      "_This is a safe mock: no external AI service is connected. The architecture is ready for a server-side provider later._",
    ].join("\n"),
  };
}

export function generateAssistantReply(prompt: string, data: AppData): AssistantReply {
  const normalized = prompt.toLowerCase();

  if (/(revision|revise|study plan|timetable|exam plan)/.test(normalized)) {
    return revisionPlan(data);
  }
  if (/(break|split|turn).*(project|into tasks)|project.*(tasks|break)/.test(normalized)) {
    return breakProject(data, prompt);
  }
  if (/(deadline|due|upcoming|approaching)/.test(normalized)) {
    return deadlines(data);
  }
  if (/(workload|summary|summarize|overloaded|busy|how am i)/.test(normalized)) {
    return workloadSummary(data);
  }
  if (/(plan|day|schedule|today|focus)/.test(normalized)) {
    return planDay(data);
  }
  return fallback(data);
}

export const ASSISTANT_SUGGESTIONS = [
  "Plan my day",
  "What deadlines are approaching?",
  "Break my CampusOS project into tasks",
  "Create a revision timetable",
  "Summarize my workload",
];
