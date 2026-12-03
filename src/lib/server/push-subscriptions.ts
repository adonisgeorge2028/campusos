import type { SupabaseClient } from "@supabase/supabase-js";
import type { PushSubscription } from "web-push";

/**
 * Push subscriptions are device state, so they live beside the profile's
 * notification preferences instead of inside the workspace document. The
 * profiles table already exists in supabase/schema.sql, which keeps this
 * feature deployable without a schema migration.
 */

export interface StoredPushSubscription extends PushSubscription {
  createdAt: string;
  userAgent: string;
}

const MAX_DEVICES = 5;
const MAX_ENDPOINT = 2200;
const MAX_KEY = 512;

export function normalizeSubscription(raw: unknown): PushSubscription | null {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Record<string, unknown>;
  const endpoint = String(source.endpoint ?? "").trim();
  const keys =
    source.keys && typeof source.keys === "object"
      ? (source.keys as Record<string, unknown>)
      : {};
  const p256dh = String(keys.p256dh ?? "").trim();
  const auth = String(keys.auth ?? "").trim();

  if (!/^https:\/\//i.test(endpoint) || endpoint.length > MAX_ENDPOINT) return null;
  if (!p256dh || p256dh.length > MAX_KEY || !auth || auth.length > MAX_KEY) return null;

  const expirationTime =
    typeof source.expirationTime === "number" && Number.isFinite(source.expirationTime)
      ? source.expirationTime
      : null;

  return { endpoint, expirationTime, keys: { p256dh, auth } };
}

async function readNotificationObject(
  supabase: SupabaseClient,
  userId: string,
): Promise<Record<string, unknown>> {
  const { data, error } = await supabase
    .from("profiles")
    .select("notifications")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const value = data?.notifications;
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

export async function readPushSubscriptions(
  supabase: SupabaseClient,
  userId: string,
): Promise<StoredPushSubscription[]> {
  const notifications = await readNotificationObject(supabase, userId);
  const list = Array.isArray(notifications.pushSubscriptions)
    ? notifications.pushSubscriptions
    : [];
  const subscriptions: StoredPushSubscription[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const subscription = normalizeSubscription(record);
    if (!subscription) continue;
    subscriptions.push({
      ...subscription,
      createdAt: typeof record.createdAt === "string" ? record.createdAt : new Date().toISOString(),
      userAgent: typeof record.userAgent === "string" ? record.userAgent.slice(0, 240) : "",
    });
  }
  return subscriptions;
}

export async function savePushSubscriptions(
  supabase: SupabaseClient,
  userId: string,
  subscriptions: StoredPushSubscription[],
): Promise<void> {
  const notifications = await readNotificationObject(supabase, userId);
  const { error } = await supabase.from("profiles").upsert(
    {
      id: userId,
      notifications: {
        ...notifications,
        pushSubscriptions: subscriptions.slice(0, MAX_DEVICES),
      },
    },
    { onConflict: "id" },
  );
  if (error) throw new Error(error.message);
}

export async function addPushSubscription(
  supabase: SupabaseClient,
  userId: string,
  subscription: PushSubscription,
  userAgent: string,
): Promise<StoredPushSubscription[]> {
  const existing = await readPushSubscriptions(supabase, userId);
  const next: StoredPushSubscription[] = [
    ...existing.filter((entry) => entry.endpoint !== subscription.endpoint),
    {
      ...subscription,
      createdAt: new Date().toISOString(),
      userAgent: userAgent.slice(0, 240),
    },
  ].slice(-MAX_DEVICES);
  await savePushSubscriptions(supabase, userId, next);
  return next;
}

export async function removePushSubscription(
  supabase: SupabaseClient,
  userId: string,
  endpoint: string,
): Promise<StoredPushSubscription[]> {
  const existing = await readPushSubscriptions(supabase, userId);
  const next = existing.filter((entry) => entry.endpoint !== endpoint);
  await savePushSubscriptions(supabase, userId, next);
  return next;
}
