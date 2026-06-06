import { describe, expect, it } from "vitest";

import {
  buildHeuristicContactSeeds,
  guessEmailDomain,
} from "./heuristic-contacts";

describe("guessEmailDomain", () => {
  it("uses companyDomain when provided", () => {
    expect(guessEmailDomain("Acme", "careers.acme.io")).toBe("careers.acme.io");
  });

  it("strips protocol from companyDomain", () => {
    expect(guessEmailDomain("Acme", "https://www.acme.com/path")).toBe(
      "www.acme.com",
    );
  });

  it("derives a slug domain from company name when domain missing", () => {
    expect(guessEmailDomain("Acme Corp", null)).toBe("acmecorp.com");
  });
});

describe("buildHeuristicContactSeeds", () => {
  it("returns three contacts with emails on the guessed domain", () => {
    const seeds = buildHeuristicContactSeeds(
      "Demo Co",
      null,
      "Staff Engineer",
    );
    expect(seeds).toHaveLength(3);
    expect(seeds[0]?.email).toContain("@democo.com");
    expect(seeds.map((s) => s.contactType).sort()).toEqual(
      ["HIRING_MANAGER", "RECRUITER", "TEAM_MEMBER"].sort(),
    );
  });

  it("ranks recruiter first for typical engineering titles", () => {
    const seeds = buildHeuristicContactSeeds(
      "Demo Co",
      null,
      "Senior Software Engineer",
    );
    expect(seeds[0]?.contactType).toBe("RECRUITER");
    expect(seeds[0]?.confidenceScore).toBeGreaterThanOrEqual(
      seeds[1]?.confidenceScore ?? 0,
    );
  });
});
