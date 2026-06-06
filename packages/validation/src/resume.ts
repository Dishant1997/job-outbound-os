import { z } from "zod";

export const resumeStatusSchema = z.enum(["ACTIVE", "ARCHIVED"]);

export const createResumeBodySchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
});

export const patchResumeBodySchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).nullable().optional(),
    isPrimary: z.boolean().optional(),
    status: resumeStatusSchema.optional(),
  })
  .refine((o) => Object.keys(o).length > 0, {
    message: "At least one field is required",
  });

const allowedMime = new Set([
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const createResumeVersionJsonSchema = z.object({
  fileName: z.string().min(1).max(512),
  fileUrl: z.string().url().max(2048),
  fileType: z.string().min(1).max(200),
  fileSize: z.number().int().min(0).max(50_000_000).optional(),
});

export function isAllowedResumeMime(fileType: string): boolean {
  return allowedMime.has(fileType);
}

export const resumeListQuerySchema = z.object({
  status: resumeStatusSchema.optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export type CreateResumeBody = z.infer<typeof createResumeBodySchema>;
export type PatchResumeBody = z.infer<typeof patchResumeBodySchema>;
export type CreateResumeVersionJson = z.infer<typeof createResumeVersionJsonSchema>;
export type ResumeListQuery = z.infer<typeof resumeListQuerySchema>;
