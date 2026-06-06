import { Prisma, type Template } from "@prisma/client";
import type { TemplateListQuery } from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

/** Stable IDs for idempotent system template upserts. */
export const SYSTEM_TEMPLATE_IDS = {
  coldEmail: "tpl_system_cold_email_v1",
  linkedinNote: "tpl_system_linkedin_note_v1",
} as const;

export type TemplateListFilters = {
  category?: Template["category"];
  channel?: Template["channel"];
  page: number;
  pageSize: number;
};

export function templateListQueryToFilters(
  q: TemplateListQuery,
): TemplateListFilters {
  return {
    category: q.category,
    channel: q.channel,
    page: q.page,
    pageSize: q.pageSize,
  };
}

export async function ensureSystemTemplates(): Promise<void> {
  await prisma.template.upsert({
    where: { id: SYSTEM_TEMPLATE_IDS.coldEmail },
    create: {
      id: SYSTEM_TEMPLATE_IDS.coldEmail,
      userId: null,
      name: "Cold email — intro",
      category: "COLD_EMAIL",
      channel: "EMAIL",
      subjectTemplate:
        "Quick note on the {{jobTitle}} role at {{companyName}}",
      bodyTemplate: `Hi {{firstName}},

I came across the {{jobTitle}} opening at {{companyName}} and it lines up with what I'm looking for next ({{myHeadline}}).

I'd love to share a short note on how my background fits—happy to work around your schedule.

Best,
{{myName}}`,
      isSystemTemplate: true,
      isArchived: false,
    },
    update: {
      name: "Cold email — intro",
      subjectTemplate:
        "Quick note on the {{jobTitle}} role at {{companyName}}",
      bodyTemplate: `Hi {{firstName}},

I came across the {{jobTitle}} opening at {{companyName}} and it lines up with what I'm looking for next ({{myHeadline}}).

I'd love to share a short note on how my background fits—happy to work around your schedule.

Best,
{{myName}}`,
    },
  });

  await prisma.template.upsert({
    where: { id: SYSTEM_TEMPLATE_IDS.linkedinNote },
    create: {
      id: SYSTEM_TEMPLATE_IDS.linkedinNote,
      userId: null,
      name: "LinkedIn connection note",
      category: "LINKEDIN_CONNECT",
      channel: "LINKEDIN",
      subjectTemplate: null,
      bodyTemplate: `Hi {{firstName}} — I noticed the {{jobTitle}} role at {{companyName}}. I'm {{myHeadline}} and would value connecting.`,
      isSystemTemplate: true,
      isArchived: false,
    },
    update: {
      name: "LinkedIn connection note",
      bodyTemplate: `Hi {{firstName}} — I noticed the {{jobTitle}} role at {{companyName}}. I'm {{myHeadline}} and would value connecting.`,
    },
  });
}

function listWhereForUser(
  userId: string,
  filters: TemplateListFilters,
): Prisma.TemplateWhereInput {
  const parts: Prisma.TemplateWhereInput[] = [
    { isArchived: false },
    {
      OR: [{ isSystemTemplate: true }, { userId }],
    },
  ];
  if (filters.category) {
    parts.push({ category: filters.category });
  }
  if (filters.channel) {
    parts.push({ channel: filters.channel });
  }
  return { AND: parts };
}

export async function listTemplatesForUser(
  userId: string,
  filters: TemplateListFilters,
): Promise<{ items: Template[]; total: number }> {
  await ensureSystemTemplates();
  const where = listWhereForUser(userId, filters);
  const [items, total] = await prisma.$transaction([
    prisma.template.findMany({
      where,
      orderBy: [{ isSystemTemplate: "desc" }, { updatedAt: "desc" }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.template.count({ where }),
  ]);
  return { items, total };
}

export async function getTemplateForUser(
  userId: string,
  templateId: string,
): Promise<Template | null> {
  await ensureSystemTemplates();
  const row = await prisma.template.findFirst({
    where: {
      id: templateId,
      isArchived: false,
      OR: [{ isSystemTemplate: true }, { userId }],
    },
  });
  return row;
}

export type CreateTemplateInput = {
  name: string;
  category: Template["category"];
  channel: Template["channel"];
  subjectTemplate?: string | null;
  bodyTemplate: string;
};

export async function createUserTemplate(
  userId: string,
  input: CreateTemplateInput,
): Promise<Template> {
  return prisma.template.create({
    data: {
      userId,
      name: input.name,
      category: input.category,
      channel: input.channel,
      subjectTemplate: input.subjectTemplate ?? null,
      bodyTemplate: input.bodyTemplate,
      isSystemTemplate: false,
      isArchived: false,
    },
  });
}

export type PatchTemplateInput = {
  name?: string;
  category?: Template["category"];
  channel?: Template["channel"];
  subjectTemplate?: string | null;
  bodyTemplate?: string;
};

export async function updateUserTemplate(
  userId: string,
  templateId: string,
  patch: PatchTemplateInput,
): Promise<Template | null> {
  const existing = await prisma.template.findFirst({
    where: { id: templateId, userId, isSystemTemplate: false },
  });
  if (!existing) {
    return null;
  }
  return prisma.template.update({
    where: { id: templateId },
    data: {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.channel !== undefined ? { channel: patch.channel } : {}),
      ...(patch.subjectTemplate !== undefined
        ? { subjectTemplate: patch.subjectTemplate }
        : {}),
      ...(patch.bodyTemplate !== undefined
        ? { bodyTemplate: patch.bodyTemplate }
        : {}),
    },
  });
}

export async function duplicateUserTemplate(
  userId: string,
  templateId: string,
): Promise<Template | null> {
  const source = await getTemplateForUser(userId, templateId);
  if (!source || source.isArchived) {
    return null;
  }
  return prisma.template.create({
    data: {
      userId,
      name: `Copy of ${source.name}`,
      category: source.category,
      channel: source.channel,
      subjectTemplate: source.subjectTemplate,
      bodyTemplate: source.bodyTemplate,
      ...(source.variablesJson != null
        ? { variablesJson: source.variablesJson }
        : {}),
      isSystemTemplate: false,
      isArchived: false,
    },
  });
}

export async function archiveUserTemplate(
  userId: string,
  templateId: string,
): Promise<boolean> {
  const existing = await prisma.template.findFirst({
    where: { id: templateId, userId, isSystemTemplate: false },
  });
  if (!existing) {
    return false;
  }
  await prisma.template.update({
    where: { id: templateId },
    data: { isArchived: true },
  });
  return true;
}
