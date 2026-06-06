import { describe, expect, it } from "vitest";

import { resumeIntelligenceV1Schema } from "./resume-intelligence";

describe("resumeIntelligenceV1Schema", () => {
  it("accepts a minimal valid document", () => {
    const parsed = resumeIntelligenceV1Schema.parse({
      kind: "resume_intelligence_v1",
      headline: "Dev",
      contacts: { emails: ["a@b.co"], phones: [] },
      skills: ["Rust"],
      experience: [
        { title: "IC", company: "Co", duration: "2021 - 2022", highlights: ["Did things"] },
      ],
      education: [{ line: "MS — School" }],
      meta: { lineCount: 3, charCount: 10, previewLines: ["a", "b"] },
    });
    expect(parsed.kind).toBe("resume_intelligence_v1");
  });

  it("rejects wrong kind", () => {
    expect(() =>
      resumeIntelligenceV1Schema.parse({
        kind: "resume_parse_v1",
        headline: null,
        contacts: { emails: [], phones: [] },
        skills: [],
        experience: [],
        education: [],
        meta: { lineCount: 0, charCount: 0, previewLines: [] },
      }),
    ).toThrow();
  });
});
