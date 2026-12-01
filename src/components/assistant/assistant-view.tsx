"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  Eraser,
  FolderKanban,
  ListTodo,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  Wand2,
} from "lucide-react";
import type { AssistantAction, AssistantMessage } from "@/types";
import {
  ASSISTANT_SUGGESTIONS,
  generateAssistantReply,
} from "@/lib/services/assistant";
import { renderMarkdown } from "@/lib/markdown";
import {
  addDays,
  daysBetween,
  pluralize,
  timeAgo,
  todayISO,
  uid,
} from "@/lib/utils";
import { useCampus, useCampusData } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const WELCOME: AssistantMessage = {
  id: "welcome",
  role: "assistant",
  content: [
    "**Welcome back.** I am the local CampusOS assistant.",
    "",
    "I read your tasks, calendar, subjects, and projects on this device — and I never send them anywhere. Try one of the prompts below, or ask in your own words.",
    "",
    "- **Plan my day** around classes and deadlines",
    "- **What deadlines are approaching?** for a two-week scan",
    "- **Break a project into tasks** and apply the drafts",
    "- **Create a revision timetable** from upcoming exams",
  ].join("\n"),
  createdAt: new Date().toISOString(),
  action: null,
  actionApplied: false,
};

export function AssistantView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const toast = useToast();
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const today = todayISO();
  const activeTasks = data.tasks.filter((task) => !task.archived && task.status !== "completed");
  const overdue = activeTasks.filter((task) => task.dueDate && task.dueDate < today);
  const dueThisWeek = activeTasks.filter(
    (task) => task.dueDate && task.dueDate >= today && task.dueDate <= addDays(today, 7),
  );
  const upcomingExams = data.events
    .filter((event) => event.type === "exam" && event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextExam = upcomingExams[0];

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, thinking]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const send = (raw?: string) => {
    const prompt = (raw ?? input).trim();
    if (!prompt || thinking) return;
    const userMessage: AssistantMessage = {
      id: uid("msg"),
      role: "user",
      content: prompt,
      createdAt: new Date().toISOString(),
      action: null,
      actionApplied: false,
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setThinking(true);
    timerRef.current = setTimeout(() => {
      const reply = generateAssistantReply(prompt, data);
      const assistantMessage: AssistantMessage = {
        id: uid("msg"),
        role: "assistant",
        content: reply.content,
        createdAt: new Date().toISOString(),
        action: reply.action ?? null,
        actionApplied: false,
      };
      setMessages((current) => [...current, assistantMessage]);
      setThinking(false);
      timerRef.current = null;
    }, 420);
  };

  const applyAction = (message: AssistantMessage) => {
    if (!message.action || message.actionApplied) return;
    for (const draft of message.action.tasks) {
      actions.addTask({
        ...draft,
        status: "todo",
        subtasks: [],
        notes: "",
        archived: false,
      });
    }
    setMessages((current) =>
      current.map((item) =>
        item.id === message.id ? { ...item, actionApplied: true } : item,
      ),
    );
    toast.success(
      `${message.action.tasks.length} ${pluralize(message.action.tasks.length, "task")} added`,
      "Find them in My Tasks.",
    );
  };

  const clearChat = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setThinking(false);
    setMessages([{ ...WELCOME, createdAt: new Date().toISOString() }]);
    setConfirmClear(false);
  };

  const renderAction = (message: AssistantMessage, action: AssistantAction) => (
    <div className="mt-3 rounded-xl border border-accent/20 bg-accent/[0.05] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Wand2 className="h-3.5 w-3.5 shrink-0 text-accent" />
          <p className="text-[11px] font-medium text-fg">{action.label}</p>
        </div>
        {message.actionApplied ? (
          <Badge variant="success">
            <CheckCircle2 className="h-3 w-3" />
            Applied
          </Badge>
        ) : (
          <Button variant="primary" size="sm" onClick={() => applyAction(message)}>
            Apply drafts
          </Button>
        )}
      </div>
      <ul className="mt-2 space-y-1">
        {action.tasks.slice(0, 6).map((task, index) => (
          <li key={`${message.id}-${index}`} className="flex items-start gap-1.5 text-[10.5px] text-muted">
            <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-accent/70" />
            <span className="min-w-0 flex-1 truncate">{task.title}</span>
            <span className="shrink-0 font-mono text-[9px] text-faint">
              {task.dueDate ? new Date(`${task.dueDate}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "No date"}
            </span>
          </li>
        ))}
      </ul>
      {action.tasks.length > 6 ? (
        <p className="mt-1 text-[9.5px] text-faint">+{action.tasks.length - 6} more drafts</p>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Assistant"
        description="A local, deterministic assistant that works from your real workspace data — no API key, no cloud."
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirmClear(true)}>
              <Eraser className="h-4 w-4" />
              Clear chat
            </Button>
            <Button variant="primary" onClick={() => send("Plan my day")} disabled={thinking}>
              <Sparkles className="h-4 w-4" />
              Plan my day
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="flex h-[calc(100dvh-210px)] min-h-[520px] flex-col overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-line/[0.07] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-fg">CampusOS Assistant</p>
                <p className="text-[9.5px] text-faint">Local logic · your data stays on this device</p>
              </div>
            </div>
            <Badge variant="outline">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Ready
            </Badge>
          </div>

          <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-accent/12 px-3.5 py-2.5">
                    <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-fg">
                      {message.content}
                    </p>
                    <p className="mt-1 text-right font-mono text-[8.5px] text-faint">
                      {timeAgo(message.createdAt)}
                    </p>
                  </div>
                </div>
              ) : (
                <div key={message.id} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-accent/20 bg-accent/[0.07] text-accent">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 max-w-[92%] flex-1">
                    <div className="rounded-2xl rounded-tl-md border border-line/[0.07] bg-white/[0.02] px-3.5 py-2.5">
                      <div
                        className="md-content text-[12.5px]"
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }}
                      />
                      {message.action ? renderAction(message, message.action) : null}
                    </div>
                    <p className="mt-1 pl-1 font-mono text-[8.5px] text-faint">
                      {timeAgo(message.createdAt)}
                    </p>
                  </div>
                </div>
              ),
            )}

            {thinking ? (
              <div className="flex gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-accent/20 bg-accent/[0.07] text-accent">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                </span>
                <div className="rounded-2xl rounded-tl-md border border-line/[0.07] bg-white/[0.02] px-3.5 py-2.5">
                  <p className="text-[11px] text-faint">Reading your workspace…</p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="border-t border-line/[0.07] px-3 py-3">
            {messages.length <= 1 ? (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {ASSISTANT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="rounded-full border border-line/[0.1] bg-white/[0.02] px-2.5 py-1 text-[10.5px] text-muted transition-colors hover:border-accent/30 hover:text-accent"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    send();
                  }
                }}
                rows={1}
                placeholder="Ask about your day, deadlines, projects, or exams…"
                className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-line/10 bg-surface-2/70 px-3 py-2.5 text-[12.5px] leading-relaxed text-fg placeholder:text-faint focus:border-accent/45 focus:outline-none focus:ring-2 focus:ring-accent/15"
                aria-label="Message the assistant"
                disabled={thinking}
              />
              <Button
                variant="primary"
                size="icon"
                onClick={() => send()}
                disabled={!input.trim() || thinking}
                aria-label="Send message"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            </div>
            <p className="mt-1.5 px-0.5 text-[9px] text-faint">
              Enter to send · Shift+Enter for a new line · responses are generated locally, not by a
              cloud model.
            </p>
          </div>
        </Card>

        <aside className="space-y-4">
          <Card className="p-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">
              What I can see
            </p>
            <div className="mt-3 space-y-2.5">
              <Link
                href="/tasks"
                className="flex items-center gap-2 rounded-lg px-1 py-1 text-[11.5px] text-muted hover:bg-white/[0.03] hover:text-fg"
              >
                <ListTodo className="h-3.5 w-3.5 text-faint" />
                <span className="flex-1">{activeTasks.length} active tasks</span>
                {overdue.length > 0 ? (
                  <Badge variant="danger">{overdue.length} overdue</Badge>
                ) : (
                  <Badge variant="outline">on track</Badge>
                )}
              </Link>
              <div className="flex items-center gap-2 px-1 py-1 text-[11.5px] text-muted">
                <CalendarClock className="h-3.5 w-3.5 text-faint" />
                <span className="flex-1">{dueThisWeek.length} due this week</span>
              </div>
              <Link
                href="/calendar"
                className="flex items-center gap-2 rounded-lg px-1 py-1 text-[11.5px] text-muted hover:bg-white/[0.03] hover:text-fg"
              >
                <CircleAlert className="h-3.5 w-3.5 text-faint" />
                <span className="flex-1">
                  {nextExam ? `${nextExam.title}` : "No upcoming exams"}
                </span>
                {nextExam ? (
                  <span className="font-mono text-[9.5px] text-faint">
                    {daysBetween(today, nextExam.date)}d
                  </span>
                ) : null}
              </Link>
              <Link
                href="/projects"
                className="flex items-center gap-2 rounded-lg px-1 py-1 text-[11.5px] text-muted hover:bg-white/[0.03] hover:text-fg"
              >
                <FolderKanban className="h-3.5 w-3.5 text-faint" />
                <span className="flex-1">
                  {data.projects.filter((project) => project.status === "active").length} active
                  projects
                </span>
              </Link>
            </div>
            <p className="mt-3 border-t border-line/[0.06] pt-2.5 text-[10px] leading-relaxed text-faint">
              I only read the workspace already loaded in this browser. Nothing is uploaded.
            </p>
          </Card>

          <Card className="p-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">
              Try asking
            </p>
            <div className="mt-2 space-y-1">
              {ASSISTANT_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  disabled={thinking}
                  className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-[11px] text-muted transition-colors hover:bg-white/[0.03] hover:text-fg disabled:opacity-50"
                >
                  <ArrowUp className="h-2.5 w-2.5 shrink-0 rotate-45 text-faint" />
                  {suggestion}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-start gap-2">
              <Square className="mt-0.5 h-3 w-3 shrink-0 text-faint" />
              <p className="text-[10px] leading-relaxed text-faint">
                This is a deterministic mock, not a language model. It is designed so a real
                server-side provider can replace it later without exposing keys in the browser.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMessages([{ ...WELCOME, createdAt: new Date().toISOString() }]);
                toast.success("Conversation reset");
              }}
              className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] text-muted hover:text-fg"
            >
              <RotateCcw className="h-3 w-3" />
              Start over
            </button>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={clearChat}
        title="Clear this conversation?"
        description="All messages in this chat will be removed. Your tasks, notes, and workspace data are not affected."
        confirmLabel="Clear chat"
      />
    </div>
  );
}
