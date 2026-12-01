import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  adminCookieOptions,
  attemptAdminLogin,
  createAdminSessionToken,
  hasAdminSession,
  isSameOrigin,
} from "@/lib/server/admin-auth";
import { passcodeSource } from "@/lib/server/admin-credentials";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    authed: await hasAdminSession(),
    passcodeSource: await passcodeSource(),
  });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const passcode =
    body &&
    typeof body === "object" &&
    typeof (body as { passcode?: unknown }).passcode === "string"
      ? (body as { passcode: string }).passcode
      : "";

  const result = await attemptAdminLogin(request, passcode);
  if (!result.ok) {
    if (result.reason === "missing") {
      return NextResponse.json(
        {
          error:
            "The admin console is locked. Set ADMIN_PASSCODE in your environment to enable it.",
        },
        { status: 503 },
      );
    }
    if (result.reason === "rate_limited") {
      return NextResponse.json(
        {
          error: `Too many attempts. Try again in ${result.retryAfter ?? 60} seconds.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(result.retryAfter ?? 60) },
        },
      );
    }
    return NextResponse.json({ error: "Incorrect admin passcode." }, { status: 401 });
  }

  const token = await createAdminSessionToken();
  if (!token) {
    return NextResponse.json(
      {
        error:
          "The admin console is locked. Set ADMIN_PASSCODE in your environment to enable it.",
      },
      { status: 503 },
    );
  }

  const response = NextResponse.json({
    authed: true,
    passcodeSource: await passcodeSource(),
  });
  response.cookies.set(ADMIN_COOKIE_NAME, token, adminCookieOptions());
  return response;
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  const response = NextResponse.json({ authed: false });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    ...adminCookieOptions(),
    maxAge: 0,
  });
  return response;
}
