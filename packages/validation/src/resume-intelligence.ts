import { z } from "zod";

export const resumeExperienceEntrySchema = z.object({
  title: z.string().optional(),
  company: z.string().optional(),
  duration: z.string().optional(),
  highlights: z.array(z.string()),
});

export const resumeEducationEntrySchema = z.object({
  line: z.string(),
});

/** Stored in `ResumeVersion.parsedJson` when parsing completes (Phase 17.1). */
export const resumeIntelligenceV1Schema = z.object({
  kind: z.literal("resume_intelligence_v1"),
  headline: z.string().nullable(),
  contacts: z.object({
    emails: z.array(z.string()),
    phones: z.array(z.string()),
  }),
  skills: z.array(z.string()),
  experience: z.array(resumeExperienceEntrySchema),
  education: z.array(resumeEducationEntrySchema),
  meta: z.object({
    lineCount: z.number().int().nonnegative(),
    charCount: z.number().int().nonnegative(),
    previewLines: z.array(z.string()),
  }),
});

export type ResumeIntelligenceV1 = z.infer<typeof resumeIntelligenceV1Schema>;
export type ResumeExperienceEntry = z.infer<typeof resumeExperienceEntrySchema>;
