import { z } from "zod";

export const remotePreferenceSchema = z.enum(["REMOTE", "HYBRID", "ONSITE"]);

export const remotePreferencesSchema = z
  .array(remotePreferenceSchema)
  .max(3)
  .refine(
    (arr) => new Set(arr).size === arr.length,
    { message: "remotePreferences must not contain duplicates" },
  );

/**
 * Partial profile update (PATCH /api/profile). All fields optional.
 */
export const profilePatchSchema = z
  .object({
    headline: z.string().max(280).nullable().optional(),
    targetRoles: z.array(z.string().max(120)).max(50).optional(),
    targetLocations: z.array(z.string().max(120)).max(50).optional(),
    yearsExperience: z.number().int().min(0).max(80).nullable().optional(),
    skillsText: z.string().max(20_000).nullable().optional(),
    industries: z.array(z.string().max(120)).max(50).optional(),
    remotePreferences: remotePreferencesSchema.optional(),
    workAuthorization: z.string().max(500).nullable().optional(),
    visaStatus: z.string().max(500).nullable().optional(),
    salaryMin: z.number().int().min(0).nullable().optional(),
    salaryMax: z.number().int().min(0).nullable().optional(),
    linkedinUrl: z.preprocess(
      (v) => (v === "" ? null : v),
      z.union([z.string().url().max(2048), z.null()]).optional(),
    ),
    portfolioUrl: z.preprocess(
      (v) => (v === "" ? null : v),
      z.union([z.string().url().max(2048), z.null()]).optional(),
    ),
    outreachTonePreference: z.string().max(500).nullable().optional(),
  })
  .refine(
    (d) =>
      d.salaryMin == null ||
      d.salaryMax == null ||
      d.salaryMin <= d.salaryMax,
    { message: "salaryMin must be less than or equal to salaryMax", path: ["salaryMax"] },
  );

export type ProfilePatchInput = z.infer<typeof profilePatchSchema>;
