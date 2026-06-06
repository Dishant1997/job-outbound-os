import { createHash } from "node:crypto";

import type { JobRemoteType } from "@prisma/client";

export type ParsedGoogleCareersJob = {
  title: string;
  location: string;
  remoteType: JobRemoteType;
  descriptionRaw: string;
  /** Stable id derived from title + location */
  sourceJobId: string;
};

function stableSourceJobId(title: string, location: string): string {
  return createHash("sha256")
    .update(`${title.trim()}\n${location.trim()}`)
    .digest("hex")
    .slice(0, 24);
}

/**
 * Best-effort remote classification from Google Careers location strings.
 */
export function inferGoogleJobRemoteType(location: string): JobRemoteType {
  const l = location.toLowerCase();
  if (/\bremote\b|work from home|wfh/i.test(l)) return "REMOTE";
  if (/\+[\d]+\s*more|;\s*.+;\s*|multiple locations/i.test(l)) return "HYBRID";
  return "ONSITE";
}

function extractLocation(block: string): string {
  const pipe = block.match(/Google \| ([^\n]+)/);
  if (pipe?.[1]) return pipe[1].trim();
  const place = block.match(/Google_place_([^\n]+)/);
  if (place?.[1]) return place[1].replace(/\\/g, "").trim();
  return "Unknown";
}

function extractDescription(title: string, block: string): string {
  const parts: string[] = [];
  const lines = block.split("\n").map((l) => l.trim());
  const narrative = lines
    .filter(
      (l) =>
        l.length > 0 &&
        !l.startsWith("_") &&
        !l.startsWith("*") &&
        !l.startsWith("##") &&
        !l.startsWith("Learn more") &&
        !l.startsWith("_share_") &&
        !l.includes("Copy link"),
    )
    .slice(0, 6);
  if (narrative.length) parts.push(narrative.join(" "));

  const qualSplit = block.split(/\n#### Minimum qualifications\s*\n/i);
  if (qualSplit[1]) {
    const quals = qualSplit[1].split(/\nLearn more/i)[0]?.trim() ?? "";
    if (quals) {
      parts.push(`Minimum qualifications\n${quals}`);
    }
  }

  const body = [title, ...parts].join("\n\n").replace(/\s+\n/g, "\n").trim();
  return body.slice(0, 14_000);
}

/**
 * Parses job cards from a Google Careers **search results** page export (Markdown/HTML dump).
 * The live site is a SPA; practical workflow is: save or paste the results view as text/MD
 * (see bundled fixture). This avoids brittle headless scraping while staying ToS-conscious.
 */
export function parseGoogleCareersMarkdownExport(raw: string): ParsedGoogleCareersJob[] {
  const text = raw.replace(/\r\n/g, "\n");
  const re =
    /\* ### ([^\n]+)\s*\n([\s\S]*?)(?=\n\* ### |\nShowing \d+ to \d+ of \d+ rows|\nShowing \d+[^\d\n]*of \d+|$)/g;

  const out: ParsedGoogleCareersJob[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const title = m[1].trim().replace(/\s+/g, " ");
    if (!title || title.length < 3) continue;
    const block = m[2];
    const location = extractLocation(block);
    const remoteType = inferGoogleJobRemoteType(location);
    const descriptionRaw = extractDescription(title, block);
    const sourceJobId = stableSourceJobId(title, location);
    out.push({ title, location, remoteType, descriptionRaw, sourceJobId });
  }
  return out;
}
