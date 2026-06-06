import { z } from "zod";

const messageChannelValues = ["EMAIL", "LINKEDIN", "MANUAL"] as const;

const draftStatusValues = ["DRAFT", "ARCHIVED"] as const;

const generationModeValues = ["TEMPLATE_ONLY", "AI_ASSISTED"] as const;

export const draftListQuerySchema = z.object({
  channel: z.enum(messageChannelValues).optional(),
  status: z.enum(draftStatusValues).optional(),
  jobId: z.string().min(1).optional(),
  contactId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type DraftListQuery = z.infer<typeof draftListQuerySchema>;

export const generateDraftBodySchema = z
  .object({
    jobId: z.string().min(1),
    contactId: z.string().min(1),
    templateId: z.string().min(1),
    resumeVersionId: z.string().min(1),
    channel: z.enum(messageChannelValues),
    generationMode: z.enum(generationModeValues),
  })
  .strict();

export type GenerateDraftBody = z.infer<typeof generateDraftBodySchema>;

export const patchDraftBodySchema = z
  .object({
    subject: z.string().max(500).optional().nullable(),
    body: z.string().min(1).max(100_000).optional(),
  })
  .refine((o) => o.subject !== undefined || o.body !== undefined, {
    message: "At least one of subject, body required",
  });

export type PatchDraftBody = z.infer<typeof patchDraftBodySchema>;
