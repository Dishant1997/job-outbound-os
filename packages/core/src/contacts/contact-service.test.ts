import { beforeEach, describe, expect, it, vi } from "vitest";

const { findFirst } = vi.hoisted(() => ({
  findFirst: vi.fn(),
}));

vi.mock("@job-outbound/db", () => ({
  prisma: {
    jobMatch: {
      findFirst,
    },
  },
}));

import { userHasJobMatch } from "./contact-service";

describe("userHasJobMatch", () => {
  beforeEach(() => {
    findFirst.mockReset();
  });

  it("returns true when a JobMatch exists", async () => {
    findFirst.mockResolvedValue({ id: "m1" });
    await expect(userHasJobMatch("u1", "j1")).resolves.toBe(true);
    expect(findFirst).toHaveBeenCalledWith({
      where: { userId: "u1", jobId: "j1" },
      select: { id: true },
    });
  });

  it("returns false when no match", async () => {
    findFirst.mockResolvedValue(null);
    await expect(userHasJobMatch("u1", "j1")).resolves.toBe(false);
  });
});
