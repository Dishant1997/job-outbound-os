import type { Job, ResumeVersion } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  computeMatchScores,
  keywordCoverageScore,
  keywordOverlapScore,
  skillListVsJobOverlap,
} from "./match-scoring";

describe("keywordOverlapScore", () => {
  it("returns high overlap for shared technical terms", () => {
    const a = "backend engineer typescript postgres kafka";
    const b = "senior backend engineer with typescript and postgres experience";
    const s = keywordOverlapScore(a, b);
    expect(s).toBeGreaterThan(40);
  });

  it("returns low overlap for unrelated text", () => {
    const s = keywordOverlapScore("pastry chef baking", "linux kernel driver");
    expect(s).toBeLessThan(20);
  });
});

describe("keywordCoverageScore", () => {
  it("measures how many keywords appear in job text", () => {
    const job = "We need python kubernetes and terraform";
    const cov = keywordCoverageScore(
      ["Python", "Kubernetes", "Rust"],
      job,
    );
    expect(cov).toBeGreaterThan(60);
  });
});

describe("skillListVsJobOverlap", () => {
  it("counts skills that appear in job text", () => {
    const job = "We use python pytorch and kubernetes for ml platform work";
    const s = skillListVsJobOverlap(["Python", "Kubernetes", "Rust"], job);
    expect(s).toBeGreaterThan(50);
  });
});

describe("computeMatchScores (structured resume)", () => {
  it("uses resume_intelligence_v1 skills when scoring", () => {
    const job = {
      id: "j1",
      title: "ML Platform Engineer",
      descriptionRaw: "python pytorch kubernetes terraform",
      companyName: "Acme",
      salaryMin: null,
      salaryMax: null,
      remoteType: "REMOTE",
    } as Job;

    const resumeVersion = {
      rawText: "",
      summary: "",
      parsedJson: {
        kind: "resume_intelligence_v1",
        headline: "Engineer",
        contacts: { emails: [], phones: [] },
        skills: ["Python", "PyTorch", "Kubernetes"],
        experience: [],
        education: [],
        meta: { lineCount: 1, charCount: 1, previewLines: ["x"] },
      },
    } as unknown as ResumeVersion;

    const scores = computeMatchScores({
      profile: null,
      resumeVersion,
      job,
    });
    expect(scores.semanticScore).toBeGreaterThan(35);
  });
});
