import { beforeEach, describe, expect, it, vi } from "vitest";

const { findFirstJob, findFirstApp, createApp } = vi.hoisted(() => ({
  findFirstJob: vi.fn(),
  findFirstApp: vi.fn(),
  createApp: vi.fn(),
}));

vi.mock("@job-outbound/db", () => ({
  prisma: {
    job: { findFirst: findFirstJob },
    application: { findFirst: findFirstApp, create: createApp },
  },
}));

import { createApplicationForUser } from "./application-service";

describe("createApplicationForUser", () => {
  beforeEach(() => {
    findFirstJob.mockReset();
    findFirstApp.mockReset();
    createApp.mockReset();
  });

  it("returns 404 when job missing", async () => {
    findFirstJob.mockResolvedValue(null);
    const r = await createApplicationForUser("u1", {
      jobId: "j1",
      source: "MANUAL",
      status: "APPLIED",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(404);
  });

  it("returns 409 when duplicate user+job", async () => {
    findFirstJob.mockResolvedValue({ id: "j1" });
    findFirstApp.mockResolvedValue({ id: "existing" });
    const r = await createApplicationForUser("u1", {
      jobId: "j1",
      source: "MANUAL",
      status: "APPLIED",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(409);
  });
});
