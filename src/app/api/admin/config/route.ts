import { NextResponse } from "next/server";
import {
  adminPasscode,
  getAppConfig,
  saveAppConfig,
} from "@/lib/server/app-config";
import { hasAdminSession, isSameOrigin } from "@/lib/server/admin-auth";
import { passcodeSource } from "@/lib/server/admin-credentials";

export const dynamic = "force-dynamic";

function lockedResponse() {
  if (!adminPasscode()) {
    return NextResponse.json(
      {
        error:
          "The admin console is locked. Set ADMIN_PASSCODE in your environment to enable it.",
      },
      { status: 503 },
    );
  }
  return NextResponse.json(
    { error: "Admin session required. Unlock the console again." },
    { status: 401 },
  );
}

export async function GET() {
  if (!(await hasAdminSession())) return lockedResponse();
  try {
    const config = await getAppConfig();
    return NextResponse.json({
      config,
      passcodeSource: await passcodeSource(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not read config." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  if (!(await hasAdminSession())) return lockedResponse();
  try {
    const body = (await request.json()) as unknown;
    const config = await saveAppConfig(body);
    return NextResponse.json({ config });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save config." },
      { status: 500 },
    );
  }
}
