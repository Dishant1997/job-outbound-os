import type {
  Campaign,
  Contact,
  Job,
  Message,
  MessageEvent,
  MessageStatus,
  Prisma,
} from "@prisma/client";
import type { MessageListQuery, SendMessageBody } from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

import { sendOutboundEmailStub } from "./gmail-stub";

export type MessageListFilters = {
  campaignId?: string;
  jobId?: string;
  contactId?: string;
  channel?: Message["channel"];
  status?: Message["status"];
  direction?: Message["direction"];
  fromDate?: Date;
  toDate?: Date;
  /** SENT, OPENED, or SCHEDULED — possible follow-up needed. */
  needsFollowUp?: boolean;
  page: number;
  pageSize: number;
};

export type MessageListItem = Message & {
  contact: Pick<Contact, "id" | "fullName" | "email" | "companyName"> | null;
  job: Pick<Job, "id" | "title" | "companyName"> | null;
  campaign: Pick<Campaign, "id" | "name"> | null;
};

export type MessageThreadRow = Pick<
  Message,
  | "id"
  | "direction"
  | "subject"
  | "status"
  | "sentAt"
  | "createdAt"
  | "body"
>;

export function messageListQueryToFilters(
  q: MessageListQuery,
): MessageListFilters {
  return {
    campaignId: q.campaignId,
    jobId: q.jobId,
    contactId: q.contactId,
    channel: q.channel,
    status: q.status,
    direction: q.direction,
    fromDate: q.fromDate ? new Date(q.fromDate) : undefined,
    toDate: q.toDate ? new Date(q.toDate) : undefined,
    needsFollowUp: q.needsFollowUp,
    page: q.page,
    pageSize: q.pageSize,
  };
}

