#!/usr/bin/env node
/**
 * Print a simple CampusOS marketing funnel from Supabase `analytics_events`.
 *
 * Usage:
 *   npm run analytics            # last 30 days
 *   npm run analytics -- 7       # last 7 days
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from
 * `.env.local` via `node --env-file`. The service-role key is server-only.
 */
import { createClient } from "@supabase/supabase-js";

const days = Math.max(1, Number(process.argv[2] || 30));
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  console.error("Run: node --env-file=.env.local scripts/analytics-report.mjs");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
const rows = [];
const pageSize = 1000;

for (let from = 0; ; from += pageSize) {
  const { data, error } = await supabase
    .from("analytics_events")
    .select("name, path, ref_code, session_id, created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: true })
    .range(from, from + pageSize - 1);
  if (error) {
    console.error("Could not read analytics_events:", error.message);
    if (/does not exist|could not find the table|schema cache/i.test(error.message)) {
      console.error("Run supabase/analytics.sql in the Supabase SQL Editor first.");
    }
    process.exit(1);
  }
  rows.push(...(data ?? []));
  if (!data || data.length < pageSize) break;
}

const events = new Map();
const sessionsByEvent = new Map();
const refs = new Map();
const dailyLanding = new Map();
const sessions = new Set();

for (const row of rows) {
  events.set(row.name, (events.get(row.name) ?? 0) + 1);
  sessions.add(row.session_id);
  if (!sessionsByEvent.has(row.name)) sessionsByEvent.set(row.name, new Set());
  sessionsByEvent.get(row.name).add(row.session_id);
  if (row.ref_code) refs.set(row.ref_code, (refs.get(row.ref_code) ?? 0) + 1);
  if (row.name === "landing_view") {
    const day = row.created_at.slice(0, 10);
    dailyLanding.set(day, (dailyLanding.get(day) ?? 0) + 1);
  }
}

const sessionCount = (name) => sessionsByEvent.get(name)?.size ?? 0;
const pct = (part, whole) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "—");

console.log(`\nCampusOS marketing report — last ${days} day(s)`);
console.log(`Events: ${rows.length} · Unique sessions: ${sessions.size}\n`);

if (rows.length === 0) {
  console.log("No events yet. Open the landing page in production to start collecting.");
  process.exit(0);
}

console.log("Funnel (unique sessions)");
const landing = sessionCount("landing_view");
const demo = sessionCount("demo_started");
const signupStart = sessionCount("signup_started");
const signupDone = sessionCount("signup_completed");
const firstTask = sessionCount("first_task_created");
const rowsOut = [
  ["landing_view", landing, "—"],
  ["demo_started", demo, pct(demo, landing)],
  ["signup_started", signupStart, pct(signupStart, landing)],
  ["signup_completed", signupDone, pct(signupDone, signupStart)],
  ["first_task_created", firstTask, pct(firstTask, signupDone)],
];
for (const [label, count, rate] of rowsOut) {
  console.log(`  ${label.padEnd(20)} ${String(count).padStart(6)}   ${rate}`);
}

console.log("\nAll events");
for (const [name, count] of [...events.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${name.padEnd(22)} ${String(count).padStart(6)}`);
}

if (refs.size > 0) {
  console.log("\nAmbassador codes");
  for (const [code, count] of [...refs.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${code.padEnd(22)} ${String(count).padStart(6)}`);
  }
}

if (dailyLanding.size > 0) {
  console.log("\nLanding views by day");
  for (const [day, count] of [...dailyLanding.entries()].slice(-14)) {
    const bar = "█".repeat(Math.min(40, count));
    console.log(`  ${day}  ${String(count).padStart(4)}  ${bar}`);
  }
}
console.log("");
