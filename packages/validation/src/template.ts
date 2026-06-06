import { z } from "zod";

const templateCategoryValues = [
  "COLD_EMAIL",
  "FOLLOW_UP",
  "REFERRAL",
  "NETWORKING",
  "APPLICATION_FOLLOWUP",
  "LINKEDIN_CONNECT",
  "LINKEDIN_FOLLOWUP",
] as const;

const messageChannelValues = ["EMAIL", "LINKEDIN", "MANUAL"] as const;

export const templateListQuerySchema = z.object({
  category: z.enum(templateCategoryValues).optional(),
  channel: z.enum(messageChannelValues).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type TemplateListQuery = z.infer<typeof templateListQuerySchema>;

export const createTemplateBodySchema = z.object({
  name: z.string().min(1).max(200),
  category: z.enum(templateCategoryValues),
  channel: z.enum(messageChannelValues),
  subjectTemplate: z.string().max(500).optional().nullable(),
  bodyTemplate: z.string().min(1).max(50_000),
});

export type CreateTemplateBody = z.infer<typeof createTemplateBodySchema>;

export const patchTemplateBodySchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    category: z.enum(templateCategoryValues).optional(),
    channel: z.enum(messageChannelValues).optional(),
    subjectTemplate: z.string().max(500).optional().nullable(),
    bodyTemplate: z.string().min(1).max(50_000).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, {
    message: "At least one field required",
  });

export type PatchTemplateBody = z.infer<typeof patchTemplateBodySchema>;
