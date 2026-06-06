import { beforeEach, describe, expect, it, vi } from "vitest";

const { upsert } = vi.hoisted(() => ({
  upsert: vi.fn(),
}));

vi.mock("@job-outbound/db", () => ({
  prisma: {
    user: {
      upsert,
    },
  },
}));

import { ensureAppUser } from "./ensure-app-user";

describe("ensureAppUser (Phase 2 — app user sync)", () => {
  beforeEach(() => {
    upsert.mockReset();
    upsert.mockResolvedValue({ id: "u1" });
  });

  it("calls prisma.user.upsert with clerkId, nested profile create, and update fields", async () => {
    await ensureAppUser({
      clerkId: "clerk_abc",
      email: "user@example.com",
      name: "Test User",
    });

    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert).toHaveBeenCalledWith({
      where: { clerkId: "clerk_abc" },
      create: {
        clerkId: "clerk_abc",
        email: "user@example.com",
        name: "Test User",
        profile: { create: {} },
      },
      update: {
        email: "user@example.com",
        name: "Test User",
      },
    });
  });
});
