// ---------------------------------------------------------------------------
// Shared rate limiting
//
// Serverless deployments do not keep a module-level Map between requests, so
// the counter lives in Postgres when Supabase is configured. The SQL function
// `consume_rate_limit` performs one atomic upsert, which makes it safe across
// concurrent instances. Without Supabase, the in-memory fallback keeps local
// development and single-process deployments working.
//
// Keys are hashed before storage: the reports and login limits never persist a
// raw IP address.
// ---------------------------------------------------------------------------

import { createHash } from "node:crypto";
import { serviceClient } from "@/lib/server/supabase-service";

export interface RateLimitOptions {
  /** Raw scope + identity, for example `reports:203.0.113.7`. */
  key: string;
  /** Allowed requests inside the window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export type RateLimitResult =
  | { ok: true; remaining: number }
  | { ok: false; retryAfter: number };

interface MemoryRecord {
  count: number;
  resetAt: number;
}

const memory = new Map<string, MemoryRecord>();

function storageKey(key: string): string {
  return createHash("sha256").update(key).digest("hex").slice(0, 40);
}

function pruneMemory(now: number) {
  if (memory.size < 500) return;
  for (const [key, record] of memory) {
    if (record.resetAt <= now) memory.delete(key);
  }
}

function consumeMemory(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  pruneMemory(now);
  const record = memory.get(key);
  if (record && record.resetAt > now) {
    if (record.count >= limit) {
      return {
        ok: false,
        retryAfter: Math.max(1, Math.ceil((record.resetAt - now) / 1000)),
      };
    }
    record.count += 1;
    return { ok: true, remaining: Math.max(0, limit - record.count) };
  }
  memory.set(key, { count: 1, resetAt: now + windowMs });
  return { ok: true, remaining: Math.max(0, limit - 1) };
}

function asResult(data: unknown, limit: number): RateLimitResult | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  const record = row as Record<string, unknown>;
  const allowed = record.allowed === true;
  const retryAfter = Number(record.retry_after);
  if (!allowed) {
    return {
      ok: false,
      retryAfter: Number.isFinite(retryAfter) ? Math.max(1, Math.round(retryAfter)) : 60,
    };
  }
  return { ok: true, remaining: Math.max(0, limit - 1) };
}

export async function consumeRateLimit({
  key,
  limit,
  windowMs,
}: RateLimitOptions): Promise<RateLimitResult> {
  const hashed = storageKey(key);
  const supabase = serviceClient();

  if (supabase) {
    const { data, error } = await supabase.rpc("consume_rate_limit", {
      p_key: hashed,
      p_limit: limit,
      p_window_seconds: Math.max(1, Math.ceil(windowMs / 1000)),
    });
    if (!error) {
      const result = asResult(data, limit);
      if (result) return result;
    } else if (!/could not find the function|does not exist/i.test(error.message)) {
      console.warn("[CampusOS] Rate limit RPC failed; using memory", error.message);
    }
  }

  return consumeMemory(hashed, limit, windowMs);
}

/** Clear a counter after a successful login so a valid attempt resets the clock. */
export async function resetRateLimit(key: string): Promise<void> {
  const hashed = storageKey(key);
  memory.delete(hashed);
  const supabase = serviceClient();
  if (!supabase) return;
  const { error } = await supabase.from("rate_limits").delete().eq("key", hashed);
  if (error && !/does not exist|permission denied|could not find the table|schema cache/i.test(error.message)) {
    console.warn("[CampusOS] Could not reset rate limit", error.message);
  }
}
