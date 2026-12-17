"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Crown,
  Link2,
  Megaphone,
  MessageCircle,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { PublicFooter, PublicNav } from "@/components/site/public-chrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";
import { trackEvent } from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";

const PERKS = [
  {
    icon: Crown,
    title: "Free Pro during the pilot",
    body: "Unlock the automation rules and filters while you help test the product.",
  },
  {
    icon: Link2,
    title: "A personal referral link",
    body: "Share one link. We count clicks, demo starts, and signups with your code.",
  },
  {
    icon: MessageCircle,
    title: "A direct line to the builder",
    body: "Send feedback, bugs, and feature requests straight to the person building CampusOS.",
  },
  {
    icon: Sparkles,
    title: "Early access & launch kit",
    body: "Get new features first, plus short-video scripts and post templates.",
  },
];

const EXPECTATIONS = [
  {
    icon: Share2,
    title: "Share honestly, not spam",
    body: "Post in 1–2 places a week where you already hang out. Always say you are an ambassador.",
  },
  {
    icon: Users,
    title: "Get 5 real students trying it",
    body: "Show CampusOS to classmates, help them install it, and watch where they get stuck.",
  },
  {
    icon: MessageCircle,
    title: "Send a short weekly note",
    body: "What worked, what confused people, and one thing you would change. Five minutes is enough.",
  },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
}

