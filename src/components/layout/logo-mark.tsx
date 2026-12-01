import { cn } from "@/lib/utils";

/**
 * Minimal brand mark: an open ring with a single orbit dot, drawn in ink on the
 * current accent tile. The same geometry is used by the favicon and the PWA
 * icons, so the installed app matches the sidebar.
 */
export function LogoMark({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = {
    sm: "h-7 w-7 rounded-[9px]",
    md: "h-8 w-8 rounded-[10px]",
    lg: "h-11 w-11 rounded-[13px]",
  };
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-accent text-[#0a0a0c] shadow-[0_2px_12px_-2px_rgb(var(--accent)/0.5)]",
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className={size === "lg" ? "h-7 w-7" : "h-[18px] w-[18px]"}>
        <path
          d="M45.5 21.5A19 19 0 1 0 45.5 42.5"
          stroke="currentColor"
          strokeWidth="6.4"
          strokeLinecap="round"
        />
        <circle cx="50" cy="14" r="2.9" fill="currentColor" />
      </svg>
    </span>
  );
}
