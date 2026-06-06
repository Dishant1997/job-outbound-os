import { describe, expect, it } from "vitest";

import { checkRateLimit } from "./rate-limit";

describe("checkRateLimit", () => {
  it("allows under limit", () => {
    expect(checkRateLimit("k1", 5, 60_000)).toEqual({ ok: true });
    expect(checkRateLimit("k1", 5, 60_000)).toEqual({ ok: true });
  });

  it("blocks after limit within window", () => {
    const key = `k2-${Math.random()}`;
    for (let i = 0; i < 2; i += 1) {
      checkRateLimit(key, 2, 60_000);
    }
    const last = checkRateLimit(key, 2, 60_000);
    expect(last.ok).toBe(false);
    if (!last.ok) {
      expect(last.retryAfterSec).toBeGreaterThan(0);
    }
  });
});
