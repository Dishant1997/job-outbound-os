import {
  Prisma,
  type Resume,
  type ResumeParsingStatus,
  type ResumeVersion,
} from "@prisma/client";
import type {
  CreateResumeBody,
  CreateResumeVersionJson,
  PatchResumeBody,
} from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

export type ResumeListFilters = {
  status?: "ACTIVE" | "ARCHIVED";
  page: number;
  pageSize: number;
};

export async function listResumesForUser(
  userId: string,
  filters: ResumeListFilters,
): Promise<{ items: Resume[]; total: number }> {
  const where: Prisma.ResumeWhereInput = { userId };
  if (filters.status) {
    where.status = filters.status;
  }
  const [items, total] = await prisma.$transaction([
    prisma.resume.findMany({
      where,
      orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.resume.count({ where }),
  ]);
  return { items, total };
}

export async function createResume(
  userId: string,
  input: CreateResumeBody,
): Promise<Resume> {
  return prisma.resume.create({
    data: {
      userId,
      title: input.title,
      description: input.description ?? null,
    },
  });
}

export async function getResumeForUser(
  resumeId: string,
  userId: string,
): Promise<Resume | null> {
  return prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });
}

export async function updateResumeForUser(
  resumeId: string,
  userId: string,
  patch: PatchResumeBody,
): Promise<Resume | null> {
  const existing = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });
  if (!existing) return null;

  const data: Prisma.ResumeUpdateInput = {};
  if (patch.title !== undefined) data.title = patch.title;
  if (patch.description !== undefined) data.description = patch.description;
  if (patch.status !== undefined) data.status = patch.status;
  if (patch.isPrimary === true) {
    await prisma.$transaction([
      prisma.resume.updateMany({
        where: { userId, NOT: { id: resumeId } },
        data: { isPrimary: false },
      }),
      prisma.resume.update({
        where: { id: resumeId },
        data: { ...data, isPrimary: true },
      }),
    ]);
    return prisma.resume.findUniqueOrThrow({ where: { id: resumeId } });
  }
  if (patch.isPrimary === false) {
    data.isPrimary = false;
  }
  if (Object.keys(data).length === 0) {
    return existing;
  }
  return prisma.resume.update({
    where: { id: resumeId },
    data,
  });
}

export async function setPrimaryResumeForUser(
  resumeId: string,
  userId: string,
): Promise<Resume | null> {
  const existing = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });
  if (!existing) return null;

  await prisma.$transaction([
    prisma.resume.updateMany({
      where: { userId },
      data: { isPrimary: false },
    }),
    prisma.resume.update({
      where: { id: resumeId },
      data: { isPrimary: true },
    }),
  ]);
  return prisma.resume.findUniqueOrThrow({ where: { id: resumeId } });
}

export async function listVersionsForResume(
  resumeId: string,
  userId: string,
): Promise<ResumeVersion[]> {
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
    select: { id: true },
  });
  if (!resume) return [];
  return prisma.resumeVersion.findMany({
    where: { resumeId },
    orderBy: { versionNumber: "desc" },
  });
}

export type CreateVersionInput = {
  /** When set (e.g. randomUUID()), allows stable fileUrl/storage paths before insert. */
  id?: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize?: number | null;
  storageKey?: string | null;
};

export async function createResumeVersionForUser(
  resumeId: string,
  userId: string,
  input: CreateVersionInput,
): Promise<ResumeVersion | null> {
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
    select: { id: true },
  });
  if (!resume) return null;

  const agg = await prisma.resumeVersion.aggregate({
    where: { resumeId },
    _max: { versionNumber: true },
  });
  const nextVersion = (agg._max.versionNumber ?? 0) + 1;

  return prisma.resumeVersion.create({
    data: {
      ...(input.id ? { id: input.id } : {}),
      resumeId,
      userId,
      versionNumber: nextVersion,
      fileName: input.fileName,
      fileUrl: input.fileUrl,
      fileType: input.fileType,
      fileSize: input.fileSize ?? null,
      storageKey: input.storageKey ?? null,
      parsingStatus: "PENDING",
    },
  });
}

export async function getResumeVersionForUser(
  resumeVersionId: string,
  userId: string,
): Promise<ResumeVersion | null> {
  return prisma.resumeVersion.findFirst({
    where: { id: resumeVersionId, userId },
  });
}

export async function listResumeVersionsForUser(
  userId: string,
  limit = 40,
): Promise<(ResumeVersion & { resume: { title: string } })[]> {
  return prisma.resumeVersion.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { resume: { select: { title: true } } },
  });
}

export async function updateResumeVersionParsing(
  resumeVersionId: string,
  data: {
    rawText?: string | null;
    parsedJson?: Prisma.InputJsonValue | null;
    summary?: string | null;
    parsingStatus: ResumeParsingStatus;
  },
): Promise<ResumeVersion> {
  return prisma.resumeVersion.update({
    where: { id: resumeVersionId },
    data: {
      rawText: data.rawText,
      parsedJson: data.parsedJson ?? undefined,
      summary: data.summary,
      parsingStatus: data.parsingStatus,
    },
  });
}

export async function markResumeVersionParsingPending(
  resumeVersionId: string,
  userId: string,
): Promise<ResumeVersion | null> {
  const v = await prisma.resumeVersion.findFirst({
    where: { id: resumeVersionId, userId },
  });
  if (!v) return null;
  return prisma.resumeVersion.update({
    where: { id: resumeVersionId },
    data: {
      parsingStatus: "PENDING",
      rawText: null,
      parsedJson: Prisma.DbNull,
      summary: null,
    },
  });
}
