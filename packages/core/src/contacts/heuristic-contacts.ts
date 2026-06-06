import type { ContactType } from "@prisma/client";

export function guessEmailDomain(
  companyName: string,
  companyDomain: string | null | undefined,
): string {
  const trimmed = companyDomain?.trim().toLowerCase();
  if (trimmed) {
    return trimmed.replace(/^https?:\/\//, "").split("/")[0] ?? trimmed;
  }
  const slug = companyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 28);
  return slug ? `${slug}.com` : "company.com";
}

export type HeuristicContactSeed = {
  fullName: string;
  firstName: string;
  lastName: string;
  title: string;
  email: string;
  contactType: ContactType;
  relevanceScore: number;
  reachabilityScore: number;
  confidenceScore: number;
  contextSummary: string;
  /** When found via public pages / SerpAPI discovery */
  linkedinUrl?: string | null;
  /** How the row was discovered (for ContactContext.source) */
  discoveryChannel?: "python" | "ts";
};

function contactTypeDiscoveryBonus(contactType: ContactType): number {
  if (contactType === "RECRUITER") return 12;
  if (contactType === "HIRING_MANAGER") return 8;
  if (contactType === "TEAM_MEMBER") return 4;
  return 0;
}

function titleContextBonus(contactType: ContactType, jobTitleLower: string): number {
  let b = 0;
  if (contactType === "RECRUITER" && /intern|campus|university|new grad/i.test(jobTitleLower)) {
    b += 6;
  }
  if (
    contactType === "HIRING_MANAGER" &&
    /engineer|developer|software|platform|ml|security|sre|devops/i.test(jobTitleLower)
  ) {
    b += 5;
  }
  if (contactType === "TEAM_MEMBER" && /principal|staff|lead|senior/i.test(jobTitleLower)) {
    b += 3;
  }
  return b;
}

/**
 * Ranks contacts for outreach: recruiter-first for cold email, then HM, then peer,
 * with small boosts from job-title keywords (deterministic, no external APIs).
 */
export function rankHeuristicContactSeeds(
  seeds: HeuristicContactSeed[],
  jobTitle: string,
): HeuristicContactSeed[] {
  const jt = jobTitle.toLowerCase();
  const scored = seeds.map((seed) => {
    const base =
      seed.relevanceScore * 0.34 +
      seed.reachabilityScore * 0.26 +
      seed.confidenceScore * 0.4;
    const score =
      base +
      contactTypeDiscoveryBonus(seed.contactType) +
      titleContextBonus(seed.contactType, jt);
    return { seed, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.map(({ seed }, i) => ({
    ...seed,
    confidenceScore: Math.max(52, 93 - i * 8),
  }));
}

/**
 * Deterministic demo contacts for MVP discovery (no external APIs).
 * Replaces prior HEURISTIC contacts for the same job when discovery runs again.
 */
export function buildHeuristicContactSeeds(
  companyName: string,
  companyDomain: string | null | undefined,
  jobTitle: string,
): HeuristicContactSeed[] {
  const domain = guessEmailDomain(companyName, companyDomain);
  const shortCo = companyName.split(",")[0]?.trim() ?? companyName;

  const base: HeuristicContactSeed[] = [
    {
      fullName: "Jordan Lee",
      firstName: "Jordan",
      lastName: "Lee",
      title: "Technical Recruiter",
      email: `jordan.lee@${domain}`,
      contactType: "RECRUITER",
      relevanceScore: 88,
      reachabilityScore: 72,
      confidenceScore: 81,
      contextSummary: `Likely owns intake for engineering roles at ${shortCo}. Good first touch for the ${jobTitle} posting.`,
    },
    {
      fullName: "Sam Rivera",
      firstName: "Sam",
      lastName: "Rivera",
      title: "Engineering Manager",
      email: `sam.rivera@${domain}`,
      contactType: "HIRING_MANAGER",
      relevanceScore: 91,
      reachabilityScore: 58,
      confidenceScore: 77,
      contextSummary: `Probable hiring manager for teams adjacent to ${jobTitle}. Mention team scope and measurable impact.`,
    },
    {
      fullName: "Priya Shah",
      firstName: "Priya",
      lastName: "Shah",
      title: "Senior Software Engineer",
      email: `priya.shah@${domain}`,
      contactType: "TEAM_MEMBER",
      relevanceScore: 76,
      reachabilityScore: 64,
      confidenceScore: 69,
      contextSummary: `Peer IC who may refer or clarify stack expectations for ${jobTitle} at ${shortCo}.`,
    },
  ];

  return rankHeuristicContactSeeds(base, jobTitle);
}
