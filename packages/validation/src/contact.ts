import { z } from "zod";

const contactTypeValues = [
  "RECRUITER",
  "HIRING_MANAGER",
  "TEAM_MEMBER",
  "FOUNDER",
  "ALUMNI",
  "OTHER",
] as const;

export const contactListQuerySchema = z.object({
  jobId: z.string().min(1).optional(),
  contactType: z.enum(contactTypeValues).optional(),
  confidenceMin: z.coerce.number().int().min(0).max(100).optional(),
  search: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ContactListQuery = z.infer<typeof contactListQuerySchema>;

const linkedInWorkflowValues = [
  "NONE",
  "INVITE_SENT",
  "ACCEPTED",
  "REPLIED",
] as const;

export const patchContactBodySchema = z
  .object({
    linkedinWorkflowStatus: z.enum(linkedInWorkflowValues).optional(),
  })
  .strict();

export type PatchContactBody = z.infer<typeof patchContactBodySchema>;

export const linkedInGenerateBodySchema = z
  .object({
    kind: z.enum(["connection", "followup"]),
  })
  .strict();

export type LinkedInGenerateBody = z.infer<typeof linkedInGenerateBodySchema>;
