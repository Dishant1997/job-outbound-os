import { z } from "zod";

const messageChannelValues = ["EMAIL", "LINKEDIN", "MANUAL"] as const;

const messageStatusValues = [
  "DRAFT",
  "SCHEDULED",
  "SENT",
  "OPENED",
  "REPLIED",
  "BOUNCED",
  "FAILED",
  "CANCELLED",
] as const;

export const messageListQuerySchema = z.object({
  campaignId: z.string().min(1).optional(),
  jobId: z.string().min(1).optional(),
  contactId: z.string().min(1).optional(),
  channel: z.enum(messageChannelValues).optional(),
  status: z.enum(messageStatusValues).optional(),
  direction: z.enum(["INBOUND", "OUTBOUND"]).optional(),
  /** ISO 8601; filters by `sentAt` when set, else `createdAt`. */
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
  /** When true, only messages that may still need a reply (SENT, OPENED, SCHEDULED). */
  needsFollowUp: z.preprocess((v) => {
    if (v === "true" || v === true) return true;
    if (v === "false" || v === false) return false;
    return undefined;
  }, z.boolean().optional()),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type MessageListQuery = z.infer<typeof messageListQuerySchema>;

const sendFromDraftSchema = z
  .object({
    draftId: z.string().min(1),
    campaignId: z.string().min(1).optional(),
  })
  .strict();

const sendExplicitSchema = z
  .object({
    contactId: z.string().min(1),
    jobId: z.string().min(1),
    channel: z.enum(messageChannelValues),
    subject: z.string().min(1).max(500),
    body: z.string().min(1).max(100_000),
    resumeVersionId: z.string().min(1).optional(),
    resumeId: z.string().min(1).optional(),
    campaignId: z.string().min(1).optional(),
  })
  .strict();

export const sendMessageBodySchema = z.union([
  sendFromDraftSchema,
  sendExplicitSchema,
]);

export type SendMessageBody = z.infer<typeof sendMessageBodySchema>;

/** Append a lifecycle event (manual, webhook, or future provider sync). */
export const appendMessageEventBodySchema = z
  .object({
    eventType: z.string().min(1).max(64),
    metadataJson: z.record(z.string(), z.unknown()).optional(),
    providerEventId: z.string().min(1).max(512).optional(),
  })
  .strict();

export type AppendMessageEventBody = z.infer<typeof appendMessageEventBodySchema>;

/** Stub email provider webhook — maps to a message by `providerMessageId`. */
export const emailWebhookEventBodySchema = z
  .object({
    providerMessageId: z.string().min(1),
    eventType: z.string().min(1).max(64),
    providerEventId: z.string().min(1).max(512).optional(),
    metadataJson: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export type EmailWebhookEventBody = z.infer<typeof emailWebhookEventBodySchema>;
