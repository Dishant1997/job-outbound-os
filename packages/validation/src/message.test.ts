import { describe, expect, it } from "vitest";

import {
  appendMessageEventBodySchema,
  messageListQuerySchema,
  sendMessageBodySchema,
} from "./message";

describe("sendMessageBodySchema", () => {
  it("accepts draft send", () => {
    const b = sendMessageBodySchema.parse({
      draftId: "d1",
      campaignId: "c1",
    });
    expect("draftId" in b).toBe(true);
  });

  it("accepts explicit send", () => {
    const b = sendMessageBodySchema.parse({
      contactId: "x",
      jobId: "y",
      channel: "EMAIL",
      subject: "S",
      body: "B",
    });
    expect("contactId" in b).toBe(true);
  });

  it("rejects mixed shape", () => {
    const r = sendMessageBodySchema.safeParse({
      draftId: "d",
      contactId: "c",
    });
    expect(r.success).toBe(false);
  });
});

describe("messageListQuerySchema", () => {
  it("defaults page", () => {
    expect(messageListQuerySchema.parse({}).page).toBe(1);
  });

  it("parses ISO date range and direction", () => {
    const q = messageListQuerySchema.parse({
      fromDate: "2026-01-01T00:00:00.000Z",
      toDate: "2026-12-31T23:59:59.000Z",
      direction: "OUTBOUND",
      needsFollowUp: "true",
    });
    expect(q.fromDate).toBe("2026-01-01T00:00:00.000Z");
    expect(q.direction).toBe("OUTBOUND");
    expect(q.needsFollowUp).toBe(true);
  });
});

describe("appendMessageEventBodySchema", () => {
  it("accepts event type and optional metadata", () => {
    const b = appendMessageEventBodySchema.parse({
      eventType: "opened",
      metadataJson: { src: "test" },
      providerEventId: "evt_1",
    });
    expect(b.eventType).toBe("opened");
  });
});
