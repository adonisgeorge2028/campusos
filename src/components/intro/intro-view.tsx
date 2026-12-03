"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Cloud,
  Crown,
  FolderCheck,
  FolderKanban,
  Gauge,
  GraduationCap,
  HardDrive,
  History,
  LayoutDashboard,
  LayoutGrid,
  Library,
  ListFilter,
  ListTodo,
  LockKeyhole,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { PublicFooter, PublicNav } from "@/components/site/public-chrome";
import {
  FEATURE_DEFINITIONS,
  formatPrice,
  formatRuleLimit,
  type FeatureKey,
} from "@/lib/app-config";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { InstallAppCard } from "@/components/pwa/install-app";

const MODULES: Array<{
  icon: LucideIcon;
  title: string;
  body: string;
}> = [
  { icon: LayoutDashboard, title: "Overview", body: "Today's work, deadlines, exams, and progress in one glance." },
  { icon: ListTodo, title: "Tasks", body: "Subtasks, priority, estimates, and list, board, or calendar views." },
  { icon: CalendarDays, title: "Calendar", body: "Classes, exams, study blocks, and deadlines overlaid from tasks." },
  { icon: BookOpen, title: "Subjects", body: "Modules, syllabus, faculty, semester, colour, and progress." },
  { icon: FolderKanban, title: "Projects", body: "Milestones, dates, notes, and a board grouped by task status." },
  { icon: NotebookPen, title: "Notes", body: "Split Markdown editor with autosave, pinning, and filters." },
  { icon: Library, title: "Resources", body: "Typed links or one attached file, up to 10 MB, with in-app previews." },
  { icon: LayoutGrid, title: "Widgets", body: "Four glass panels for today, focus, the week, and alerts, with device notifications." },
  { icon: Workflow, title: "Automations", body: "Readable trigger, condition, action rules with a run history." },
  { icon: Sparkles, title: "Assistant", body: "Deterministic plans and drafts built from your own records." },
];

const FEATURE_ICONS: Record<FeatureKey, LucideIcon> = {
  automations: Workflow,
  exam_radar: GraduationCap,
  project_completion: FolderCheck,
  priority_filter: Gauge,
  subject_filter: ListFilter,
  full_history: History,
  assistant: Sparkles,
  notes: NotebookPen,
  resources: Library,
};

