import type { Campaign, CampaignTarget, Prisma } from "@prisma/client";
import type {
  AddCampaignTargetsBody,
  CampaignListQuery,
  PatchCampaignBody,
  PatchCampaignTargetBody,
} from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

import { userHasJobMatch } from "../contacts/contact-service";
import { getResumeVersionForUser } from "../resume/resume-service";
import { getTemplateForUser } from "../templates/template-service";

export type CampaignListFilters = {
  status?: Campaign["status"];
  channel?: Campaign["channel"];
  page: number;
  pageSize: number;
};

export function campaignListQueryToFilters(
  q: CampaignListQuery,
): CampaignListFilters {
  return {
    status: q.status,
    channel: q.channel,
    page: q.page,
    pageSize: q.pageSize,
  };
}

export async function listCampaignsForUser(
  userId: string,
  filters: CampaignListFilters,
): Promise<{ items: Campaign[]; total: number }> {
  const where: Prisma.CampaignWhereInput = { userId };
  if (filters.status) where.status = filters.status;
  if (filters.channel) where.channel = filters.channel;

  const [items, total] = await prisma.$transaction([
    prisma.campaign.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.campaign.count({ where }),
  ]);
  return { items, total };
}

export async function getCampaignForUser(
  userId: string,
  campaignId: string,
): Promise<
  | (Campaign & {
      _count: { targets: number };
    })
  | null
> {
  return prisma.campaign.findFirst({
    where: { id: campaignId, userId },
    include: {
      _count: { select: { targets: true } },
    },
  });
}

export async function createCampaign(
  userId: string,
  data: {
    name: string;
    description?: string | null;
    channel: Campaign["channel"];
    sendMode: Campaign["sendMode"];
    dailyLimit?: number | null;
    timezone?: string | null;
  },
): Promise<Campaign> {
  return prisma.campaign.create({
    data: {
      userId,
      name: data.name,
      description: data.description ?? null,
      channel: data.channel,
      sendMode: data.sendMode,
      dailyLimit: data.dailyLimit ?? null,
      timezone: data.timezone ?? null,
      status: "DRAFT",
    },
  });
}

export async function patchCampaignForUser(
  userId: string,
  campaignId: string,
  patch: PatchCampaignBody,
): Promise<Campaign | null> {
  const existing = await prisma.campaign.findFirst({
    where: { id: campaignId, userId },
  });
  if (!existing) {
    return null;
  }
  return prisma.campaign.update({
    where: { id: campaignId },
    data: {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description }
        : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.dailyLimit !== undefined
        ? { dailyLimit: patch.dailyLimit }
        : {}),
    },
  });
}

async function validateTargetRow(
  userId: string,
  row: AddCampaignTargetsBody["targets"][number],
): Promise<string | null> {
  const okJob = await userHasJobMatch(userId, row.jobId);
  if (!okJob) {
    return `No job match for job ${row.jobId}`;
  }
  const contact = await prisma.contact.findFirst({
    where: { id: row.contactId, userId },
  });
  if (!contact) {
    return `Contact ${row.contactId} not found`;
  }
  if (row.resumeVersionId) {
    const rv = await getResumeVersionForUser(row.resumeVersionId, userId);
    if (!rv) {
      return `Resume version ${row.resumeVersionId} not found`;
    }
  }
  if (row.templateId) {
    const tpl = await getTemplateForUser(userId, row.templateId);
    if (!tpl) {
      return `Template ${row.templateId} not found`;
    }
  }
  return null;
}

export async function addTargetsToCampaign(
  userId: string,
  campaignId: string,
  body: AddCampaignTargetsBody,
): Promise<
  { ok: true; created: number; skipped: number } | { ok: false; error: string }
> {
  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, userId },
  });
  if (!campaign) {
    return { ok: false, error: "Campaign not found" };
  }

  let created = 0;
  let skipped = 0;

  for (const row of body.targets) {
    const err = await validateTargetRow(userId, row);
    if (err) {
      return { ok: false, error: err };
    }

    const resumeVersionId = row.resumeVersionId ?? null;
    let resumeId: string | null = null;
    if (resumeVersionId) {
      const rv = await prisma.resumeVersion.findFirst({
        where: { id: resumeVersionId, userId },
        select: { resumeId: true },
      });
      resumeId = rv?.resumeId ?? null;
    }

    const existing = await prisma.campaignTarget.findUnique({
      where: {
        campaignId_jobId_contactId: {
          campaignId,
          jobId: row.jobId,
          contactId: row.contactId,
        },
      },
    });
    if (existing) {
      skipped++;
      continue;
    }

    await prisma.campaignTarget.create({
      data: {
        campaignId,
        userId,
        jobId: row.jobId,
        contactId: row.contactId,
        resumeId,
        resumeVersionId,
        templateId: row.templateId ?? null,
        status: "PENDING",
      },
    });
    created++;
  }

  return { ok: true, created, skipped };
}

export async function listTargetsForCampaign(
  userId: string,
  campaignId: string,
): Promise<CampaignTarget[]> {
  const c = await prisma.campaign.findFirst({
    where: { id: campaignId, userId },
    select: { id: true },
  });
  if (!c) {
    return [];
  }
  return prisma.campaignTarget.findMany({
    where: { campaignId },
    orderBy: { createdAt: "desc" },
  });
}

export async function patchCampaignTargetForUser(
  userId: string,
  campaignId: string,
  targetId: string,
  patch: PatchCampaignTargetBody,
): Promise<CampaignTarget | null> {
  const row = await prisma.campaignTarget.findFirst({
    where: { id: targetId, campaignId, userId },
  });
  if (!row) {
    return null;
  }
  return prisma.campaignTarget.update({
    where: { id: targetId },
    data: {
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.scheduledAt !== undefined
        ? { scheduledAt: patch.scheduledAt }
        : {}),
    },
  });
}

export async function startCampaignForUser(
  userId: string,
  campaignId: string,
): Promise<Campaign | null> {
  const c = await prisma.campaign.findFirst({
    where: { id: campaignId, userId },
  });
  if (!c) {
    return null;
  }
  if (c.status === "ARCHIVED" || c.status === "COMPLETED") {
    return null;
  }
  return prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: "ACTIVE",
      startedAt: c.startedAt ?? new Date(),
      pausedAt: null,
    },
  });
}

export async function pauseCampaignForUser(
  userId: string,
  campaignId: string,
): Promise<Campaign | null> {
  const c = await prisma.campaign.findFirst({
    where: { id: campaignId, userId },
  });
  if (!c) {
    return null;
  }
  if (c.status !== "ACTIVE") {
    return null;
  }
  return prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: "PAUSED",
      pausedAt: new Date(),
    },
  });
}

export async function completeCampaignForUser(
  userId: string,
  campaignId: string,
): Promise<Campaign | null> {
  const c = await prisma.campaign.findFirst({
    where: { id: campaignId, userId },
  });
  if (!c) {
    return null;
  }
  return prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: "COMPLETED",
      completedAt: new Date(),
    },
  });
}
