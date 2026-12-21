import crypto from "node:crypto";
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "@/lib/constants";
import { getSql } from "@/lib/neon";

/**
 * Simple in-memory rate limiter: max RATE_LIMIT_MAX submissions per IP
 * per rolling hour.
 *
 * How it works: for each IP we store the start time of the current window
 * and how many submissions happened in it. When the window expires, the
 * counter resets.
 *
 * Known limitation (deliberate, and discussed in the README Part 4 answer):
 * this state lives in one server instance's memory, so on a multi-instance
 * deployment each instance counts separately, and a restart clears the
 * counters. A production fix would be Redis/Upstash with a shared counter.
 *
 * The `now` parameter is injectable so unit tests can simulate time
 * passing without actually waiting an hour.
 */

interface Window {
  count: number;
  windowStart: number; // ms timestamp when the current window began
}

const buckets = new Map<string, Window>();

export interface RateLimitResult {
  allowed: boolean;
  /** How many submissions remain in the current window. */
  remaining: number;
  /** ms timestamp when the counter resets (end of the current window). */
  resetAt: number;
}

/**
 * Record an attempt from `ip` and report whether it is allowed.
 * Call this BEFORE processing the request body.
 */
export function checkRateLimit(ip: string, now: number = Date.now()): RateLimitResult {
  if (buckets.size > 500) {
    for (const [k, w] of buckets.entries()) {
      if (now - w.windowStart >= RATE_LIMIT_WINDOW_MS) {
        buckets.delete(k);
      }
    }
  }
  const window = buckets.get(ip);

  // No window yet, or the previous window has expired -> start a fresh one.
  if (!window || now - window.windowStart >= RATE_LIMIT_WINDOW_MS) {
    buckets.set(ip, { count: 1, windowStart: now });
    return { allowed: true, remaining: RATE_LIMIT_MAX - 1, resetAt: now + RATE_LIMIT_WINDOW_MS };
  }

  // Inside an active window.
  if (window.count >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: window.windowStart + RATE_LIMIT_WINDOW_MS,
    };
  }

  window.count += 1;
  return {
    allowed: true,
    remaining: RATE_LIMIT_MAX - window.count,
    resetAt: window.windowStart + RATE_LIMIT_WINDOW_MS,
  };
}

/** Test helper: wipe all counters between test cases. */
export function resetRateLimits(): void {
  buckets.clear();
}

/**
 * Persistent Neon PostgreSQL rate limiter (default 5 requests per rolling hour).
 */
export async function checkRateLimitPersistent(
  key: string,
  maxAttempts: number = RATE_LIMIT_MAX
): Promise<{ allowed: boolean; resetAt: number }> {
  const keyHash = crypto.createHash("sha256").update(key).digest("hex");
  const resetAt = Date.now() + RATE_LIMIT_WINDOW_MS;
  const limit = Math.max(1, maxAttempts);

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO rate_limit_records (key_hash)
      SELECT ${keyHash}
      WHERE (
        SELECT COUNT(*)::int
        FROM rate_limit_records
        WHERE key_hash = ${keyHash}
          AND created_at >= NOW() - INTERVAL '1 hour'
      ) < ${limit}
      RETURNING id
    `;
    return { allowed: inserted.length > 0, resetAt };
  } catch (err) {
    console.error("[rateLimit] Persistent rate limit DB error, falling back to in-memory:", err);
    return checkRateLimit(key);
  }
}
