"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlarmClock,
  CalendarClock,
  CheckCircle2,
  Crown,
  FolderCheck,
  GraduationCap,
  History,
  Info,
  MinusCircle,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Trash2,
  Workflow,
  XCircle,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Automation, TriggerType } from "@/types";
import { cn, timeAgo } from "@/lib/utils";
import {
  ACTION_LABELS,
  TRIGGER_LABELS,
} from "@/lib/services/automation-engine";
import { useCampus, useCampusData } from "@/hooks/use-campus-store";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { automationEntitlements, formatRuleLimit } from "@/lib/app-config";
import { useToast } from "@/components/providers/toast-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AutomationFormModal } from "@/components/automations/automation-form-modal";

const TRIGGER_ICONS: Record<TriggerType, LucideIcon> = {
  task_overdue: AlarmClock,
  task_due_soon: CalendarClock,
  exam_soon: GraduationCap,
  project_all_tasks_done: FolderCheck,
};

type AutomationTab = "rules" | "history";

export function AutomationsView() {
  const data = useCampusData();
  const { actions } = useCampus();
  const { config } = useAppConfig();
  const toast = useToast();
  const searchParams = useSearchParams();
  const sp = searchParams.toString();
  const handledParam = useRef("");
  const isPro = data.settings.plan.tier === "pro";
  const entitlements = automationEntitlements(config, data.settings.plan.tier);
  const ruleLimit = entitlements.limit;
  const atLimit = ruleLimit > 0 && data.automations.length >= ruleLimit;
  const lockedFeatures = [
    !entitlements.examRadar ? "exam radar" : null,
    !entitlements.projectCompletion ? "project completion" : null,
    !entitlements.priorityFilter || !entitlements.subjectFilter ? "filters" : null,
    !entitlements.fullHistory ? "full history" : null,
  ].filter(Boolean) as string[];

  const [tab, setTab] = useState<AutomationTab>("rules");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Automation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Automation | null>(null);

  useEffect(() => {
    if (!sp || handledParam.current === sp) return;
    handledParam.current = sp;
    const params = new URLSearchParams(sp);
    if (params.get("new")) {
      setEditing(null);
      setFormOpen(true);
    }
    const automationParam = params.get("automation");
    if (automationParam) {
      const automation = data.automations.find((item) => item.id === automationParam);
      if (automation) {
        setEditing(automation);
        setFormOpen(true);
      }
    }
  }, [sp, data.automations]);

  const enabledCount = data.automations.filter((automation) => automation.enabled).length;
  const automationNotifications = data.notifications.filter(
    (notification) => notification.kind === "automation",
  ).length;

  const sortedRuns = useMemo(
    () => [...data.runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [data.runs],
  );
  const visibleRuns =
    entitlements.historyLimit > 0
      ? sortedRuns.slice(0, entitlements.historyLimit)
      : sortedRuns;

  const subjectName = (subjectId: string | null) =>
    subjectId ? data.subjects.find((subject) => subject.id === subjectId)?.name ?? null : null;

  const usesLockedFeature = (automation: Automation): boolean =>
    (!entitlements.examRadar && automation.trigger === "exam_soon") ||
    (!entitlements.projectCompletion &&
      (automation.trigger === "project_all_tasks_done" ||
        automation.action === "complete_project")) ||
    (!entitlements.priorityFilter && automation.condition.priority !== "any") ||
    (!entitlements.subjectFilter && automation.condition.subjectId !== null);

  const conditionSummary = (automation: Automation): string => {
    const { condition } = automation;
    const parts: string[] = [];
    if (automation.trigger === "task_due_soon" || automation.trigger === "exam_soon") {
      parts.push(`within ${condition.days} ${condition.days === 1 ? "day" : "days"}`);
    }
    if (automation.trigger === "task_overdue" || automation.trigger === "task_due_soon") {
      parts.push(condition.priority === "any" ? "any priority" : `${condition.priority} priority`);
      const subject = subjectName(condition.subjectId);
      if (subject) parts.push(subject);
    }
    if (automation.trigger === "project_all_tasks_done") {
      parts.push("every task complete");
    }
    return parts.join(" · ") || "No extra filters";
  };

  const runAll = () => {
    const result = actions.runAutomations(true);
    if (result.fired > 0) {
      toast.success(
        `${result.fired} ${result.fired === 1 ? "automation fired" : "automations fired"}`,
        "Check notifications and the history tab.",
      );
    } else if (result.changed) {
      toast.info("No rules matched", "A skipped run was recorded in the history tab.");
    } else {
      toast.info("Nothing to run", "Enable a rule or add an automation first.");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Automations"
        description="Small, transparent rules that watch your workspace and act when something needs attention."
        actions={
          <>
            <Button variant="secondary" onClick={runAll} disabled={enabledCount === 0}>
              <Play className="h-4 w-4" />
              Run now
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              disabled={atLimit}
              title={
                atLimit
                  ? `${isPro ? "Pro" : "Free"} plan allows ${formatRuleLimit(ruleLimit)} rules.`
                  : undefined
              }
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              New automation
            </Button>
          </>
        }
      />

      {!isPro || lockedFeatures.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/20 bg-accent/[0.05] px-4 py-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <Crown className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div>
              <p className="text-xs font-medium text-fg">
                {isPro ? "Pro" : "Free"} plan · {data.automations.length} of{" "}
                {formatRuleLimit(ruleLimit).toLowerCase()} automation rules
              </p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                {lockedFeatures.length > 0
                  ? `${lockedFeatures.join(", ")} unavailable on this plan.`
                  : "All automation features are enabled on this plan."}
              </p>
            </div>
          </div>
          {isPro ? (
            <span className="shrink-0 text-[10px] text-faint">Managed by owner</span>
          ) : (
            <Link
              href="/pro"
              className="shrink-0 rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-[10.5px] font-medium text-accent hover:bg-accent/15"
            >
              Upgrade to Pro
            </Link>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-accent/15 bg-accent/[0.035] px-4 py-2.5">
          <Crown className="h-3.5 w-3.5 text-accent" />
          <p className="text-[10.5px] text-muted">
            Pro is active · all automation features are enabled.
          </p>
        </div>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-accent/15 bg-accent/[0.04] px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <div className="min-w-0">
          <p className="text-xs font-medium text-fg">Foreground engine — no background service</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            Rules are evaluated when CampusOS opens, shortly after your data changes, and when you
            press <span className="font-medium text-fg">Run now</span>. Nothing runs while the app is
            closed, and repeated alerts are deduplicated. This is a local demo, not a cloud cron.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.09em] text-faint">
            <Zap className="h-3 w-3" /> Enabled
          </p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{enabledCount}</p>
          <p className="mt-0.5 text-[10px] text-faint">of {data.automations.length} rules</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Runs recorded</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">{data.runs.length}</p>
          <p className="mt-0.5 text-[10px] text-faint">kept in history</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Notifications</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">
            {automationNotifications}
          </p>
          <p className="mt-0.5 text-[10px] text-faint">generated by rules</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Last activity</p>
          <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-fg">
            {sortedRuns[0] ? timeAgo(sortedRuns[0].createdAt) : "—"}
          </p>
          <p className="mt-0.5 text-[10px] text-faint">
            {sortedRuns[0] ? sortedRuns[0].automationName : "no runs yet"}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={(value) => setTab(value as AutomationTab)}
          tabs={[
            { value: "rules", label: "Rules", count: data.automations.length },
            { value: "history", label: "History", count: data.runs.length },
          ]}
        />
        <p className="text-[10.5px] text-faint">
          {enabledCount === 0
            ? "No rules are enabled"
            : `${enabledCount} ${enabledCount === 1 ? "rule is" : "rules are"} watching your workspace`}
        </p>
      </div>

      {tab === "rules" ? (
        data.automations.length === 0 ? (
          <Card className="p-4">
            <EmptyState
              icon={Workflow}
              title="No automations yet"
              description="Start with something simple: flag overdue tasks, warn you about exams, or close projects automatically."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create your first rule
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-3.5 lg:grid-cols-2">
            {data.automations.map((automation) => {
              const Icon = TRIGGER_ICONS[automation.trigger];
              return (
                <Card
                  key={automation.id}
                  className={cn(
                    "p-4 transition-colors",
                    automation.enabled ? "border-line/[0.08]" : "opacity-75",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent/20 bg-accent/[0.07] text-accent">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="truncate text-[13px] font-semibold text-fg">{automation.name}</h3>
                          <Badge variant={automation.enabled ? "accent" : "outline"}>
                            {automation.enabled ? "Enabled" : "Paused"}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-faint">
                          {automation.lastRunAt
                            ? `Last fired ${timeAgo(automation.lastRunAt)}`
                            : "Not fired yet"}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Switch
                        checked={automation.enabled}
                        onChange={(checked) => {
                          if (checked && usesLockedFeature(automation)) {
                            toast.error(
                              isPro ? "Feature unavailable" : "Pro rule",
                              isPro
                                ? "This rule uses a feature the workspace owner disabled for Pro."
                                : "This rule uses a Pro trigger, filter, or action. Upgrade to enable it.",
                            );
                            return;
                          }
                          if (
                            checked &&
                            ruleLimit > 0 &&
                            enabledCount >= ruleLimit
                          ) {
                            toast.error(
                              "Rule limit reached",
                              `Pause another rule or upgrade to enable more than ${formatRuleLimit(ruleLimit)}.`,
                            );
                            return;
                          }
                          actions.updateAutomation(automation.id, { enabled: checked });
                          toast.success(
                            checked ? "Automation enabled" : "Automation paused",
                            automation.name,
                          );
                        }}
                        label={`Toggle ${automation.name}`}
                      />
                      <Dropdown
                        align="end"
                        label={`Actions for ${automation.name}`}
                        trigger={
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg text-faint hover:bg-white/[0.06] hover:text-fg">
                            <MoreHorizontal className="h-4 w-4" />
                          </span>
                        }
                      >
                        <DropdownItem
                          icon={<Pencil />}
                          onClick={() => {
                            setEditing(automation);
                            setFormOpen(true);
                          }}
                        >
                          Edit rule
                        </DropdownItem>
                        <DropdownItem
                          icon={<Play />}
                          onClick={runAll}
                        >
                          Run all rules now
                        </DropdownItem>
                        <DropdownSeparator />
                        <DropdownItem
                          icon={<Trash2 />}
                          danger
                          onClick={() => setDeleteTarget(automation)}
                        >
                          Delete rule
                        </DropdownItem>
                      </Dropdown>
                    </div>
                  </div>

                  <div className="mt-3.5 space-y-2 rounded-xl border border-line/[0.06] bg-white/[0.015] p-3">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 w-[52px] shrink-0 font-mono text-[8.5px] uppercase tracking-[0.08em] text-faint">
                        Trigger
                      </span>
                      <span className="text-[11px] leading-relaxed text-muted">
                        {TRIGGER_LABELS[automation.trigger]}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 w-[52px] shrink-0 font-mono text-[8.5px] uppercase tracking-[0.08em] text-faint">
                        When
                      </span>
                      <span className="text-[11px] leading-relaxed text-muted">
                        {conditionSummary(automation)}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 w-[52px] shrink-0 font-mono text-[8.5px] uppercase tracking-[0.08em] text-faint">
                        Action
                      </span>
                      <span className="text-[11px] leading-relaxed text-muted">
                        {ACTION_LABELS[automation.action]}
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : sortedRuns.length === 0 ? (
        <Card className="p-4">
          <EmptyState
            icon={History}
            title="No runs yet"
            description="Run your rules manually or change some data. Each evaluation that fires or is manually skipped is recorded here."
            action={
              <Button variant="secondary" size="sm" onClick={runAll} disabled={enabledCount === 0}>
                <Play className="h-3.5 w-3.5" />
                Run now
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-line/[0.07] px-4 py-3">
            <div>
              <h2 className="text-[13px] font-semibold text-fg">Run history</h2>
              <p className="mt-0.5 text-[10.5px] text-faint">
                Newest first · the last 150 runs are kept
              </p>
            </div>
            <Badge variant="outline">{data.runs.length} total</Badge>
          </div>
          <div className="divide-y divide-line/[0.05]">
            {visibleRuns.map((run) => (
              <div key={run.id} className="flex items-start gap-3 px-4 py-3">
                <span
                  className={cn(
                    "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
                    run.status === "success"
                      ? "bg-success/10 text-success"
                      : run.status === "skipped"
                        ? "bg-white/[0.05] text-faint"
                        : "bg-danger/10 text-danger",
                  )}
                >
                  {run.status === "success" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : run.status === "skipped" ? (
                    <MinusCircle className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[12px] font-medium text-fg">
                      {run.automationName}
                    </span>
                    <Badge
                      variant={
                        run.status === "success"
                          ? "success"
                          : run.status === "error"
                            ? "danger"
                            : "outline"
                      }
                    >
                      {run.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{run.message}</p>
                </div>
                <span className="shrink-0 font-mono text-[9.5px] text-faint">
                  {timeAgo(run.createdAt)}
                </span>
              </div>
            ))}
          </div>
          {entitlements.historyLimit > 0 &&
          sortedRuns.length > visibleRuns.length ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/[0.06] px-4 py-2.5">
              <p className="text-[10px] text-faint">
                {isPro
                  ? `The workspace owner limited history to the latest ${entitlements.historyLimit} runs.`
                  : `Free plan shows the latest ${entitlements.historyLimit} runs. Pro keeps the full history.`}
              </p>
              {isPro ? null : (
                <Link
                  href="/pro"
                  className="rounded-md border border-accent/25 px-2 py-1 text-[10px] font-medium text-accent hover:bg-accent/10"
                >
                  Upgrade to Pro
                </Link>
              )}
            </div>
          ) : null}
        </Card>
      )}

      <AutomationFormModal open={formOpen} onClose={() => setFormOpen(false)} automation={editing} />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            actions.deleteAutomation(deleteTarget.id);
            toast.success("Automation deleted", deleteTarget.name);
          }
          setDeleteTarget(null);
        }}
        title="Delete this automation?"
        description={
          deleteTarget
            ? `“${deleteTarget.name}” and its run history will be permanently removed. Notifications it already created will stay. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete automation"
      />
    </div>
  );
}
