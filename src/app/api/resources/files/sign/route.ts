import { NextResponse } from "next/server";
import { authenticatedUser } from "@/lib/server/user-auth";
import { isSameOrigin } from "@/lib/server/request";
import { RESOURCE_BUCKET } from "@/lib/server/resource-storage";

export const dynamic = "force-dynamic";

/** Creates a short-lived signed URL for a file owned by the signed-in user. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  const auth = await authenticatedUser(request);
  if (!auth) {
    return NextResponse.json({ error: "Sign in to open this file." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const path =
    body && typeof body === "object"
      ? String((body as Record<string, unknown>).path ?? "").trim()
      : "";
  const downloadName =
    body && typeof body === "object"
      ? String((body as Record<string, unknown>).name ?? "")
          .trim()
          .slice(0, 240)
      : "";

  if (!path.startsWith(`${auth.user.id}/`)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  const { data, error } = await auth.supabase.storage
    .from(RESOURCE_BUCKET)
    .createSignedUrl(path, 60 * 60, downloadName ? { download: downloadName } : undefined);
  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: error?.message ?? "Could not open the file." },
      { status: 500 },
    );
  }
  return NextResponse.json({ url: data.signedUrl, expiresIn: 3600 });
}
