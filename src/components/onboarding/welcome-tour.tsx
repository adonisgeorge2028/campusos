"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CalendarDays,
  Check,
  LayoutDashboard,
  LayoutGrid,
  ListTodo,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface TourStep {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
}

const STEPS: TourStep[] = [
  {
    icon: LayoutDashboard,
    eyebrow: "Overview",
    title: "Your day, at a glance",
    body: "The home screen is built around what matters today — not a wall of metrics.",
    points: [
      "See overdue and due-today work first.",
      "Tick tasks off without leaving the page.",
      "Add a task for today from the quick bar.",
    ],
  },
  {
    icon: ListTodo,
    eyebrow: "Plan",
    title: "Tasks, classes, and the term",
    body: "Everything stays connected, so a task can belong to a subject, a project, or both.",
    points: [
      "Tasks support subtasks, priority, and estimates.",
      "The calendar holds classes, exams, and study blocks.",
      "Subjects and projects keep progress in one place.",
    ],
  },
  {
    icon: LayoutGrid,
    eyebrow: "Widgets & alerts",
    title: "Keep CampusOS within reach",
    body: "Four glass widgets mirror your day, focus, week, and notifications on any screen size.",
    points: [
      "Preview them for Mac, tablet, or phone.",
      "Enable browser notifications and web push.",
      "Install the app to your home screen from the browser.",
    ],
  },
  {
    icon: ShieldCheck,
    eyebrow: "Privacy",
    title: "Your work stays yours",
    body: "CampusOS is local-first. Nothing leaves this device unless you choose to sign in.",
    points: [
      "Local mode stores everything in this browser.",
      "Cloud sync is optional and tied to your account.",
      "Export or clear your data any time in Settings.",
    ],
  },
];

export function WelcomeTour({
  name,
  onFinish,
  onSkip,
}: {
  name: string;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;
  const firstName = name.trim().split(/\s+/)[0] || "there";
  const Icon = step.icon;

  return (
    <div className="relative z-10 flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-[120px]" />
      </div>

      <div className="relative w-full max-w-[540px]">
        <div className="mb-5 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/[0.06] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-accent">
            <Sparkles className="h-3 w-3" />
            {index === 0 ? `Welcome, ${firstName}` : `A quick tour · ${index + 1} of ${STEPS.length}`}
          </span>
          <h1 className="mt-3 text-[22px] font-semibold tracking-[-0.03em] text-fg">
            Here’s how CampusOS works
          </h1>
          <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted">
            Four short cards, then your workspace. You can skip any time.
          </p>
        </div>

        <Card className="overflow-hidden">
          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-accent/20 bg-accent/[0.08] text-accent">
                <Icon className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <p className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-faint">
                  {step.eyebrow}
                </p>
                <h2 className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-fg">
                  {step.title}
                </h2>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{step.body}</p>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 rounded-xl border border-line/[0.07] bg-white/[0.015] p-3.5">
              {step.points.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-[11.5px] leading-relaxed text-muted">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent/12 text-accent">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>

            <div className="mt-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5" aria-label={`Step ${index + 1} of ${STEPS.length}`}>
                {STEPS.map((item, stepIndex) => (
                  <button
                    key={item.eyebrow}
                    type="button"
                    onClick={() => setIndex(stepIndex)}
                    aria-label={`Go to ${item.eyebrow}`}
                    aria-current={stepIndex === index ? "step" : undefined}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      stepIndex === index
                        ? "w-5 bg-accent"
                        : "w-1.5 bg-white/15 hover:bg-white/30",
                    )}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {index > 0 ? (
                  <Button variant="ghost" size="sm" onClick={() => setIndex((current) => current - 1)}>
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </Button>
                ) : null}
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (last) onFinish();
                    else setIndex((current) => current + 1);
                  }}
                >
                  {last ? "Ready — open my workspace" : "Next"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line/[0.06] px-5 py-3">
            <span className="inline-flex items-center gap-1.5 text-[10px] text-faint">
              <BellRing className="h-3 w-3" />
              Turn on notifications later in Settings.
            </span>
            <button
              type="button"
              onClick={onSkip}
              className="text-[10.5px] text-faint transition-colors hover:text-fg"
            >
              Skip intro
            </button>
          </div>
        </Card>

        <p className="mt-4 text-center text-[10px] leading-relaxed text-faint">
          Want the full product overview later? Open{" "}
          <span className="inline-flex items-center gap-1 text-muted">
            <CalendarDays className="h-3 w-3" />
            Introduction
          </span>{" "}
          in the sidebar.
        </p>
      </div>
    </div>
  );
}
