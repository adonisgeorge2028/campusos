import { NextResponse } from "next/server";
import { authenticatedUser } from "@/lib/server/user-auth";
import { isSameOrigin } from "@/lib/server/request";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { readPushSubscriptions, savePushSubscriptions } from "@/lib/server/push-subscriptions";
import { isExpiredPushError, pushConfigured, sendPush } from "@/lib/server/push";

export const dynamic = "force-dynamic";

/** Sends a real test push to every device registered for this account. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  const auth = await authenticatedUser(request);
  if (!auth) {
    return NextResponse.json({ error: "Sign in to send a test notification." }, { status: 401 });
  }
  if (!pushConfigured()) {
    return NextResponse.json(
      { error: "Background push is not configured on this deployment." },
      { status: 503 },
    );
  }

  const limit = await consumeRateLimit({
    key: `push-test:${auth.user.id}`,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many test notifications. Try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  try {
    const subscriptions = await readPushSubscriptions(auth.supabase, auth.user.id);
    if (subscriptions.length === 0) {
      return NextResponse.json(
        { error: "Enable notifications on this device first." },
        { status: 409 },
      );
    }

    let sent = 0;
    const keep = [];
    for (const subscription of subscriptions) {
      try {
        await sendPush(subscription, {
          title: "CampusOS notifications are on",
          body: "This is a test from your widgets. Deadline reminders will appear here.",
          href: "/widgets",
          tag: "campusos-test",
        });
        sent += 1;
        keep.push(subscription);
      } catch (error) {
        if (!isExpiredPushError(error)) keep.push(subscription);
      }
    }

    if (keep.length !== subscriptions.length) {
      await savePushSubscriptions(auth.supabase, auth.user.id, keep).catch(() => undefined);
    }

    if (sent === 0) {
      return NextResponse.json(
        { error: "The push service rejected the test. Turn notifications off, then on again." },
        { status: 502 },
      );
    }
    return NextResponse.json({ ok: true, sent });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Could not send the test: ${error.message}`
            : "Could not send the test notification.",
      },
      { status: 500 },
    );
  }
}
