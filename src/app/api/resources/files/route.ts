import { NextResponse } from "next/server";
import { authenticatedUser } from "@/lib/server/user-auth";
import { isSameOrigin } from "@/lib/server/request";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import {
  MAX_RESOURCE_FILE_BYTES,
  RESOURCE_BUCKET,
  ensureResourceBucket,
  resourceFilePath,
} from "@/lib/server/resource-storage";

export const dynamic = "force-dynamic";

const RESOURCE_ID = /^[A-Za-z0-9_-]{1,80}$/;
const MAX_NAME_LENGTH = 240;
const MAX_MIME_LENGTH = 160;

/**
 * Creates a short-lived signed upload token. Uploading the bytes directly to
 * Supabase avoids serverless request-body limits and keeps large files off the
 * app server. The path is always prefixed with the signed-in user's id.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  const auth = await authenticatedUser(request);
  if (!auth) {
    return NextResponse.json(
      { error: "Sign in to upload files. Local demo mode stores files in this browser." },
      { status: 401 },
    );
  }

  const limit = await consumeRateLimit({
    key: `resource-upload:${auth.user.id}`,
    limit: 60,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Upload limit reached. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
  }

  const record =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const resourceId = String(record.resourceId ?? "").trim();
  const name = String(record.name ?? "").trim().slice(0, MAX_NAME_LENGTH);
  const size = Number(record.size);
  const mime = String(record.mime ?? "application/octet-stream")
    .trim()
    .slice(0, MAX_MIME_LENGTH);

  if (!RESOURCE_ID.test(resourceId)) {
    return NextResponse.json({ error: "Invalid resource." }, { status: 400 });
  }
  if (!name) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  if (!Number.isFinite(size) || size <= 0) {
    return NextResponse.json({ error: "That file is empty." }, { status: 400 });
  }
  if (size > MAX_RESOURCE_FILE_BYTES) {
    return NextResponse.json({ error: "Files must be 10 MB or smaller." }, { status: 413 });
  }

  try {
    await ensureResourceBucket(auth.supabase);
    const path = resourceFilePath(auth.user.id, resourceId, name);
    const { data, error } = await auth.supabase.storage
      .from(RESOURCE_BUCKET)
      .createSignedUploadUrl(path, { upsert: false });
    if (error || !data?.token) {
      return NextResponse.json(
        { error: `Could not prepare the upload: ${error?.message ?? "no token returned"}` },
        { status: 500 },
      );
    }
    return NextResponse.json({ path, token: data.token, mime });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not prepare the upload." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  const auth = await authenticatedUser(request);
  if (!auth) {
    return NextResponse.json({ error: "Sign in to delete files." }, { status: 401 });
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

  if (!path.startsWith(`${auth.user.id}/`)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  try {
    const { error } = await auth.supabase.storage.from(RESOURCE_BUCKET).remove([path]);
    if (error) {
      return NextResponse.json(
        { error: `Could not delete the file: ${error.message}` },
        { status: 500 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not delete the file." },
      { status: 500 },
    );
  }
}
