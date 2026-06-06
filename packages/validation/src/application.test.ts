import { describe, expect, it } from "vitest";

import {
  appendApplicationEventBodySchema,
  applicationListQuerySchema,
  createApplicationBodySchema,
  patchApplicationBodySchema,
} from "./application";

describe("applicationListQuerySchema", () => {
  it("defaults pagination", () => {
    const q = applicationListQuerySchema.parse({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });

  it("parses filters", () => {
    const q = applicationListQuerySchema.parse({
      status: "APPLIED",
      stage: "SCREENING",
      jobId: "job1",
      fromDate: "2026-01-01T00:00:00.000Z",
      toDate: "2026-12-31T23:59:59.000Z",
    });
    expect(q.status).toBe("APPLIED");
    expect(q.fromDate).toBeDefined();
  });
});

describe("createApplicationBodySchema", () => {
  it("accepts API contract shape", () => {
    const b = createApplicationBodySchema.parse({
      jobId: "job_123",
      resumeVersionId: "rv_123",
      source: "LINKEDIN",
      status: "APPLIED",
      stage: "SCREENING",
      appliedAt: "2026-04-17T15:30:00.000Z",
    });
    expect(b.source).toBe("LINKEDIN");
  });
});

describe("patchApplicationBodySchema", () => {
  it("allows partial updates", () => {
    const b = patchApplicationBodySchema.parse({ status: "IN_PROGRESS" });
    expect(b.status).toBe("IN_PROGRESS");
  });
});

describe("appendApplicationEventBodySchema", () => {
  it("accepts status transition", () => {
    const b = appendApplicationEventBodySchema.parse({
      eventType: "interview_scheduled",
      fromStatus: "APPLIED",
      toStatus: "IN_PROGRESS",
    });
    expect(b.eventType).toBe("interview_scheduled");
  });
});
