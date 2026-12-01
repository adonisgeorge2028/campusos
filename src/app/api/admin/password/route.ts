import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  adminCookieOptions,
  attemptAdminLogin,
  createAdminSessionToken,
  hasAdminSession,
  isSameOrigin,
} from "@/lib/server/admin-auth";
import { changeAdminPassword, passcodeSource } from "@/lib/server/admin-credentials";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  if (!(await hasAdminSession())) {
    return NextResponse.json(
      { error: "Admin session required. Unlock the console again." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const source = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const current = typeof source.current === "string" ? source.current : "";
  const next = typeof source.next === "string" ? source.next : "";

  const login = await attemptAdminLogin(request, current);
  if (!login.ok) {
    if (login.reason === "rate_limited") {
      return NextResponse.json(
        {
          error: `Too many attempts. Try again in ${login.retryAfter ?? 60} seconds.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(login.retryAfter ?? 60) },
        },
      );
    }
    if (login.reason === "missing") {
      return NextResponse.json(
        {
          error:
            "The admin console is locked. Set ADMIN_PASSCODE in your environment to enable it.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Current passcode is incorrect." },
      { status: 401 },
    );
  }

  const result = await changeAdminPassword(current, next);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const token = await createAdminSessionToken();
  if (!token) {
    return NextResponse.json(
      { error: "Could not create a new admin session." },
      { status: 500 },
    );
  }

  const response = NextResponse.json({
    ok: true,
    passcodeSource: await passcodeSource(),
  });
  response.cookies.set(ADMIN_COOKIE_NAME, token, adminCookieOptions());
  return response;
}
