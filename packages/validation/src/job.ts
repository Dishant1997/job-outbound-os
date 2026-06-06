import { z } from "zod";

export const jobListSortBySchema = z
  .enum(["finalScore", "matchedAt", "title"])
  .optional()
  .default("finalScore");

export const sortOrderSchema = z.enum(["asc", "desc"]).optional().default("desc");

export const jobListQuerySchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  recommendation: z.string().optional(),
  remoteType: z.string().optional(),
  sortBy: jobListSortBySchema,
  sortOrder: sortOrderSchema,
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const refreshMatchesBodySchema = z.object({
  resumeVersionId: z.string().min(1),
});

export const ingestGoogleCareersBodySchema = z.object({
  /** Raw Markdown/text export from Google Careers search results (preferred). */
  markdown: z.string().max(2_000_000).optional(),
  /** Optional URL you copied from (stored in job metadata only). */
  sourceUrl: z.string().url().max(2048).optional(),
});

export type JobListQuery = z.infer<typeof jobListQuerySchema>;
export type RefreshMatchesBody = z.infer<typeof refreshMatchesBodySchema>;
export type IngestGoogleCareersBody = z.infer<typeof ingestGoogleCareersBodySchema>;
