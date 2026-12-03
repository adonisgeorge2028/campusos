// ---------------------------------------------------------------------------
// Global app configuration
//
// This is the small, public configuration surface controlled by the deployment
// owner. It is intentionally separate from a user's AppData:
// pricing, announcements, release notes, plan limits, and the feature matrix
// are product-level settings, not personal workspace data.
// ---------------------------------------------------------------------------

import type { PlanTier } from "@/types";

export type FeatureKey =
  | "automations"
  | "exam_radar"
  | "project_completion"
  | "priority_filter"
  | "subject_filter"
  | "full_history"
  | "assistant"
  | "notes"
  | "resources";

export interface FeatureAccess {
  free: boolean;
  pro: boolean;
}

export interface FeatureDefinition {
  key: FeatureKey;
  label: string;
  description: string;
}

export const FEATURE_DEFINITIONS: FeatureDefinition[] = [
  {
    key: "automations",
    label: "Automations",
    description: "Create, enable, and run automation rules.",
  },
  {
    key: "exam_radar",
    label: "Exam radar trigger",
    description: "Notify when an exam is approaching on the calendar.",
  },
  {
    key: "project_completion",
    label: "Project completion",
    description: "Fire when every task is done, and auto-complete the project.",
  },
  {
    key: "priority_filter",
    label: "Priority filter",
    description: "Restrict a task rule to one priority level.",
  },
  {
    key: "subject_filter",
    label: "Subject filter",
    description: "Restrict a task rule to one subject.",
  },
  {
    key: "full_history",
    label: "Full run history",
    description: "Show the complete run history instead of the latest few.",
  },
  {
    key: "assistant",
    label: "Assistant",
    description: "The deterministic local assistant module.",
  },
  {
    key: "notes",
    label: "Notes",
    description: "The markdown notes module.",
  },
  {
    key: "resources",
    label: "Resources",
    description: "The typed link and file library module.",
  },
];

export const DEFAULT_FEATURES: Record<FeatureKey, FeatureAccess> = {
  automations: { free: true, pro: true },
  exam_radar: { free: false, pro: true },
  project_completion: { free: false, pro: true },
  priority_filter: { free: false, pro: true },
  subject_filter: { free: false, pro: true },
  full_history: { free: false, pro: true },
  assistant: { free: true, pro: true },
  notes: { free: true, pro: true },
  resources: { free: true, pro: true },
};

// ---------------------------------------------------------------------------
// Per-tab maintenance
//
// The owner can take any workspace tab offline without pausing the whole app.
// Visitors see a "coming soon" panel on that route while every other tab keeps
// working. Global maintenance (maintenanceMode) still wins over this list.
// ---------------------------------------------------------------------------

export type MaintenanceTabKey =
  | "overview"
  | "tasks"
  | "calendar"
  | "subjects"
  | "projects"
  | "notes"
  | "resources"
  | "widgets"
  | "automations"
  | "assistant"
  | "pro";

export interface MaintenanceTabDefinition {
  key: MaintenanceTabKey;
  label: string;
  path: string;
  description: string;
}

export const MAINTENANCE_TABS: MaintenanceTabDefinition[] = [
  {
    key: "overview",
    label: "Overview",
    path: "/",
    description: "The dashboard, today's focus, and exam countdown.",
  },
  {
    key: "tasks",
    label: "My Tasks",
    path: "/tasks",
    description: "The task list, filters, and quick add.",
  },
  {
    key: "calendar",
    label: "Calendar",
    path: "/calendar",
    description: "The month view, schedule, and deadlines.",
  },
  {
    key: "subjects",
    label: "Subjects",
    path: "/subjects",
    description: "Course cards, grades, and subject detail.",
  },
  {
    key: "projects",
    label: "Projects",
    path: "/projects",
    description: "Project boards, milestones, and progress.",
  },
  {
    key: "notes",
    label: "Notes",
    path: "/notes",
    description: "The markdown notes module.",
  },
  {
    key: "resources",
    label: "Resources",
    path: "/resources",
    description: "The typed link and file library.",
  },
  {
    key: "widgets",
    label: "Widgets",
    path: "/widgets",
    description: "The glass widgets and device notification controls.",
  },
  {
    key: "automations",
    label: "Automations",
    path: "/automations",
    description: "Rules, triggers, and run history.",
  },
  {
    key: "assistant",
    label: "AI Assistant",
    path: "/assistant",
    description: "The deterministic local assistant module.",
  },
  {
    key: "pro",
    label: "Pro plan",
    path: "/pro",
    description: "The plan comparison and upgrade surface.",
  },
];

