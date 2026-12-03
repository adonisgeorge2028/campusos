"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CircleHelp,
  Compass,
  Crown,
  FolderKanban,
  LayoutDashboard,
  LayoutGrid,
  Library,
  ListTodo,
  NotebookPen,
  Settings,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCampus } from "@/hooks/use-campus-store";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { tabForPath } from "@/lib/app-config";
import { cn, todayISO } from "@/lib/utils";
import { LogoMark } from "@/components/layout/logo-mark";
import { Avatar } from "@/components/ui/avatar";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const { data } = useCampus();
  const { config } = useAppConfig();
  const auth = useAuth();
  if (!data) return null;

  const today = todayISO();
  const dueToday = data.tasks.filter(
    (task) =>
      !task.archived &&
      task.status !== "completed" &&
      task.dueDate !== null &&
      task.dueDate <= today,
  ).length;
  const activeProjects = data.projects.filter((project) => project.status === "active").length;
  const enabledAutomations = data.automations.filter((automation) => automation.enabled).length;

  const workspace: NavItem[] = [
    { label: "Overview", href: "/", icon: LayoutDashboard },
    { label: "My Tasks", href: "/tasks", icon: ListTodo, badge: dueToday },
    { label: "Calendar", href: "/calendar", icon: CalendarDays },
    { label: "Subjects", href: "/subjects", icon: BookOpen },
    { label: "Projects", href: "/projects", icon: FolderKanban, badge: activeProjects },
    { label: "Notes", href: "/notes", icon: NotebookPen },
    { label: "Resources", href: "/resources", icon: Library },
    { label: "Widgets", href: "/widgets", icon: LayoutGrid },
  ];

  const intelligence: NavItem[] = [
    { label: "Automations", href: "/automations", icon: Workflow, badge: enabledAutomations },
    { label: "AI Assistant", href: "/assistant", icon: Sparkles },
    { label: "Pro plan", href: "/pro", icon: Crown },
  ];

  const help: NavItem[] = [
    { label: "Introduction", href: "/intro", icon: Compass },
    { label: "About & support", href: "/about", icon: CircleHelp },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const renderItem = (item: NavItem) => {
    const active = isActive(item.href);
    const Icon = item.icon;
    const tab = tabForPath(item.href);
    const paused = tab ? config.maintenanceTabs[tab.key] : false;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onCloseMobile}
        title={collapsed ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group relative flex h-9 items-center rounded-lg text-[13px] font-medium transition-all duration-150",
          collapsed ? "justify-center px-0" : "gap-2.5 px-2.5",
          active
            ? "bg-white/[0.06] text-fg"
            : "text-muted hover:bg-white/[0.035] hover:text-fg",
        )}
      >
        {active ? (
          <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-accent" />
        ) : null}
        <span className="relative inline-flex shrink-0">
          <Icon
            className={cn(
              "h-[17px] w-[17px] shrink-0 transition-colors",
              active ? "text-accent" : "text-faint group-hover:text-muted",
            )}
            strokeWidth={1.8}
          />
          {paused ? (
            <span
              className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-warning ring-2 ring-canvas"
              aria-hidden="true"
            />
          ) : null}
        </span>
        {!collapsed ? (
          <>
            <span className="flex-1 truncate">{item.label}</span>
            {paused ? (
              <span className="rounded bg-warning/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.06em] text-warning">
                Soon
              </span>
            ) : item.badge ? (
              <span
                className={cn(
                  "min-w-[18px] rounded px-1 text-center font-mono text-[10px] leading-[17px]",
                  active ? "bg-accent/15 text-accent" : "bg-white/[0.05] text-faint",
                )}
              >
                {item.badge}
              </span>
            ) : null}
          </>
        ) : item.badge || paused ? (
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
        ) : null}
      </Link>
    );
  };

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] transition-opacity lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-line/[0.07] bg-canvas/95 backdrop-blur-2xl transition-[width,transform] duration-200 ease-out lg:translate-x-0",
          collapsed ? "lg:w-[76px]" : "lg:w-[268px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-line/[0.06]",
            collapsed ? "justify-center px-3" : "justify-between px-4",
          )}
        >
          <Link href="/" className="flex min-w-0 items-center gap-2.5" onClick={onCloseMobile}>
            <LogoMark />
            {!collapsed ? (
              <span className="flex items-baseline gap-1.5">
                <span className="text-[15px] font-semibold tracking-[-0.03em] text-fg">CampusOS</span>
                <span className="rounded border border-line/10 px-1 py-px font-mono text-[9px] text-faint">
                  v{config.version}
                </span>
              </span>
            ) : null}
          </Link>
          {!collapsed ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-faint hover:bg-white/[0.06] hover:text-fg lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <nav className="hide-scrollbar flex-1 overflow-y-auto px-3 py-4">
          {!collapsed ? (
            <p className="mb-1.5 px-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-faint/80">
              Workspace
            </p>
          ) : (
            <div className="mx-auto mb-2 h-px w-6 bg-line/[0.08]" />
          )}
          <div className="space-y-0.5">{workspace.map(renderItem)}</div>

          {!collapsed ? (
            <p className="mb-1.5 mt-6 px-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-faint/80">
              Intelligence
            </p>
          ) : (
            <div className="mx-auto my-3 h-px w-6 bg-line/[0.08]" />
          )}
          <div className="space-y-0.5">{intelligence.map(renderItem)}</div>

          {!collapsed ? (
            <p className="mb-1.5 mt-6 px-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-faint/80">
              Help
            </p>
          ) : (
            <div className="mx-auto my-3 h-px w-6 bg-line/[0.08]" />
          )}
          <div className="space-y-0.5">{help.map(renderItem)}</div>
        </nav>

        <div className="shrink-0 border-t border-line/[0.06] p-3">
          <Link
            href="/settings"
            onClick={onCloseMobile}
            className={cn(
              "group flex items-center rounded-xl border border-transparent transition-colors hover:border-line/[0.08] hover:bg-white/[0.03]",
              collapsed ? "justify-center p-2" : "gap-2.5 p-2",
            )}
            title={collapsed ? "Settings" : undefined}
          >
            <Avatar name={data.settings.profile.name} size="md" />
            {!collapsed ? (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-medium text-fg">
                    {data.settings.profile.name}
                  </span>
                  <span className="block truncate text-[10.5px] text-faint">
                    {data.settings.profile.year} · {data.settings.profile.major}
                  </span>
                </span>
                <Settings className="h-3.5 w-3.5 text-faint transition-colors group-hover:text-muted" />
              </>
            ) : null}
          </Link>
          {!collapsed ? (
            <div className="mt-2 flex items-center justify-between gap-2 px-2 pb-0.5">
              <span className="truncate text-[10px] text-faint/70">
                {auth.mode === "cloud" ? "Cloud sync · Supabase" : "Local-first · saved on device"}
              </span>
              <span
                className={cn(
                  "shrink-0 rounded px-1 py-px font-mono text-[8.5px] uppercase tracking-[0.06em]",
                  data.settings.plan.tier === "pro"
                    ? "bg-accent/15 text-accent"
                    : "bg-white/[0.05] text-faint",
                )}
              >
                {data.settings.plan.tier === "pro" ? "Pro" : "Free"}
              </span>
            </div>
          ) : null}
        </div>
      </aside>
    </>
  );
}
