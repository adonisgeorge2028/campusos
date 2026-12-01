// ---------------------------------------------------------------------------
// Admin credentials
//
// The passcode can come from three places, in order:
//   1. A hash stored after the operator changes it.
//   2. ADMIN_PASSCODE from the environment.
//   3. The local-development fallback.
//
// Storage is remote when Supabase is configured: the hash and the session
// secret live in a dedicated `app_config` row (`id = "admin_credentials"`) that
// only the service role can reach. The public config API reads `id = "default"`
// and sanitizes it, so credentials never leave the server. Without Supabase the
// same data is kept in `.data/admin-auth.json` for local development.
//
// This is still a single-operator surface; a team deployment should use a real
// identity provider or a managed secret store.
// ---------------------------------------------------------------------------

import { promises as fs } from "node:fs";
import path from "node:path";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { adminPasscode } from "@/lib/server/app-config";
import { serviceClient } from "@/lib/server/supabase-service";

const FILE_PATH = path.join(process.cwd(), ".data", "admin-auth.json");
const REMOTE_ID = "admin_credentials";

interface StoredCredentials {
  salt: string;
  hash: string;
  sessionSecret: string;
  updatedAt: string;
}

function parseCredentials(raw: unknown): StoredCredentials | null {
  if (!raw || typeof raw !== "object") return null;
  const parsed = raw as Partial<StoredCredentials>;
  if (
    typeof parsed.salt === "string" &&
    typeof parsed.hash === "string" &&
    typeof parsed.sessionSecret === "string" &&
    parsed.sessionSecret.length > 0
  ) {
    return {
      salt: parsed.salt,
      hash: parsed.hash,
      sessionSecret: parsed.sessionSecret,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    };
  }
  return null;
}

async function readFileCredentials(): Promise<StoredCredentials | null> {
  try {
    const raw = await fs.readFile(FILE_PATH, "utf8");
    return parseCredentials(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function writeFileCredentials(credentials: StoredCredentials): Promise<void> {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(credentials, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });
}

async function readCredentials(): Promise<StoredCredentials | null> {
  const supabase = serviceClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("app_config")
      .select("config")
      .eq("id", REMOTE_ID)
      .maybeSingle();
    if (!error) return parseCredentials(data?.config);
    if (!/does not exist|schema cache|permission denied/i.test(error.message)) {
      console.warn("[CampusOS] Could not read admin credentials", error.message);
    }
    // In cloud mode the environment passcode remains the source of truth; do
    // not silently fall back to a local file that another instance cannot see.
    return null;
  }
  return readFileCredentials();
}

async function writeCredentials(credentials: StoredCredentials): Promise<void> {
  const supabase = serviceClient();
  if (supabase) {
    const { error } = await supabase.from("app_config").upsert({
      id: REMOTE_ID,
      config: credentials,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      throw new Error(`Could not save admin credentials: ${error.message}`);
    }
    return;
  }
  await writeFileCredentials(credentials);
}

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString("hex");
}

function hashForCompare(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export type PasscodeSource = "stored" | "env" | "default" | "missing";

export async function passcodeSource(): Promise<PasscodeSource> {
  const credentials = await readCredentials();
  if (credentials?.hash) return "stored";
  if (process.env.ADMIN_PASSCODE?.trim()) return "env";
  if (adminPasscode()) return "default";
  return "missing";
}

export async function getStoredSessionSecret(): Promise<string | null> {
  try {
    const credentials = await readCredentials();
    if (credentials?.sessionSecret) return credentials.sessionSecret;
    const sessionSecret = randomBytes(32).toString("base64url");
    await writeCredentials({
      salt: credentials?.salt ?? "",
      hash: credentials?.hash ?? "",
      sessionSecret,
      updatedAt: credentials?.updatedAt ?? "",
    });
    return sessionSecret;
  } catch (error) {
    console.warn(
      "[CampusOS] Could not persist the admin session secret",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

export async function verifyAdminPassword(input: string): Promise<boolean> {
  if (!input) return false;
  const credentials = await readCredentials();
  if (credentials?.hash) {
    const candidate = Buffer.from(hashPassword(input, credentials.salt), "hex");
    const expected = Buffer.from(credentials.hash, "hex");
    if (candidate.length !== expected.length) return false;
    return timingSafeEqual(candidate, expected);
  }
  const expected = adminPasscode();
  if (!expected) return false;
  return timingSafeEqual(hashForCompare(input), hashForCompare(expected));
}

export function validateNewPasscode(value: string): string | null {
  if (value.length < 8) return "Use at least 8 characters.";
  if (value.length > 128) return "Use 128 characters or fewer.";
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return "Include at least one letter and one number.";
  }
  return null;
}

export async function changeAdminPassword(
  current: string,
  next: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await verifyAdminPassword(current))) {
    return { ok: false, error: "Current passcode is incorrect." };
  }
  if (current === next) {
    return { ok: false, error: "Choose a passcode different from the current one." };
  }
  const validation = validateNewPasscode(next);
  if (validation) return { ok: false, error: validation };

  const salt = randomBytes(16).toString("hex");
  const hash = hashPassword(next, salt);
  // Rotate the session secret so other open consoles are signed out. The
  // caller issues a fresh cookie for the console that made the change.
  const sessionSecret = randomBytes(32).toString("base64url");
  try {
    await writeCredentials({
      salt,
      hash,
      sessionSecret,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error(
      "[CampusOS] Could not save the new admin passcode",
      error instanceof Error ? error.message : error,
    );
    return {
      ok: false,
      error: "Could not save the new passcode. The server could not write to storage.",
    };
  }
  return { ok: true };
}
