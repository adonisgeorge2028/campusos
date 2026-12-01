import { NextResponse } from "next/server";
import { getAppConfig } from "@/lib/server/app-config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getAppConfig();
    return NextResponse.json(
      { config },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not read config." },
      { status: 500 },
    );
  }
}
