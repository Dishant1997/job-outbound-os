import type { Prisma } from "@prisma/client";
import {
  type Job,
  type JobMatch,
  type JobMatchRecommendation,
  type JobMatchStatus,
  type JobRemoteType,
} from "@prisma/client";
import type { JobListQuery } from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

import { buildResumeMatchingCorpus, computeMatchScores } from "./match-scoring";
import { extractResumeKeywordsForMatching } from "./llm-resume-keywords";

const MATCH_STATUSES: JobMatchStatus[] = [
  "NEW",
  "VIEWED",
  "SAVED",
  "ARCHIVED",
];
const RECS: JobMatchRecommendation[] = [
  "APPLY",
  "OUTREACH",
  "APPLY_AND_OUTREACH",
  "SKIP",
];
const REMOTES: JobRemoteType[] = ["REMOTE", "HYBRID", "ONSITE", "UNKNOWN"];

function parseCsv<T extends string>(raw: string | undefined, allow: readonly T[]): T[] | undefined {
  if (!raw?.trim()) return undefined;
  const xs = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is T => (allow as readonly string[]).includes(s));
  return xs.length ? xs : undefined;
}

/** Maps validated `/api/jobs` query (strings) into typed Prisma filters. */
export function jobListQueryToFilters(q: JobListQuery): JobListFilters {
  return {
    search: q.search,
    status: parseCsv(q.status, MATCH_STATUSES),
    recommendation: parseCsv(q.recommendation, RECS),
    remoteType: parseCsv(q.remoteType, REMOTES),
    sortBy: q.sortBy,
    sortOrder: q.sortOrder,
    page: q.page,
    pageSize: q.pageSize,
  };
}

export type JobListFilters = {
  search?: string;
  status?: JobMatchStatus[];
  recommendation?: JobMatchRecommendation[];
  remoteType?: JobRemoteType[];
  sortBy: "finalScore" | "matchedAt" | "title";
  sortOrder: "asc" | "desc";
  page: number;
  pageSize: number;
};

