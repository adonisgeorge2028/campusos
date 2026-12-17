"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BookPlus,
  CalendarPlus,
  ChevronDown,
  CircleHelp,
  Compass,
  Crown,
  Download,
  FolderPlus,
  Library,
  ListTodo,
  Menu,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { useCampus } from "@/hooks/use-campus-store";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { downloadJSON, todayISO } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dropdown, DropdownItem, DropdownLabel, DropdownSeparator } from "@/components/ui/dropdown";
import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NotificationsMenu } from "@/components/layout/notifications-menu";

const PAGE_TITLES: Record<string, { title: string; section: string }> = {
  "/app": { title: "Overview", section: "Workspace" },
  "/tasks": { title: "My Tasks", section: "Workspace" },
  "/calendar": { title: "Calendar", section: "Workspace" },
  "/subjects": { title: "Subjects", section: "Workspace" },
  "/projects": { title: "Projects", section: "Workspace" },
  "/notes": { title: "Notes", section: "Workspace" },
  "/resources": { title: "Resources", section: "Workspace" },
  "/widgets": { title: "Widgets", section: "Workspace" },
  "/automations": { title: "Automations", section: "Intelligence" },
  "/assistant": { title: "AI Assistant", section: "Intelligence" },
  "/pro": { title: "CampusOS Pro", section: "Intelligence" },
  "/settings": { title: "Settings", section: "Workspace" },
};

