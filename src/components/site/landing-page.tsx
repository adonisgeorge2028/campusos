"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Cloud,
  Crown,
  Download,
  FolderKanban,
  GraduationCap,
  HardDrive,
  Library,
  ListTodo,
  Monitor,
  NotebookPen,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Workflow,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { LogoMark } from "@/components/layout/logo-mark";
import { InstallAppCard } from "@/components/pwa/install-app";
import { PublicFooter } from "@/components/site/public-chrome";
import { Badge } from "@/components/ui/badge";
import { captureReferral, trackEvent, trackLandingView } from "@/lib/analytics";
import { formatPrice, formatRuleLimit } from "@/lib/app-config";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#install", label: "Install" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
  { href: "/ambassadors", label: "Ambassadors" },
];

const FEATURES: Array<{
  icon: LucideIcon;
  title: string;
  body: string;
}> = [
  {
    icon: ListTodo,
    title: "Tasks & deadlines",
    body: "Priorities, subtasks, estimates, and quick add. List, board, or calendar views for the same work.",
  },
  {
    icon: CalendarDays,
    title: "Calendar",
    body: "Classes, exams, study blocks, and task deadlines on one timeline so clashes are obvious.",
  },
  {
    icon: BookOpen,
    title: "Subjects",
    body: "Modules, syllabus, faculty, semester, and progress per course — all linked to real work.",
  },
  {
    icon: FolderKanban,
    title: "Projects",
    body: "Milestones, deadlines, and a board grouped by task status. Finish the last task and close the project.",
  },
  {
    icon: NotebookPen,
    title: "Notes",
    body: "A split Markdown editor with autosave, pinning, and filters — connected to subjects and projects.",
  },
  {
    icon: Library,
    title: "Resources",
    body: "Typed links or one attached file up to 10 MB, with previews and private links in cloud mode.",
  },
  {
    icon: Bell,
    title: "Device notifications",
    body: "Allow notifications, send a test, and get background push on supported devices. Tap to open the right view.",
  },
  {
    icon: Workflow,
    title: "Automations",
    body: "Readable rules: when a task is overdue or an exam is near, notify you or complete a project.",
  },
  {
    icon: Sparkles,
    title: "Local assistant",
    body: "Deterministic plans and drafts built from your own records — no external AI key required.",
  },
  {
    icon: Download,
    title: "Install & offline",
    body: "Add to Dock or Home Screen from the browser. The offline shell opens even when the network drops.",
  },
  {
    icon: ShieldCheck,
    title: "Yours to move",
    body: "Export a JSON backup, import it anywhere, or keep everything in this browser in local mode.",
  },
];

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Is CampusOS free?",
    a: "Yes. The core workspace, device notifications, installable app, and local demo are free. Pro features — extra automation rules and deeper filters — are currently a demo entitlement, so no card is charged.",
  },
  {
    q: "Do I need an account to try it?",
    a: "No. Tap “Try the live demo” and the workspace opens in this browser with sample data. A free account is only needed when you want your workspace synced across devices.",
  },
  {
    q: "Does it work offline?",
    a: "Yes. CampusOS is an installable PWA. After the first load the app shell opens offline, and local-mode data stays on your device. Cloud changes sync when the connection returns.",
  },
  {
    q: "Where is my data stored?",
    a: "In local mode nothing leaves this browser; it lives in localStorage and can be exported at any time. In cloud mode your workspace is stored in Supabase and protected by row-level security scoped to your account. Anonymous product analytics never include your email, name, or workspace content.",
  },
  {
    q: "Does it work on iPhone, iPad, and Android?",
    a: "Yes. On iPhone and iPad open the site in Safari and choose Share → Add to Home Screen. On Android use Chrome’s Install app action. Background push notifications on iPhone and iPad require the installed Home Screen app.",
  },
  {
    q: "Is there a desktop app for Mac?",
    a: "You can install CampusOS from Chrome, Edge, or Safari 17+ (File → Add to Dock) so it opens in its own window. It then launches from your Dock like any other app.",
  },
  {
    q: "Can I move my workspace later?",
    a: "Yes. Export a JSON backup from the workspace menu and import it into another browser or account. Local and cloud workspaces stay separate unless you import.",
  },
];

