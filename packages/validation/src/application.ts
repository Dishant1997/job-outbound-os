import { z } from "zod";

const applicationStatusValues = [
  "SAVED",
  "APPLIED",
  "IN_PROGRESS",
  "REJECTED",
  "OFFER",
  "WITHDRAWN",
  "ARCHIVED",
] as const;

const applicationStageValues = [
  "NONE",
  "SCREENING",
  "RECRUITER_CALL",
  "HIRING_MANAGER",
  "TECHNICAL",
  "PANEL",
  "FINAL",
  "OFFER",
  "CLOSED",
] as const;

const applicationSourceValues = [
  "LINKEDIN",
  "INDEED",
  "COMPANY_SITE",
  "REFERRAL",
  "OTHER",
  "MANUAL",
] as const;

export const applicationListQuerySchema = z.object({
  status: z.enum(applicationStatusValues).optional(),
  stage: z.enum(applicationStageValues).optional(),
  jobId: z.string().min(1).optional(),
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ApplicationListQuery = z.infer<typeof applicationListQuerySchema>;

export const createApplicationBodySchema = z
  .object({
    jobId: z.string().min(1),
    resumeVersionId: z.string().min(1).optional(),
    resumeId: z.string().min(1).optional(),
    source: z.enum(applicationSourceValues),
    status: z.enum(applicationStatusValues),
    stage: z.enum(applicationStageValues).optional(),
    appliedAt: z.string().datetime().optional(),
    notes: z.string().max(20_000).optional().nullable(),
  })
  .strict();

export type CreateApplicationBody = z.infer<typeof createApplicationBodySchema>;

export const patchApplicationBodySchema = z
  .object({
    status: z.enum(applicationStatusValues).optional(),
    stage: z.enum(applicationStageValues).optional(),
    notes: z.string().max(20_000).optional().nullable(),
    appliedAt: z.string().datetime().optional().nullable(),
  })
  .strict();

export type PatchApplicationBody = z.infer<typeof patchApplicationBodySchema>;

export const appendApplicationEventBodySchema = z
  .object({
    eventType: z.string().min(1).max(128),
    fromStatus: z.enum(applicationStatusValues).optional().nullable(),
    toStatus: z.enum(applicationStatusValues).optional().nullable(),
    notes: z.string().max(20_000).optional().nullable(),
    eventTime: z.string().datetime().optional(),
  })
  .strict();

export type AppendApplicationEventBody = z.infer<
  typeof appendApplicationEventBodySchema
>;
