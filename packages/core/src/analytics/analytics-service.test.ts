import { describe, expect, it } from "vitest";

import { ratio } from "./analytics-service";

describe("ratio", () => {
  it("returns null when denominator is zero", () => {
    expect(ratio(3, 0)).toBeNull();
  });

  it("returns rounded ratio", () => {
    expect(ratio(1, 4)).toBe(0.25);
  });
});
