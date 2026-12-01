"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bug,
  Database,
  HeartHandshake,
  Info,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { PublicFooter, PublicNav } from "@/components/site/public-chrome";
import { ReportForm } from "@/components/reports/report-form";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const PRINCIPLES = [
  {
    icon: LockKeyhole,
    title: "Local-first by default",
    body: "The workspace saves to this browser unless you connect a cloud account. Nothing is sent to a third party without configuration.",
  },
  {
    icon: ShieldCheck,
    title: "Honest about scope",
    body: "There is no hidden AI model and no payment processor pretending to exist. Demo features are labelled as demos.",
  },
  {
    icon: Sparkles,
    title: "Quiet, not clever",
    body: "Automations are readable rules. The assistant is deterministic. The goal is clarity, not surprise.",
  },
];

export function AboutView() {
  const { config } = useAppConfig();
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();

  return (
    <div className="relative min-h-dvh bg-canvas">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute left-1/2 top-[-160px] h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-accent/[0.08] blur-[130px]" />
      </div>

      <PublicNav active="about" />

      <main className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
        <section className="py-12 sm:py-16">
          <Badge variant="accent">
            <Info className="h-3 w-3" />
            About &amp; support
          </Badge>
          <h1 className="mt-4 max-w-3xl text-[32px] font-semibold leading-[1.08] tracking-[-0.04em] text-fg sm:text-[44px]">
            A calmer way to run a semester.
          </h1>
          <p className="mt-4 max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
            CampusOS is a personal college operating system: one workspace for tasks,
            calendar, subjects, projects, notes, resources, automations, and a local
            assistant. It is built to keep the work visible without turning studying
            into another notification stream.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-[11px] text-faint">
            <span className="rounded-md border border-line/[0.08] bg-white/[0.02] px-2 py-1 font-mono">
              v{config.version}
            </span>
            <span>Next.js 15 · React 19 · TypeScript · Supabase</span>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <Card className="p-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/20 bg-accent/[0.07] text-accent">
              <Database className="h-4 w-4" />
            </span>
            <h2 className="mt-3 text-[13px] font-semibold text-fg">What it is</h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              A connected workspace for coursework. Tasks link to subjects and projects;
              notes and resources attach to the same records; the calendar overlays the
              deadlines you already entered.
            </p>
          </Card>
          <Card className="p-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/20 bg-accent/[0.07] text-accent">
              <Sparkles className="h-4 w-4" />
            </span>
            <h2 className="mt-3 text-[13px] font-semibold text-fg">How it works</h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              One validated data document is shared by every module. It lives in local
              storage by default, or in a Supabase workspace row when cloud accounts are
              configured.
            </p>
          </Card>
          <Card className="p-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-warning/20 bg-warning/[0.06] text-warning">
              <HeartHandshake className="h-4 w-4" />
            </span>
            <h2 className="mt-3 text-[13px] font-semibold text-fg">What it is not</h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              It is not an LMS, a chatbot, or a billing product. Pro is a demo
              entitlement; no card is charged. The assistant does not call a language
              model.
            </p>
          </Card>
        </section>

        <section className="mt-14">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            Principles
          </p>
          <h2 className="mt-1.5 text-[20px] font-semibold tracking-[-0.03em] text-fg">
            Three rules the product tries to keep
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {PRINCIPLES.map((principle) => (
              <div
                key={principle.title}
                className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-4"
              >
                <principle.icon className="h-4 w-4 text-accent" />
                <h3 className="mt-2.5 text-[12px] font-semibold text-fg">
                  {principle.title}
                </h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                  {principle.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="contact" className="mt-14 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
                Contact &amp; report
              </p>
              <h2 className="mt-1.5 text-[20px] font-semibold tracking-[-0.03em] text-fg">
                Get in touch or flag a problem
              </h2>
              <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-muted">
                Both forms save a private message for the maintainer. Include an email if
                you want a reply. Please do not send passwords, API keys, or other secrets.
              </p>
            </div>
            {contactEmail ? (
              <a
                href={`mailto:${contactEmail}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line/[0.1] bg-white/[0.02] px-3 py-2 text-[10.5px] text-muted transition-colors hover:text-fg"
              >
                <Mail className="h-3.5 w-3.5" />
                {contactEmail}
              </a>
            ) : null}
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <ReportForm
                mode="contact"
                title="Contact"
                description="Questions about the app, the plans, or how something works."
              />
            </Card>
            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2">
                <Bug className="h-4 w-4 text-accent" />
                <span className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">
                  Report a problem
                </span>
              </div>
              <ReportForm
                mode="report"
                title="Report an issue"
                description="Broken behaviour, a confusing screen, or a feature that would help."
              />
            </Card>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-line/[0.07] bg-white/[0.015] px-4 py-3">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
            <p className="text-[10px] leading-relaxed text-faint">
              Submissions are stored server-side and are not visible to other users. If
              the deployment has no server storage configured, they are written to the
              local <code className="rounded bg-white/[0.06] px-1 font-mono text-[9px]">.data</code>{" "}
              folder instead. This is a small project, so replies are best-effort.
            </p>
          </div>
        </section>

        <section className="mt-14 rounded-2xl border border-line/[0.08] bg-white/[0.02] p-6 sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.03em] text-fg">
                New here? Start with the tour.
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                The introduction explains the modules, the Pro features, and the privacy
                model in a few minutes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/intro"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line/[0.12] bg-white/[0.03] px-3.5 text-[11.5px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
              >
                Read the introduction
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/pro"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-accent/25 bg-accent/10 px-3.5 text-[11.5px] font-medium text-accent transition-colors hover:bg-accent/15"
              >
                Compare plans
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