export function AmbassadorsView() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const contactEmail =
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ||
    "hello@campusos.app";
  const slug = useMemo(() => slugify(name), [name]);
  const referralLink = slug ? `${SITE_URL}/?ref=${slug}` : `${SITE_URL}/?ref=your-name`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      trackEvent("ambassador_link_copied");
      toast.success("Referral link copied", "Share it in a group chat or your bio.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy", "Select the link and copy it manually.");
    }
  };

  const applyHref = `mailto:${contactEmail}?subject=${encodeURIComponent(
    "CampusOS campus ambassador application",
  )}&body=${encodeURIComponent(
    [
      "Hi, I'd like to join the CampusOS campus ambassador pilot.",
      "",
      "Name:",
      "School:",
      "Year and major:",
      "Where I'd share CampusOS:",
      "Preferred referral code:",
      "Why I want to help:",
    ].join("\n"),
  )}`;

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-canvas">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-[-240px] h-[560px] w-[860px] -translate-x-1/2 rounded-full bg-accent/[0.09] blur-[150px]" />
      </div>

      <PublicNav active="ambassadors" />

      <main className="relative z-10 mx-auto w-full max-w-5xl px-5 pb-16 sm:px-8">
        {/* Hero */}
        <section className="py-12 sm:py-16">
          <Badge variant="accent">
            <Sparkles className="h-3 w-3" />
            Campus ambassador pilot · Fall 2026
          </Badge>
          <h1 className="mt-4 max-w-3xl text-[34px] font-semibold leading-[1.05] tracking-[-0.045em] text-fg sm:text-[48px]">
            Help your campus run a
            <span className="block text-muted">calmer semester.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-[15px]">
            We are looking for a small group of students who already organize their
            classes and want to help friends stop juggling five apps. You get a personal
            referral link, free Pro during the pilot, and a direct line to the builder.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <a
              href={applyHref}
              onClick={() => trackEvent("ambassador_applied", { source: "hero" })}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-accent/30 bg-accent px-4 text-[12px] font-semibold text-[#0a0a0c] shadow-[0_10px_30px_-14px_rgb(var(--accent)/0.7)] transition-all hover:brightness-110"
            >
              Apply by email
              <Send className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/about#contact"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line/[0.12] bg-white/[0.03] px-4 text-[12px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
            >
              Or use the contact form
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mt-3 text-[10.5px] text-faint">
            Applications take two minutes. No follower count required — we care more
            about your campus than your reach.
          </p>
        </section>

        {/* Perks */}
        <section className="border-t border-line/[0.06] pt-12">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            What you get
          </p>
          <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.035em] text-fg">
            Small pilot, real benefits.
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {PERKS.map((perk) => (
              <div
                key={perk.title}
                className="rounded-2xl border border-line/[0.07] bg-white/[0.015] p-4"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/20 bg-accent/[0.07] text-accent">
                  <perk.icon className="h-3.5 w-3.5" />
                </span>
                <h3 className="mt-3 text-[12.5px] font-semibold text-fg">{perk.title}</h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{perk.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Referral link generator */}
        <section className="mt-14 rounded-2xl border border-accent/20 bg-accent/[0.04] p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Link2 className="h-4 w-4 text-accent" />
            <h2 className="text-[14px] font-semibold text-fg">See your referral link</h2>
            <Badge variant="outline">Tracks clicks and signups</Badge>
          </div>
          <p className="mt-1.5 max-w-2xl text-[11px] leading-relaxed text-muted">
            We store the <code className="rounded bg-white/[0.06] px-1 font-mono text-[9.5px]">ref</code>{" "}
            code on the visitor&apos;s first visit and attach it to their signup metadata.
            The link itself contains no personal information.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto] sm:items-center">
            <label className="sr-only" htmlFor="ambassador-name">
              Preferred code
            </label>
            <input
              id="ambassador-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name or handle"
              maxLength={40}
              className="h-10 rounded-xl border border-line/[0.1] bg-white/[0.03] px-3 text-[12px] text-fg outline-none placeholder:text-faint focus:border-accent/40"
            />
            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-line/[0.08] bg-canvas/60 px-3 py-2.5">
              <span className="truncate font-mono text-[10.5px] text-muted">{referralLink}</span>
            </div>
            <Button variant="secondary" size="sm" className="h-10" onClick={() => void copyLink()}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          {slug ? (
            <p className="mt-2 text-[10px] text-faint">
              Your code: <span className="font-mono text-muted">{slug}</span>
            </p>
          ) : null}
        </section>

        {/* Expectations */}
        <section className="mt-14 border-t border-line/[0.06] pt-12">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            What we ask
          </p>
          <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.035em] text-fg">
            Light, honest, and useful.
          </h2>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {EXPECTATIONS.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-line/[0.07] bg-white/[0.015] p-4"
              >
                <item.icon className="h-4 w-4 text-accent" />
                <h3 className="mt-2.5 text-[12.5px] font-semibold text-fg">{item.title}</h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-line/[0.07] bg-white/[0.015] p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <p className="text-[10.5px] leading-relaxed text-muted">
              <span className="font-medium text-fg">Ground rules:</span> never spam a
              group chat, never hide that you are an ambassador, and never promise
              features that are not shipped. If a post feels pushy, skip it.
            </p>
          </div>
        </section>

        {/* Pitch */}
        <section className="mt-14 border-t border-line/[0.06] pt-12">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            Your pitch
          </p>
          <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.035em] text-fg">
            You do not need a script.
          </h2>
          <p className="mt-2 max-w-2xl text-[11.5px] leading-relaxed text-muted">
            Lead with your own semester. Here are three openers that sound like a real
            student, not an ad.
          </p>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              "I got tired of chasing deadlines across five apps, so I moved my whole semester into one tab. Try the demo:",
              "Finals week is coming. This is the calmest way I have found to track classes, tasks, and notes in one place:",
              "POV: your entire semester lives in one tab. Free, installs on your laptop and phone:",
            ].map((line, index) => (
              <div
                key={index}
                className="rounded-2xl border border-line/[0.07] bg-white/[0.015] p-4"
              >
                <Megaphone className="h-3.5 w-3.5 text-accent" />
                <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
                  &ldquo;{line}&rdquo;
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-faint">
            Always add your referral link at the end, and mention that it is free to try.
          </p>
        </section>

        {/* How it works */}
        <section className="mt-14 border-t border-line/[0.06] pt-12">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            The pilot
          </p>
          <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.035em] text-fg">
            Four weeks, starting when you are.
          </h2>
          <div className="mt-6 grid gap-3 md:grid-cols-4">
            {[
              ["Week 1", "Pick your code, try the demo, and add your own semester."],
              ["Week 2", "Share once in a class or club chat and help two friends install it."],
              ["Week 3", "Post one short video or story showing your setup."],
              ["Week 4", "Send a short feedback note and tell us who else should join."],
            ].map(([week, body], index) => (
              <div
                key={week}
                className="rounded-2xl border border-line/[0.07] bg-white/[0.015] p-4"
              >
                <span className="font-mono text-[9px] text-accent">0{index + 1}</span>
                <h3 className="mt-2 text-[12px] font-semibold text-fg">{week}</h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Apply */}
        <section className="mt-14 rounded-2xl border border-accent/20 bg-accent/[0.045] p-6 sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.035em] text-fg">
                Want in?
              </h2>
              <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted">
                Send us your school, year, where you would share CampusOS, and your
                preferred referral code. We reply within a few days.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={applyHref}
                onClick={() => trackEvent("ambassador_applied", { source: "footer" })}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-accent/30 bg-accent px-4 text-[12px] font-semibold text-[#0a0a0c] transition-all hover:brightness-110"
              >
                Apply by email
                <Send className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/about#contact"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line/[0.12] bg-white/[0.03] px-4 text-[12px] font-medium text-fg transition-colors hover:bg-white/[0.06]"
              >
                Contact form
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