export function IntroView() {
  const { config } = useAppConfig();

  const proOnly = FEATURE_DEFINITIONS.filter(
    (feature) => config.features[feature.key].pro && !config.features[feature.key].free,
  );
  const proRules = config.proAutomationLimit;
  const proHistory = config.proRunHistoryLimit;

  return (
    <div className="relative min-h-dvh bg-canvas">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute left-1/2 top-[-220px] h-[560px] w-[820px] -translate-x-1/2 rounded-full bg-accent/[0.09] blur-[150px]" />
      </div>

      <PublicNav active="intro" />

      <main className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
        {/* Hero */}
        <section className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
          <div>
            <Badge variant="accent">
              <Sparkles className="h-3 w-3" />
              A personal college operating system
            </Badge>
            <h1 className="mt-4 max-w-2xl text-[34px] font-semibold leading-[1.05] tracking-[-0.045em] text-fg sm:text-[50px]">
              Everything for the term.
              <span className="block text-muted">One quiet workspace.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[13.5px] leading-relaxed text-muted sm:text-[15px]">
              CampusOS connects tasks, calendar, subjects, projects, notes, and
              resources — then adds transparent automations and a local assistant that
              works from the records you actually entered.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href="/"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-accent/30 bg-accent px-4 text-[12px] font-semibold text-[#0a0a0c] shadow-[0_10px_30px_-14px_rgb(var(--accent)/0.7)] transition-all hover:brightness-110"
              >
                Open the workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/intro#pro"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line/[0.12] bg-white/[0.03] px-4 text-[12px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
              >
                <Crown className="h-3.5 w-3.5 text-accent" />
                See Pro features
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] text-faint">
              <span className="inline-flex items-center gap-1.5">
                <HardDrive className="h-3 w-3" /> Local-first
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Cloud className="h-3 w-3" /> Optional Supabase sync
              </span>
              <span className="inline-flex items-center gap-1.5">
                <LockKeyhole className="h-3 w-3" /> No browser API keys
              </span>
            </div>
          </div>

          {/* Static preview — labelled, not a live data view. */}
          <div className="relative">
            <div className="absolute -inset-3 rounded-[26px] bg-accent/[0.06] blur-2xl" aria-hidden="true" />
            <Card className="relative overflow-hidden p-0">
              <div className="flex items-center justify-between border-b border-line/[0.07] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-danger/70" />
                  <span className="h-2 w-2 rounded-full bg-warning/70" />
                  <span className="h-2 w-2 rounded-full bg-success/70" />
                </div>
                <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-faint">
                  Preview
                </span>
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-semibold text-fg">Today</p>
                  <span className="rounded border border-accent/20 bg-accent/10 px-1.5 py-0.5 text-[8.5px] text-accent">
                    3 due
                  </span>
                </div>
                {[
                  ["Finish CS lab report", "High", "14:00"],
                  ["Read chapter 6 notes", "Medium", "17:30"],
                  ["Project stand-up", "Low", "19:00"],
                ].map(([title, priority, time]) => (
                  <div
                    key={title}
                    className="flex items-center gap-2.5 rounded-lg border border-line/[0.06] bg-white/[0.015] px-2.5 py-2"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-line/25" />
                    <span className="min-w-0 flex-1 truncate text-[10.5px] text-fg">{title}</span>
                    <span className="shrink-0 text-[8.5px] text-faint">{priority}</span>
                    <span className="shrink-0 font-mono text-[8.5px] text-faint">{time}</span>
                  </div>
                ))}
                <div className="rounded-lg border border-accent/20 bg-accent/[0.05] px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <Zap className="h-3 w-3 text-accent" />
                    <span className="text-[9.5px] font-medium text-accent">Automation</span>
                  </div>
                  <p className="mt-1 text-[9px] leading-relaxed text-muted">
                    High-priority task overdue → create a notification.
                  </p>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[8.5px] text-faint">Focus this week</span>
                  <span className="text-[8.5px] text-muted">6h 20m</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                  <div className="h-full w-[62%] rounded-full bg-accent" />
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Modules */}
        <section id="features" className="scroll-mt-20 border-t border-line/[0.06] pt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
                What is inside
              </p>
              <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.035em] text-fg">
                Ten modules, one connected record
              </h2>
            </div>
            <p className="max-w-md text-[11px] leading-relaxed text-faint">
              An entry made once can be linked, filtered, and acted on everywhere it
              matters. No copy-paste between apps.
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((module) => (
              <div
                key={module.title}
                className="group rounded-xl border border-line/[0.07] bg-white/[0.015] p-4 transition-colors hover:border-accent/20 hover:bg-accent/[0.03]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-line/[0.08] bg-white/[0.02] text-faint transition-colors group-hover:text-accent">
                  <module.icon className="h-3.5 w-3.5" />
                </span>
                <h3 className="mt-2.5 text-[12.5px] font-semibold text-fg">{module.title}</h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{module.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mt-14 border-t border-line/[0.06] pt-12">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            How it fits together
          </p>
          <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.035em] text-fg">
            Capture, connect, observe, act
          </h2>
          <div className="mt-6 grid gap-3 md:grid-cols-4">
            {[
              ["Capture", "Add a task, note, resource, or event in a few seconds."],
              ["Connect", "Link it to a subject, project, date, and priority."],
              ["Observe", "See it on the dashboard, calendar, and run history."],
              ["Act", "Let a rule notify you, or complete a project when the last task closes."],
            ].map(([title, body], index) => (
              <div
                key={title}
                className="relative rounded-xl border border-line/[0.07] bg-white/[0.015] p-4"
              >
                <span className="font-mono text-[9px] text-accent">0{index + 1}</span>
                <h3 className="mt-2 text-[12px] font-semibold text-fg">{title}</h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-faint">
            Automations are foreground-only: they run when the app opens, after relevant
            changes, and on manual runs. There is no background worker.
          </p>
        </section>

        {/* Pro features */}
        <section id="pro" className="mt-14 scroll-mt-20 border-t border-line/[0.06] pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="accent">
                <Crown className="h-3 w-3" />
                Pro features
              </Badge>
              <h2 className="mt-3 text-[24px] font-semibold tracking-[-0.035em] text-fg">
                Complete automation access
              </h2>
              <p className="mt-1.5 max-w-xl text-[11.5px] leading-relaxed text-muted">
                Free covers the core workspace and a taste of automation. Pro removes the
                rule limit and unlocks the deeper triggers, filters, and actions.
              </p>
            </div>
            <div className="rounded-xl border border-accent/20 bg-accent/[0.05] px-4 py-3">
              <p className="text-[22px] font-semibold tracking-[-0.04em] text-fg">
                {formatPrice(config.proMonthly, config.currency)}
                <span className="ml-1 text-[10px] font-normal text-faint">/ month</span>
              </p>
              <p className="text-[9.5px] text-faint">
                or {formatPrice(config.proYearly, config.currency)} / year · demo entitlement
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-accent/20 bg-accent/[0.05] p-4">
              <Gauge className="h-4 w-4 text-accent" />
              <h3 className="mt-2 text-[12.5px] font-semibold text-fg">
                {formatRuleLimit(proRules)} automation rules
              </h3>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                Build as many foreground rules as the workflow needs instead of stopping
                at the Free plan&apos;s limit.
              </p>
            </div>
            {proOnly.map((feature) => {
              const Icon = FEATURE_ICONS[feature.key];
              return (
                <div
                  key={feature.key}
                  className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-4"
                >
                  <Icon className="h-4 w-4 text-accent" />
                  <h3 className="mt-2 text-[12.5px] font-semibold text-fg">{feature.label}</h3>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                    {feature.description}
                  </p>
                </div>
              );
            })}
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-4">
              <History className="h-4 w-4 text-accent" />
              <h3 className="mt-2 text-[12.5px] font-semibold text-fg">
                {proHistory === 0 ? "Full run history" : `Latest ${proHistory} runs`}
              </h3>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                Keep the complete audit trail of fired and skipped runs, not just the
                latest few.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              href="/pro"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-accent/25 bg-accent/10 px-3.5 text-[11.5px] font-medium text-accent transition-colors hover:bg-accent/15"
            >
              Compare Free and Pro
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <p className="text-[10px] leading-relaxed text-faint">
              No card is charged. Pro activation is a demo flag; add a checkout provider
              before selling real access.
            </p>
          </div>
        </section>

        {/* Privacy */}
        <section className="mt-14 border-t border-line/[0.06] pt-12">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            Privacy
          </p>
          <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.035em] text-fg">
            Fast, private, installable
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-5">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-accent" />
                <h3 className="text-[12.5px] font-semibold text-fg">Local-first workspace</h3>
                <Badge variant="outline">No keys</Badge>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Without environment values the app stores everything in this browser. It
                still works offline after the first load; nothing leaves the device.
              </p>
              <ul className="mt-3 space-y-1.5">
                {["No sign-up", "No API keys", "Export and import a backup"].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-[10.5px] text-muted">
                    <Check className="h-3 w-3 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-5">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-accent" />
                <h3 className="text-[12.5px] font-semibold text-fg">Optional cloud sync</h3>
                <Badge variant="outline">Supabase</Badge>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Add a Supabase URL and anon key to enable email/password accounts. One
                validated workspace document per user, protected by row level security.
              </p>
              <ul className="mt-3 space-y-1.5">
                {[
                  "Session restore and sign-out",
                  "Rows scoped to auth.uid()",
                  "Read-only fallback on connection loss",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-[10.5px] text-muted">
                    <Check className="h-3 w-3 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Install */}
        <section className="mt-14 border-t border-line/[0.06] pt-12">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            Install
          </p>
          <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.035em] text-fg">
            Take it with you
          </h2>
          <p className="mt-2 max-w-2xl text-[11.5px] leading-relaxed text-muted">
            CampusOS installs from the browser on macOS, Android, iPhone, iPad, and
            Windows. No store account or download bundle is required.
          </p>
          <div className="mt-6">
            <InstallAppCard />
          </div>
        </section>

        {/* CTA */}
        <section className="mt-14 rounded-2xl border border-accent/20 bg-accent/[0.045] p-6 sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.035em] text-fg">
                Ready to open it?
              </h2>
              <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted">
                Create a free account and your workspace opens empty, ready for your
                first task, class, and event.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-[11.5px] font-semibold text-[#0a0a0c] transition-all hover:brightness-110"
              >
                Open the workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/about"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line/[0.12] bg-white/[0.03] px-4 text-[11.5px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
              >
                About &amp; support
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
