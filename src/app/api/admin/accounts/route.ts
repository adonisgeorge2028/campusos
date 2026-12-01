import { NextResponse } from "next/server";
import { hasAdminSession, isSameOrigin } from "@/lib/server/admin-auth";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { deleteAccount, findAccount, listAccounts } from "@/lib/server/accounts";

export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    { error: "Admin session required. Unlock the console again." },
    { status: 401 },
  );
}

export async function GET() {
  if (!(await hasAdminSession())) return unauthorized();
  try {
    const accounts = await listAccounts();
    return NextResponse.json({ accounts });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not read accounts." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
  }
  if (!(await hasAdminSession())) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const source = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const userId = typeof source.userId === "string" ? source.userId.trim() : "";
  const confirmEmail =
    typeof source.email === "string" ? source.email.trim().toLowerCase() : "";
  if (!userId || !confirmEmail) {
    return NextResponse.json(
      { error: "Choose an account and type its email to confirm." },
      { status: 400 },
    );
  }

  const limit = await consumeRateLimit({
    key: `admin-account-delete:${userId}`,
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many deletion attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  try {
    const account = await findAccount(userId);
    if (!account) {
      return NextResponse.json({ error: "That account no longer exists." }, { status: 404 });
    }
    if (account.email.trim().toLowerCase() !== confirmEmail) {
      return NextResponse.json(
        { error: "The typed email does not match the account." },
        { status: 400 },
      );
    }
    await deleteAccount(userId);
    return NextResponse.json({ ok: true, email: account.email });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not delete the account." },
      { status: 500 },
    );
  }
}
