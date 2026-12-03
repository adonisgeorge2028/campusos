"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellRing,
  Check,
  Cloud,
  Compass,
  Crown,
  Database,
  Download,
  HardDrive,
  Info,
  LogIn,
  LogOut,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import type { Profile } from "@/types";
import { parseWithSchema, profileSchema } from "@/lib/validation";
import {
  ACCENT_OPTIONS,
  THEME_OPTIONS,
  cn,
  downloadJSON,
  formatDate,
  todayISO,
} from "@/lib/utils";
import { useCampus, useCampusData } from "@/hooks/use-campus-store";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { Switch } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { InstallAppCard } from "@/components/pwa/install-app";
import { NotificationAccess } from "@/components/notifications/notification-access";
import { supabase } from "@/lib/supabase/client";

function SectionHeading({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line/[0.07] px-4 py-3.5 sm:px-5">
      <div className="flex min-w-0 items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line/[0.08] bg-white/[0.02] text-faint">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-fg">{title}</h2>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-faint">{description}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function SettingsView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const { config } = useAppConfig();
  const auth = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [profile, setProfile] = useState<Profile>(data.settings.profile);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [resetOpen, setResetOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteEmail, setDeleteEmail] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProfile(data.settings.profile);
  }, [data.settings.profile]);

  const profileDirty = JSON.stringify(profile) !== JSON.stringify(data.settings.profile);
  const { appearance, notifications } = data.settings;
  const plan = data.settings.plan;
  const isPro = plan.tier === "pro";

  const updateProfile = (key: keyof Profile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value }));
    setProfileErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const saveProfile = () => {
    const result = parseWithSchema(profileSchema, profile);
    if (!result.success) {
      setProfileErrors(result.errors);
      return;
    }
    actions.updateProfile(result.data);
    toast.success("Profile saved", "Your workspace identity was updated.");
  };

  const exportData = () => {
    downloadJSON(`campusos-export-${todayISO()}.json`, data);
    toast.success("Workspace exported", "A JSON backup was downloaded.");
  };

  const importFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = actions.importData(parsed);
      if (result.ok) {
        toast.success("Workspace imported", "Your data was replaced by the backup.");
      } else {
        toast.error("Import failed", result.error ?? "The file could not be read.");
      }
    } catch {
      toast.error("Import failed", "That file is not valid JSON.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const resetDemo = async () => {
    setBusy(true);
    try {
      await actions.resetDemoData();
      toast.success("Demo workspace restored", "Sample data was regenerated around today.");
      setResetOpen(false);
    } catch {
      toast.error("Reset failed", "The workspace could not be reset.");
    } finally {
      setBusy(false);
    }
  };

  const clearWorkspace = async () => {
    setBusy(true);
    try {
      await actions.clearWorkspace();
      toast.success("Workspace cleared", "You now have a clean, empty workspace.");
      setClearOpen(false);
    } catch {
      toast.error("Clear failed", "The workspace could not be cleared.");
    } finally {
      setBusy(false);
    }
  };

  const openDeleteAccount = () => {
    setDeleteEmail("");
    setDeleteError(null);
    setDeleteOpen(true);
  };

  const deleteMyAccount = async () => {
    setDeleteError(null);
    const targetEmail = (auth.user?.email ?? "").trim().toLowerCase();
    if (!targetEmail) {
      setDeleteError("This account has no email address.");
      return;
    }
    if (deleteEmail.trim().toLowerCase() !== targetEmail) {
      setDeleteError("Type the account email exactly to confirm.");
      return;
    }
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    if (!session?.access_token) {
      setDeleteError("Your session expired. Sign in again and retry.");
      return;
    }
    setDeleteBusy(true);
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${session.access_token}`,
        },
        credentials: "same-origin",
        body: JSON.stringify({ confirmEmail: deleteEmail.trim() }),
      });
      const text = await response.text();
      let payload: { error?: string } = {};
      try {
        payload = text ? (JSON.parse(text) as { error?: string }) : {};
      } catch {
        payload = {};
      }
      if (!response.ok) {
        throw new Error(payload.error ?? `Could not delete the account (HTTP ${response.status}).`);
      }
      setDeleteOpen(false);
      toast.success("Account deleted", "Your account and workspace were permanently removed.");
      await auth.signOut().catch(() => undefined);
      router.replace("/login");
    } catch (cause) {
      setDeleteError(
        cause instanceof Error ? cause.message : "Could not delete the account.",
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  const storageBytes = new Blob([JSON.stringify(data)]).size;
  const storageLabel =
    storageBytes > 1024 * 1024
      ? `${(storageBytes / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.max(1, Math.round(storageBytes / 1024))} KB`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Your profile, appearance, notifications, and local workspace data. Everything is stored in this browser."
        actions={
          <Badge variant="outline">
            <ShieldCheck className="h-3 w-3" />
            {auth.mode === "cloud" ? "Cloud sync" : "Local-first"} · v{config.version}
          </Badge>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="overflow-hidden p-0">
          <SectionHeading
            icon={<UserRound className="h-3.5 w-3.5" />}
            title="Profile"
            description="Used for greetings, the sidebar avatar, and exported backups."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={saveProfile}
                disabled={!profileDirty}
              >
                <Save className="h-3.5 w-3.5" />
                Save
              </Button>
            }
          />
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <Avatar name={profile.name || "CampusOS"} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-fg">
                  {profile.name || "Your name"}
                </p>
                <p className="truncate text-[11px] text-faint">{profile.email || "Add an email"}</p>
                <p className="mt-0.5 text-[10px] text-faint">
                  {[profile.year, profile.major].filter(Boolean).join(" · ") || "Student"}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" htmlFor="profile-name" error={profileErrors.name}>
                <Input
                  id="profile-name"
                  value={profile.name}
                  onChange={(event) => updateProfile("name", event.target.value)}
                  invalid={!!profileErrors.name}
                />
              </Field>
              <Field label="Email" htmlFor="profile-email" error={profileErrors.email}>
                <Input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  onChange={(event) => updateProfile("email", event.target.value)}
                  invalid={!!profileErrors.email}
                />
              </Field>
              <Field label="University" htmlFor="profile-university" error={profileErrors.university}>
                <Input
                  id="profile-university"
                  value={profile.university}
                  onChange={(event) => updateProfile("university", event.target.value)}
                  invalid={!!profileErrors.university}
                />
              </Field>
              <Field label="Major" htmlFor="profile-major" error={profileErrors.major}>
                <Input
                  id="profile-major"
                  value={profile.major}
                  onChange={(event) => updateProfile("major", event.target.value)}
                  invalid={!!profileErrors.major}
                />
              </Field>
              <Field label="Year" htmlFor="profile-year" error={profileErrors.year}>
                <Input
                  id="profile-year"
                  value={profile.year}
                  onChange={(event) => updateProfile("year", event.target.value)}
                  invalid={!!profileErrors.year}
                />
              </Field>
            </div>
            <p className="text-[10px] text-faint">
              {profileDirty ? "You have unsaved profile changes." : "Profile is up to date."}
            </p>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeading
            icon={<Palette className="h-3.5 w-3.5" />}
            title="Appearance"
            description="Theme, accent, and motion. Changes apply instantly."
          />
          <div className="space-y-5 p-4 sm:p-5">
            <div>
              <p className="text-xs font-medium text-muted">Theme</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {THEME_OPTIONS.map((theme) => {
                  const active = appearance.theme === theme.key;
                  return (
                    <button
                      key={theme.key}
                      type="button"
                      onClick={() => {
                        actions.updateAppearance({ theme: theme.key });
                        toast.success("Theme updated", theme.label);
                      }}
                      className={cn(
                        "relative overflow-hidden rounded-xl border p-2.5 text-left transition-all",
                        active
                          ? "border-accent/50 bg-accent/[0.06] ring-2 ring-accent/15"
                          : "border-line/[0.08] hover:border-line/[0.16]",
                      )}
                      aria-pressed={active}
                    >
                      <div
                        className={cn(
                          "mb-2 flex h-12 flex-col gap-1 rounded-lg border p-1.5",
                          theme.key === "light"
                            ? "border-black/10 bg-[#f4f2ec]"
                            : theme.key === "sand"
                              ? "border-black/10 bg-[#efe7d8]"
                              : theme.key === "midnight"
                                ? "border-white/10 bg-[#04060c]"
                                : "border-white/10 bg-[#0b0c10]",
                        )}
                      >
                        <div className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                          <span className="h-1 w-8 rounded-full bg-fg/20" />
                        </div>
                        <div className="h-1 w-full rounded-full bg-fg/10" />
                        <div className="h-1 w-2/3 rounded-full bg-fg/10" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-fg">{theme.label}</span>
                        {active ? <Check className="h-3 w-3 text-accent" /> : null}
                      </div>
                      <p className="mt-0.5 text-[9.5px] text-faint">{theme.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-muted">Accent color</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {ACCENT_OPTIONS.map((accent) => {
                  const active = appearance.accent === accent.key;
                  return (
                    <button
                      key={accent.key}
                      type="button"
                      onClick={() => {
                        actions.updateAppearance({ accent: accent.key });
                        toast.success("Accent updated", accent.label);
                      }}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[10.5px] transition-colors",
                        active
                          ? "border-line/25 bg-white/[0.06] text-fg"
                          : "border-line/[0.08] text-faint hover:text-muted",
                      )}
                      aria-pressed={active}
                    >
                      <span
                        className="flex h-4 w-4 items-center justify-center rounded-full"
                        style={{ backgroundColor: accent.hex }}
                      >
                        {active ? <Check className="h-2.5 w-2.5 text-[#0a0a0c]" strokeWidth={3} /> : null}
                      </span>
                      {accent.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-line/[0.06] pt-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-fg">Reduced motion</p>
                  <p className="mt-0.5 text-[10px] text-faint">
                    Disable fades and transitions across the interface.
                  </p>
                </div>
                <Switch
                  checked={appearance.reducedMotion}
                  onChange={(checked) => actions.updateAppearance({ reducedMotion: checked })}
                  label="Toggle reduced motion"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-fg">Collapse sidebar</p>
                  <p className="mt-0.5 text-[10px] text-faint">
                    Keep navigation compact on large screens.
                  </p>
                </div>
                <Switch
                  checked={appearance.sidebarCollapsed}
                  onChange={(checked) => actions.updateAppearance({ sidebarCollapsed: checked })}
                  label="Toggle collapsed sidebar"
                />
              </div>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeading
            icon={<Bell className="h-3.5 w-3.5" />}
            title="Notifications"
            description="Control what CampusOS surfaces while you work."
          />
          <div className="divide-y divide-line/[0.06]">
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-fg">Deadline reminders</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-faint">
                  Create a local notification for tasks due today when the app opens. Deduplicated per
                  task and day.
                </p>
              </div>
              <Switch
                checked={notifications.deadlineReminders}
                onChange={(checked) => {
                  actions.updateNotificationPrefs({ deadlineReminders: checked });
                  toast.success(checked ? "Deadline reminders on" : "Deadline reminders off");
                }}
                label="Toggle deadline reminders"
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-fg">Automation alerts</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-faint">
                  Let automation rules create in-app notifications. Turning this off still records rule
                  runs.
                </p>
              </div>
              <Switch
                checked={notifications.automationAlerts}
                onChange={(checked) => {
                  actions.updateNotificationPrefs({ automationAlerts: checked });
                  toast.success(checked ? "Automation alerts on" : "Automation alerts off");
                }}
                label="Toggle automation alerts"
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-fg">Weekly digest</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-faint">
                  Add one summary notification per week with active work and upcoming deadlines.
                </p>
              </div>
              <Switch
                checked={notifications.weeklyDigest}
                onChange={(checked) => {
                  actions.updateNotificationPrefs({ weeklyDigest: checked });
                  toast.success(checked ? "Weekly digest on" : "Weekly digest off");
                }}
                label="Toggle weekly digest"
              />
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeading
            icon={<BellRing className="h-3.5 w-3.5" />}
            title="Device notifications"
            description="Allow alerts on this Mac, tablet, or phone, and send a test."
            action={
              <Link
                href="/widgets"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line/[0.1] px-2.5 text-[11px] text-muted transition-colors hover:text-fg"
              >
                Widgets
              </Link>
            }
          />
          <div className="p-4 sm:p-5">
            <NotificationAccess />
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeading
            icon={<Crown className="h-3.5 w-3.5" />}
            title="Plan & automations"
            description="Free covers the core workspace. Pro unlocks the complete automation engine."
            action={
              <Link
                href="/pro"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line/[0.1] px-2.5 text-[11px] text-muted hover:text-fg"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Manage plan
              </Link>
            }
          />
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg",
                    isPro ? "bg-accent/12 text-accent" : "bg-white/[0.05] text-faint",
                  )}
                >
                  <Crown className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[12px] font-semibold text-fg">
                    {isPro ? "CampusOS Pro" : "Free plan"}
                  </p>
                  <p className="mt-0.5 text-[10px] text-faint">
                    {isPro
                      ? "Unlimited rules and every trigger, filter, and action."
                      : `${data.automations.length}/${config.freeAutomationLimit} rules · core automation access`}
                  </p>
                </div>
              </div>
              <Badge variant={isPro ? "accent" : "outline"}>{isPro ? "Pro" : "Free"}</Badge>
            </div>

            <div className="space-y-2 text-[10.5px]">
              <div className="flex justify-between gap-3">
                <span className="text-faint">Activated</span>
                <span className="text-muted">
                  {plan.activatedAt ? formatDate(plan.activatedAt.slice(0, 10)) : "—"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Automation rules</span>
                <span className="text-muted">
                  {data.automations.length} / {isPro ? "unlimited" : config.freeAutomationLimit}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Complete automation access</span>
                <span className={isPro ? "text-success" : "text-faint"}>
                  {isPro ? "Unlocked" : "Locked"}
                </span>
              </div>
            </div>

            {!isPro ? (
              <Link
                href="/pro"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-accent/25 bg-accent/[0.06] px-3 py-2 text-[11px] font-medium text-accent hover:bg-accent/10"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Explore Pro
              </Link>
            ) : null}

            <div className="rounded-lg border border-line/[0.06] bg-white/[0.015] p-2.5">
              <p className="text-[9.5px] font-medium uppercase tracking-[0.08em] text-faint">
                Release notes · v{config.version}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-faint">{config.releaseNotes}</p>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeading
            icon={<Cloud className="h-3.5 w-3.5" />}
            title="Account & sync"
            description="Cloud mode uses Supabase auth and stores your workspace in the database."
            action={
              <Badge variant={auth.mode === "cloud" ? "success" : "outline"}>
                {auth.mode === "cloud" ? "Cloud" : "Local"}
              </Badge>
            }
          />
          <div className="space-y-4 p-4 sm:p-5">
            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <p className="text-[11.5px] font-medium text-fg">
                {auth.mode === "cloud"
                  ? auth.user?.email ?? "Signed in"
                  : "Local demo workspace"}
              </p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-faint">
                {auth.mode === "cloud"
                  ? "This workspace is synced through Supabase and scoped to your account."
                  : auth.configured
                    ? "You are using the browser-only workspace. Connect an account to sync across devices."
                    : "Supabase is not configured. Add the environment variables to enable accounts."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {auth.configured && auth.mode === "local" ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    auth.useCloudMode();
                    router.push("/login");
                  }}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Connect cloud account
                </Button>
              ) : null}
              {auth.mode === "cloud" && auth.user ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    void auth.signOut().then(() => router.push("/login"));
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
              ) : null}
              {auth.configured && auth.mode === "cloud" && !auth.user ? (
                <Button variant="secondary" size="sm" onClick={() => router.push("/login")}>
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in
                </Button>
              ) : null}
              <Link
                href="/intro"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line/[0.1] px-2.5 text-[11px] text-muted hover:text-fg"
              >
                <Compass className="h-3.5 w-3.5" />
                Product tour
              </Link>
              <Link
                href="/about"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line/[0.1] px-2.5 text-[11px] text-muted hover:text-fg"
              >
                <Info className="h-3.5 w-3.5" />
                About &amp; support
              </Link>
            </div>

            <p className="text-[9.5px] leading-relaxed text-faint">
              Cloud mode syncs your workspace across devices. Without Supabase values the app
              falls back to a browser-only workspace, and switching modes does not merge the two
              automatically.
            </p>

            {auth.mode === "cloud" && auth.user ? (
              <div className="rounded-xl border border-danger/20 bg-danger/[0.04] p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
                  <Trash2 className="h-3.5 w-3.5 text-danger" />
                  Danger zone
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-faint">
                  Deleting your account removes the login and the entire cloud workspace —
                  tasks, subjects, projects, notes, events, and automations. Export a backup
                  first if you want to keep anything.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2.5 text-danger hover:bg-danger/10 hover:text-danger"
                  onClick={openDeleteAccount}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete my account
                </Button>
              </div>
            ) : null}
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeading
            icon={<Database className="h-3.5 w-3.5" />}
            title="Workspace data"
            description="Export a backup, import one, or start fresh. Destructive actions ask first."
          />
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center gap-2.5 rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <HardDrive className="h-4 w-4 shrink-0 text-faint" />
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-fg">Local storage in use</p>
                <p className="mt-0.5 text-[10px] text-faint">
                  {storageLabel} · {data.tasks.length} tasks · {data.notes.length} notes ·{" "}
                  {data.events.length} events
                </p>
              </div>
              <Badge variant="outline">JSON</Badge>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="secondary" onClick={exportData} className="justify-start">
                <Download className="h-4 w-4" />
                Export backup
              </Button>
              <Button
                variant="secondary"
                onClick={() => fileRef.current?.click()}
                className="justify-start"
              >
                <Upload className="h-4 w-4" />
                Import backup
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void importFile(file);
                }}
                aria-label="Choose a CampusOS JSON backup"
              />
            </div>

            <div className="rounded-xl border border-warning/15 bg-warning/[0.035] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
                <Info className="h-3.5 w-3.5 text-warning" />
                Reset options
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-faint">
                Restoring the demo replaces everything with sample data. Clearing the workspace keeps
                your appearance and profile settings but removes all content.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore demo data
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-danger hover:bg-danger/10 hover:text-danger"
                  onClick={() => setClearOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear all content
                </Button>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-white/[0.015] p-2.5">
              <Monitor className="mt-0.5 h-3 w-3 shrink-0 text-faint" />
              <p className="text-[9.5px] leading-relaxed text-faint">
                CampusOS v{config.version} stores local workspaces in this browser&apos;s
                localStorage. Cloud mode uses Supabase. Clearing browser data removes a local
                workspace — export a backup first.
              </p>
            </div>
          </div>
        </Card>

        <InstallAppCard />
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => void resetDemo()}
        title="Restore the demo workspace?"
        description="Every task, subject, project, note, resource, event, automation, and notification will be replaced with freshly generated sample data. Export a backup first if you want to keep your work."
        confirmLabel={busy ? "Restoring…" : "Restore demo data"}
        tone="danger"
        loading={busy}
      />

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => void clearWorkspace()}
        title="Clear all workspace content?"
        description="All tasks, subjects, projects, notes, resources, events, automations, runs, and notifications will be permanently deleted. Your profile, appearance, and notification preferences are kept. This cannot be undone."
        confirmLabel={busy ? "Clearing…" : "Clear everything"}
        tone="danger"
        loading={busy}
      />

      <Modal
        open={deleteOpen}
        onClose={() => {
          if (!deleteBusy) setDeleteOpen(false);
        }}
        size="sm"
        title="Delete your account?"
        description="This permanently removes your login and every item in your cloud workspace. There is no undo or recycle bin."
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setDeleteOpen(false)}
              disabled={deleteBusy}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => void deleteMyAccount()}
              loading={deleteBusy}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete forever
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-lg border border-warning/20 bg-warning/[0.05] px-3 py-2 text-[10.5px] leading-relaxed text-muted">
            Export a JSON backup from <strong className="text-fg">Workspace data</strong> above
            first if you might need your tasks or notes later.
          </div>
          <Field
            label="Type your account email to confirm"
            htmlFor="delete-account-email"
            hint={auth.user?.email ?? undefined}
            error={deleteError ?? undefined}
          >
            <Input
              id="delete-account-email"
              type="email"
              autoComplete="off"
              value={deleteEmail}
              onChange={(event) => {
                setDeleteEmail(event.target.value);
                setDeleteError(null);
              }}
              placeholder="you@university.edu"
              invalid={!!deleteError}
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
