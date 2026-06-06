import { z } from "zod";

export const analyticsDateRangeQuerySchema = z.object({
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type AnalyticsDateRangeQuery = z.infer<
  typeof analyticsDateRangeQuerySchema
>;

export const analyticsCampaignQuerySchema = analyticsDateRangeQuerySchema.extend(
  {
    campaignId: z.string().min(1).optional(),
  },
);

export type AnalyticsCampaignQuery = z.infer<
  typeof analyticsCampaignQuerySchema
>;
