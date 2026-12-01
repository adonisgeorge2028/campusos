import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/server/supabase-service";
import { isSameOrigin } from "@/lib/server/request";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { deleteAccount } from "@/lib/server/accounts";

export const dynamic = "force-dynamic";

/**
 * Deletes the signed-in user's own account. The caller must send their Supabase
 * access token and type their email address as confirmation. The service-role
 * client performs the deletion; the `workspaces` row is removed by the
 * `on delete cascade` foreign key.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }

  const supabase = serviceClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Account deletion is not available: Supabase is not configured." },
      { status: 503 },
    );
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return NextResponse.json({ error: "Sign in again to delete your account." }, { status: 401 });
  }

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const user = userData?.user;
  if (userError || !user) {
    return NextResponse.json({ error: "Sign in again to delete your account." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const confirmEmail =
    body && typeof body === "object"
      ? String((body as Record<string, unknown>).confirmEmail ?? "").trim().toLowerCase()
      : "";
  const accountEmail = (user.email ?? "").trim().toLowerCase();

  if (!accountEmail) {
    return NextResponse.json(
      { error: "This account has no email address and cannot be deleted here." },
      { status: 400 },
    );
  }
  if (confirmEmail !== accountEmail) {
    return NextResponse.json(
      { error: "Type the account email exactly to confirm deletion." },
      { status: 400 },
    );
  }

  const limit = await consumeRateLimit({
    key: `account-delete:${user.id}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  try {
    await deleteAccount(user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not delete the account." },
      { status: 500 },
    );
  }
}
