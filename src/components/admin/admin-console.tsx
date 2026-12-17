"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Cloud,
  Crown,
  Inbox,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Megaphone,
  RefreshCw,
  Save,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";
import type { AppConfig, FeatureKey, MaintenanceTabKey } from "@/lib/app-config";
import {
  DEFAULT_APP_CONFIG,
  FEATURE_DEFINITIONS,
  MAINTENANCE_TABS,
  normalizeAppConfig,
} from "@/lib/app-config";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { useToast } from "@/components/providers/toast-provider";
import { LogoMark } from "@/components/layout/logo-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Switch } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

type PasscodeSource = "stored" | "env" | "default" | "missing";

/**
 * Read a JSON response without assuming the body is JSON. A server error can
 * return an empty or HTML body; parsing that with `response.json()` throws
 * "Unexpected end of JSON input" and hides the real status.
 */
async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return {} as T;
  }
}

function failureMessage<T extends { error?: string }>(
  response: Response,
  payload: T,
  fallback: string,
): string {
  if (payload.error) return payload.error;
  return response.ok ? fallback : `${fallback} (HTTP ${response.status}).`;
}

interface AdminReport {
  id: string;
  kind: string;
  name: string;
  email: string;
  message: string;
  page: string;
  createdAt: string;
}

interface AdminAccount {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  confirmedAt: string | null;
}

const REPORT_LABELS: Record<string, string> = {
  contact: "Contact",
  bug: "Bug report",
  feature: "Feature request",
  feedback: "Feedback",
  other: "Other",
};

function Section({
  icon,
  title,
  description,
  children,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("overflow-hidden p-0", className)}>
      <div className="flex items-start gap-2.5 border-b border-line/[0.07] px-4 py-3.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line/[0.08] bg-white/[0.02] text-faint">
          {icon}
        </span>
        <div>
          <h2 className="text-[13px] font-semibold text-fg">{title}</h2>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-faint">{description}</p>
        </div>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </Card>
  );
}

