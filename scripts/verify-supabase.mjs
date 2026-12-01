// End-to-end Supabase verification for CampusOS.
//
// It is intentionally separate from the app: it uses the service-role key to
// create two temporary users, then signs in with the public anon key to prove
// that Row Level Security isolates their workspaces.
//
// Usage:
//   1. Create a Supabase project.
//   2. Run supabase/schema.sql in the SQL editor.
//   3. Put NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and
//      SUPABASE_SERVICE_ROLE_KEY in .env.local.
//   4. node scripts/verify-supabase.mjs
//
// Temporary users, workspaces, and reports are removed at the end. If a step
// fails, the script still tries to clean up and then exits non-zero.

import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(file = ".env.local") {
  if (!existsSync(file)) return;
  const text = readFileSync(file, "utf8");
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvFile();

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const missing = [
  !url && "NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL)",
  !anonKey && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  !serviceKey && "SUPABASE_SERVICE_ROLE_KEY",
].filter(Boolean);

if (missing.length > 0) {
  console.error("Supabase is not configured. Missing:");
  for (const item of missing) console.error(`  - ${item}`);
  console.error("\nAdd the values to .env.local, then run this script again.");
  process.exit(1);
}

function client(key, options = {}) {
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, ...options.auth },
    ...options,
  });
}

const admin = client(serviceKey);
const anonymous = client(anonKey);

const stamp = Date.now();
const password = `CampusOS-verify-${randomUUID()}`;
const users = [];
const workspaceIds = [];
const reportIds = [];
let failures = 0;

function pass(label) {
  console.log(`  ok   ${label}`);
}

function fail(label, detail) {
  failures += 1;
  console.error(`  FAIL ${label}`);
  if (detail) console.error(`       ${detail}`);
}

function check(label, condition, detail) {
  if (condition) pass(label);
  else fail(label, detail);
}

