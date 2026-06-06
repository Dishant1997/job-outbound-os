import type { Prisma } from "@prisma/client";

import { prisma } from "@job-outbound/db";

export type DateRange = {
  from?: Date;
  to?: Date;
};

function messageTimeWhere(range: DateRange): Prisma.MessageWhereInput {
  if (!range.from && !range.to) {
    return {};
  }
  const from = range.from;
  const to = range.to;
  return {
    OR: [
      {
        AND: [
          { sentAt: { not: null } },
          {
            sentAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          },
        ],
      },
      {
        AND: [
          { sentAt: null },
          {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          },
        ],
      },
    ],
  };
}

function applicationAppliedWhere(range: DateRange): Prisma.ApplicationWhereInput {
  if (!range.from && !range.to) {
    return {};
  }
  return {
    appliedAt: {
      ...(range.from ? { gte: range.from } : {}),
      ...(range.to ? { lte: range.to } : {}),
    },
  };
}

/** Safe division for rates in [0,1]. */
export function ratio(numerator: number, denominator: number): number | null {
  if (denominator <= 0) {
    return null;
  }
  return Math.round((numerator / denominator) * 10_000) / 10_000;
}

export type OverviewMetrics = {
  totalResumes: number;
  totalMatchedJobs: number;
  contactsDiscovered: number;
  draftsGenerated: number;
  messagesSent: number;
  messagesOpened: number;
  messagesReplied: number;
  openRate: number | null;
  replyRate: number | null;
  interviewsBooked: number;
  applicationsTotal: number;
  range: { from: string | null; to: string | null };
};

export async function getOverviewMetrics(
  userId: string,
  range: DateRange = {},
): Promise<OverviewMetrics> {
  const msgBase: Prisma.MessageWhereInput = {
    userId,
    ...messageTimeWhere(range),
  };

  const appWhere: Prisma.ApplicationWhereInput = {
    userId,
    ...applicationAppliedWhere(range),
  };

  const [
    totalResumes,
    totalMatchedJobs,
    contactsDiscovered,
    draftsGenerated,
    messagesSent,
    messagesOpened,
    messagesReplied,
    interviewsBooked,
    applicationsTotal,
  ] = await Promise.all([
    prisma.resume.count({ where: { userId } }),
    prisma.jobMatch.count({ where: { userId } }),
    prisma.contact.count({ where: { userId } }),
    prisma.generatedDraft.count({ where: { userId } }),
    prisma.message.count({
      where: { ...msgBase, status: { in: ["SENT", "OPENED", "REPLIED", "BOUNCED", "FAILED"] } },
    }),
    prisma.message.count({ where: { ...msgBase, status: "OPENED" } }),
    prisma.message.count({ where: { ...msgBase, status: "REPLIED" } }),
    prisma.applicationEvent.count({
      where: {
        eventType: { in: ["interview_scheduled", "interview"] },
        application: { userId },
        ...(range.from || range.to
          ? {
              eventTime: {
                ...(range.from ? { gte: range.from } : {}),
                ...(range.to ? { lte: range.to } : {}),
              },
            }
          : {}),
      },
    }),
    prisma.application.count({ where: appWhere }),
  ]);

  const denom = messagesSent;
  return {
    totalResumes,
    totalMatchedJobs,
    contactsDiscovered,
    draftsGenerated,
    messagesSent,
    messagesOpened,
    messagesReplied,
    openRate: ratio(messagesOpened, denom),
    replyRate: ratio(messagesReplied, denom),
    interviewsBooked,
    applicationsTotal,
    range: {
      from: range.from?.toISOString() ?? null,
      to: range.to?.toISOString() ?? null,
    },
  };
}

export type CampaignAnalyticsRow = {
  campaignId: string;
  name: string;
  status: string;
  messagesSent: number;
  targetsTotal: number;
};

