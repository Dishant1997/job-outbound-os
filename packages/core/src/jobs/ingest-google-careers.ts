import { prisma } from "@job-outbound/db";

import { computeJobNormalizedHash } from "./job-ingestion";
import { parseGoogleCareersMarkdownExport } from "./google-careers-markdown";

const SOURCE = "google_careers_md";

const DEFAULT_SOURCE_URL =
  "https://www.google.com/about/careers/applications/jobs/results";

/**
 * Upserts jobs parsed from a Google Careers results export (Markdown).
 * `sourceUrlHint` is stored for traceability (e.g. the search URL you copied from).
 */
export async function ingestGoogleCareersJobsFromMarkdown(
  markdown: string,
  sourceUrlHint?: string,
): Promise<{ upserted: number; parsed: number }> {
  const rows = parseGoogleCareersMarkdownExport(markdown);
  let upserted = 0;
  for (const j of rows) {
    const normalizedHash = computeJobNormalizedHash(SOURCE, j.sourceJobId);
    const sourceUrl = `${sourceUrlHint ?? DEFAULT_SOURCE_URL}#${j.sourceJobId}`;
    await prisma.job.upsert({
      where: { normalizedHash },
      create: {
        source: SOURCE,
        sourceJobId: j.sourceJobId,
        sourceUrl,
        normalizedHash,
        companyName: "Google",
        companyDomain: "google.com",
        title: j.title,
        location: j.location,
        remoteType: j.remoteType,
        employmentType: "Full-time",
        salaryMin: null,
        salaryMax: null,
        descriptionRaw: j.descriptionRaw,
        descriptionClean: j.descriptionRaw.replace(/\s+/g, " ").trim(),
        jobSummaryJson: {
          kind: "google_careers_v1",
          ingestedFrom: "markdown_export",
          sourceUrlHint: sourceUrlHint ?? null,
        },
        status: "ACTIVE",
      },
      update: {
        title: j.title,
        descriptionRaw: j.descriptionRaw,
        descriptionClean: j.descriptionRaw.replace(/\s+/g, " ").trim(),
        location: j.location,
        remoteType: j.remoteType,
        sourceUrl,
        companyName: "Google",
        status: "ACTIVE",
      },
    });
    upserted++;
  }
  return { upserted, parsed: rows.length };
}