export async function listJobMatchesForUser(
  userId: string,
  filters: JobListFilters,
): Promise<{ items: (JobMatch & { job: Job })[]; total: number }> {
  const where: Prisma.JobMatchWhereInput = { userId };

  if (filters.status?.length) {
    where.status = { in: filters.status };
  }
  if (filters.recommendation?.length) {
    where.recommendation = { in: filters.recommendation };
  }

  const jobParts: Prisma.JobWhereInput[] = [];
  if (filters.remoteType?.length) {
    jobParts.push({ remoteType: { in: filters.remoteType } });
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    jobParts.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { companyName: { contains: q, mode: "insensitive" } },
        { descriptionRaw: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (jobParts.length === 1) {
    where.job = jobParts[0];
  } else if (jobParts.length > 1) {
    where.job = { AND: jobParts };
  }

  const orderBy: Prisma.JobMatchOrderByWithRelationInput[] = [];
  if (filters.sortBy === "finalScore") {
    orderBy.push({ finalScore: filters.sortOrder });
  } else if (filters.sortBy === "matchedAt") {
    orderBy.push({ matchedAt: filters.sortOrder });
  } else {
    orderBy.push({ job: { title: filters.sortOrder } });
  }

  const [rows, total] = await prisma.$transaction([
    prisma.jobMatch.findMany({
      where,
      include: { job: true },
      orderBy,
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.jobMatch.count({ where }),
  ]);

  return { items: rows as (JobMatch & { job: Job })[], total };
}

export async function getJobWithMatchForUser(
  userId: string,
  jobId: string,
): Promise<{
  job: Job | null;
  match: (JobMatch & { resumeVersion: { versionNumber: number } }) | null;
}> {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
  });
  if (!job) {
    return { job: null, match: null };
  }

  const match = await prisma.jobMatch.findFirst({
    where: { userId, jobId },
    include: { resumeVersion: { select: { versionNumber: true } } },
    orderBy: { matchedAt: "desc" },
  });

  return { job, match };
}

export async function refreshMatchesForUser(
  userId: string,
  resumeVersionId: string,
): Promise<{ ok: true; upserted: number } | { ok: false; error: string }> {
  const rv = await prisma.resumeVersion.findFirst({
    where: { id: resumeVersionId, userId },
    include: { resume: true },
  });
  if (!rv) {
    return { ok: false, error: "Resume version not found" };
  }

  const profile = await prisma.profile.findUnique({ where: { userId } });

  const jobs = await prisma.job.findMany({
    where: { status: "ACTIVE" },
  });

  const resumeCorpus = buildResumeMatchingCorpus(profile, rv);
  const resumeLlmKeywords = await extractResumeKeywordsForMatching(resumeCorpus);

  let upserted = 0;
  for (const job of jobs) {
    const scores = computeMatchScores({
      profile,
      resumeVersion: rv,
      job,
      resumeLlmKeywords:
        resumeLlmKeywords.length > 0 ? resumeLlmKeywords : undefined,
    });

    await prisma.jobMatch.upsert({
      where: {
        userId_jobId_resumeVersionId: {
          userId,
          jobId: job.id,
          resumeVersionId: rv.id,
        },
      },
      create: {
        userId,
        jobId: job.id,
        resumeId: rv.resumeId,
        resumeVersionId: rv.id,
        semanticScore: scores.semanticScore,
        rulesScore: scores.rulesScore,
        outreachOpportunityScore: scores.outreachOpportunityScore,
        finalScore: scores.finalScore,
        fitSummary: scores.fitSummary,
        gapsSummary: scores.gapsSummary,
        recommendation: scores.recommendation,
        status: "NEW",
      },
      update: {
        semanticScore: scores.semanticScore,
        rulesScore: scores.rulesScore,
        outreachOpportunityScore: scores.outreachOpportunityScore,
        finalScore: scores.finalScore,
        fitSummary: scores.fitSummary,
        gapsSummary: scores.gapsSummary,
        recommendation: scores.recommendation,
        matchedAt: new Date(),
      },
    });
    upserted++;
  }

  return { ok: true, upserted };
}

export async function updateJobMatchesStatusForJob(
  userId: string,
  jobId: string,
  status: JobMatchStatus,
): Promise<number> {
  const result = await prisma.jobMatch.updateMany({
    where: { userId, jobId },
    data: { status },
  });
  return result.count;
}

const DEMO_HASH_PREFIX = "job-outbound-os:demo:";

export async function ingestDemoJobs(): Promise<{ created: number }> {
  const demos: Prisma.JobCreateInput[] = [
    {
      source: "demo",
      sourceJobId: "demo-1",
      sourceUrl: "https://example.com/jobs/1",
      normalizedHash: `${DEMO_HASH_PREFIX}1`,
      companyName: "Northwind Labs",
      title: "Staff Backend Engineer",
      location: "Remote (US)",
      remoteType: "REMOTE",
      employmentType: "Full-time",
      salaryMin: 180000,
      salaryMax: 240000,
      descriptionRaw:
        "We are hiring a staff-level backend engineer. Strong distributed systems, Go or Rust, PostgreSQL, Kafka. Experience with high-traffic APIs required.",
      status: "ACTIVE",
    },
    {
      source: "demo",
      sourceJobId: "demo-2",
      sourceUrl: "https://example.com/jobs/2",
      normalizedHash: `${DEMO_HASH_PREFIX}2`,
      companyName: "Contoso AI",
      title: "Senior Software Engineer — Platform",
      location: "San Francisco, CA",
      remoteType: "HYBRID",
      employmentType: "Full-time",
      salaryMin: 200000,
      salaryMax: 280000,
      descriptionRaw:
        "Platform team building internal developer tools. TypeScript, Kubernetes, AWS. Partner with product on reliability and observability.",
      status: "ACTIVE",
    },
    {
      source: "demo",
      sourceJobId: "demo-3",
      sourceUrl: "https://example.com/jobs/3",
      normalizedHash: `${DEMO_HASH_PREFIX}3`,
      companyName: "Fabrikam Data",
      title: "Backend Engineer II",
      location: "New York, NY",
      remoteType: "ONSITE",
      employmentType: "Full-time",
      salaryMin: 150000,
      salaryMax: 190000,
      descriptionRaw:
        "Python microservices, PostgreSQL, Redis. Experience with data pipelines and batch processing preferred.",
      status: "ACTIVE",
    },
    {
      source: "demo",
      sourceJobId: "demo-4",
      sourceUrl: "https://example.com/jobs/4",
      normalizedHash: `${DEMO_HASH_PREFIX}4`,
      companyName: "Adventure Works",
      title: "Principal Engineer — Infrastructure",
      location: "Remote",
      remoteType: "REMOTE",
      employmentType: "Full-time",
      salaryMin: 220000,
      salaryMax: 320000,
      descriptionRaw:
        "Lead infrastructure for a global SaaS product. Terraform, multi-region, incident response, on-call leadership.",
      status: "ACTIVE",
    },
    {
      source: "demo",
      sourceJobId: "demo-5",
      sourceUrl: "https://example.com/jobs/5",
      normalizedHash: `${DEMO_HASH_PREFIX}5`,
      companyName: "Tailspin Robotics",
      title: "Full Stack Engineer",
      location: "Austin, TX",
      remoteType: "HYBRID",
      employmentType: "Full-time",
      salaryMin: 140000,
      salaryMax: 175000,
      descriptionRaw:
        "React, Node.js, PostgreSQL. Robotics or IoT interest is a plus. Collaborate with hardware teams on control-plane software.",
      status: "ACTIVE",
    },
  ];

  let created = 0;
  for (const data of demos) {
    await prisma.job.upsert({
      where: { normalizedHash: data.normalizedHash as string },
      create: data,
      update: {
        title: data.title,
        descriptionRaw: data.descriptionRaw,
        companyName: data.companyName,
        salaryMin: data.salaryMin,
        salaryMax: data.salaryMax,
        remoteType: data.remoteType,
        location: data.location,
        status: "ACTIVE",
      },
    });
    created++;
  }

  return { created };
}
