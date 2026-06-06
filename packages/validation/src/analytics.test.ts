import { describe, expect, it } from "vitest";

import {
  analyticsCampaignQuerySchema,
  analyticsDateRangeQuerySchema,
} from "./analytics";

describe("analyticsDateRangeQuerySchema", () => {
  it("defaults pagination", () => {
    const q = analyticsDateRangeQuerySchema.parse({});
    expect(q.page).toBe(1);
  });

  it("parses ISO range", () => {
    const q = analyticsDateRangeQuerySchema.parse({
      fromDate: "2026-01-01T00:00:00.000Z",
      toDate: "2026-06-01T00:00:00.000Z",
    });
    expect(q.fromDate).toBeDefined();
  });
});

describe("analyticsCampaignQuerySchema", () => {
  it("accepts campaign id", () => {
    const q = analyticsCampaignQuerySchema.parse({
      campaignId: "c1",
    });
    expect(q.campaignId).toBe("c1");
  });
});
