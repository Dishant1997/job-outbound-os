import { describe, expect, it } from "vitest";

import {
  extractLinkedInHitsFromHtml,
  mergeDiscoverySeeds,
  normalizeLinkedInProfileUrl,
} from "./public-web-discovery";
import type { HeuristicContactSeed } from "./heuristic-contacts";

describe("public-web-discovery", () => {
  it("normalizes LinkedIn profile URLs", () => {
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/in/jane-doe-123/"),
    ).toBe("https://www.linkedin.com/in/jane-doe-123/");
  });

  it("extracts unique /in/ URLs from HTML", () => {
    const html = `
      <a href="https://www.linkedin.com/in/alice-smith/">Alice</a>
      <a href="https://www.linkedin.com/in/bob-jones/">Bob</a>
    `;
    const hits = extractLinkedInHitsFromHtml(html);
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(hits.every((h) => h.url.includes("/in/"))).toBe(true);
  });

  it("mergeDiscoverySeeds prefers public first and caps at five", () => {
    const pub: HeuristicContactSeed[] = [
      {
        fullName: "A A",
        firstName: "A",
        lastName: "A",
        title: "R",
        email: "a.a@x.com",
        contactType: "RECRUITER",
        relevanceScore: 90,
        reachabilityScore: 70,
        confidenceScore: 90,
        contextSummary: "p",
        linkedinUrl: "https://www.linkedin.com/in/aa/",
      },
    ];
    const heur: HeuristicContactSeed[] = Array.from({ length: 5 }, (_, i) => ({
      fullName: `H${i} H${i}`,
      firstName: "H",
      lastName: `${i}`,
      title: "E",
      email: `h${i}.h${i}@x.com`,
      contactType: "TEAM_MEMBER" as const,
      relevanceScore: 70,
      reachabilityScore: 60,
      confidenceScore: 70,
      contextSummary: "h",
    }));
    const m = mergeDiscoverySeeds(pub, heur);
    expect(m.length).toBe(5);
    expect(m[0]?.linkedinUrl).toContain("linkedin.com");
  });
});
