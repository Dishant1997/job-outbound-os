import { describe, expect, it } from "vitest";

import { serverEnvSchema } from "./env";

describe("serverEnvSchema (Phase 2 — env validation)", () => {
  it("accepts minimal valid server env", () => {
    const parsed = serverEnvSchema.safeParse({
      NODE_ENV: "development",
      DATABASE_URL: "postgresql://localhost:5432/db",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.DATABASE_URL).toBe("postgresql://localhost:5432/db");
    }
  });

  it("rejects invalid database URL", () => {
    const parsed = serverEnvSchema.safeParse({
      NODE_ENV: "development",
      DATABASE_URL: "not-a-url",
    });
    expect(parsed.success).toBe(false);
  });
});
