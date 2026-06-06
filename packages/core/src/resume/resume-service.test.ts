import { beforeEach, describe, expect, it, vi } from "vitest";

const { resumeCreate, resumeFindFirst } = vi.hoisted(() => ({
  resumeCreate: vi.fn(),
  resumeFindFirst: vi.fn(),
}));

vi.mock("@job-outbound/db", () => ({
  prisma: {
    resume: {
      create: resumeCreate,
      findFirst: resumeFindFirst,
    },
  },
}));

import { createResume, getResumeForUser } from "./resume-service";

describe("resume-service (Phase 4)", () => {
  beforeEach(() => {
    resumeCreate.mockReset();
    resumeFindFirst.mockReset();
  });

  it("createResume stores userId, title, and description", async () => {
    resumeCreate.mockResolvedValue({
      id: "r1",
      title: "CV",
      userId: "u1",
    });

    await createResume("u1", {
      title: "CV",
      description: "Backend focus",
    });

    expect(resumeCreate).toHaveBeenCalledWith({
      data: {
        userId: "u1",
        title: "CV",
        description: "Backend focus",
      },
    });
  });

  it("getResumeForUser scopes by resume id and user id", async () => {
    resumeFindFirst.mockResolvedValue(null);
    await getResumeForUser("resume-1", "user-1");
    expect(resumeFindFirst).toHaveBeenCalledWith({
      where: { id: "resume-1", userId: "user-1" },
    });
  });
});
