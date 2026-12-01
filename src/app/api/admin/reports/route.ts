import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/server/admin-auth";
import { listReports } from "@/lib/server/reports";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await hasAdminSession())) {
    return NextResponse.json(
      { error: "Admin session required. Unlock the console again." },
      { status: 401 },
    );
  }
  try {
    const reports = await listReports(100);
    return NextResponse.json({ reports });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not read reports." },
      { status: 500 },
    );
  }
}
