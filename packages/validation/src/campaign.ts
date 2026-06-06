import { z } from "zod";

const messageChannelValues = ["EMAIL", "LINKEDIN", "MANUAL"] as const;

const campaignStatusValues = [
  "DRAFT",
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
  "ARCHIVED",
] as const;

const campaignSendModeValues = ["MANUAL", "SCHEDULED"] as const;

const campaignTargetStatusValues = [
  "PENDING",
  "READY",
  "SENT",
  "REPLIED",
  "SKIPPED",
  "FAILED",
  "COMPLETED",
] as const;

export const campaignListQuerySchema = z.object({
  status: z.enum(campaignStatusValues).optional(),
  channel: z.enum(messageChannelValues).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type CampaignListQuery = z.infer<typeof campaignListQuerySchema>;

export const createCampaignBodySchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  channel: z.enum(messageChannelValues),
  sendMode: z.enum(campaignSendModeValues),
  dailyLimit: z.coerce.number().int().min(1).max(10_000).optional().nullable(),
  timezone: z.string().max(80).optional().nullable(),
});

export type CreateCampaignBody = z.infer<typeof createCampaignBodySchema>;

export const patchCampaignBodySchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    description: z.string().max(5000).optional().nullable(),
    status: z.enum(campaignStatusValues).optional(),
    dailyLimit: z.coerce.number().int().min(1).max(10_000).optional().nullable(),
  })
  .refine((o) => Object.keys(o).length > 0, {
    message: "At least one field required",
  });

export type PatchCampaignBody = z.infer<typeof patchCampaignBodySchema>;

export const campaignTargetInputSchema = z.object({
  jobId: z.string().min(1),
  contactId: z.string().min(1),
  resumeVersionId: z.string().min(1).optional(),
  templateId: z.string().min(1).optional(),
});

export const addCampaignTargetsBodySchema = z.object({
  targets: z.array(campaignTargetInputSchema).min(1),
});

export type AddCampaignTargetsBody = z.infer<typeof addCampaignTargetsBodySchema>;

export const patchCampaignTargetBodySchema = z
  .object({
    status: z.enum(campaignTargetStatusValues).optional(),
    scheduledAt: z.coerce.date().optional().nullable(),
  })
  .refine((o) => Object.keys(o).length > 0, {
    message: "At least one field required",
  });

export type PatchCampaignTargetBody = z.infer<
  typeof patchCampaignTargetBodySchema
>;
