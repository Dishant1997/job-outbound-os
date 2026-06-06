import { createHash } from "node:crypto";

import type { JobRemoteType, Prisma } from "@prisma/client";

import { prisma } from "@job-outbound/db";

/** Stable idempotency key for upserts (same source + sourceJobId → same row). */
export function computeJobNormalizedHash(source: string, sourceJobId: string): string {
  const raw = `${source.trim()}:${sourceJobId.trim()}`;
  return `job-outbound-os:ingest:${createHash("sha256").update(raw).digest("hex")}`;
}

export type StaticFeedJobInput = {
  sourceJobId: string;
  sourceUrl: string;
  companyName: string;
  companyDomain?: string | null;
  title: string;
  location: string;
  remoteType: JobRemoteType;
  employmentType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  descriptionRaw: string;
};

/**
 * Single built-in "provider": curated listings bundled with the app (no HTTP fetch).
 * Replace with a real ATS/aggregator client later; normalization + hash path stays the same.
 */
export function getStaticFeedJobs(): StaticFeedJobInput[] {
  return [
    {
      sourceJobId: "static-feed-1",
      sourceUrl: "https://jobs.example.com/static/observability-lead",
      companyName: "SignalStack Observability",
      companyDomain: "signalstack.example",
      title: "Lead Site Reliability Engineer",
      location: "Remote (US)",
      remoteType: "REMOTE",
      employmentType: "Full-time",
      salaryMin: 190_000,
      salaryMax: 250_000,
      descriptionRaw:
        "Own on-call tooling, SLOs, and incident response for a high-scale metrics platform. Deep experience with Prometheus, Grafana, Kubernetes, and Go services required.",
    },
    {
      sourceJobId: "static-feed-2",
      sourceUrl: "https://jobs.example.com/static/ml-infra",
      companyName: "Helix Inference Labs",
      companyDomain: "helix.example",
      title: "Senior ML Platform Engineer",
      location: "Seattle, WA",
      remoteType: "HYBRID",
      employmentType: "Full-time",
      salaryMin: 210_000,
      salaryMax: 290_000,
      descriptionRaw:
        "Build training and inference pipelines on GPU clusters. Python, PyTorch, Ray, Terraform, and strong Linux fundamentals.",
    },
    {
      sourceJobId: "static-feed-3",
      sourceUrl: "https://jobs.example.com/static/security",
      companyName: "Northgate Security",
      companyDomain: "northgate.example",
      title: "Staff Application Security Engineer",
      location: "Remote",
      remoteType: "REMOTE",
      employmentType: "Full-time",
      salaryMin: 200_000,
      salaryMax: 280_000,
      descriptionRaw:
        "Partner with product teams on threat modeling, secure SDLC, and code review for a B2B SaaS platform. Experience with OWASP, cloud IAM, and TypeScript services.",
    },
  ];
}

const SOURCE = "static_feed_v1";

function toCreateInput(row: StaticFeedJobInput): Prisma.JobCreateInput {
  const normalizedHash = computeJobNormalizedHash(SOURCE, row.sourceJobId);
  return {
    source: SOURCE,
    sourceJobId: row.sourceJobId,
    sourceUrl: row.sourceUrl,
    normalizedHash,
    companyName: row.companyName,
    companyDomain: row.companyDomain ?? null,
    title: row.title,
    location: row.location,
    remoteType: row.remoteType,
    employmentType: row.employmentType,
    salaryMin: row.salaryMin,
    salaryMax: row.salaryMax,
    descriptionRaw: row.descriptionRaw,
    descriptionClean: row.descriptionRaw.replace(/\s+/g, " ").trim(),
    status: "ACTIVE",
  };
}

/**
 * Normalizes static feed rows and upserts by `normalizedHash` (deduplication).
 */
export async function runIngestStaticFeedJobs(): Promise<{ upserted: number }> {
  const rows = getStaticFeedJobs();
  let upserted = 0;
  for (const row of rows) {
    const data = toCreateInput(row);
    await prisma.job.upsert({
      where: { normalizedHash: data.normalizedHash },
      create: data,
      update: {
        title: data.title,
        descriptionRaw: data.descriptionRaw,
        descriptionClean: data.descriptionClean,
        companyName: data.companyName,
        companyDomain: data.companyDomain,
        salaryMin: data.salaryMin,
        salaryMax: data.salaryMax,
        remoteType: data.remoteType,
        location: data.location,
        sourceUrl: data.sourceUrl,
        status: "ACTIVE",
      },
    });
    upserted++;
  }
  return { upserted };
}

/** Worker entrypoint for BullMQ `JOB_INGEST_QUEUE_NAME`. */
export async function processJobIngestionJob(): Promise<void> {
  await runIngestStaticFeedJobs();
}
