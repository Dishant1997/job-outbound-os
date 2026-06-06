import { describe, expect, it } from "vitest";

import {
  addCampaignTargetsBodySchema,
  campaignListQuerySchema,
  createCampaignBodySchema,
  patchCampaignBodySchema,
} from "./campaign";

describe("campaignListQuerySchema", () => {
  it("defaults pagination", () => {
    const q = campaignListQuerySchema.parse({});
    expect(q.page).toBe(1);
  });
});

describe("createCampaignBodySchema", () => {
  it("accepts minimal campaign", () => {
    const b = createCampaignBodySchema.parse({
      name: "April",
      channel: "EMAIL",
      sendMode: "MANUAL",
    });
    expect(b.name).toBe("April");
  });
});

describe("patchCampaignBodySchema", () => {
  it("rejects empty patch", () => {
    expect(patchCampaignBodySchema.safeParse({}).success).toBe(false);
  });
});

describe("addCampaignTargetsBodySchema", () => {
  it("requires at least one target", () => {
    expect(
      addCampaignTargetsBodySchema.safeParse({ targets: [] }).success,
    ).toBe(false);
  });
});
