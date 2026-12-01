"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  FolderCheck,
  Gauge,
  GraduationCap,
  History,
  Library,
  ListFilter,
  LockKeyhole,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCampus } from "@/hooks/use-campus-store";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  FEATURE_DEFINITIONS,
  formatPrice,
  formatRuleLimit,
  type FeatureKey,
} from "@/lib/app-config";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const FEATURE_ICONS: Record<FeatureKey, LucideIcon> = {
  automations: Workflow,
  exam_radar: GraduationCap,
  project_completion: FolderCheck,
  priority_filter: Gauge,
  subject_filter: ListFilter,
  full_history: History,
  assistant: Sparkles,
  notes: NotebookPen,
  resources: Library,
};

export default function ProPage() {
  const { data, actions } = useCampus();
  const { config } = useAppConfig();
  const toast = useToast();
  const [confirmDowngrade, setConfirmDowngrade] = useState(false);
  if (!data) return null;

  const plan = data.settings.plan;
  const isPro = plan.tier === "pro";
  const freeRules = config.freeAutomationLimit;
  const proRules = config.proAutomationLimit;
  const freeHistory = config.freeRunHistoryLimit;
  const proHistory = config.proRunHistoryLimit;
  const planRules = isPro ? proRules : freeRules;
  const planHistory = isPro ? proHistory : freeHistory;
  const freeFeatures = FEATURE_DEFINITIONS.filter(
    (feature) => config.features[feature.key].free,
  );
  const proFeatures = FEATURE_DEFINITIONS.filter(
    (feature) => config.features[feature.key].pro,
  );
  const proOnly = FEATURE_DEFINITIONS.filter(
    (feature) => config.features[feature.key].pro && !config.features[feature.key].free,
  );

  const activate = () => {
    if (!config.proEnabled) {
      toast.error("Pro is currently paused", "New activations are disabled right now.");
      return;
    }
    actions.upgradeToPro();
    toast.success("Pro activated", "Complete automation access is now unlocked.");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="CampusOS Pro"
        description="Complete automation access for people who want the workspace to run itself. No payment is processed in this demo."
        actions={
          <Link
            href="/automations"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line/[0.08] px-2.5 text-[11px] text-muted hover:text-fg"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Automations
          </Link>
        }
      />

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/[0.07] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/20 bg-accent/[0.07] text-accent">
              <Crown className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[13px] font-semibold text-fg">Pro features</h2>
              <p className="mt-0.5 text-[10.5px] text-faint">
                Unlocked when this workspace is on the Pro tier.
              </p>
            </div>
          </div>
          <Badge variant="accent">{formatRuleLimit(proRules)} rules</Badge>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {proOnly.map((feature) => {
            const Icon = FEATURE_ICONS[feature.key];
            return (
              <div
                key={feature.key}
                className="rounded-xl border border-line/[0.06] bg-white/[0.015] p-3"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/10 text-accent">
                  <Icon className="h-3 w-3" />
                </span>
                <p className="mt-2 text-[11.5px] font-medium text-fg">{feature.label}</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-faint">
                  {feature.description}
                </p>
              </div>
            );
          })}
          <div className="rounded-xl border border-line/[0.06] bg-white/[0.015] p-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/10 text-accent">
              <History className="h-3 w-3" />
            </span>
            <p className="mt-2 text-[11.5px] font-medium text-fg">Run history</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-faint">
              {proHistory === 0
                ? "Keep the complete audit trail of fired and skipped runs."
                : `See the latest ${proHistory} runs on the Pro tier.`}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Card className="overflow-hidden p-0">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/[0.07] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/20 bg-accent/[0.07] text-accent">
                  <Crown className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[13px] font-semibold text-fg">Plan comparison</h2>
                  <p className="mt-0.5 text-[10.5px] text-faint">
                    Feature access and limits are controlled by the workspace owner.
                  </p>
                </div>
              </div>
              <Badge variant={isPro ? "accent" : "outline"}>
                {isPro ? "Your plan: Pro" : "Your plan: Free"}
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-line/[0.07] text-[9px] uppercase tracking-[0.08em] text-faint">
                    <th className="px-4 py-2 font-medium">Feature</th>
                    <th className="px-2 py-2 text-center font-medium">Free</th>
                    <th className="px-2 py-2 text-center font-medium">Pro</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-line/[0.05]">
                    <td className="px-4 py-2 text-muted">Automation rules</td>
                    <td className="px-2 py-2 text-center text-muted">
                      {formatRuleLimit(freeRules)}
                    </td>
                    <td className="px-2 py-2 text-center text-muted">
                      {formatRuleLimit(proRules)}
                    </td>
                  </tr>
                  <tr className="border-b border-line/[0.05]">
                    <td className="px-4 py-2 text-muted">Run history</td>
                    <td className="px-2 py-2 text-center text-muted">
                      {formatRuleLimit(freeHistory)}
                    </td>
                    <td className="px-2 py-2 text-center text-muted">
                      {formatRuleLimit(proHistory)}
                    </td>
                  </tr>
                  {FEATURE_DEFINITIONS.map((feature) => {
                    const Icon = FEATURE_ICONS[feature.key];
                    const free = config.features[feature.key].free;
                    const pro = config.features[feature.key].pro;
                    return (
                      <tr key={feature.key} className="border-b border-line/[0.05] last:border-0">
                        <td className="px-4 py-2.5">
                          <div className="flex items-start gap-2">
                            <Icon className="mt-0.5 h-3 w-3 shrink-0 text-faint" />
                            <div>
                              <p className="font-medium text-fg">{feature.label}</p>
                              <p className="mt-0.5 text-[9.5px] leading-relaxed text-faint">
                                {feature.description}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          {free ? (
                            <Check className="mx-auto h-3.5 w-3.5 text-success" />
                          ) : (
                            <X className="mx-auto h-3.5 w-3.5 text-faint" />
                          )}
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          {pro ? (
                            <Check className="mx-auto h-3.5 w-3.5 text-accent" />
                          ) : (
                            <X className="mx-auto h-3.5 w-3.5 text-faint" />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-semibold text-fg">Free</h3>
                <Badge variant="outline">Included</Badge>
              </div>
              <p className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-fg">$0</p>
              <p className="text-[10px] text-faint">forever</p>
              <ul className="mt-4 space-y-2">
                <li className="flex items-start gap-2 text-[11px] text-muted">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                  {formatRuleLimit(freeRules)} automation rules
                </li>
                <li className="flex items-start gap-2 text-[11px] text-muted">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                  {freeHistory === 0 ? "Full run history" : `Latest ${freeHistory} runs`}
                </li>
                {freeFeatures.map((feature) => (
                  <li key={feature.key} className="flex items-start gap-2 text-[11px] text-muted">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                    {feature.label}
                  </li>
                ))}
              </ul>
              {!isPro ? (
                <Button variant="secondary" className="mt-4 w-full" disabled>
                  Current plan
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  className="mt-4 w-full text-danger hover:bg-danger/10 hover:text-danger"
                  onClick={() => setConfirmDowngrade(true)}
                >
                  Switch back to Free
                </Button>
              )}
            </Card>

            <Card className="relative overflow-hidden border-accent/25 p-4">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/10 blur-3xl" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-fg">
                    <Crown className="h-3.5 w-3.5 text-accent" />
                    Pro
                  </h3>
                  <Badge variant="accent">{config.proEnabled ? "Available" : "Paused"}</Badge>
                </div>
                <p className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-fg">
                  {formatPrice(config.proMonthly, config.currency)}
                  <span className="ml-1 text-[11px] font-normal text-faint">/ month</span>
                </p>
                <p className="text-[10px] text-faint">
                  or {formatPrice(config.proYearly, config.currency)} / year
                </p>
                <ul className="mt-4 space-y-2">
                  <li className="flex items-start gap-2 text-[11px] text-muted">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    {formatRuleLimit(proRules)} automation rules
                  </li>
                  <li className="flex items-start gap-2 text-[11px] text-muted">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    {proHistory === 0 ? "Full run history" : `Latest ${proHistory} runs`}
                  </li>
                  {proFeatures.map((feature) => (
                    <li key={feature.key} className="flex items-start gap-2 text-[11px] text-muted">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                      {feature.label}
                    </li>
                  ))}
                </ul>
                {isPro ? (
                  <Button variant="primary" className="mt-4 w-full" disabled>
                    <ShieldCheck className="h-4 w-4" />
                    Pro active
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    className="mt-4 w-full"
                    onClick={activate}
                    disabled={!config.proEnabled}
                  >
                    <Sparkles className="h-4 w-4" />
                    Activate demo Pro
                  </Button>
                )}
                <p className="mt-2 text-center text-[9px] leading-relaxed text-faint">
                  Demo activation only. No card, invoice, or payment is processed.
                </p>
              </div>
            </Card>
          </div>
        </div>

        <aside className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <LockKeyhole className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-fg">Your plan</p>
                <p className="text-[9.5px] text-faint">
                  {isPro ? "Pro · owner-controlled access" : "Free · core workspace"}
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-2 rounded-xl border border-line/[0.06] bg-white/[0.015] p-3 text-[10.5px]">
              <div className="flex justify-between gap-3">
                <span className="text-faint">Tier</span>
                <span className="font-medium text-fg">{isPro ? "Pro" : "Free"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Automation rules</span>
                <span className="text-muted">
                  {data.automations.length} /{" "}
                  {planRules === 0 ? "unlimited" : planRules}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Run history</span>
                <span className="text-muted">
                  {planHistory === 0 ? "Full" : `Latest ${planHistory}`}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-faint">Activated</span>
                <span className="text-muted">
                  {plan.activatedAt ? formatDate(plan.activatedAt.slice(0, 10)) : "—"}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">
              Plan controls
            </p>
            <p className="mt-2 text-[10.5px] leading-relaxed text-faint">
              The workspace owner controls rule limits, run history, and which modules are
              available on Free and Pro. Your plan badge shows the active tier; disabled features
              explain themselves when you open them.
            </p>
            <Link
              href="/automations"
              className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] text-accent hover:text-accent/80"
            >
              Open automations
              <ArrowRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card className="p-4">
            <div className="flex items-start gap-2">
              <X className="mt-0.5 h-3 w-3 shrink-0 text-faint" />
              <p className="text-[10px] leading-relaxed text-faint">
                No real billing is connected. To sell Pro, add a checkout provider and verify
                entitlements server-side; the current activation is a local demo flag.
              </p>
            </div>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDowngrade}
        onClose={() => setConfirmDowngrade(false)}
        onConfirm={() => {
          actions.downgradeToFree();
          setConfirmDowngrade(false);
          toast.success("Switched to Free", "Your rules were kept but paused.");
        }}
        title="Switch back to Free?"
        description="Complete automation access ends. Existing rules are kept but paused, so you can re-enable up to the free plan's limits or upgrade again later."
        confirmLabel="Switch to Free"
        tone="danger"
      />
    </div>
  );
}