export function LandingPage() {
  const router = useRouter();
  const auth = useAuth();
  const { config } = useAppConfig();
  const [referral, setReferral] = useState<string | null>(null);
  const signedIn = auth.ready && auth.mode === "cloud" && Boolean(auth.user);

  useEffect(() => {
    setReferral(captureReferral());
    trackLandingView();
  }, []);

  const startDemo = (source: string) => {
    trackEvent("demo_started", { source });
    auth.useLocalMode();
    router.push("/app");
  };

  const startSignup = (source: string) => {
    trackEvent("signup_started", { source });
    router.push("/login?mode=signup&next=/app");
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-canvas">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-[-280px] h-[680px] w-[1040px] -translate-x-1/2 rounded-full bg-accent/[0.11] blur-[150px]" />
        <div className="absolute right-[-160px] top-[140px] h-[420px] w-[420px] rounded-full bg-info/[0.06] blur-[120px]" />
      </div>

      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-line/[0.06] bg-canvas/75 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <LogoMark />
            <span className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-semibold tracking-[-0.03em] text-fg">CampusOS</span>
              <span className="hidden rounded border border-line/10 px-1 py-px font-mono text-[9px] text-faint sm:inline">
                v{config.version}
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-5 text-[12px] text-muted lg:flex">
            {NAV_LINKS.map((link) =>
              link.href.startsWith("#") ? (
                <a key={link.href} href={link.href} className="transition-colors hover:text-fg">
                  {link.label}
                </a>
              ) : (
                <Link key={link.href} href={link.href} className="transition-colors hover:text-fg">
                  {link.label}
                </Link>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2">
            {signedIn ? null : (
              <Link
                href="/login"
                className="hidden rounded-lg px-2.5 py-1.5 text-[11.5px] text-muted transition-colors hover:text-fg sm:inline-flex"
              >
                Sign in
              </Link>
            )}
            <Link
              href="/app"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-accent/25 bg-accent/10 px-3 text-[11px] font-medium text-accent transition-colors hover:bg-accent/15"
            >
              {signedIn ? "Open workspace" : "Open app"}
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-10 pt-12 sm:px-8 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
            <div>
              {referral ? (
                <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-success/20 bg-success/[0.07] px-2.5 py-1 text-[10px] font-medium text-success">
                  <Sparkles className="h-3 w-3" />
                  Invited by a campus ambassador
                </span>
              ) : null}
              <Badge variant="accent">
                <Sparkles className="h-3 w-3" />
                Built for college, not another blank canvas
              </Badge>
              <h1 className="mt-4 max-w-2xl text-[38px] font-semibold leading-[1.03] tracking-[-0.05em] text-fg sm:text-[56px]">
                Your whole semester,
                <span className="block text-muted">in one calm tab.</span>
              </h1>
              <p className="mt-5 max-w-xl text-[14px] leading-relaxed text-muted sm:text-[15.5px]">
                CampusOS brings deadlines, classes, notes, files, and weekly focus into
                one place — then installs on your Mac, phone, or tablet so it is always
                one tap away.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startDemo("landing_hero")}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-accent/30 bg-accent px-5 text-[12.5px] font-semibold text-[#0a0a0c] shadow-[0_14px_40px_-16px_rgb(var(--accent)/0.75)] transition-all hover:brightness-110"
                >
                  <Play className="h-3.5 w-3.5" />
                  Try the live demo
                </button>
                {signedIn ? (
                  <Link
                    href="/app"
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line/[0.12] bg-white/[0.03] px-5 text-[12.5px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
                  >
                    Open your workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => startSignup("landing_hero")}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line/[0.12] bg-white/[0.03] px-5 text-[12.5px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
                  >
                    Create free account
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <p className="mt-3 text-[10.5px] text-faint">
                No credit card. The demo stays in this browser.{" "}
                {signedIn ? "" : "Cloud sync is optional."}
              </p>

              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-muted">
                {[
                  "Works on Mac, Android & tablets",
                  "Installs without an app store",
                  "Offline-ready",
                  "Local-first privacy",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check className="h-3 w-3 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Product preview */}
            <div className="relative">
              <div className="rounded-[22px] border border-line/[0.1] bg-surface/80 p-2 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                <div className="overflow-hidden rounded-[16px] border border-line/[0.08] bg-canvas">
                  {/* Window chrome */}
                  <div className="flex items-center gap-1.5 border-b border-line/[0.06] px-3 py-2.5">
                    <span className="h-2 w-2 rounded-full bg-[#ff5f57]/80" />
                    <span className="h-2 w-2 rounded-full bg-[#febc2e]/80" />
                    <span className="h-2 w-2 rounded-full bg-[#28c840]/80" />
                    <span className="ml-3 font-mono text-[8.5px] text-faint">
                      campusos — Overview
                    </span>
                  </div>
                  <div className="grid grid-cols-[92px_minmax(0,1fr)]">
                    {/* Faux sidebar */}
                    <div className="hidden border-r border-line/[0.06] p-2.5 sm:block">
                      <div className="mb-3 flex items-center gap-1.5">
                        <span className="h-4 w-4 rounded-[5px] bg-accent" />
                        <span className="text-[9px] font-semibold text-fg">CampusOS</span>
                      </div>
                      {[
                        ["Overview", true],
                        ["My Tasks", false],
                        ["Calendar", false],
                        ["Subjects", false],
                        ["Projects", false],
                        ["Notes", false],
                      ].map(([label, active]) => (
                        <div
                          key={label as string}
                          className={
                            active
                              ? "mb-0.5 flex items-center gap-1.5 rounded-md bg-accent/10 px-1.5 py-1 text-[8px] font-medium text-accent"
                              : "mb-0.5 flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[8px] text-faint"
                          }
                        >
                          <span
                            className={
                              active
                                ? "h-1.5 w-1.5 rounded-full bg-accent"
                                : "h-1.5 w-1.5 rounded-full bg-line/20"
                            }
                          />
                          {label as string}
                        </div>
                      ))}
                    </div>

                    {/* Faux overview */}
                    <div className="space-y-2.5 p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10.5px] font-semibold text-fg">Good afternoon, Alex</p>
                          <p className="text-[8px] text-faint">Tuesday · 3 tasks due today</p>
                        </div>
                        <span className="rounded-md border border-accent/20 bg-accent/10 px-1.5 py-0.5 text-[7.5px] font-medium text-accent">
                          Week 6
                        </span>
                      </div>

                      <div className="rounded-xl border border-line/[0.07] bg-white/[0.02] p-2.5">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[8.5px] font-semibold text-fg">Today</span>
                          <span className="text-[7.5px] text-faint">2 of 5 done</span>
                        </div>
                        {[
                          ["Finish lab report", "High", "17:00"],
                          ["Read chapter 6", "Medium", "19:30"],
                          ["Project stand-up", "Low", "20:30"],
                        ].map(([title, priority, time]) => (
                          <div
                            key={title}
                            className="mb-1 flex items-center gap-2 rounded-lg border border-line/[0.05] bg-white/[0.015] px-2 py-1.5"
                          >
                            <span className="h-3 w-3 shrink-0 rounded-full border border-line/25" />
                            <span className="min-w-0 flex-1 truncate text-[8.5px] text-fg">
                              {title}
                            </span>
                            <span className="text-[7px] text-faint">{priority}</span>
                            <span className="font-mono text-[7px] text-faint">{time}</span>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl border border-line/[0.07] bg-white/[0.02] p-2.5">
                          <div className="flex items-center gap-1 text-[8px] font-medium text-fg">
                            <GraduationCap className="h-2.5 w-2.5 text-accent" />
                            Next up
                          </div>
                          <p className="mt-1.5 text-[8.5px] font-medium text-fg">Calculus midterm</p>
                          <p className="text-[7.5px] text-faint">Friday · 09:00</p>
                          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                            <div className="h-full w-[70%] rounded-full bg-accent" />
                          </div>
                        </div>
                        <div className="rounded-xl border border-line/[0.07] bg-white/[0.02] p-2.5">
                          <div className="flex items-center gap-1 text-[8px] font-medium text-fg">
                            <Zap className="h-2.5 w-2.5 text-accent" />
                            This week
                          </div>
                          <div className="mt-2 flex h-10 items-end gap-1">
                            {[35, 55, 42, 78, 64, 28, 18].map((height, index) => (
                              <div
                                key={index}
                                className={
                                  index === 3
                                    ? "flex-1 rounded-sm bg-accent"
                                    : "flex-1 rounded-sm bg-line/15"
                                }
                                style={{ height: `${height}%` }}
                              />
                            ))}
                          </div>
                          <p className="mt-1 text-[7px] text-faint">6h 20m focus</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Problem */}
        <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
          <div className="grid gap-3 md:grid-cols-3">
            {[
              {
                title: "Deadlines live in five places",
                body: "Syllabi, group chats, email, and a notes app. CampusOS puts tasks, exams, and classes on one timeline.",
              },
              {
                title: "Notes aren't connected to classes",
                body: "Link notes and resources to a subject or project, then see them next to the work they belong to.",
              },
              {
                title: "Generic tools weren't built for terms",
                body: "Subjects, milestones, exam countdowns, and weekly focus are first-class objects — not custom templates.",
              },
            ].map((item, index) => (
              <div
                key={item.title}
                className="rounded-2xl border border-line/[0.07] bg-white/[0.015] p-5"
              >
                <span className="font-mono text-[9px] text-accent">0{index + 1}</span>
                <h2 className="mt-2 text-[13.5px] font-semibold tracking-[-0.02em] text-fg">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
                What is inside
              </p>
              <h2 className="mt-1.5 max-w-xl text-[27px] font-semibold tracking-[-0.04em] text-fg sm:text-[34px]">
                Everything for the term. Nothing you don&apos;t need.
              </h2>
            </div>
            <p className="max-w-sm text-[11.5px] leading-relaxed text-faint">
              An entry made once can be linked, filtered, and acted on everywhere it
              matters. No copy-paste between apps.
            </p>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-line/[0.07] bg-white/[0.015] p-4 transition-colors hover:border-accent/20 hover:bg-accent/[0.03]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line/[0.08] bg-white/[0.02] text-faint transition-colors group-hover:text-accent">
                  <feature.icon className="h-3.5 w-3.5" />
                </span>
                <h3 className="mt-3 text-[12.5px] font-semibold text-fg">{feature.title}</h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            How it fits together
          </p>
          <h2 className="mt-1.5 text-[27px] font-semibold tracking-[-0.04em] text-fg sm:text-[32px]">
            Three minutes to a calmer week.
          </h2>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {[
              [
                "Add your semester",
                "Create subjects, drop in your first deadlines, and attach notes or files to the right class.",
              ],
              [
                "Install it everywhere",
                "Add CampusOS to your Dock, home screen, or tablet from the browser — no app store account.",
              ],
              [
                "Start on Today",
                "The focus-first Overview shows what is due, what is next, and what is coming this week.",
              ],
            ].map(([title, body], index) => (
              <div
                key={title}
                className="relative rounded-2xl border border-line/[0.07] bg-white/[0.015] p-5"
              >
                <span className="font-mono text-[10px] text-accent">0{index + 1}</span>
                <h3 className="mt-2 text-[13px] font-semibold text-fg">{title}</h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy */}
        <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-line/[0.07] bg-white/[0.015] p-6">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-accent" />
                <h2 className="text-[14px] font-semibold text-fg">Local-first demo</h2>
                <Badge variant="outline">No account</Badge>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Without signing in, everything is stored in this browser. It works
                offline after the first load, and nothing leaves the device.
              </p>
              <ul className="mt-4 space-y-2">
                {["No sign-up required", "Works offline", "Export and import a JSON backup"].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-2 text-[11px] text-muted">
                      <Check className="h-3 w-3 shrink-0 text-success" />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>
            <div className="rounded-2xl border border-line/[0.07] bg-white/[0.015] p-6">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-accent" />
                <h2 className="text-[14px] font-semibold text-fg">Optional cloud sync</h2>
                <Badge variant="outline">Supabase</Badge>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Sign in with email and password to keep one workspace across every
                device. Rows are protected by row-level security scoped to your account.
              </p>
              <ul className="mt-4 space-y-2">
                {[
                  "Secure session restore and sign-out",
                  "Background push on supported devices",
                  "No ad trackers; anonymous analytics only",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-[11px] text-muted">
                    <Check className="h-3 w-3 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Install */}
        <section id="install" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
                Install
              </p>
              <h2 className="mt-1.5 text-[27px] font-semibold tracking-[-0.04em] text-fg sm:text-[32px]">
                Install it like an app. No app store.
              </h2>
              <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">
                CampusOS runs in any modern browser and installs in a few taps on
                macOS, Windows, Linux, Android, iPhone, iPad, and tablets.
              </p>
            </div>
            <div className="flex items-center gap-3 text-faint">
              <Monitor className="h-4 w-4" />
              <Smartphone className="h-4 w-4" />
              <Tablet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-6">
            <InstallAppCard />
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
                Pricing
              </p>
              <h2 className="mt-1.5 text-[27px] font-semibold tracking-[-0.04em] text-fg sm:text-[32px]">
                Start free. Upgrade only if you need more automation.
              </h2>
            </div>
          </div>

          <div className="mt-7 grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border border-line/[0.08] bg-white/[0.015] p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-fg">Free</h3>
                <Badge variant="outline">No card</Badge>
              </div>
              <p className="mt-3 text-[32px] font-semibold tracking-[-0.05em] text-fg">
                $0
                <span className="ml-1 text-[11px] font-normal text-faint">forever</span>
              </p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                The full core workspace, installable app, and device
                notifications.
              </p>
              <ul className="mt-4 space-y-2">
                {[
                  "Tasks, calendar, subjects, projects, notes, resources",
                  "Device notifications and background push",
                  "Local demo mode or one synced cloud workspace",
                  "Install on every device you own",
                  formatRuleLimit(config.freeAutomationLimit) + " automation rules",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[11px] text-muted">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => startDemo("landing_pricing_free")}
                className="mt-5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-line/[0.12] bg-white/[0.03] px-4 text-[11.5px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
              >
                Try the live demo
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="rounded-2xl border border-accent/25 bg-accent/[0.05] p-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-fg">
                  <Crown className="h-4 w-4 text-accent" />
                  Pro
                </h3>
                <Badge variant="accent">Demo entitlement</Badge>
              </div>
              <p className="mt-3 text-[32px] font-semibold tracking-[-0.05em] text-fg">
                {formatPrice(config.proMonthly, config.currency)}
                <span className="ml-1 text-[11px] font-normal text-faint">/ month</span>
              </p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Complete automation access for heavier workflows. Pro is currently a
                demo flag in this build — no payment is processed.
              </p>
              <ul className="mt-4 space-y-2">
                {[
                  formatRuleLimit(config.proAutomationLimit) + " automation rules",
                  "All automation triggers, priority filters, and actions",
                  "Full automation run history",
                  "Everything in Free",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[11px] text-muted">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href="/intro#pro"
                className="mt-5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-accent/25 bg-accent/10 px-4 text-[11.5px] font-medium text-accent transition-colors hover:bg-accent/15"
              >
                Compare Free and Pro
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Ambassadors */}
        <section className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-4 rounded-2xl border border-line/[0.08] bg-white/[0.015] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div>
              <Badge variant="accent">
                <Sparkles className="h-3 w-3" />
                Campus ambassador pilot
              </Badge>
              <h2 className="mt-3 text-[20px] font-semibold tracking-[-0.035em] text-fg">
                On campus? Help your friends survive the semester.
              </h2>
              <p className="mt-1.5 max-w-xl text-[11.5px] leading-relaxed text-muted">
                Get a personal referral link, share CampusOS with your classes and group
                chats, and earn free Pro while helping shape the product.
              </p>
            </div>
            <Link
              href="/ambassadors"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-accent/25 bg-accent/10 px-4 text-[12px] font-medium text-accent transition-colors hover:bg-accent/15"
            >
              See the program
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">FAQ</p>
          <h2 className="mt-1.5 text-[27px] font-semibold tracking-[-0.04em] text-fg sm:text-[32px]">
            Questions students usually ask.
          </h2>
          <div className="mt-6 grid gap-2">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-line/[0.07] bg-white/[0.015] px-4 py-3 open:border-accent/20 open:bg-accent/[0.025]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[12px] font-medium text-fg marker:hidden">
                  {item.q}
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-2 max-w-3xl text-[11px] leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-16 pt-6 sm:px-8">
          <div className="relative overflow-hidden rounded-[28px] border border-accent/20 bg-accent/[0.055] p-7 sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="max-w-lg text-[26px] font-semibold leading-tight tracking-[-0.04em] text-fg sm:text-[32px]">
                  Your next semester can feel lighter.
                </h2>
                <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-muted">
                  Try the demo in your browser, or create a free account to sync across
                  your Mac, phone, and tablet.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => startDemo("landing_final")}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-accent/30 bg-accent px-5 text-[12.5px] font-semibold text-[#0a0a0c] shadow-[0_14px_40px_-16px_rgb(var(--accent)/0.75)] transition-all hover:brightness-110"
                >
                  <Play className="h-3.5 w-3.5" />
                  Try the live demo
                </button>
                {signedIn ? (
                  <Link
                    href="/app"
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line/[0.12] bg-white/[0.03] px-5 text-[12.5px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
                  >
                    Open workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => startSignup("landing_final")}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line/[0.12] bg-white/[0.03] px-5 text-[12.5px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
                  >
                    Create free account
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