export const DEFAULT_MAINTENANCE_TABS: Record<MaintenanceTabKey, boolean> = {
  overview: false,
  tasks: false,
  calendar: false,
  subjects: false,
  projects: false,
  notes: false,
  resources: false,
  widgets: false,
  automations: false,
  assistant: true,
  pro: true,
};

export interface AppConfig {
  /** Shown in the sidebar, settings, and private console. */
  version: string;
  /** Human-readable release notes shown on the Pro and Settings pages. */
  releaseNotes: string;
  /** Optional banner across the top of the workspace. Empty = hidden. */
  announcement: string;
  /** When true, the workspace is replaced by a maintenance screen. */
  maintenanceMode: boolean;
  /** Allows the upgrade UI to be shown/activated. */
  proEnabled: boolean;
  proMonthly: number;
  proYearly: number;
  /** ISO 4217 code, e.g. USD or EUR. */
  currency: string;
  /** How many automations a free workspace can create. 0 = unlimited. */
  freeAutomationLimit: number;
  /** How many automations a Pro workspace can create. 0 = unlimited. */
  proAutomationLimit: number;
  /** How many run-history entries a free workspace can see. 0 = unlimited. */
  freeRunHistoryLimit: number;
  /** How many run-history entries a Pro workspace can see. 0 = unlimited. */
  proRunHistoryLimit: number;
  /** Which product features are available on each plan. */
  features: Record<FeatureKey, FeatureAccess>;
  /** Owner-controlled per-tab maintenance. True = show the coming-soon panel. */
  maintenanceTabs: Record<MaintenanceTabKey, boolean>;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  version: "0.2.0",
  releaseNotes:
    "v0.2 adds Supabase-ready accounts and sync, a Pro plan for complete automation access, and owner-controlled pricing and product settings.",
  announcement: "",
  maintenanceMode: false,
  proEnabled: true,
  proMonthly: 6,
  proYearly: 48,
  currency: "USD",
  freeAutomationLimit: 2,
  proAutomationLimit: 0,
  freeRunHistoryLimit: 5,
  proRunHistoryLimit: 0,
  features: DEFAULT_FEATURES,
  maintenanceTabs: DEFAULT_MAINTENANCE_TABS,
};

/** The maximum number of runs the store keeps, regardless of config. */
export const RUN_HISTORY_CAP = 150;

function toFiniteNumber(value: unknown, fallback: number, min = 0, max = 100000): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function normalizeLimit(value: unknown, fallback: number, max: number): number {
  return Math.round(toFiniteNumber(value, fallback, 0, max));
}

function normalizeFeatureAccess(raw: unknown, fallback: FeatureAccess): FeatureAccess {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    free: typeof source.free === "boolean" ? source.free : fallback.free,
    pro: typeof source.pro === "boolean" ? source.pro : fallback.pro,
  };
}

function normalizeFeatures(raw: unknown): Record<FeatureKey, FeatureAccess> {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const features = {} as Record<FeatureKey, FeatureAccess>;
  for (const definition of FEATURE_DEFINITIONS) {
    features[definition.key] = normalizeFeatureAccess(
      source[definition.key],
      DEFAULT_FEATURES[definition.key],
    );
  }
  return features;
}

function normalizeMaintenanceTabs(raw: unknown): Record<MaintenanceTabKey, boolean> {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const tabs = {} as Record<MaintenanceTabKey, boolean>;
  for (const definition of MAINTENANCE_TABS) {
    tabs[definition.key] =
      typeof source[definition.key] === "boolean"
        ? (source[definition.key] as boolean)
        : DEFAULT_MAINTENANCE_TABS[definition.key];
  }
  return tabs;
}

