import { NextResponse } from "next/server";
import { authenticatedUser } from "@/lib/server/user-auth";
import { isSameOrigin } from "@/lib/server/request";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import {
  addPushSubscription,
  normalizeSubscription,
  removePushSubscription,
} from "@/lib/server/push-subscriptions";

export const dynamic = "force-dynamic";

/** Registers one browser/device for background push notifications. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  const auth = await authenticatedUser(request);
  if (!auth) {
    return NextResponse.json(
      { error: "Sign in to enable background notifications." },
      { status: 401 },
    );
  }

  const limit = await consumeRateLimit({
    key: `push-subscribe:${auth.user.id}`,
    limit: 40,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many notification setup attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const subscription = normalizeSubscription(
    body && typeof body === "object"
      ? (body as Record<string, unknown>).subscription
      : null,
  );
  if (!subscription) {
    return NextResponse.json({ error: "That push subscription is not valid." }, { status: 400 });
  }

  try {
    const devices = await addPushSubscription(
      auth.supabase,
      auth.user.id,
      subscription,
      request.headers.get("user-agent") ?? "",
    );
    return NextResponse.json({ ok: true, devices: devices.length });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Could not save this device: ${error.message}`
            : "Could not save this device.",
      },
      { status: 500 },
    );
  }
}

/** Removes a device when the user turns notifications off. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  const auth = await authenticatedUser(request);
  if (!auth) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const endpoint =
    body && typeof body === "object"
      ? String((body as Record<string, unknown>).endpoint ?? "").trim()
      : "";
  if (!endpoint) {
    return NextResponse.json({ error: "Missing device endpoint." }, { status: 400 });
  }

  try {
    const devices = await removePushSubscription(auth.supabase, auth.user.id, endpoint);
    return NextResponse.json({ ok: true, devices: devices.length });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Could not update this device: ${error.message}`
            : "Could not update this device.",
      },
      { status: 500 },
    );
  }
}
