"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { LogoMark } from "@/components/layout/logo-mark";

export function PublicNav({ active }: { active?: "intro" | "about" | "ambassadors" }) {
  const { config } = useAppConfig();
  return (
    <header className="relative z-20 border-b border-line/[0.06]">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <LogoMark />
          <span className="flex items-baseline gap-1.5">
            <span className="text-[15px] font-semibold tracking-[-0.03em] text-fg">CampusOS</span>
            <span className="rounded border border-line/10 px-1 py-px font-mono text-[9px] text-faint">
              v{config.version}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 text-[12px] text-muted md:flex">
          <Link
            href="/intro"
            className={active === "intro" ? "text-fg" : "transition-colors hover:text-fg"}
          >
            Introduction
          </Link>
          <Link href="/intro#features" className="transition-colors hover:text-fg">
            Features
          </Link>
          <Link href="/intro#pro" className="transition-colors hover:text-fg">
            Pro
          </Link>
          <Link
            href="/ambassadors"
            className={active === "ambassadors" ? "text-fg" : "transition-colors hover:text-fg"}
          >
            Ambassadors
          </Link>
          <Link
            href="/about"
            className={active === "about" ? "text-fg" : "transition-colors hover:text-fg"}
          >
            About &amp; support
          </Link>
          <Link href="/login" className="transition-colors hover:text-fg">
            Sign in
          </Link>
        </nav>

        <Link
          href="/app"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-accent/25 bg-accent/10 px-3 text-[11px] font-medium text-accent transition-colors hover:bg-accent/15"
        >
          Open workspace
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const { config } = useAppConfig();
  return (
    <footer className="border-t border-line/[0.06]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-7 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="text-[10.5px] leading-relaxed text-faint">
          <p className="font-medium text-muted">CampusOS v{config.version}</p>
          <p className="mt-0.5">
            A local-first college workspace. Built with Next.js, React, TypeScript, and Supabase.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[10.5px] text-faint">
          <Link href="/intro" className="hover:text-muted">
            Introduction
          </Link>
          <Link href="/intro#pro" className="hover:text-muted">
            Pro features
          </Link>
          <Link href="/about" className="hover:text-muted">
            About
          </Link>
          <Link href="/about#contact" className="hover:text-muted">
            Contact &amp; report
          </Link>
          <Link href="/ambassadors" className="hover:text-muted">
            Ambassadors
          </Link>
          <Link href="/app" className="hover:text-muted">
            Open app
          </Link>
          <Link href="/login" className="hover:text-muted">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
