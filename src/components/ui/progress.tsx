import { cn } from "@/lib/utils";

const TONES = {
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  muted: "bg-muted",
};

export function Progress({
  value,
  tone = "accent",
  className,
  barClassName,
  label,
}: {
  value: number;
  tone?: keyof typeof TONES;
  className?: string;
  barClassName?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", TONES[tone], barClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
