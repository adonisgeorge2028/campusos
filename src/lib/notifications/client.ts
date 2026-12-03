"use client";

import { supabase } from "@/lib/supabase/client";

/**
 * Browser notification helpers.
 *
 * Permission and the PushManager subscription are device state, not workspace
 * data, so they are never written into the saved CampusOS document. In cloud
 * mode the subscription is registered with the server so the push service can
 * wake the service worker. Local demo mode stops at the browser notification
 * layer because there is no server account to own a subscription.
 */

export type NotificationPermissionState = NotificationPermission | "unsupported";
export type NotificationMode = "push" | "local";

export interface NotificationActionResult {
  ok: boolean;
  mode: NotificationMode;
  error?: string;
}

function notificationSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator
  );
}

export function notificationPermission(): NotificationPermissionState {
  if (!notificationSupported()) return "unsupported";
  return Notification.permission;
}

export function pushPublicKey(): string | null {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  return key && key.trim() ? key.trim() : null;
}

async function serviceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

async function authHeader(): Promise<Record<string, string> | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return token ? { authorization: `Bearer ${token}` } : null;
  } catch {
    return null;
  }
}

function urlBase64ToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

export async function currentPushSubscription(): Promise<PushSubscription | null> {
  const registration = await serviceWorkerRegistration();
  if (!registration) return null;
  try {
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function notificationDeviceState(): Promise<{
  supported: boolean;
  permission: NotificationPermissionState;
  subscribed: boolean;
  mode: NotificationMode | null;
}> {
  const supported = notificationSupported();
  const permission = notificationPermission();
  const subscription = supported ? await currentPushSubscription() : null;
  const headers = subscription ? await authHeader() : null;
  return {
    supported,
    permission,
    subscribed: Boolean(subscription),
    mode: subscription ? (headers ? "push" : "local") : permission === "granted" ? "local" : null,
  };
}

export async function enableNotifications(): Promise<NotificationActionResult> {
  if (!notificationSupported()) {
    return {
      ok: false,
      mode: "local",
      error: "This browser does not support notifications. Try Safari, Chrome, or Edge.",
    };
  }

  const permission =
    Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;

  if (permission !== "granted") {
    return {
      ok: false,
      mode: "local",
      error:
        permission === "denied"
          ? "Notifications are blocked. Allow them in your browser site settings, then try again."
          : "Notification permission was not granted.",
    };
  }

  const registration = await serviceWorkerRegistration();
  if (!registration) {
    return {
      ok: false,
      mode: "local",
      error: "The CampusOS service worker is not ready yet. Reload the page and try again.",
    };
  }

  const publicKey = pushPublicKey();
  const headers = await authHeader();

  // Local demo and builds without VAPID keys still get real device
  // notifications; they simply cannot receive a server-initiated push.
  if (!publicKey || !headers) return { ok: true, mode: "local" };

  try {
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      }));

    const response = await fetch("/api/notifications/subscribe", {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ subscription: subscription.toJSON() }),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      return {
        ok: false,
        mode: "push",
        error: payload.error ?? "This device could not be registered for push notifications.",
      };
    }
    return { ok: true, mode: "push" };
  } catch (error) {
    return {
      ok: false,
      mode: "push",
      error: error instanceof Error ? error.message : "Could not enable push notifications.",
    };
  }
}

export async function disableNotifications(): Promise<NotificationActionResult> {
  const subscription = await currentPushSubscription();
  if (!subscription) return { ok: true, mode: "local" };

  const headers = await authHeader();
  if (headers) {
    await fetch("/api/notifications/subscribe", {
      method: "DELETE",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    }).catch(() => undefined);
  }

  try {
    await subscription.unsubscribe();
  } catch {
    // The browser may already have dropped it; the end state is what matters.
  }
  return { ok: true, mode: "local" };
}

async function showLocalNotification(title: string, body: string, href = "/widgets") {
  const registration = await serviceWorkerRegistration();
  const options: NotificationOptions = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: "campusos-test",
    data: { href },
  };
  if (registration) {
    await registration.showNotification(title, options);
    return;
  }
  new Notification(title, options);
}

export async function sendTestNotification(): Promise<NotificationActionResult> {
  if (!notificationSupported() || Notification.permission !== "granted") {
    return {
      ok: false,
      mode: "local",
      error: "Turn on notifications for this device first.",
    };
  }

  const subscription = await currentPushSubscription();
  const headers = subscription ? await authHeader() : null;

  if (subscription && headers) {
    const response = await fetch("/api/notifications/test", {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: "{}",
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (response.ok) return { ok: true, mode: "push" };
    // A stale server subscription should not make the button feel broken.
    if (response.status !== 409) {
      return { ok: false, mode: "push", error: payload.error ?? "The push service did not accept the test." };
    }
  }

  try {
    await showLocalNotification(
      "CampusOS notifications are on",
      "This is a test from your widgets. Deadline reminders will appear here.",
    );
    return { ok: true, mode: "local" };
  } catch (error) {
    return {
      ok: false,
      mode: "local",
      error: error instanceof Error ? error.message : "Could not show a notification.",
    };
  }
}
