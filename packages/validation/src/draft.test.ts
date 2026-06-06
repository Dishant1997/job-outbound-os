import { describe, expect, it } from "vitest";

import {
  draftListQuerySchema,
  generateDraftBodySchema,
  patchDraftBodySchema,
} from "./draft";

describe("generateDraftBodySchema", () => {
  it("parses a valid generate payload", () => {
    const b = generateDraftBodySchema.parse({
      jobId: "j1",
      contactId: "c1",
      templateId: "t1",
      resumeVersionId: "rv1",
      channel: "EMAIL",
      generationMode: "AI_ASSISTED",
    });
    expect(b.generationMode).toBe("AI_ASSISTED");
  });

  it("rejects extra keys", () => {
    const r = generateDraftBodySchema.safeParse({
      jobId: "j1",
      contactId: "c1",
      templateId: "t1",
      resumeVersionId: "rv1",
      channel: "EMAIL",
      generationMode: "TEMPLATE_ONLY",
      extra: "nope",
    });
    expect(r.success).toBe(false);
  });
});

describe("patchDraftBodySchema", () => {
  it("requires at least one field", () => {
    expect(patchDraftBodySchema.safeParse({}).success).toBe(false);
    expect(
      patchDraftBodySchema.safeParse({ body: "x" }).success,
    ).toBe(true);
  });
});

describe("draftListQuerySchema", () => {
  it("defaults page", () => {
    expect(draftListQuerySchema.parse({}).page).toBe(1);
  });
});
