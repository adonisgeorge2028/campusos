import { NextResponse } from "next/server";
import { reportSchema } from "@/lib/validation";
import { clientKey, isSameOrigin } from "@/lib/server/request";
import { saveReport } from "@/lib/server/reports";
import { consumeRateLimit } from "@/lib/server/rate-limit";

export const dynamic = "force-dynamic";

const MAX_SUBMISSIONS = 5;
const WINDOW_MS = 10 * 60 * 1000;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }

  const limit = await consumeRateLimit({
    key: `reports:${clientKey(request)}`,
    limit: MAX_SUBMISSIONS,
    windowMs: WINDOW_MS,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: `Too many submissions. Try again in ${limit.retryAfter} seconds.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the form and try again." },
      { status: 400 },
    );
  }

  try {
    const report = await saveReport(parsed.data, request.headers.get("user-agent"));
    return NextResponse.json({ ok: true, id: report.id });
  } catch (error) {
    console.error("[CampusOS] Could not save report", error);
    return NextResponse.json(
      { error: "Could not save the message. Try again in a moment." },
      { status: 500 },
    );
  }
}