export async function getCampaignAnalytics(
  userId: string,
  range: DateRange,
  campaignId?: string,
): Promise<CampaignAnalyticsRow[]> {
  const whereCamp: Prisma.CampaignWhereInput = {
    userId,
    ...(campaignId ? { id: campaignId } : {}),
  };

  const campaigns = await prisma.campaign.findMany({
    where: whereCamp,
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      status: true,
      _count: { select: { targets: true } },
    },
  });

  const msgWhereBase: Prisma.MessageWhereInput = {
    userId,
    campaignId: { not: null },
    ...messageTimeWhere(range),
  };

  const results: CampaignAnalyticsRow[] = [];
  for (const c of campaigns) {
    const messagesSent = await prisma.message.count({
      where: {
        ...msgWhereBase,
        campaignId: c.id,
        status: { in: ["SENT", "OPENED", "REPLIED", "BOUNCED", "FAILED"] },
      },
    });
    results.push({
      campaignId: c.id,
      name: c.name,
      status: c.status,
      messagesSent,
      targetsTotal: c._count.targets,
    });
  }

  return results;
}

export type TemplateAnalyticsRow = {
  templateId: string;
  name: string;
  draftsCount: number;
  messagesCount: number;
};

export async function getTemplateAnalytics(
  userId: string,
  range: DateRange,
): Promise<TemplateAnalyticsRow[]> {
  const templates = await prisma.template.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: 40,
    select: { id: true, name: true },
  });

  const msgWhere = messageTimeWhere(range);
  const draftWhere: Prisma.GeneratedDraftWhereInput = {
    userId,
    ...(range.from || range.to
      ? {
          createdAt: {
            ...(range.from ? { gte: range.from } : {}),
            ...(range.to ? { lte: range.to } : {}),
          },
        }
      : {}),
  };

  const rows: TemplateAnalyticsRow[] = [];
  for (const t of templates) {
    const [draftsCount, messagesCount] = await Promise.all([
      prisma.generatedDraft.count({
        where: { ...draftWhere, templateId: t.id },
      }),
      prisma.message.count({
        where: {
          userId,
          templateId: t.id,
          ...msgWhere,
        },
      }),
    ]);
    rows.push({
      templateId: t.id,
      name: t.name,
      draftsCount,
      messagesCount,
    });
  }

  return rows;
}

export type ResumePerformanceRow = {
  resumeVersionId: string;
  resumeTitle: string;
  versionNumber: number;
  fileName: string;
  applicationsCount: number;
  messagesCount: number;
};

export async function getResumePerformance(
  userId: string,
  range: DateRange,
): Promise<ResumePerformanceRow[]> {
  const versions = await prisma.resumeVersion.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: { resume: { select: { title: true } } },
  });

  const appWhereExtra = applicationAppliedWhere(range);
  const msgWhere = messageTimeWhere(range);

  const rows: ResumePerformanceRow[] = [];
  for (const v of versions) {
    const [applicationsCount, messagesCount] = await Promise.all([
      prisma.application.count({
        where: {
          userId,
          resumeVersionId: v.id,
          ...appWhereExtra,
        },
      }),
      prisma.message.count({
        where: {
          userId,
          resumeVersionId: v.id,
          ...msgWhere,
        },
      }),
    ]);
    rows.push({
      resumeVersionId: v.id,
      resumeTitle: v.resume.title,
      versionNumber: v.versionNumber,
      fileName: v.fileName,
      applicationsCount,
      messagesCount,
    });
  }

  return rows;
}

export type MessagePerformanceSummary = {
  byStatus: Record<string, number>;
  byChannel: Record<string, number>;
  total: number;
};

export async function getMessagePerformance(
  userId: string,
  range: DateRange,
): Promise<MessagePerformanceSummary> {
  const base: Prisma.MessageWhereInput = {
    userId,
    ...messageTimeWhere(range),
  };

  const [byStatusGroups, byChannelGroups, total] = await Promise.all([
    prisma.message.groupBy({
      by: ["status"],
      where: base,
      _count: { _all: true },
    }),
    prisma.message.groupBy({
      by: ["channel"],
      where: base,
      _count: { _all: true },
    }),
    prisma.message.count({ where: base }),
  ]);

  const byStatus: Record<string, number> = {};
  for (const g of byStatusGroups) {
    byStatus[g.status] = g._count._all;
  }
  const byChannel: Record<string, number> = {};
  for (const g of byChannelGroups) {
    byChannel[g.channel] = g._count._all;
  }

  return { byStatus, byChannel, total };
}

export function analyticsQueryToDateRange(q: {
  fromDate?: string;
  toDate?: string;
}): DateRange {
  return {
    from: q.fromDate ? new Date(q.fromDate) : undefined,
    to: q.toDate ? new Date(q.toDate) : undefined,
  };
}
