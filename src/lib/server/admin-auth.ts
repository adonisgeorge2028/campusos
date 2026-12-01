// ---------------------------------------------------------------------------
// Admin session auth
//
// The admin console exchanges the passcode for a signed, HttpOnly session
// cookie and rate-limits failed attempts. The passcode itself can be stored as
// a scrypt hash (after an operator changes it), supplied by ADMIN_PASSCODE, or
// fall back to the local-development default.
// ---------------------------------------------------------------------------

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { adminPasscode } from "@/lib/server/app-config";
import {
  getStoredSessionSecret,
  passcodeSource,
  verifyAdminPassword,
} from "@/lib/server/admin-credentials";
import { clientKey, isSameOrigin } from "@/lib/server/request";
import { consumeRateLimit, resetRateLimit } from "@/lib/server/rate-limit";

export { clientKey, isSameOrigin };

export const ADMIN_COOKIE_NAME = "campusos_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8;
const SESSION_TTL_MS = ADMIN_SESSION_TTL_SECONDS * 1000;

const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;

async function sessionSecret(): Promise<string | null> {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured) return configured;

  const stored = await getStoredSessionSecret();
  if (stored) return stored;

  const passcode = adminPasscode();
  if (!passcode) return null;
  return createHash("sha256").update(`campusos-admin-session:${passcode}`).digest("hex");
}

async function sign(payload: string): Promise<string | null> {
  const secret = await sessionSecret();
  if (!secret) return null;
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export async function createAdminSessionToken(): Promise<string | null> {
  const nonce = randomBytes(16).toString("base64url");
  const payload = `v1.${Date.now() + SESSION_TTL_MS}.${nonce}`;
  const signature = await sign(payload);
  return signature ? `${payload}.${signature}` : null;
}

export async function verifyAdminSessionToken(
  token: string | undefined | null,
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 4) return false;
  const [version, expiresRaw, nonce, signature] = parts;
  if (version !== "v1" || !nonce) return false;
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires <= Date.now()) return false;
  const expected = await sign(`${version}.${expiresRaw}.${nonce}`);
  if (!expected) return false;
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  };
}

export async function hasAdminSession(): Promise<boolean> {
  const jar = await cookies();
  return verifyAdminSessionToken(jar.get(ADMIN_COOKIE_NAME)?.value);
}

export type LoginResult =
  | { ok: true }
  | { ok: false; reason: "missing" | "rate_limited" | "invalid"; retryAfter?: number };

export async function attemptAdminLogin(
  request: Request,
  passcode: string,
): Promise<LoginResult> {
  if ((await passcodeSource()) === "missing") {
    return { ok: false, reason: "missing" };
  }

  const key = `admin-login:${clientKey(request)}`;
  const limit = await consumeRateLimit({
    key,
    limit: MAX_ATTEMPTS,
    windowMs: ATTEMPT_WINDOW_MS,
  });

  if (!limit.ok) {
    return {
      ok: false,
      reason: "rate_limited",
      retryAfter: limit.retryAfter,
    };
  }

  if (!(await verifyAdminPassword(passcode))) {
    return { ok: false, reason: "invalid" };
  }

  await resetRateLimit(key);
  return { ok: true };
}
