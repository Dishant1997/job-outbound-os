import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique, upsert } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock("@job-outbound/db", () => ({
  prisma: {
    user: {
      findUnique,
    },
    profile: {
      upsert,
    },
  },
}));

import { upsertProfileForClerkUserId } from "./profile-service";

describe("upsertProfileForClerkUserId (Phase 3)", () => {
  beforeEach(() => {
    findUnique.mockReset();
    upsert.mockReset();
  });

  it("returns null when no User row exists for clerk id", async () => {
    findUnique.mockResolvedValue(null);
    const result = await upsertProfileForClerkUserId("clerk_missing", {
      headline: "Hello",
    });
    expect(result).toBeNull();
    expect(upsert).not.toHaveBeenCalled();
  });

  it("upserts Profile when User exists", async () => {
    findUnique.mockResolvedValue({ id: "user-99" });
    upsert.mockResolvedValue({ id: "prof-1", userId: "user-99" });

    const result = await upsertProfileForClerkUserId("clerk_ok", {
      headline: "Staff engineer",
      targetRoles: ["Backend"],
    });

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-99" },
        update: expect.objectContaining({
          headline: "Staff engineer",
          targetRoles: { set: ["Backend"] },
        }),
      }),
    );
    expect(result).toEqual({ id: "prof-1", userId: "user-99" });
  });
});
