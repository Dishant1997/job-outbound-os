import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique } = vi.hoisted(() => ({
  findUnique: vi.fn(),
}));

vi.mock("@job-outbound/db", () => ({
  prisma: {
    user: {
      findUnique,
    },
  },
}));

import { getUserIdByClerkId } from "./user-by-clerk";

describe("getUserIdByClerkId (Phase 2)", () => {
  beforeEach(() => {
    findUnique.mockReset();
  });

  it("returns user id when Clerk user exists", async () => {
    findUnique.mockResolvedValue({ id: "internal-id-1" });
    await expect(getUserIdByClerkId("clerk_x")).resolves.toBe("internal-id-1");
    expect(findUnique).toHaveBeenCalledWith({
      where: { clerkId: "clerk_x" },
      select: { id: true },
    });
  });

  it("returns null when user is missing", async () => {
    findUnique.mockResolvedValue(null);
    await expect(getUserIdByClerkId("unknown")).resolves.toBeNull();
  });
});