async function createTestUser(index) {
  const email = `campusos-verify-${stamp}-${index}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { campusos_verification: true },
  });
  if (error || !data.user) {
    throw new Error(`Could not create test user ${index}: ${error?.message ?? "unknown error"}`);
  }
  users.push(data.user.id);
  return { id: data.user.id, email };
}

async function signIn(email) {
  const auth = client(anonKey);
  const { data, error } = await auth.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    throw new Error(`Could not sign in ${email}: ${error?.message ?? "no session"}`);
  }
  await auth.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  return auth;
}

async function main() {
  console.log(`Verifying Supabase project: ${url}\n`);

  console.log("Schema");
  const workspaces = await admin.from("workspaces").select("user_id").limit(1);
  check("workspaces table is readable with the service role", !workspaces.error, workspaces.error?.message);

  const config = await admin.from("app_config").select("id").limit(1);
  check("app_config table exists", !config.error, config.error?.message);

  const reports = await admin.from("reports").select("id").limit(1);
  check("reports table exists", !reports.error, reports.error?.message);

  if (workspaces.error || config.error || reports.error) {
    throw new Error("Run supabase/schema.sql before verifying.");
  }

  console.log("\nAuthentication");
  const first = await createTestUser(1);
  const second = await createTestUser(2);
  pass(`created two temporary auth users`);

  const clientA = await signIn(first.email);
  const clientB = await signIn(second.email);
  pass("both users can sign in with email and password");

  console.log("\nWorkspace isolation");
  const markerA = `alpha-${randomUUID()}`;
  const markerB = `beta-${randomUUID()}`;

  const insertA = await clientA
    .from("workspaces")
    .insert({ user_id: first.id, data: { marker: markerA } })
    .select("user_id")
    .single();
  check("user A can insert their own workspace", !insertA.error, insertA.error?.message);
  if (!insertA.error) workspaceIds.push(first.id);

  const insertB = await clientB
    .from("workspaces")
    .insert({ user_id: second.id, data: { marker: markerB } })
    .select("user_id")
    .single();
  check("user B can insert their own workspace", !insertB.error, insertB.error?.message);
  if (!insertB.error) workspaceIds.push(second.id);

  const ownRows = await clientA.from("workspaces").select("user_id, data");
  const ownIds = (ownRows.data ?? []).map((row) => row.user_id);
  check(
    "user A sees exactly one workspace",
    !ownRows.error && ownIds.length === 1 && ownIds[0] === first.id,
    ownRows.error?.message ?? `saw ${ownIds.length} rows`,
  );

  const crossRows = await clientA
    .from("workspaces")
    .select("user_id")
    .eq("user_id", second.id);
  check(
    "user A cannot read user B's workspace",
    !crossRows.error && (crossRows.data ?? []).length === 0,
    crossRows.error?.message ?? `saw ${(crossRows.data ?? []).length} rows`,
  );

  const crossUpdate = await clientA
    .from("workspaces")
    .update({ data: { marker: "tampered" } })
    .eq("user_id", second.id)
    .select("user_id");
  check(
    "user A cannot update user B's workspace",
    !crossUpdate.error && (crossUpdate.data ?? []).length === 0,
    crossUpdate.error?.message ?? `updated ${(crossUpdate.data ?? []).length} rows`,
  );

  const anonymousRows = await anonymous.from("workspaces").select("user_id");
  check(
    "anonymous requests cannot read workspaces",
    !anonymousRows.error && (anonymousRows.data ?? []).length === 0,
    anonymousRows.error?.message ?? `saw ${(anonymousRows.data ?? []).length} rows`,
  );

  console.log("\nRate limiting");
  const rateKey = `verify-${randomUUID()}`;
  const rateFirst = await admin.rpc("consume_rate_limit", {
    p_key: rateKey,
    p_limit: 2,
    p_window_seconds: 60,
  });
  const rateSecond = await admin.rpc("consume_rate_limit", {
    p_key: rateKey,
    p_limit: 2,
    p_window_seconds: 60,
  });
  const rateThird = await admin.rpc("consume_rate_limit", {
    p_key: rateKey,
    p_limit: 2,
    p_window_seconds: 60,
  });
  const rateRows = [rateFirst, rateSecond, rateThird].map((result) =>
    Array.isArray(result.data) ? result.data[0] : result.data,
  );
  check(
    "consume_rate_limit exists and is callable with the service role",
    !rateFirst.error && !rateSecond.error && !rateThird.error,
    rateFirst.error?.message ?? rateSecond.error?.message ?? rateThird.error?.message,
  );
  check(
    "the limiter allows the limit and blocks the next request",
    rateRows[0]?.allowed === true &&
      rateRows[1]?.allowed === true &&
      rateRows[2]?.allowed === false,
    JSON.stringify(rateRows),
  );
  const rateCleanup = await admin.from("rate_limits").delete().eq("key", rateKey);
  check("rate-limit rows can be cleaned up", !rateCleanup.error, rateCleanup.error?.message);

  console.log("\nReports");
  const report = await admin
    .from("reports")
    .insert({
      kind: "feedback",
      name: "Verification",
      email: "",
      message: "Automated RLS verification; safe to delete.",
      page: "scripts/verify-supabase.mjs",
      user_agent: "node",
    })
    .select("id")
    .single();
  check("service role can insert a report", !report.error, report.error?.message);
  if (!report.error) reportIds.push(report.data.id);

  const reportCount = await admin.from("reports").select("id").limit(1);
  check("service role can read reports", !reportCount.error, reportCount.error?.message);

  const publicReports = await anonymous.from("reports").select("id");
  check(
    "anonymous requests cannot read reports",
    !publicReports.error && (publicReports.data ?? []).length === 0,
    publicReports.error?.message ?? `saw ${(publicReports.data ?? []).length} rows`,
  );
}

async function cleanup() {
  console.log("\nCleanup");
  for (const id of workspaceIds) {
    const { error } = await admin.from("workspaces").delete().eq("user_id", id);
    if (error) fail(`delete workspace ${id}`, error.message);
  }
  for (const id of reportIds) {
    const { error } = await admin.from("reports").delete().eq("id", id);
    if (error) fail(`delete report ${id}`, error.message);
  }
  for (const id of users) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) fail(`delete user ${id}`, error.message);
  }
  pass("temporary rows and users removed");
}

try {
  await main();
} catch (error) {
  fail("verification aborted", error instanceof Error ? error.message : String(error));
} finally {
  await cleanup();
}

console.log("");
if (failures > 0) {
  console.error(`Verification failed with ${failures} problem${failures === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log("Live Supabase verification passed.");
