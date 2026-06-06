import type { ContactType, Job } from "@prisma/client";

import { guessEmailDomain, type HeuristicContactSeed } from "./heuristic-contacts";

const LINKEDIN_HREF_RE =
  /href=["']([^"']*linkedin\.com\/in\/[a-zA-Z0-9_-]+)\/?[^"']*["']/gi;

const LINKEDIN_ANY_RE =
  /https?:\/\/(?:[\w-]+\.)?linkedin\.com\/in\/([a-zA-Z0-9_-]+)\/?/gi;

const DEFAULT_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (compatible; JobOutboundOS/1.0; +https://example.com; public-page fetch)",
  Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

export function normalizeLinkedInProfileUrl(raw: string): string | null {
  const m = raw.match(/linkedin\.com\/in\/([a-zA-Z0-9_-]+)/i);
  return m?.[1] ? `https://www.linkedin.com/in/${m[1]}/` : null;
}

export function slugToDisplayName(slug: string): string {
  return slug
    .replace(/_/g, "-")
    .split("-")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}

function extractSlugFromUrl(url: string): string {
  const m = url.match(/\/in\/([a-zA-Z0-9_-]+)/i);
  return m?.[1] ?? "contact";
}

function splitFirstLast(display: string): { firstName: string; lastName: string } {
  const parts = display.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "Contact", lastName: "User" };
  if (parts.length === 1) return { firstName: parts[0]!, lastName: "User" };
  return { firstName: parts[0]!, lastName: parts[parts.length - 1]! };
}

function guessEmailLocal(first: string, last: string): string {
  const f = first.toLowerCase().replace(/[^a-z]/g, "");
  const l = last.toLowerCase().replace(/[^a-z]/g, "");
  return `${f}.${l}`;
}

function inferContactType(anchorLower: string): ContactType {
  if (/recruit|talent|people|hr |human resources|staffing/.test(anchorLower)) {
    return "RECRUITER";
  }
  if (/manager|director|vp |head of|lead\b/.test(anchorLower)) {
    return "HIRING_MANAGER";
  }
  if (/engineer|developer|scientist|architect/.test(anchorLower)) {
    return "TEAM_MEMBER";
  }
  return "OTHER";
}

export function extractLinkedInHitsFromHtml(html: string): Array<{
  url: string;
  anchorText: string;
}> {
  const seen = new Set<string>();
  const out: Array<{ url: string; anchorText: string }> = [];

  let m: RegExpExecArray | null;
  LINKEDIN_HREF_RE.lastIndex = 0;
  while ((m = LINKEDIN_HREF_RE.exec(html)) !== null) {
    const raw = m[1]?.replace(/&amp;/g, "&") ?? "";
    const normalized = normalizeLinkedInProfileUrl(raw);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push({ url: normalized, anchorText: "" });
  }

  LINKEDIN_ANY_RE.lastIndex = 0;
  while ((m = LINKEDIN_ANY_RE.exec(html)) !== null) {
    const slug = m[1];
    if (!slug) continue;
    const normalized = `https://www.linkedin.com/in/${slug}/`;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push({ url: normalized, anchorText: slugToDisplayName(slug) });
  }

  return out;
}

/** Public company pages used for LinkedIn URL discovery (Python CLI and TS fetch). */
export function careersPageUrls(companyDomain: string | null | undefined): string[] {
  const raw = companyDomain?.trim().toLowerCase().replace(/^https?:\/\//, "");
  const host = raw?.split("/")[0];
  if (!host || !host.includes(".")) return [];
  const base = `https://${host}`;
  return [`${base}/careers`, `${base}/about`, `${base}/about/careers`];
}

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: DEFAULT_HEADERS,
      signal: AbortSignal.timeout(14_000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("text/html") && !ct.includes("application/xhtml")) {
      return null;
    }
    return await res.text();
  } catch {
    return null;
  }
}

type SerpOrganic = { link?: string };

