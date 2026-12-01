"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  href,
  tone = "default",
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  href: string;
  tone?: "default" | "accent" | "warning" | "danger";
}) {
  const iconTone = {
    default: "text-faint",
    accent: "text-accent",
    warning: "text-warning",
    danger: "text-danger",
  }[tone];

  return (
    <Link
      href={href}
      className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <Card className="relative h-full overflow-hidden p-5 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-line/[0.14] group-hover:bg-surface/90">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-faint">{label}</p>
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg border border-line/[0.08] bg-white/[0.025] transition-colors group-hover:border-line/[0.14]",
              iconTone,
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
        </div>
        <p className="mt-3 text-[26px] font-semibold leading-none tracking-[-0.035em] text-fg">
          {value}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="truncate text-[11px] text-muted">{detail}</p>
          <ArrowUpRight className="h-3 w-3 shrink-0 text-transparent transition-all group-hover:text-faint" />
        </div>
      </Card>
    </Link>
  );
}
