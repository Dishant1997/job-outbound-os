import { describe, expect, it } from "vitest";

import {
  profilePatchSchema,
  remotePreferencesSchema,
} from "./profile";

describe("profilePatchSchema (Phase 3)", () => {
  it("accepts empty patch object", () => {
    const parsed = profilePatchSchema.safeParse({});
    expect(parsed.success).toBe(true);
  });

  it("accepts remotePreferences with unique values", () => {
    const parsed = profilePatchSchema.safeParse({
      remotePreferences: ["REMOTE", "HYBRID"],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects duplicate remotePreferences", () => {
    const parsed = profilePatchSchema.safeParse({
      remotePreferences: ["REMOTE", "REMOTE"],
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects salaryMin greater than salaryMax", () => {
    const parsed = profilePatchSchema.safeParse({
      salaryMin: 200000,
      salaryMax: 100000,
    });
    expect(parsed.success).toBe(false);
  });

  it("maps empty string linkedinUrl to null via preprocess", () => {
    const parsed = profilePatchSchema.safeParse({
      linkedinUrl: "",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.linkedinUrl).toBeNull();
    }
  });
});

describe("remotePreferencesSchema", () => {
  it("rejects more than three entries", () => {
    const parsed = remotePreferencesSchema.safeParse([
      "REMOTE",
      "HYBRID",
      "ONSITE",
      "REMOTE",
    ]);
    expect(parsed.success).toBe(false);
  });
});