export function AdminConsole() {
  const toast = useToast();
  const { refresh } = useAppConfig();
  const [passcode, setPasscode] = useState("");
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [dirty, setDirty] = useState(false);
  const [passcodeSource, setPasscodeSource] = useState<PasscodeSource>("missing");

  const [currentPasscode, setCurrentPasscode] = useState("");
  const [nextPasscode, setNextPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [reports, setReports] = useState<AdminReport[]>([]);
  const [reportsBusy, setReportsBusy] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);

  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [accountsBusy, setAccountsBusy] = useState(false);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [accountQuery, setAccountQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminAccount | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadReports = async () => {
    setReportsBusy(true);
    setReportsError(null);
    try {
      const response = await fetch("/api/admin/reports", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const payload = await readJson<{
        reports?: AdminReport[];
        error?: string;
      }>(response);
      if (!response.ok) {
        throw new Error(failureMessage(response, payload, "Could not read reports."));
      }
      setReports(payload.reports ?? []);
    } catch (cause) {
      setReportsError(
        cause instanceof Error ? cause.message : "Could not read reports.",
      );
    } finally {
      setReportsBusy(false);
    }
  };

  const loadAccounts = async () => {
    setAccountsBusy(true);
    setAccountsError(null);
    try {
      const response = await fetch("/api/admin/accounts", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const payload = await readJson<{
        accounts?: AdminAccount[];
        error?: string;
      }>(response);
      if (!response.ok) {
        throw new Error(failureMessage(response, payload, "Could not read accounts."));
      }
      setAccounts(payload.accounts ?? []);
    } catch (cause) {
      setAccountsError(
        cause instanceof Error ? cause.message : "Could not read accounts.",
      );
    } finally {
      setAccountsBusy(false);
    }
  };

  const loadConfig = async () => {
    const response = await fetch("/api/admin/config", {
      cache: "no-store",
      credentials: "same-origin",
    });
    const payload = await readJson<{
      config?: unknown;
      error?: string;
      passcodeSource?: PasscodeSource;
    }>(response);
    if (!response.ok) {
      throw new Error(failureMessage(response, payload, "Admin access denied."));
    }
    setConfig(normalizeAppConfig(payload.config));
    setPasscodeSource(payload.passcodeSource ?? "missing");
    setAuthed(true);
    setDirty(false);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/admin/session", {
          cache: "no-store",
          credentials: "same-origin",
        });
        const payload = await readJson<{
          authed?: boolean;
          passcodeSource?: PasscodeSource;
        }>(response);
        if (!active) return;
        if (payload.passcodeSource) setPasscodeSource(payload.passcodeSource);
        if (payload.authed) await loadConfig();
      } catch {
        // The unlock form remains available.
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!authed) return;
    void loadReports();
    void loadAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed]);

  const unlock = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const payload = await readJson<{
        error?: string;
        passcodeSource?: PasscodeSource;
      }>(response);
      if (!response.ok) {
        throw new Error(failureMessage(response, payload, "Admin access denied."));
      }
      if (payload.passcodeSource) setPasscodeSource(payload.passcodeSource);
      await loadConfig();
      setPasscode("");
      toast.success("Admin unlocked", "You are controlling the live app configuration.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Admin access denied.");
    } finally {
      setBusy(false);
      setChecking(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(config),
      });
      const payload = await readJson<{
        config?: unknown;
        error?: string;
        passcodeSource?: PasscodeSource;
      }>(response);
      if (!response.ok) {
        throw new Error(failureMessage(response, payload, "Could not save configuration."));
      }
      setConfig(normalizeAppConfig(payload.config));
      setDirty(false);
      await refresh();
      toast.success("Configuration published", "Pricing, flags, and announcements are live.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save configuration.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    try {
      await fetch("/api/admin/session", {
        method: "DELETE",
        credentials: "same-origin",
      });
    } catch {
      // Ignore network failures; local state is cleared regardless.
    }
    setAuthed(false);
    setPasscode("");
    setError(null);
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    if (nextPasscode !== confirmPasscode) {
      setPasswordError("The new passcodes do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      const response = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ current: currentPasscode, next: nextPasscode }),
      });
      const payload = await readJson<{
        error?: string;
        passcodeSource?: PasscodeSource;
      }>(response);
      if (!response.ok) {
        throw new Error(
          failureMessage(response, payload, "Could not change the passcode."),
        );
      }
      if (payload.passcodeSource) setPasscodeSource(payload.passcodeSource);
      setCurrentPasscode("");
      setNextPasscode("");
      setConfirmPasscode("");
      toast.success("Passcode changed", "Use the new passcode the next time you unlock.");
    } catch (cause) {
      setPasswordError(
        cause instanceof Error ? cause.message : "Could not change the passcode.",
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  const openDeleteAccount = (account: AdminAccount) => {
    setDeleteTarget(account);
    setDeleteConfirm("");
    setDeleteError(null);
  };

  const deleteSelectedAccount = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    if (deleteConfirm.trim().toLowerCase() !== deleteTarget.email.trim().toLowerCase()) {
      setDeleteError("Type the account email exactly to confirm.");
      return;
    }
    setDeleteBusy(true);
    try {
      const response = await fetch("/api/admin/accounts", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          userId: deleteTarget.id,
          email: deleteTarget.email,
        }),
      });
      const payload = await readJson<{ error?: string }>(response);
      if (!response.ok) {
        throw new Error(failureMessage(response, payload, "Could not delete the account."));
      }
      setAccounts((current) => current.filter((account) => account.id !== deleteTarget.id));
      toast.success("Account deleted", `${deleteTarget.email} and their workspace were removed.`);
      setDeleteTarget(null);
    } catch (cause) {
      setDeleteError(
        cause instanceof Error ? cause.message : "Could not delete the account.",
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  const update = <K extends keyof AppConfig>(key: K, value: AppConfig[K]) => {
    setConfig((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  const updateFeature = (key: FeatureKey, tier: "free" | "pro", value: boolean) => {
    setConfig((current) => ({
      ...current,
      features: {
        ...current.features,
        [key]: { ...current.features[key], [tier]: value },
      },
    }));
    setDirty(true);
  };

  const updateMaintenanceTab = (key: MaintenanceTabKey, value: boolean) => {
    setConfig((current) => ({
      ...current,
      maintenanceTabs: { ...current.maintenanceTabs, [key]: value },
    }));
    setDirty(true);
  };

  const setAllMaintenanceTabs = (value: boolean) => {
    setConfig((current) => ({
      ...current,
      maintenanceTabs: MAINTENANCE_TABS.reduce(
        (tabs, tab) => ({ ...tabs, [tab.key]: value }),
        {} as Record<MaintenanceTabKey, boolean>,
      ),
    }));
    setDirty(true);
  };

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-accent" />
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="relative z-10 flex min-h-dvh items-center justify-center px-4 py-10">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute left-1/2 top-0 h-[360px] w-[520px] -translate-x-1/2 rounded-full bg-accent/[0.06] blur-[120px]" />
        </div>
        <div className="relative w-full max-w-[420px]">
          <div className="mb-6 flex flex-col items-center text-center">
            <LogoMark size="lg" />
            <div className="mt-4 flex items-center gap-2">
              <h1 className="text-[21px] font-semibold tracking-[-0.03em] text-fg">Admin console</h1>
              <Badge variant="accent">
                <ShieldCheck className="h-3 w-3" />
                Control room
              </Badge>
            </div>
            <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted">
              A separate host access for pricing, announcements, maintenance, plan limits, and
              feature access. This is not a user account.
            </p>
          </div>

          <Card className="p-5">
            <form onSubmit={unlock} className="space-y-3.5">
              <Field label="Admin passcode" htmlFor="admin-passcode">
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                  <Input
                    id="admin-passcode"
                    type="password"
                    autoComplete="current-password"
                    value={passcode}
                    onChange={(event) => setPasscode(event.target.value)}
                    placeholder="Enter the admin passcode"
                    className="pl-9"
                    required
                  />
                </div>
              </Field>
              {error ? (
                <p
                  className="rounded-lg border border-danger/20 bg-danger/[0.06] px-3 py-2 text-[11px] leading-relaxed text-danger"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}
              <Button type="submit" variant="primary" className="w-full" loading={busy}>
                Unlock console
              </Button>
            </form>
            <div className="mt-4 rounded-lg border border-line/[0.07] bg-white/[0.015] p-2.5">
              <p className="text-[9.5px] leading-relaxed text-faint">
                The passcode is configured by the deployment owner. Ask them for access if you do
                not have it, or set{" "}
                <code className="rounded bg-white/[0.06] px-1 font-mono text-[9px] text-muted">
                  ADMIN_PASSCODE
                </code>{" "}
                in the server environment before deploying.
              </p>
            </div>
          </Card>

          <div className="mt-4 flex items-center justify-between px-1 text-[10px] text-faint">
            <Link href="/app" className="inline-flex items-center gap-1 hover:text-muted">
              <ArrowLeft className="h-3 w-3" />
              Back to workspace
            </Link>
            <span>Separate from user login</span>
          </div>
        </div>
      </div>
    );
  }

  const freeFeatureCount = FEATURE_DEFINITIONS.filter(
    (feature) => config.features[feature.key].free,
  ).length;
  const proFeatureCount = FEATURE_DEFINITIONS.filter(
    (feature) => config.features[feature.key].pro,
  ).length;
  const pausedTabs = MAINTENANCE_TABS.filter((tab) => config.maintenanceTabs[tab.key]);
  const filteredAccounts = accounts.filter((account) =>
    account.email.toLowerCase().includes(accountQuery.trim().toLowerCase()),
  );

  return (
    <div className="relative z-10 min-h-dvh px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1180px] space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LogoMark />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[17px] font-semibold tracking-[-0.02em] text-fg">
                  CampusOS control room
                </h1>
                <Badge variant="accent">ADMIN</Badge>
              </div>
              <p className="mt-0.5 text-[10.5px] text-faint">
                Changes are global product settings, not workspace data.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {passcodeSource === "default" ? (
              <Badge variant="warning">Default passcode</Badge>
            ) : passcodeSource === "stored" ? (
              <Badge variant="success">Custom passcode</Badge>
            ) : passcodeSource === "env" ? (
              <Badge variant="success">Env passcode</Badge>
            ) : (
              <Badge variant="danger">No passcode</Badge>
            )}
            <Button variant="secondary" size="sm" onClick={() => void refresh()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>
              <LogOut className="h-3.5 w-3.5" />
              Lock console
            </Button>
            <Link
              href="/app"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line/[0.08] px-2.5 text-[11px] text-muted hover:text-fg"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Workspace
            </Link>
          </div>
        </header>

        {error ? (
          <div
            className="rounded-xl border border-danger/20 bg-danger/[0.06] px-4 py-3 text-[11px] text-danger"
            role="alert"
          >
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
          <Section
            icon={<Crown className="h-3.5 w-3.5" />}
            title="Pro plan & pricing"
            description="Controls the upgrade page, the Pro badge, and whether complete automation access can be activated."
          >
            <div className="flex items-center justify-between rounded-xl border border-line/[0.07] bg-white/[0.015] px-3 py-2.5">
              <div>
                <p className="text-xs font-medium text-fg">Pro plan available</p>
                <p className="mt-0.5 text-[10px] text-faint">
                  Turn off to pause upgrades without touching existing Pro workspaces.
                </p>
              </div>
              <Switch
                checked={config.proEnabled}
                onChange={(checked) => update("proEnabled", checked)}
                label="Toggle Pro plan availability"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Monthly price" htmlFor="admin-monthly">
                <Input
                  id="admin-monthly"
                  type="number"
                  min={0}
                  step="0.01"
                  value={config.proMonthly}
                  onChange={(event) => update("proMonthly", Number(event.target.value))}
                />
              </Field>
              <Field label="Yearly price" htmlFor="admin-yearly">
                <Input
                  id="admin-yearly"
                  type="number"
                  min={0}
                  step="0.01"
                  value={config.proYearly}
                  onChange={(event) => update("proYearly", Number(event.target.value))}
                />
              </Field>
              <Field label="Currency" htmlFor="admin-currency">
                <Input
                  id="admin-currency"
                  maxLength={3}
                  value={config.currency}
                  onChange={(event) => update("currency", event.target.value.toUpperCase())}
                  placeholder="USD"
                />
              </Field>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-accent/15 bg-accent/[0.04] p-2.5">
              <Cloud className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
              <p className="text-[9.5px] leading-relaxed text-faint">
                No payment processor is connected. Pro activation is a demo entitlement stored in
                each workspace. Add Stripe or Lemon Squeezy before charging real users.
              </p>
            </div>
          </Section>

          <Section
            icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
            title="Plan limits"
            description="Rule and run-history limits for each tier. Set 0 for unlimited."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Free automation limit"
                htmlFor="admin-free-rules"
                hint="0 = unlimited rules."
              >
                <Input
                  id="admin-free-rules"
                  type="number"
                  min={0}
                  max={100}
                  value={config.freeAutomationLimit}
                  onChange={(event) =>
                    update("freeAutomationLimit", Number(event.target.value))
                  }
                />
              </Field>
              <Field
                label="Pro automation limit"
                htmlFor="admin-pro-rules"
                hint="0 = unlimited rules."
              >
                <Input
                  id="admin-pro-rules"
                  type="number"
                  min={0}
                  max={100}
                  value={config.proAutomationLimit}
                  onChange={(event) =>
                    update("proAutomationLimit", Number(event.target.value))
                  }
                />
              </Field>
              <Field
                label="Free run-history limit"
                htmlFor="admin-free-history"
                hint="0 = full history."
              >
                <Input
                  id="admin-free-history"
                  type="number"
                  min={0}
                  max={150}
                  value={config.freeRunHistoryLimit}
                  onChange={(event) =>
                    update("freeRunHistoryLimit", Number(event.target.value))
                  }
                />
              </Field>
              <Field
                label="Pro run-history limit"
                htmlFor="admin-pro-history"
                hint="0 = full history."
              >
                <Input
                  id="admin-pro-history"
                  type="number"
                  min={0}
                  max={150}
                  value={config.proRunHistoryLimit}
                  onChange={(event) =>
                    update("proRunHistoryLimit", Number(event.target.value))
                  }
                />
              </Field>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-line/[0.07] bg-white/[0.015] p-2.5">
              <Settings2 className="mt-0.5 h-3 w-3 shrink-0 text-faint" />
              <p className="text-[9.5px] leading-relaxed text-faint">
                Limits apply immediately after publishing. Existing rules above a lowered limit stay
                saved but cannot be enabled until the workspace is under the limit.
              </p>
            </div>
          </Section>

          <Section
            icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
            title="Feature matrix"
            description="Choose which product features are available on Free and Pro. Changes apply after publishing."
            className="lg:col-span-2"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[11px]">
                <thead>
                  <tr className="border-b border-line/[0.07] text-[9px] uppercase tracking-[0.08em] text-faint">
                    <th className="pb-2 pr-3 font-medium">Feature</th>
                    <th className="w-[120px] px-2 pb-2 text-center font-medium">Free</th>
                    <th className="w-[120px] px-2 pb-2 text-center font-medium">Pro</th>
                  </tr>
                </thead>
                <tbody>
                  {FEATURE_DEFINITIONS.map((feature) => (
                    <tr
                      key={feature.key}
                      className="border-b border-line/[0.05] last:border-0"
                    >
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-fg">{feature.label}</p>
                        <p className="mt-0.5 text-[9.5px] leading-relaxed text-faint">
                          {feature.description}
                        </p>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex justify-center">
                          <Switch
                            checked={config.features[feature.key].free}
                            onChange={(checked) =>
                              updateFeature(feature.key, "free", checked)
                            }
                            label={`${feature.label} on Free`}
                          />
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex justify-center">
                          <Switch
                            checked={config.features[feature.key].pro}
                            onChange={(checked) =>
                              updateFeature(feature.key, "pro", checked)
                            }
                            label={`${feature.label} on Pro`}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{freeFeatureCount} free features</Badge>
              <Badge variant="accent">{proFeatureCount} Pro features</Badge>
              <span className="text-[9.5px] text-faint">
                Disabling a module hides it from the sidebar and shows a lock screen.
              </span>
            </div>
          </Section>

          <Section
            icon={<Wrench className="h-3.5 w-3.5" />}
            title="Tab maintenance"
            description="Take any single tab offline. Visitors see an “under maintenance · coming soon” panel; the rest of the app keeps working."
            className="lg:col-span-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={pausedTabs.length > 0 ? "warning" : "outline"}>
                {pausedTabs.length === 0
                  ? "All tabs live"
                  : `${pausedTabs.length} tab${pausedTabs.length === 1 ? "" : "s"} paused`}
              </Badge>
              <span className="text-[9.5px] text-faint">
                Global maintenance still replaces the entire workspace.
              </span>
              <span className="ml-auto flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setAllMaintenanceTabs(true)}
                  className="rounded-md border border-line/[0.08] px-2 py-1 text-[10px] text-muted transition-colors hover:text-fg"
                >
                  Pause all
                </button>
                <button
                  type="button"
                  onClick={() => setAllMaintenanceTabs(false)}
                  className="rounded-md border border-line/[0.08] px-2 py-1 text-[10px] text-muted transition-colors hover:text-fg"
                >
                  Resume all
                </button>
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {MAINTENANCE_TABS.map((tab) => (
                <div
                  key={tab.key}
                  className={cn(
                    "flex items-start justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors",
                    config.maintenanceTabs[tab.key]
                      ? "border-warning/20 bg-warning/[0.04]"
                      : "border-line/[0.07] bg-white/[0.015]",
                  )}
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-fg">
                      {tab.label}
                      <span className="font-mono text-[9px] font-normal text-faint">
                        {tab.path}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-faint">
                      {tab.description}
                    </p>
                  </div>
                  <Switch
                    checked={config.maintenanceTabs[tab.key]}
                    onChange={(checked) => updateMaintenanceTab(tab.key, checked)}
                    label={`Put ${tab.label} under maintenance`}
                  />
                </div>
              ))}
            </div>
          </Section>

          <Section
            icon={<Megaphone className="h-3.5 w-3.5" />}
            title="Announcement & release notes"
            description="The announcement appears as a dismissible banner. Release notes are shown in Settings and on the Pro page."
          >
            <Field label="Announcement banner" htmlFor="admin-announcement" optional>
              <Textarea
                id="admin-announcement"
                rows={2}
                value={config.announcement}
                onChange={(event) => update("announcement", event.target.value)}
                placeholder="e.g. Supabase sync is now live. Export a backup before migrating."
              />
            </Field>
            <Field label="Release notes" htmlFor="admin-release">
              <Textarea
                id="admin-release"
                rows={5}
                value={config.releaseNotes}
                onChange={(event) => update("releaseNotes", event.target.value)}
              />
            </Field>
            <Field label="App version" htmlFor="admin-version">
              <Input
                id="admin-version"
                value={config.version}
                onChange={(event) => update("version", event.target.value)}
                placeholder="0.2.0"
              />
            </Field>
          </Section>

          <Section
            icon={<KeyRound className="h-3.5 w-3.5" />}
            title="Admin passcode"
            description="Change the passcode used to unlock this console. Other open consoles are signed out and this one receives a fresh session."
          >
            <form onSubmit={changePassword} className="space-y-3">
              <Field label="Current passcode" htmlFor="admin-current-passcode">
                <Input
                  id="admin-current-passcode"
                  type="password"
                  autoComplete="current-password"
                  value={currentPasscode}
                  onChange={(event) => setCurrentPasscode(event.target.value)}
                  required
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="New passcode" htmlFor="admin-next-passcode">
                  <Input
                    id="admin-next-passcode"
                    type="password"
                    autoComplete="new-password"
                    value={nextPasscode}
                    onChange={(event) => setNextPasscode(event.target.value)}
                    required
                  />
                </Field>
                <Field label="Confirm new passcode" htmlFor="admin-confirm-passcode">
                  <Input
                    id="admin-confirm-passcode"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPasscode}
                    onChange={(event) => setConfirmPasscode(event.target.value)}
                    required
                  />
                </Field>
              </div>
              {passwordError ? (
                <p
                  className="rounded-lg border border-danger/20 bg-danger/[0.06] px-3 py-2 text-[11px] leading-relaxed text-danger"
                  role="alert"
                >
                  {passwordError}
                </p>
              ) : null}
              <Button type="submit" variant="secondary" loading={passwordBusy}>
                <KeyRound className="h-4 w-4" />
                Change passcode
              </Button>
              <p className="text-[9.5px] leading-relaxed text-faint">
                Use at least 8 characters with one letter and one number. Changing the passcode
                stores a salted hash on the server and rotates the session signing key.
              </p>
            </form>
          </Section>

          <Section
            icon={<Wrench className="h-3.5 w-3.5" />}
            title="Maintenance & controls"
            description="Maintenance replaces the workspace for every user except this admin console."
          >
            <div className="flex items-center justify-between rounded-xl border border-warning/15 bg-warning/[0.035] px-3 py-2.5">
              <div>
                <p className="text-xs font-medium text-fg">Maintenance mode</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-faint">
                  Users see a maintenance screen. The admin console stays reachable.
                </p>
              </div>
              <Switch
                checked={config.maintenanceMode}
                onChange={(checked) => update("maintenanceMode", checked)}
                label="Toggle maintenance mode"
              />
            </div>

            <div className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
                <Settings2 className="h-3.5 w-3.5 text-faint" />
                How this console works
              </p>
              <ul className="mt-1.5 space-y-1 text-[10px] leading-relaxed text-faint">
                <li>• Config is stored server-side in Supabase or .data/app-config.json.</li>
                <li>• The passcode is exchanged for an HttpOnly session cookie.</li>
                <li>• This is a demo admin surface, not a full staff/roles system.</li>
              </ul>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-success/15 bg-success/[0.04] p-2.5">
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-success" />
              <p className="text-[9.5px] leading-relaxed text-faint">
                Version <span className="font-mono text-muted">{config.version}</span> · changes are
                published instantly after saving.
              </p>
            </div>
          </Section>

          <Section
            icon={<Inbox className="h-3.5 w-3.5" />}
            title="Reports inbox"
            description="Contact messages and issue reports submitted from the public About page. Visible only inside this private console."
            className="lg:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10.5px] text-faint">
                {reports.length === 1 ? "1 submission" : `${reports.length} submissions`}
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void loadReports()}
                loading={reportsBusy}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh inbox
              </Button>
            </div>

            {reportsError ? (
              <p
                className="rounded-lg border border-danger/20 bg-danger/[0.06] px-3 py-2 text-[11px] text-danger"
                role="alert"
              >
                {reportsError}
              </p>
            ) : null}

            {reports.length === 0 && !reportsBusy ? (
              <div className="rounded-xl border border-dashed border-line/[0.1] px-4 py-8 text-center">
                <Mail className="mx-auto h-5 w-5 text-faint" />
                <p className="mt-2 text-[11.5px] text-muted">No messages yet.</p>
                <p className="mt-1 text-[10px] text-faint">
                  Submissions from the About page will appear here.
                </p>
              </div>
            ) : null}

            {reports.length > 0 ? (
              <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
                {reports.map((report) => (
                  <article
                    key={report.id}
                    className="rounded-xl border border-line/[0.07] bg-white/[0.015] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Badge
                          variant={
                            report.kind === "bug"
                              ? "danger"
                              : report.kind === "feature"
                                ? "accent"
                                : "neutral"
                          }
                        >
                          {REPORT_LABELS[report.kind] ?? report.kind}
                        </Badge>
                        <span className="truncate text-[11px] font-medium text-fg">
                          {report.name || "Anonymous"}
                        </span>
                        {report.email ? (
                          <a
                            href={`mailto:${report.email}`}
                            className="truncate text-[10px] text-accent hover:underline"
                          >
                            {report.email}
                          </a>
                        ) : null}
                      </div>
                      <span className="shrink-0 font-mono text-[9px] text-faint">
                        {new Date(report.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-muted">
                      {report.message}
                    </p>
                    {report.page ? (
                      <p className="mt-1.5 font-mono text-[9px] text-faint">
                        Page: {report.page}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : null}
          </Section>

          <Section
            icon={<Users className="h-3.5 w-3.5" />}
            title="Accounts"
            description="Every Supabase login, newest first. Deleting an account also deletes its workspace through the database cascade."
            className="lg:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10.5px] text-faint">
                {accounts.length === 1 ? "1 account" : `${accounts.length} accounts`}
                {accountQuery.trim() && filteredAccounts.length !== accounts.length
                  ? ` · ${filteredAccounts.length} match`
                  : ""}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={accountQuery}
                  onChange={(event) => setAccountQuery(event.target.value)}
                  placeholder="Search by email…"
                  aria-label="Search accounts by email"
                  className="h-8 w-[200px] text-[11px]"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void loadAccounts()}
                  loading={accountsBusy}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </Button>
              </div>
            </div>

            {accountsError ? (
              <p
                className="rounded-lg border border-danger/20 bg-danger/[0.06] px-3 py-2 text-[11px] text-danger"
                role="alert"
              >
                {accountsError}
              </p>
            ) : null}

            {accounts.length === 0 && !accountsBusy ? (
              <div className="rounded-xl border border-dashed border-line/[0.1] px-4 py-8 text-center">
                <Users className="mx-auto h-5 w-5 text-faint" />
                <p className="mt-2 text-[11.5px] text-muted">No accounts yet.</p>
                <p className="mt-1 text-[10px] text-faint">
                  Accounts appear here after someone creates one on the login page.
                </p>
              </div>
            ) : null}

            {filteredAccounts.length > 0 ? (
              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {filteredAccounts.map((account) => (
                  <article
                    key={account.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/[0.07] bg-white/[0.015] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[11.5px] font-medium text-fg">
                          {account.email}
                        </span>
                        {account.confirmedAt ? (
                          <Badge variant="success">Verified</Badge>
                        ) : (
                          <Badge variant="warning">Unverified</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[9.5px] text-faint">
                        Joined{" "}
                        {account.createdAt
                          ? new Date(account.createdAt).toLocaleDateString()
                          : "unknown"}
                        {" · "}
                        Last seen{" "}
                        {account.lastSignInAt
                          ? new Date(account.lastSignInAt).toLocaleDateString()
                          : "never"}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-danger/10 hover:text-danger"
                      onClick={() => openDeleteAccount(account)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </article>
                ))}
              </div>
            ) : null}

            {accounts.length > 0 && filteredAccounts.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line/[0.1] px-3 py-6 text-center text-[10.5px] text-faint">
                No account matches “{accountQuery.trim()}”.
              </p>
            ) : null}
          </Section>

          <Section
            icon={<ShieldCheck className="h-3.5 w-3.5" />}
            title="Publish"
            description="Review the summary, then publish. This updates the live app configuration."
          >
            <div className="space-y-2 rounded-xl border border-line/[0.07] bg-white/[0.015] p-3 text-[10.5px]">
              <div className="flex justify-between gap-3">
                <span className="text-faint">Plan</span>
                <span className="text-muted">
                  {config.proEnabled ? "Pro available" : "Upgrades paused"} ·{" "}
                  {config.currency} {config.proMonthly}/mo · {config.currency} {config.proYearly}/yr
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Rules</span>
                <span className="text-muted">
                  Free {config.freeAutomationLimit === 0 ? "∞" : config.freeAutomationLimit} · Pro{" "}
                  {config.proAutomationLimit === 0 ? "∞" : config.proAutomationLimit}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">History</span>
                <span className="text-muted">
                  Free {config.freeRunHistoryLimit === 0 ? "full" : config.freeRunHistoryLimit} · Pro{" "}
                  {config.proRunHistoryLimit === 0 ? "full" : config.proRunHistoryLimit}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Features</span>
                <span className="text-muted">
                  {freeFeatureCount} free · {proFeatureCount} Pro
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Maintenance</span>
                <span className={cn("text-muted", config.maintenanceMode && "text-warning")}>
                  {config.maintenanceMode ? "ON" : "OFF"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Paused tabs</span>
                <span
                  className={cn(
                    "truncate text-muted",
                    pausedTabs.length > 0 && "text-warning",
                  )}
                >
                  {pausedTabs.length === 0
                    ? "None"
                    : pausedTabs.map((tab) => tab.label).join(", ")}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Announcement</span>
                <span className="truncate text-muted">{config.announcement || "None"}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => void save()} loading={busy} disabled={!dirty}>
                <Save className="h-4 w-4" />
                {dirty ? "Publish changes" : "No changes to publish"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setConfig(DEFAULT_APP_CONFIG);
                  setDirty(true);
                }}
              >
                Reset to defaults
              </Button>
            </div>
            <p className="text-[9.5px] leading-relaxed text-faint">
              This is the separate host access. Share the URL with trusted maintainers only, and set
              a strong ADMIN_PASSCODE in production.
            </p>
          </Section>
        </div>

        <Modal
          open={!!deleteTarget}
          onClose={() => {
            if (!deleteBusy) setDeleteTarget(null);
          }}
          size="sm"
          title="Delete this account?"
          description={`This permanently deletes ${deleteTarget?.email ?? "the account"} and its entire workspace: tasks, subjects, projects, notes, events, and automations. There is no undo.`}
          footer={
            <>
              <Button
                variant="ghost"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteBusy}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => void deleteSelectedAccount()}
                loading={deleteBusy}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete account
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <div className="rounded-lg border border-danger/20 bg-danger/[0.05] px-3 py-2 text-[10.5px] leading-relaxed text-muted">
              The user is signed out everywhere on their next request. Their workspace row is
              removed by the database cascade.
            </div>
            <Field
              label="Type the account email to confirm"
              htmlFor="admin-delete-email"
              hint={deleteTarget?.email}
              error={deleteError ?? undefined}
            >
              <Input
                id="admin-delete-email"
                type="email"
                autoComplete="off"
                value={deleteConfirm}
                onChange={(event) => {
                  setDeleteConfirm(event.target.value);
                  setDeleteError(null);
                }}
                placeholder="account@example.com"
                invalid={!!deleteError}
              />
            </Field>
          </div>
        </Modal>
      </div>
    </div>
  );
}
