import { describe, expect, it } from "vitest";

import {
  canonicalPresetMatch,
  INDUSTRY_PRESETS,
  mergeIndustries,
  partitionIndustries,
} from "./industry-presets";

describe("industry-presets (Phase 3 — settings)", () => {
  it("canonicalPresetMatch normalizes case to the canonical label", () => {
    const canon = canonicalPresetMatch("fintech & financial services");
    expect(canon).toBe("Fintech & financial services");
  });

  it("partitionIndustries separates list presets from custom strings", () => {
    const { preset, custom } = partitionIndustries([
      "Fintech & financial services",
      "My custom vertical",
    ]);
    expect(preset).toContain("Fintech & financial services");
    expect(custom).toEqual(["My custom vertical"]);
  });

  it("mergeIndustries keeps at most 50 entries", () => {
    const preset = INDUSTRY_PRESETS.slice(0, 30);
    const custom = Array.from({ length: 30 }, (_, i) => `custom-${i}`);
    expect(mergeIndustries(preset, custom).length).toBe(50);
  });
});
