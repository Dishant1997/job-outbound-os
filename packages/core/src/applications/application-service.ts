import type {
  Application,
  ApplicationEvent,
  Job,
  Prisma,
} from "@prisma/client";
import type {
  ApplicationListQuery,
  AppendApplicationEventBody,
  CreateApplicationBody,
  PatchApplicationBody,
} from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

import {
  getResumeForUser,
  getResumeVersionForUser,
} from "../resume/resume-service";

export type ApplicationListFilters = {
  status?: Application["status"];
  stage?: Application["stage"];
  jobId?: string;
  fromDate?: Date;
  toDate?: Date;
  page: number;
  pageSize: number;
};

export function applicationListQueryToFilters(
  q: ApplicationListQuery,
): ApplicationListFilters {
  return {
    status: q.status,
    stage: q.stage,
    jobId: q.jobId,
    fromDate: q.fromDate ? new Date(q.fromDate) : undefined,
    toDate: q.toDate ? new Date(q.toDate) : undefined,
    page: q.page,
    pageSize: q.pageSize,
  };
}

function buildApplicationWhere(
  userId: string,
  filters: ApplicationListFilters,
): Prisma.ApplicationWhereInput {
  const where: Prisma.ApplicationWhereInput = { userId };
  if (filters.status) where.status = filters.status;
  if (filters.stage) where.stage = filters.stage;
  if (filters.jobId) where.jobId = filters.jobId;
  if (filters.fromDate || filters.toDate) {
    where.appliedAt = {
      ...(filters.fromDate ? { gte: filters.fromDate } : {}),
      ...(filters.toDate ? { lte: filters.toDate } : {}),
    };
  }
  return where;
}

export type ApplicationListItem = Application & {
  job: Pick<Job, "id" | "title" | "companyName">;
};

export async function listApplicationsForUser(
  userId: string,
  filters: ApplicationListFilters,
): Promise<{ items: ApplicationListItem[]; total: number }> {
  const where = buildApplicationWhere(userId, filters);
  const [items, total] = await prisma.$transaction([
    prisma.application.findMany({
      where,
      orderBy: [{ appliedAt: "desc" }, { updatedAt: "desc" }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
      include: {
        job: { select: { id: true, title: true, companyName: true } },
      },
    }),
    prisma.application.count({ where }),
  ]);
  return { items, total };
}

export async function getApplicationDetailForUser(
  userId: string,
  applicationId: string,
): Promise<
  | (Application & {
      job: Job;
      resume: { id: string; title: string } | null;
      resumeVersion: {
        id: string;
        versionNumber: number;
        fileName: string;
      } | null;
      events: ApplicationEvent[];
    })
  | null
> {
  return prisma.application.findFirst({
    where: { id: applicationId, userId },
    include: {
      job: true,
      resume: { select: { id: true, title: true } },
      resumeVersion: {
        select: { id: true, versionNumber: true, fileName: true },
      },
      events: { orderBy: { eventTime: "asc" } },
    },
  });
}

export async function createApplicationForUser(
  userId: string,
  body: CreateApplicationBody,
): Promise<
  | { ok: true; application: Application }
  | { ok: false; error: string; status: number }
> {
  const job = await prisma.job.findFirst({ where: { id: body.jobId } });
  if (!job) {
    return { ok: false, error: "Job not found", status: 404 };
  }

  const existing = await prisma.application.findFirst({
    where: { userId, jobId: body.jobId },
  });
  if (existing) {
    return {
      ok: false,
      error: "You already have an application for this job.",
      status: 409,
    };
  }

  let resumeId: string | null = body.resumeId ?? null;
  let resumeVersionId: string | null = body.resumeVersionId ?? null;

  if (body.resumeVersionId) {
    const rv = await getResumeVersionForUser(body.resumeVersionId, userId);
    if (!rv) {
      return { ok: false, error: "Resume version not found", status: 404 };
    }
    resumeVersionId = rv.id;
    resumeId = rv.resumeId;
  } else if (body.resumeId) {
    const r = await getResumeForUser(body.resumeId, userId);
    if (!r) {
      return { ok: false, error: "Resume not found", status: 404 };
    }
    resumeId = r.id;
  }

  const appliedAt = body.appliedAt ? new Date(body.appliedAt) : null;
  const stage = body.stage ?? "NONE";

  const application = await prisma.application.create({
    data: {
      userId,
      jobId: body.jobId,
      resumeId,
      resumeVersionId,
      source: body.source,
      status: body.status,
      stage,
      appliedAt,
      notes: body.notes ?? null,
      events: {
        create: {
          eventType: "created",
          toStatus: body.status,
          notes: body.notes ?? undefined,
          eventTime: appliedAt ?? new Date(),
        },
      },
    },
  });

  return { ok: true, application };
}

export async function patchApplicationForUser(
  userId: string,
  applicationId: string,
  patch: PatchApplicationBody,
): Promise<
  | { ok: true; application: Application }
  | { ok: false; error: string; status: number }
> {
  const existing = await prisma.application.findFirst({
    where: { id: applicationId, userId },
  });
  if (!existing) {
    return { ok: false, error: "Application not found", status: 404 };
  }

  const data: Prisma.ApplicationUpdateInput = {};
  if (patch.status !== undefined) data.status = patch.status;
  if (patch.stage !== undefined) data.stage = patch.stage;
  if (patch.notes !== undefined) data.notes = patch.notes;
  if (patch.appliedAt !== undefined) {
    data.appliedAt = patch.appliedAt;
  }

  const application = await prisma.application.update({
    where: { id: applicationId },
    data,
  });

  return { ok: true, application };
}

export async function appendApplicationEventForUser(
  userId: string,
  applicationId: string,
  body: AppendApplicationEventBody,
): Promise<
  | { ok: true; event: ApplicationEvent }
  | { ok: false; error: string; status: number }
> {
  const app = await prisma.application.findFirst({
    where: { id: applicationId, userId },
  });
  if (!app) {
    return { ok: false, error: "Application not found", status: 404 };
  }

  const eventTime = body.eventTime ? new Date(body.eventTime) : new Date();

  const event = await prisma.$transaction(async (tx) => {
    const created = await tx.applicationEvent.create({
      data: {
        applicationId,
        eventType: body.eventType,
        fromStatus: body.fromStatus ?? undefined,
        toStatus: body.toStatus ?? undefined,
        notes: body.notes ?? undefined,
        eventTime,
      },
    });

    if (body.toStatus && body.toStatus !== app.status) {
      await tx.application.update({
        where: { id: applicationId },
        data: { status: body.toStatus },
      });
    }

    return created;
  });

  return { ok: true, event };
}
