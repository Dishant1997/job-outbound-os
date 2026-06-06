import { describe, expect, it } from "vitest";

import {
  createResumeBodySchema,
  createResumeVersionJsonSchema,
  isAllowedResumeMime,
  patchResumeBodySchema,
  resumeListQuerySchema,
} from "./resume";

describe("resume schemas (Phase 4)", () => {
  it("createResumeBodySchema requires non-empty title", () => {
    expect(createResumeBodySchema.safeParse({ title: "" }).success).toBe(
      false,
    );
    expect(
      createResumeBodySchema.safeParse({ title: "Backend" }).success,
    ).toBe(true);
  });

  it("patchResumeBodySchema requires at least one field", () => {
    expect(patchResumeBodySchema.safeParse({}).success).toBe(false);
    expect(patchResumeBodySchema.safeParse({ title: "X" }).success).toBe(
      true,
    );
  });

  it("createResumeVersionJsonSchema validates URL and file fields", () => {
    const ok = createResumeVersionJsonSchema.safeParse({
      fileName: "cv.pdf",
      fileUrl: "https://cdn.example.com/cv.pdf",
      fileType: "application/pdf",
      fileSize: 1024,
    });
    expect(ok.success).toBe(true);
  });

  it("resumeListQuerySchema coerces page and pageSize", () => {
    const parsed = resumeListQuerySchema.parse({
      page: "2",
      pageSize: "10",
    });
    expect(parsed.page).toBe(2);
    expect(parsed.pageSize).toBe(10);
  });

  it("isAllowedResumeMime matches expected types", () => {
    expect(isAllowedResumeMime("application/pdf")).toBe(true);
    expect(isAllowedResumeMime("text/plain")).toBe(true);
    expect(isAllowedResumeMime("application/octet-stream")).toBe(false);
  });
});
