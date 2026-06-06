import type { GeneratedDraft, MessageChannel } from "@prisma/client";
import type { DraftListQuery, GenerateDraftBody } from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

import { userHasJobMatch } from "../contacts/contact-service";
import { getResumeVersionForUser } from "../resume/resume-service";
import { interpolateTemplate } from "../templates/template-render";
import { getTemplateForUser } from "../templates/template-service";
import { buildAIAssistedDraftBody } from "./ai-assisted";

export type DraftListFilters = {
  channel?: MessageChannel;
  status?: GeneratedDraft["status"];
  jobId?: string;
  contactId?: string;
  page: number;
  pageSize: number;
};

export function draftListQueryToFilters(q: DraftListQuery): DraftListFilters {
  return {
    channel: q.channel,
    status: q.status,
    jobId: q.jobId,
    contactId: q.contactId,
    page: q.page,
    pageSize: q.pageSize,
  };
}

export async function listDraftsForUser(
  userId: string,
  filters: DraftListFilters,
): Promise<{ items: GeneratedDraft[]; total: number }> {
  const where: {
    userId: string;
    channel?: MessageChannel;
    status?: GeneratedDraft["status"];
    jobId?: string;
    contactId?: string;
  } = { userId };

  if (filters.channel) where.channel = filters.channel;
  if (filters.status) where.status = filters.status;
  if (filters.jobId) where.jobId = filters.jobId;
  if (filters.contactId) where.contactId = filters.contactId;

  const [items, total] = await prisma.$transaction([
    prisma.generatedDraft.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.generatedDraft.count({ where }),
  ]);
  return { items, total };
}

export async function getDraftForUser(
  userId: string,
  draftId: string,
): Promise<GeneratedDraft | null> {
  return prisma.generatedDraft.findFirst({
    where: { id: draftId, userId },
  });
}

export async function patchDraftForUser(
  userId: string,
  draftId: string,
  patch: { subject?: string | null; body?: string },
): Promise<GeneratedDraft | null> {
  const existing = await prisma.generatedDraft.findFirst({
    where: { id: draftId, userId, status: "DRAFT" },
  });
  if (!existing) {
    return null;
  }
  return prisma.generatedDraft.update({
    where: { id: draftId },
    data: {
      ...(patch.subject !== undefined ? { subject: patch.subject } : {}),
      ...(patch.body !== undefined ? { body: patch.body } : {}),
    },
  });
}

export async function deleteDraftForUser(
  userId: string,
  draftId: string,
): Promise<boolean> {
  const existing = await prisma.generatedDraft.findFirst({
    where: { id: draftId, userId, status: "DRAFT" },
  });
  if (!existing) {
    return false;
  }
  await prisma.generatedDraft.delete({ where: { id: draftId } });
  return true;
}

const PROMPT_VERSION = "openai_responses_v1";

export async function generateDraftForUser(
  userId: string,
  input: GenerateDraftBody,
): Promise<
  | { ok: true; draft: GeneratedDraft }
  | { ok: false; error: string; status?: number }
> {
  const template = await getTemplateForUser(userId, input.templateId);
  if (!template) {
    return { ok: false, error: "Template not found", status: 404 };
  }

  if (template.channel !== input.channel) {
    return {
      ok: false,
      error: "Template channel must match the requested channel.",
      status: 400,
    };
  }

  const allowed = await userHasJobMatch(userId, input.jobId);
  if (!allowed) {
    return {
      ok: false,
      error: "No job match for this job; refresh matches first.",
      status: 403,
    };
  }

  const contact = await prisma.contact.findFirst({
    where: { id: input.contactId, userId },
  });
  if (!contact) {
    return { ok: false, error: "Contact not found", status: 404 };
  }

  const resumeVersion = await getResumeVersionForUser(
    input.resumeVersionId,
    userId,
  );
  if (!resumeVersion) {
    return { ok: false, error: "Resume version not found", status: 404 };
  }

  const [job, userRow, profile] = await Promise.all([
    prisma.job.findUnique({ where: { id: input.jobId } }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    }),
    prisma.profile.findUnique({
      where: { userId },
      select: { headline: true },
    }),
  ]);

  if (!job) {
    return { ok: false, error: "Job not found", status: 404 };
  }

  const myName = userRow?.name?.trim() || userRow?.email?.split("@")[0] || "there";
  const myHeadline =
    profile?.headline?.trim() ||
    resumeVersion.summary?.trim() ||
    "a candidate interested in this team";

  const resumeSummary =
    resumeVersion.summary?.trim() ||
    resumeVersion.rawText?.trim().slice(0, 500) ||
    "";

  const vars: Record<string, string> = {
    firstName: contact.firstName?.trim() || contact.fullName.split(/\s+/)[0] || "there",
    lastName: contact.lastName?.trim() || "",
    fullName: contact.fullName,
    email: contact.email ?? "",
    companyName: job.companyName,
    jobTitle: job.title,
    jobLocation: job.location ?? "",
    myName,
    myHeadline,
    resumeSummary,
  };

  let body = interpolateTemplate(template.bodyTemplate, vars);
  const subject = template.subjectTemplate
    ? interpolateTemplate(template.subjectTemplate, vars)
    : null;

  if (input.generationMode === "AI_ASSISTED") {
    body = await buildAIAssistedDraftBody({
      jobTitle: job.title,
      companyName: job.companyName,
      resumeSummary,
      existingBody: body,
    });
  }

  const draft = await prisma.generatedDraft.create({
    data: {
      userId,
      jobId: job.id,
      contactId: contact.id,
      templateId: template.id,
      resumeId: resumeVersion.resumeId,
      resumeVersionId: resumeVersion.id,
      channel: input.channel,
      subject,
      body,
      generationMode: input.generationMode,
      promptVersion: PROMPT_VERSION,
      status: "DRAFT",
    },
  });

  return { ok: true, draft };
}