function buildMessageListWhere(
  userId: string,
  filters: MessageListFilters,
): Prisma.MessageWhereInput {
  const where: Prisma.MessageWhereInput = { userId };
  if (filters.campaignId) where.campaignId = filters.campaignId;
  if (filters.jobId) where.jobId = filters.jobId;
  if (filters.contactId) where.contactId = filters.contactId;
  if (filters.channel) where.channel = filters.channel;
  if (filters.direction) where.direction = filters.direction;

  if (filters.status) {
    where.status = filters.status;
  } else if (filters.needsFollowUp) {
    where.status = { in: ["SENT", "OPENED", "SCHEDULED"] };
  }

  if (filters.fromDate || filters.toDate) {
    const from = filters.fromDate;
    const to = filters.toDate;
    const rangeClause: Prisma.MessageWhereInput = {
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
    where.AND = [rangeClause];
  }

  return where;
}

export async function listMessagesForUser(
  userId: string,
  filters: MessageListFilters,
): Promise<{ items: Message[]; total: number }> {
  const base = buildMessageListWhere(userId, filters);

  const [items, total] = await prisma.$transaction([
    prisma.message.findMany({
      where: base,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.message.count({ where: base }),
  ]);
  return { items, total };
}

export async function listMessagesWithContextForUser(
  userId: string,
  filters: MessageListFilters,
): Promise<{ items: MessageListItem[]; total: number }> {
  const where = buildMessageListWhere(userId, filters);

  const [items, total] = await prisma.$transaction([
    prisma.message.findMany({
      where,
      orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
      include: {
        contact: {
          select: {
            id: true,
            fullName: true,
            email: true,
            companyName: true,
          },
        },
        job: { select: { id: true, title: true, companyName: true } },
        campaign: { select: { id: true, name: true } },
      },
    }),
    prisma.message.count({ where }),
  ]);
  return { items, total };
}

export async function getMessageWithEventsForUser(
  userId: string,
  messageId: string,
): Promise<
  | (Message & {
      events: MessageEvent[];
      threadMessages: MessageThreadRow[];
    })
  | null
> {
  const message = await prisma.message.findFirst({
    where: { id: messageId, userId },
    include: {
      events: { orderBy: { eventTime: "asc" } },
    },
  });
  if (!message) {
    return null;
  }

  const threadWhere: Prisma.MessageWhereInput =
    message.providerThreadId != null && message.providerThreadId !== ""
      ? { userId, providerThreadId: message.providerThreadId }
      : { userId, id: message.id };

  const threadMessages = await prisma.message.findMany({
    where: threadWhere,
    orderBy: [{ sentAt: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      direction: true,
      subject: true,
      status: true,
      sentAt: true,
      createdAt: true,
      body: true,
    },
  });

  return { ...message, threadMessages };
}

/** Maps inbound event names to stored `Message.status` when applicable. */
export function reconcileStatusFromEventType(
  current: MessageStatus,
  eventType: string,
): MessageStatus | null {
  const t = eventType.trim().toLowerCase();
  if (t === "replied" || t === "reply_received" || t === "reply") {
    return "REPLIED";
  }
  if (t === "bounced" || t === "bounce") {
    return "BOUNCED";
  }
  if (t === "failed" || t === "failure") {
    return "FAILED";
  }
  if (t === "opened" || t === "open") {
    if (
      current === "REPLIED" ||
      current === "BOUNCED" ||
      current === "FAILED" ||
      current === "CANCELLED"
    ) {
      return null;
    }
    return "OPENED";
  }
  return null;
}

export async function appendMessageEventForUser(
  userId: string,
  messageId: string,
  input: {
    eventType: string;
    metadataJson?: Prisma.InputJsonValue;
    providerEventId?: string | null;
  },
): Promise<
  | { ok: true; event: MessageEvent }
  | { ok: true; duplicate: true }
  | { ok: false; error: string; status: number }
> {
  const message = await prisma.message.findFirst({
    where: { id: messageId, userId },
  });
  if (!message) {
    return { ok: false, error: "Message not found", status: 404 };
  }

  if (input.providerEventId) {
    const existing = await prisma.messageEvent.findFirst({
      where: {
        messageId,
        providerEventId: input.providerEventId,
      },
    });
    if (existing) {
      return { ok: true, duplicate: true };
    }
  }

  const nextStatus = reconcileStatusFromEventType(
    message.status,
    input.eventType,
  );

  const event = await prisma.$transaction(async (tx) => {
    const created = await tx.messageEvent.create({
      data: {
        messageId,
        eventType: input.eventType,
        metadataJson: input.metadataJson ?? undefined,
        providerEventId: input.providerEventId ?? undefined,
      },
    });
    if (nextStatus && nextStatus !== message.status) {
      await tx.message.update({
        where: { id: messageId },
        data: { status: nextStatus },
      });
    }
    return created;
  });

  return { ok: true, event };
}

/**
 * Webhook / provider sync: find message by stub or Gmail `providerMessageId` and record event.
 */
export async function ingestEmailEventByProviderMessageId(input: {
  providerMessageId: string;
  eventType: string;
  providerEventId?: string | null;
  metadataJson?: Prisma.InputJsonValue;
}): Promise<
  | { ok: true; event: MessageEvent }
  | { ok: true; duplicate: true }
  | { ok: false; error: string; status: number }
> {
  const message = await prisma.message.findFirst({
    where: { providerMessageId: input.providerMessageId },
    orderBy: { createdAt: "desc" },
  });
  if (!message) {
    return { ok: false, error: "Message not found for provider id", status: 404 };
  }
  return appendMessageEventForUser(message.userId, message.id, {
    eventType: input.eventType,
    metadataJson: input.metadataJson,
    providerEventId: input.providerEventId,
  });
}

export async function sendMessageForUser(
  userId: string,
  body: SendMessageBody,
): Promise<
  | { ok: true; message: Message; duplicate?: boolean }
  | { ok: false; error: string; status?: number }
> {
  if ("draftId" in body) {
    return sendFromDraft(userId, body);
  }
  return sendExplicit(userId, body);
}

async function sendFromDraft(
  userId: string,
  body: Extract<SendMessageBody, { draftId: string }>,
): Promise<
  | { ok: true; message: Message; duplicate?: boolean }
  | { ok: false; error: string; status?: number }
> {
  const draft = await prisma.generatedDraft.findFirst({
    where: { id: body.draftId, userId },
    include: {
      contact: true,
    },
  });
  if (!draft) {
    return { ok: false, error: "Draft not found", status: 404 };
  }

  const idempotencyKey = `draft_send:${draft.id}`;
  const existing = await prisma.message.findFirst({
    where: { userId, idempotencyKey },
  });
  if (existing) {
    return { ok: true, message: existing, duplicate: true };
  }

  if (draft.channel === "EMAIL") {
    const to = draft.contact?.email?.trim();
    if (!to) {
      return {
        ok: false,
        error: "Contact needs an email address for EMAIL sends.",
        status: 400,
      };
    }
  }

  let campaignId: string | null = body.campaignId ?? null;
  if (campaignId) {
    const camp = await prisma.campaign.findFirst({
      where: { id: campaignId, userId },
    });
    if (!camp) {
      return { ok: false, error: "Campaign not found", status: 404 };
    }
    if (camp.status !== "ACTIVE") {
      return {
        ok: false,
        error: "Campaign must be ACTIVE to attach outbound sends.",
        status: 400,
      };
    }
  }

  const { providerMessageId, providerThreadId } =
    draft.channel === "EMAIL" && draft.contact?.email
      ? await sendOutboundEmailStub({
          to: draft.contact.email,
          subject: draft.subject ?? "(no subject)",
          body: draft.body,
        })
      : await sendOutboundEmailStub({
          to: "manual@local",
          subject: draft.subject ?? "",
          body: draft.body,
        });

  const now = new Date();

  let campaignTargetId: string | null = null;
  if (campaignId && draft.jobId && draft.contactId) {
    const target = await prisma.campaignTarget.findFirst({
      where: {
        campaignId,
        jobId: draft.jobId,
        contactId: draft.contactId,
        userId,
      },
    });
    if (target) {
      campaignTargetId = target.id;
      await prisma.campaignTarget.update({
        where: { id: target.id },
        data: {
          status: "SENT",
          lastActionAt: now,
        },
      });
    }
  }

  const message = await prisma.message.create({
    data: {
      userId,
      campaignId,
      campaignTargetId,
      jobId: draft.jobId,
      contactId: draft.contactId,
      templateId: draft.templateId,
      generatedDraftId: draft.id,
      resumeId: draft.resumeId,
      resumeVersionId: draft.resumeVersionId,
      channel: draft.channel,
      direction: "OUTBOUND",
      subject: draft.subject,
      body: draft.body,
      provider: "INTERNAL_STUB",
      providerMessageId,
      providerThreadId,
      idempotencyKey,
      status: "SENT",
      sentAt: now,
      events: {
        create: {
          eventType: "sent",
          metadataJson: {
            transport: "INTERNAL_STUB",
            note: "Replace with Gmail API when OAuth is configured.",
          },
        },
      },
    },
  });

  return { ok: true, message };
}

async function sendExplicit(
  userId: string,
  body: Extract<
    SendMessageBody,
    { contactId: string; jobId: string; channel: Message["channel"] }
  >,
): Promise<
  | { ok: true; message: Message; duplicate?: boolean }
  | { ok: false; error: string; status?: number }
> {
  const contact = await prisma.contact.findFirst({
    where: { id: body.contactId, userId },
  });
  if (!contact) {
    return { ok: false, error: "Contact not found", status: 404 };
  }

  const job = await prisma.job.findFirst({ where: { id: body.jobId } });
  if (!job) {
    return { ok: false, error: "Job not found", status: 404 };
  }

  if (body.channel === "EMAIL" && !contact.email?.trim()) {
    return {
      ok: false,
      error: "Contact needs an email address for EMAIL sends.",
      status: 400,
    };
  }

  if (body.campaignId) {
    const camp = await prisma.campaign.findFirst({
      where: { id: body.campaignId, userId },
    });
    if (!camp) {
      return { ok: false, error: "Campaign not found", status: 404 };
    }
    if (camp.status !== "ACTIVE") {
      return {
        ok: false,
        error: "Campaign must be ACTIVE to attach outbound sends.",
        status: 400,
      };
    }
  }

  const { providerMessageId, providerThreadId } =
    body.channel === "EMAIL" && contact.email
      ? await sendOutboundEmailStub({
          to: contact.email,
          subject: body.subject,
          body: body.body,
        })
      : await sendOutboundEmailStub({
          to: "manual@local",
          subject: body.subject,
          body: body.body,
        });

  const now = new Date();
  const created = await prisma.message.create({
    data: {
      userId,
      campaignId: body.campaignId ?? null,
      jobId: body.jobId,
      contactId: body.contactId,
      resumeId: body.resumeId ?? null,
      resumeVersionId: body.resumeVersionId ?? null,
      channel: body.channel,
      direction: "OUTBOUND",
      subject: body.subject,
      body: body.body,
      provider: "INTERNAL_STUB",
      providerMessageId,
      providerThreadId,
      idempotencyKey: null,
      status: "SENT",
      sentAt: now,
      events: {
        create: {
          eventType: "sent",
          metadataJson: { transport: "INTERNAL_STUB" },
        },
      },
    },
  });

  return { ok: true, message: created };
}

export async function cancelMessageForUser(
  userId: string,
  messageId: string,
): Promise<boolean> {
  const m = await prisma.message.findFirst({
    where: { id: messageId, userId, status: "SCHEDULED" },
  });
  if (!m) {
    return false;
  }
  await prisma.message.update({
    where: { id: messageId },
    data: { status: "CANCELLED" },
  });
  return true;
}