export function normalizeAppConfig(raw: unknown): AppConfig {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    version:
      typeof source.version === "string" && source.version.trim()
        ? source.version.trim().slice(0, 40)
        : DEFAULT_APP_CONFIG.version,
    releaseNotes:
      typeof source.releaseNotes === "string"
        ? source.releaseNotes.slice(0, 4000)
        : DEFAULT_APP_CONFIG.releaseNotes,
    announcement:
      typeof source.announcement === "string"
        ? source.announcement.slice(0, 300)
        : DEFAULT_APP_CONFIG.announcement,
    maintenanceMode: source.maintenanceMode === true,
    proEnabled: source.proEnabled !== false,
    proMonthly: toFiniteNumber(source.proMonthly, DEFAULT_APP_CONFIG.proMonthly, 0, 10000),
    proYearly: toFiniteNumber(source.proYearly, DEFAULT_APP_CONFIG.proYearly, 0, 100000),
    currency:
      typeof source.currency === "string" && /^[A-Za-z]{3}$/.test(source.currency)
        ? source.currency.toUpperCase()
        : DEFAULT_APP_CONFIG.currency,
    freeAutomationLimit: normalizeLimit(
      source.freeAutomationLimit,
      DEFAULT_APP_CONFIG.freeAutomationLimit,
      100,
    ),
    proAutomationLimit: normalizeLimit(
      source.proAutomationLimit,
      DEFAULT_APP_CONFIG.proAutomationLimit,
      100,
    ),
    freeRunHistoryLimit: normalizeLimit(
      source.freeRunHistoryLimit,
      DEFAULT_APP_CONFIG.freeRunHistoryLimit,
      RUN_HISTORY_CAP,
    ),
    proRunHistoryLimit: normalizeLimit(
      source.proRunHistoryLimit,
      DEFAULT_APP_CONFIG.proRunHistoryLimit,
      RUN_HISTORY_CAP,
    ),
    features: normalizeFeatures(source.features),
    maintenanceTabs: normalizeMaintenanceTabs(source.maintenanceTabs),
  };
}

export function featureEnabled(
  config: AppConfig,
  tier: PlanTier,
  key: FeatureKey,
): boolean {
  return config.features[key][tier];
}

export interface AutomationEntitlements {
  /** When false, the automations module is unavailable on this plan. */
  enabled: boolean;
  /** Rule count limit. 0 means unlimited. */
  limit: number;
  examRadar: boolean;
  projectCompletion: boolean;
  priorityFilter: boolean;
  subjectFilter: boolean;
  fullHistory: boolean;
  /** Visible run-history limit. 0 means unlimited (up to the store cap). */
  historyLimit: number;
}

export function automationEntitlements(
  config: AppConfig,
  tier: PlanTier,
): AutomationEntitlements {
  return {
    enabled: featureEnabled(config, tier, "automations"),
    limit: tier === "pro" ? config.proAutomationLimit : config.freeAutomationLimit,
    examRadar: featureEnabled(config, tier, "exam_radar"),
    projectCompletion: featureEnabled(config, tier, "project_completion"),
    priorityFilter: featureEnabled(config, tier, "priority_filter"),
    subjectFilter: featureEnabled(config, tier, "subject_filter"),
    fullHistory: featureEnabled(config, tier, "full_history"),
    historyLimit: tier === "pro" ? config.proRunHistoryLimit : config.freeRunHistoryLimit,
  };
}

/** A safe fallback for the store when a caller does not pass entitlements. */
export const FREE_ENTITLEMENTS: AutomationEntitlements = {
  enabled: true,
  limit: DEFAULT_APP_CONFIG.freeAutomationLimit,
  examRadar: false,
  projectCompletion: false,
  priorityFilter: false,
  subjectFilter: false,
  fullHistory: false,
  historyLimit: DEFAULT_APP_CONFIG.freeRunHistoryLimit,
};

export function formatRuleLimit(limit: number): string {
  return limit === 0 ? "Unlimited" : String(limit);
}

/** Route-to-feature map used by the shell to gate whole modules. */
export const ROUTE_FEATURES: Array<{ path: string; feature: FeatureKey }> = [
  { path: "/automations", feature: "automations" },
  { path: "/assistant", feature: "assistant" },
  { path: "/notes", feature: "notes" },
  { path: "/resources", feature: "resources" },
];

export function featureForPath(pathname: string): FeatureKey | null {
  const match = ROUTE_FEATURES.find(
    (entry) => pathname === entry.path || pathname.startsWith(`${entry.path}/`),
  );
  return match?.feature ?? null;
}

/** The workspace tab that owns a path, if any. */
export function tabForPath(pathname: string): MaintenanceTabDefinition | null {
  const match = MAINTENANCE_TABS.find((entry) =>
    entry.path === "/"
      ? pathname === "/"
      : pathname === entry.path || pathname.startsWith(`${entry.path}/`),
  );
  return match ?? null;
}

/** True when the owner has taken this exact path's tab offline. */
export function tabUnderMaintenance(config: AppConfig, pathname: string): boolean {
  const tab = tabForPath(pathname);
  return tab ? config.maintenanceTabs[tab.key] : false;
}

export function formatPrice(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}
