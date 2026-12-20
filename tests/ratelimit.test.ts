import { describe, it, expect, beforeEach } from "vitest";
import { checkRateLimit, resetRateLimits } from "../src/lib/rateLimit";
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "../src/lib/constants";

/**
 * Part 2 — automated tests for the spam-protection rate limit:
 * max 5 submissions per IP per rolling hour.
 *
 * `checkRateLimit` accepts an injectable `now` timestamp so we can simulate
 * time passing without waiting an hour.
 */
describe("checkRateLimit (5 per IP per hour)", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("allows the first RATE_LIMIT_MAX submissions from one IP", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      const res = checkRateLimit("1.2.3.4", t0 + i);
      expect(res.allowed).toBe(true);
    }
  });

  it("blocks the (RATE_LIMIT_MAX + 1)-th submission inside the same window", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      checkRateLimit("1.2.3.4", t0 + i);
    }
    const blocked = checkRateLimit("1.2.3.4", t0 + RATE_LIMIT_MAX);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("resets the counter once the 1-hour window has expired", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      checkRateLimit("1.2.3.4", t0 + i);
    }
    expect(checkRateLimit("1.2.3.4", t0 + RATE_LIMIT_MAX).allowed).toBe(false);

    // One millisecond after the window expires, the IP gets a fresh budget.
    const afterWindow = checkRateLimit("1.2.3.4", t0 + RATE_LIMIT_WINDOW_MS + 1);
    expect(afterWindow.allowed).toBe(true);
  });

  it("tracks each IP independently", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      checkRateLimit("10.0.0.1", t0 + i);
    }
    expect(checkRateLimit("10.0.0.1", t0).allowed).toBe(false);
    // A different IP is unaffected by the first IP's exhausted budget.
    expect(checkRateLimit("10.0.0.2", t0).allowed).toBe(true);
  });
});