export function Topbar({
  collapsed,
  onToggleCollapsed,
  onOpenMobile,
  onOpenSearch,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenMobile: () => void;
  onOpenSearch: () => void;
}) {
  const { data, actions } = useCampus();
  const { config } = useAppConfig();
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  if (!data) return null;
  const { profile } = data.settings;
  const meta = PAGE_TITLES[pathname] ?? PAGE_TITLES["/app"];

  const go = (href: string) => router.push(href);

  const quickAdd = (path: string) => {
    router.push(`${path}?new=1&t=${Date.now()}`);
  };

  const exportData = () => {
    downloadJSON(`campusos-export-${todayISO()}.json`, data);
    toast.success("Workspace exported", "A JSON backup was downloaded.");
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line/[0.07] bg-canvas/80 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenMobile}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-white/[0.05] hover:text-fg lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden h-9 w-9 items-center justify-center rounded-xl text-faint transition-colors hover:bg-white/[0.05] hover:text-fg lg:flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="h-[17px] w-[17px]" /> : <PanelLeftClose className="h-[17px] w-[17px]" />}
          </button>
        </div>

        <div className="min-w-0">
          <div className="hidden items-center gap-1.5 text-[10.5px] text-faint sm:flex">
            <span>CampusOS</span>
            <span className="text-faint/50">/</span>
            <span className="text-muted">{meta.section}</span>
          </div>
          <h1 className="truncate text-[14px] font-semibold tracking-[-0.01em] text-fg sm:text-[15px]">
            {meta.title}
          </h1>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden h-9 w-[230px] items-center gap-2 rounded-xl border border-line/[0.09] bg-surface-2/50 px-3 text-left text-xs text-faint transition-colors hover:border-line/15 hover:bg-surface-2/80 md:flex xl:w-[280px]"
            aria-label="Search CampusOS"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="flex-1 truncate">Search anything…</span>
            <kbd className="rounded border border-line/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-faint">
              ⌘K
            </kbd>
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-white/[0.05] hover:text-fg md:hidden"
            aria-label="Search CampusOS"
          >
            <Search className="h-[17px] w-[17px]" />
          </button>

          <Dropdown
            align="end"
            label="Quick add"
            trigger={
              <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-2.5 text-[13px] font-medium text-[#0a0a0c] shadow-[0_1px_0_0_rgba(255,255,255,0.25)_inset] transition-all hover:brightness-110 sm:px-3">
                <Plus className="h-4 w-4" strokeWidth={2.4} />
                <span className="hidden sm:inline">New</span>
              </span>
            }
          >
            <DropdownLabel>Create</DropdownLabel>
            <DropdownItem icon={<ListTodo />} onClick={() => quickAdd("/tasks")}>
              New task
            </DropdownItem>
            <DropdownItem icon={<CalendarPlus />} onClick={() => quickAdd("/calendar")}>
              New event
            </DropdownItem>
            <DropdownItem icon={<NotebookPen />} onClick={() => quickAdd("/notes")}>
              New note
            </DropdownItem>
            <DropdownSeparator />
            <DropdownItem icon={<BookPlus />} onClick={() => quickAdd("/subjects")}>
              New subject
            </DropdownItem>
            <DropdownItem icon={<FolderPlus />} onClick={() => quickAdd("/projects")}>
              New project
            </DropdownItem>
            <DropdownItem icon={<Library />} onClick={() => quickAdd("/resources")}>
              New resource
            </DropdownItem>
          </Dropdown>

          <NotificationsMenu />

          <div className="mx-0.5 hidden h-5 w-px bg-line/[0.08] sm:block" />

          <Dropdown
            align="end"
            label="Account menu"
            menuClassName="w-[230px]"
            trigger={
              <span className="flex items-center gap-2 rounded-xl p-0.5 pr-1 transition-colors hover:bg-white/[0.04]">
                <Avatar name={profile.name} size="sm" />
                <span className="hidden max-w-[100px] truncate text-xs font-medium text-muted xl:block">
                  {profile.name.split(" ")[0]}
                </span>
                <ChevronDown className="hidden h-3 w-3 text-faint xl:block" />
              </span>
            }
          >
            <div className="flex items-center justify-between gap-2 px-2.5 py-2">
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-fg">{profile.name}</p>
                <p className="truncate text-[10.5px] text-faint">{profile.email}</p>
              </div>
              <span className="shrink-0 rounded bg-accent/12 px-1 py-px font-mono text-[8.5px] uppercase tracking-[0.06em] text-accent">
                {data.settings.plan.tier}
              </span>
            </div>
            <DropdownSeparator />
            <DropdownItem icon={<Settings />} onClick={() => go("/settings")}>
              Settings
            </DropdownItem>
            <DropdownItem icon={<Crown />} onClick={() => go("/pro")}>
              {data.settings.plan.tier === "pro" ? "Pro plan (active)" : "Upgrade to Pro"}
            </DropdownItem>
            <DropdownItem icon={<Compass />} onClick={() => go("/intro")}>
              Introduction
            </DropdownItem>
            <DropdownItem icon={<CircleHelp />} onClick={() => go("/about")}>
              About &amp; support
            </DropdownItem>
            <DropdownItem icon={<Download />} onClick={exportData}>
              Export data
            </DropdownItem>
            <DropdownItem icon={<RotateCcw />} onClick={() => setResetOpen(true)} danger>
              Reset demo data
            </DropdownItem>
            {auth.mode === "cloud" && auth.user ? (
              <>
                <DropdownSeparator />
                <DropdownItem
                  icon={<ShieldCheck />}
                  onClick={() => {
                    void auth.signOut().then(() => router.push("/login"));
                  }}
                >
                  Sign out
                </DropdownItem>
              </>
            ) : null}
            <DropdownSeparator />
            <div className="flex items-center justify-between px-2.5 py-1.5 text-[10px] text-faint">
              <span>CampusOS · {auth.mode === "cloud" ? "Cloud" : "Local"}</span>
              <span className="font-mono">v{config.version}</span>
            </div>
          </Dropdown>
        </div>
      </header>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={async () => {
          setResetting(true);
          try {
            await actions.resetDemoData();
            toast.success("Demo workspace restored", "Your sample data has been regenerated.");
            setResetOpen(false);
            router.push("/app");
          } catch {
            toast.error("Could not reset data");
          } finally {
            setResetting(false);
          }
        }}
        title="Reset to demo data?"
        description="This replaces all tasks, notes, subjects, projects, events, and automations with the original sample workspace. This cannot be undone."
        confirmLabel="Reset workspace"
        loading={resetting}
      />
    </>
  );
}
