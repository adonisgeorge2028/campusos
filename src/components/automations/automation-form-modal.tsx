"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown } from "lucide-react";
import type { Automation } from "@/types";
import type { AutomationFormValues } from "@/lib/validation";
import { automationFormSchema, parseWithSchema } from "@/lib/validation";
import { useCampus } from "@/hooks/use-campus-store";
import { useAppConfig } from "@/components/providers/app-config-provider";
import { useToast } from "@/components/providers/toast-provider";
import { automationEntitlements, formatRuleLimit } from "@/lib/app-config";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Switch } from "@/components/ui/checkbox";
import { TRIGGER_LABELS, ACTION_LABELS } from "@/lib/services/automation-engine";

function defaultValues(): AutomationFormValues {
  return {
    name: "",
    trigger: "task_due_soon",
    action: "notify",
    days: 2,
    priority: "any",
    subjectId: null,
    enabled: true,
  };
}

const TRIGGERS = Object.keys(TRIGGER_LABELS) as Array<keyof typeof TRIGGER_LABELS>;

export function AutomationFormModal({
  open,
  onClose,
  automation = null,
}: {
  open: boolean;
  onClose: () => void;
  automation?: Automation | null;
}) {
  const { data, actions } = useCampus();
  const { config } = useAppConfig();
  const toast = useToast();
  const [values, setValues] = useState<AutomationFormValues>(defaultValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const isPro = data?.settings.plan.tier === "pro";
  const entitlements = automationEntitlements(config, isPro ? "pro" : "free");
  const limit = entitlements.limit;
  const atLimit =
    !automation && limit > 0 && (data?.automations.length ?? 0) >= limit;
  const lockedFeatures = [
    !entitlements.examRadar ? "exam radar" : null,
    !entitlements.projectCompletion ? "project completion" : null,
    !entitlements.priorityFilter || !entitlements.subjectFilter ? "filters" : null,
  ].filter(Boolean) as string[];

  useEffect(() => {
    if (!open) return;
    if (automation) {
      setValues({
        name: automation.name,
        trigger: automation.trigger,
        action: automation.action,
        days: automation.condition.days,
        priority: automation.condition.priority,
        subjectId: automation.condition.subjectId,
        enabled: automation.enabled,
      });
    } else {
      setValues(defaultValues());
    }
    setErrors({});
  }, [open, automation]);

  const update = <K extends keyof AutomationFormValues>(
    key: K,
    value: AutomationFormValues[K],
  ) => {
    setValues((current) => {
      const next = { ...current, [key]: value };
      if (key === "trigger") {
        const trigger = value as AutomationFormValues["trigger"];
        if (trigger !== "project_all_tasks_done" && next.action === "complete_project") {
          next.action = "notify";
        }
        if (trigger === "project_all_tasks_done") {
          next.action = "complete_project";
        }
      }
      return next;
    });
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (atLimit) {
      toast.error(
        "Rule limit reached",
        `${isPro ? "Pro" : "Free"} plan allows ${formatRuleLimit(limit)} rules.`,
      );
      return;
    }
    if (
      !entitlements.projectCompletion &&
      (values.action === "complete_project" ||
        values.trigger === "project_all_tasks_done")
    ) {
      toast.error(
        "Project completion unavailable",
        "This trigger and action are disabled for your plan by the workspace owner.",
      );
      return;
    }
    if (!entitlements.examRadar && values.trigger === "exam_soon") {
      toast.error(
        "Exam radar unavailable",
        "This trigger is disabled for your plan by the workspace owner.",
      );
      return;
    }
    if (
      (!entitlements.priorityFilter && values.priority !== "any") ||
      (!entitlements.subjectFilter && values.subjectId !== null)
    ) {
      toast.error(
        "Filters unavailable",
        "Priority and subject filters are disabled for your plan by the workspace owner.",
      );
      return;
    }
    const result = parseWithSchema(automationFormSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    const clean = result.data;
    const payload = {
      name: clean.name,
      trigger: clean.trigger,
      action: clean.action,
      enabled: clean.enabled,
      condition: {
        days: clean.days,
        priority: clean.priority,
        subjectId: clean.subjectId,
      },
    };
    if (automation) {
      actions.updateAutomation(automation.id, payload);
      toast.success("Automation updated", clean.name);
    } else {
      const id = actions.addAutomation(payload, entitlements);
      if (!id) {
        toast.error("Could not create automation", "Check your plan limit and try again.");
        return;
      }
      toast.success("Automation created", clean.name);
    }
    onClose();
  };

  const isSoonTrigger = values.trigger === "task_due_soon" || values.trigger === "exam_soon";
  const isTaskTrigger = values.trigger === "task_overdue" || values.trigger === "task_due_soon";
  const triggerLocked = (trigger: AutomationFormValues["trigger"]) =>
    (trigger === "exam_soon" && !entitlements.examRadar) ||
    (trigger === "project_all_tasks_done" && !entitlements.projectCompletion);
  const lockedSuffix = isPro ? " — Disabled" : " — Pro";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={automation ? "Edit automation" : "New automation"}
      description="TRIGGER → CONDITION → ACTION. Rules run in the foreground while CampusOS is open."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="automation-form">
            {automation ? "Save changes" : "Create automation"}
          </Button>
        </>
      }
    >
      <form id="automation-form" onSubmit={submit} className="space-y-5">
        {!isPro || lockedFeatures.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/20 bg-accent/[0.05] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <Crown className="h-3.5 w-3.5 shrink-0 text-accent" />
              <p className="text-[10.5px] leading-relaxed text-muted">
                {isPro ? "Pro" : "Free"} plan: {data?.automations.length ?? 0} of{" "}
                {formatRuleLimit(limit).toLowerCase()} rules.
                {lockedFeatures.length > 0
                  ? ` ${lockedFeatures.join(", ")} unavailable.`
                  : ""}
              </p>
            </div>
            {isPro ? (
              <span className="shrink-0 text-[10px] text-faint">Managed by owner</span>
            ) : (
              <Link
                href="/pro"
                className="shrink-0 rounded-md border border-accent/25 px-2 py-1 text-[10px] font-medium text-accent hover:bg-accent/10"
              >
                View Pro
              </Link>
            )}
          </div>
        ) : null}

        <Field label="Automation name" htmlFor="automation-name" error={errors.name}>
          <Input
            id="automation-name"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            placeholder="e.g. Flag overdue assignments"
            invalid={!!errors.name}
          />
        </Field>

        <div className="rounded-xl border border-line/[0.08] bg-white/[0.015] p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Trigger</p>
          <div className="mt-2">
            <Select
              id="automation-trigger"
              value={values.trigger}
              onChange={(event) =>
                update("trigger", event.target.value as AutomationFormValues["trigger"])
              }
              aria-label="Automation trigger"
            >
              {TRIGGERS.map((trigger) => (
                <option
                  key={trigger}
                  value={trigger}
                  disabled={triggerLocked(trigger)}
                >
                  {TRIGGER_LABELS[trigger]}
                  {triggerLocked(trigger) ? lockedSuffix : ""}
                </option>
              ))}
            </Select>
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-faint">
            {values.trigger === "task_overdue" &&
              "Matches active tasks whose due date has already passed."}
            {values.trigger === "task_due_soon" &&
              "Matches active tasks due inside the look-ahead window."}
            {values.trigger === "exam_soon" &&
              "Matches exams on your calendar inside the look-ahead window."}
            {values.trigger === "project_all_tasks_done" &&
              "Matches projects where every non-archived task is completed."}
          </p>
        </div>

        <div className="rounded-xl border border-line/[0.08] bg-white/[0.015] p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Condition</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {isSoonTrigger ? (
              <Field label="Look-ahead window (days)" htmlFor="automation-days" error={errors.days}>
                <Input
                  id="automation-days"
                  type="number"
                  min={0}
                  max={60}
                  value={values.days}
                  onChange={(event) => update("days", Number(event.target.value))}
                  invalid={!!errors.days}
                />
              </Field>
            ) : null}
            {isTaskTrigger ? (
              <Field label="Priority filter" htmlFor="automation-priority">
                <Select
                  id="automation-priority"
                  value={values.priority}
                  onChange={(event) =>
                    update("priority", event.target.value as AutomationFormValues["priority"])
                  }
                  disabled={!entitlements.priorityFilter}
                >
                  <option value="any">Any priority</option>
                  <option value="urgent">Urgent only</option>
                  <option value="high">High only</option>
                  <option value="medium">Medium only</option>
                  <option value="low">Low only</option>
                </Select>
              </Field>
            ) : null}
            {isTaskTrigger ? (
              <Field label="Subject filter" htmlFor="automation-subject" optional>
                <Select
                  id="automation-subject"
                  value={values.subjectId ?? ""}
                  onChange={(event) => update("subjectId", event.target.value || null)}
                  disabled={!entitlements.subjectFilter}
                >
                  <option value="">Any subject</option>
                  {data?.subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.code ? `${subject.code} — ${subject.name}` : subject.name}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
            {!isSoonTrigger && !isTaskTrigger ? (
              <p className="text-[11px] leading-relaxed text-faint sm:col-span-2">
                This trigger has no extra filters. It fires when a project&apos;s last open task is
                completed.
              </p>
            ) : null}
          </div>
        </div>

        <div className="rounded-xl border border-line/[0.08] bg-white/[0.015] p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-faint">Action</p>
          <div className="mt-2">
            <Select
              id="automation-action"
              value={values.action}
              onChange={(event) =>
                update("action", event.target.value as AutomationFormValues["action"])
              }
              aria-label="Automation action"
            >
              <option value="notify">{ACTION_LABELS.notify}</option>
              <option
                value="complete_project"
                disabled={
                  !entitlements.projectCompletion ||
                  values.trigger !== "project_all_tasks_done"
                }
              >
                {ACTION_LABELS.complete_project}
                {!entitlements.projectCompletion ? lockedSuffix : ""}
              </option>
            </Select>
          </div>
          {errors.action ? (
            <p className="mt-1.5 text-[11px] text-danger" role="alert">
              {errors.action}
            </p>
          ) : (
            <p className="mt-2 text-[10.5px] leading-relaxed text-faint">
              Notifications are deduplicated by a stable key, so re-running a rule will not spam you
              with the same alert.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between rounded-xl border border-line/[0.08] bg-white/[0.015] px-4 py-3">
          <div>
            <p className="text-xs font-medium text-fg">Enable this automation</p>
            <p className="mt-0.5 text-[10.5px] text-faint">
              Disabled rules are kept but skipped on every pass.
            </p>
          </div>
          <Switch
            checked={values.enabled}
            onChange={(checked) => update("enabled", checked)}
            label="Enable automation"
          />
        </div>
      </form>
    </Modal>
  );
}