async function serpApiLinkedInUrls(
  companyName: string,
  jobTitle: string,
): Promise<string[]> {
  const key = process.env.SERPAPI_KEY?.trim();
  if (!key) return [];

  const q = `site:linkedin.com/in "${companyName}" (recruiter OR talent OR hiring OR engineer OR manager OR director)`;
  const u = new URL("https://serpapi.com/search.json");
  u.searchParams.set("engine", "google");
  u.searchParams.set("q", q);
  u.searchParams.set("api_key", key);
  u.searchParams.set("num", "8");

  try {
    const res = await fetch(u.toString(), { signal: AbortSignal.timeout(22_000) });
    if (!res.ok) return [];
    const data = (await res.json()) as { organic_results?: SerpOrganic[] };
    const urls: string[] = [];
    for (const row of data.organic_results ?? []) {
      const link = row.link;
      if (!link) continue;
      const n = normalizeLinkedInProfileUrl(link);
      if (n && !urls.includes(n)) urls.push(n);
    }
    return urls;
  } catch {
    return [];
  }
}

function hitToSeed(
  hit: { url: string; anchorText: string },
  job: Job,
  mailDomain: string,
): HeuristicContactSeed {
  const slug = extractSlugFromUrl(hit.url);
  const display =
    hit.anchorText.trim() && hit.anchorText !== slugToDisplayName(slug)
      ? hit.anchorText.trim()
      : slugToDisplayName(slug);
  const { firstName, lastName } = splitFirstLast(display);
  const anchorLow = hit.anchorText.toLowerCase();
  const contactType = inferContactType(anchorLow || display.toLowerCase());
  const emailLocal = guessEmailLocal(firstName, lastName);
  const email = `${emailLocal}@${mailDomain}`;

  return {
    fullName: display,
    firstName,
    lastName,
    title:
      contactType === "RECRUITER"
        ? "Talent / recruiting"
        : contactType === "HIRING_MANAGER"
          ? "Hiring leadership"
          : "Professional contact",
    email,
    contactType,
    relevanceScore: 92,
    reachabilityScore: 72,
    confidenceScore: 88,
    linkedinUrl: hit.url,
    contextSummary: `Public LinkedIn URL surfaced from company web / search signals for ${job.companyName} — ${job.title}. Email is a pattern guess; verify before outreach.`,
  };
}

/**
 * Fetches public company pages (and optionally SerpAPI) to find `/in/` URLs, then maps them to contact seeds.
 * Does not scrape linkedin.com HTML directly.
 */
export async function discoverPublicWebContactSeeds(job: Job): Promise<HeuristicContactSeed[]> {
  const mailDomain = guessEmailDomain(job.companyName, job.companyDomain);
  const seeds: HeuristicContactSeed[] = [];
  const seenUrl = new Set<string>();

  for (const url of careersPageUrls(job.companyDomain)) {
    const html = await fetchHtml(url);
    if (!html) continue;
    for (const hit of extractLinkedInHitsFromHtml(html)) {
      const n = normalizeLinkedInProfileUrl(hit.url);
      if (!n || seenUrl.has(n)) continue;
      seenUrl.add(n);
      seeds.push(hitToSeed({ ...hit, url: n }, job, mailDomain));
      if (seeds.length >= 5) return seeds;
    }
  }

  for (const liUrl of await serpApiLinkedInUrls(job.companyName, job.title)) {
    const n = normalizeLinkedInProfileUrl(liUrl);
    if (!n || seenUrl.has(n)) continue;
    seenUrl.add(n);
    seeds.push(
      hitToSeed({ url: n, anchorText: slugToDisplayName(extractSlugFromUrl(n)) }, job, mailDomain),
    );
    if (seeds.length >= 5) break;
  }

  return seeds;
}

/**
 * Prefer publicly discovered rows (often include LinkedIn), then fill from pure heuristics.
 */
export function mergeDiscoverySeeds(
  publicSeeds: HeuristicContactSeed[],
  heuristicSeeds: HeuristicContactSeed[],
): HeuristicContactSeed[] {
  const out: HeuristicContactSeed[] = [];
  const seen = new Set<string>();
  const key = (s: HeuristicContactSeed) =>
    `${s.email.toLowerCase()}|${s.fullName.toLowerCase()}`;

  for (const s of publicSeeds) {
    if (out.length >= 5) break;
    const k = key(s);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  for (const s of heuristicSeeds) {
    if (out.length >= 5) break;
    const k = key(s);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  return out;
}
