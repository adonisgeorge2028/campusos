import {
  WebPushError,
  sendNotification,
  setVapidDetails,
  type PushSubscription,
} from "web-push";

/**
 * Server-side Web Push. VAPID keys are generated once and stored as deployment
 * environment variables; without them the app still supports on-device
 * notifications, but background push is disabled.
 */

export interface PushPayload {
  title: string;
  body: string;
  href?: string;
  tag?: string;
}

export function pushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim(),
  );
}

let configured = false;

function configure() {
  if (configured) return;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || "https://campusos2028.vercel.app";
  if (!publicKey || !privateKey) throw new Error("Push notifications are not configured.");
  setVapidDetails(subject, publicKey, privateKey);
  configured = true;
}

export async function sendPush(subscription: PushSubscription, payload: PushPayload) {
  configure();
  return sendNotification(subscription, JSON.stringify(payload), {
    TTL: 60 * 60 * 12,
    urgency: "normal",
  });
}

export function isExpiredPushError(error: unknown): boolean {
  return error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410);
}
