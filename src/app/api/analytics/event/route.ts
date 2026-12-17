import { NextResponse } from "next/server";
import { analyticsEventSchema } from "@/lib/validation";
import { clientKey, isSameOrigin } from "@/lib/server/request";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { serviceClient } from "@/lib/server/supabase-service";

export const dynamic = "force-dynamic";

const MAX_EVENTS = 120;
const WINDOW_MS = 60 * 1000;

/**
 * Anonymous funnel analytics. The browser sends a random session id and an
 * event name; no account identity is attached. Rows land in
 * `public.analytics_events`, which has RLS enabled and no client policies, so
 * only this service-role route can write to it.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }

  const limit = await consumeRateLimit({
    key: `analytics:${clientKey(request)}`,
    limit: MAX_EVENTS,
    windowMs: WINDOW_MS,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "Too many events." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid event." },
      { status: 400 },
    );
  }

  const supabase = serviceClient();
  if (!supabase) {
    // Local-only builds have nowhere to store events; the client ignores this.
    return NextResponse.json({ ok: true, stored: false });
  }

  const event = parsed.data;
  const { error } = await supabase.from("analytics_events").insert({
    name: event.name,
    path: event.path,
    session_id: event.sessionId,
    device: event.device,
    referrer: event.referrer,
    ref_code: event.ref,
    metadata: event.metadata,
  });

  if (error) {
    if (!/does not exist|could not find the table|schema cache/i.test(error.message)) {
      console.warn("[CampusOS] Could not store analytics event", error.message);
    }
    return NextResponse.json({ ok: true, stored: false });
  }

  return NextResponse.json({ ok: true, stored: true });
}
