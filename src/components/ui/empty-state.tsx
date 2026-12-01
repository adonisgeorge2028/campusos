import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-line/10 bg-white/[0.012] px-6 text-center",
        compact ? "py-8" : "py-14",
        className,
      )}
    >
      <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl border border-line/[0.08] bg-surface-2 text-faint">
        <Icon className="h-4.5 w-4.5" strokeWidth={1.7} />
      </div>
      <h3 className="text-[13px] font-medium text-fg">{title}</h3>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-faint">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
