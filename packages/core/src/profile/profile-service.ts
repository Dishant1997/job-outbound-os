import type { Prisma } from "@prisma/client";
import type { ProfilePatchInput } from "@job-outbound/validation";

import { prisma } from "@job-outbound/db";

export async function getUserWithProfileByClerkId(clerkId: string) {
  return prisma.user.findUnique({
    where: { clerkId },
    include: { profile: true },
  });
}

function buildProfileUpdate(data: ProfilePatchInput): Prisma.ProfileUpdateInput {
  const u: Prisma.ProfileUpdateInput = {};
  if (data.headline !== undefined) u.headline = data.headline;
  if (data.targetRoles !== undefined) u.targetRoles = { set: data.targetRoles };
  if (data.targetLocations !== undefined) {
    u.targetLocations = { set: data.targetLocations };
  }
  if (data.yearsExperience !== undefined) {
    u.yearsExperience = data.yearsExperience;
  }
  if (data.skillsText !== undefined) u.skillsText = data.skillsText;
  if (data.industries !== undefined) u.industries = { set: data.industries };
  if (data.remotePreferences !== undefined) {
    u.remotePreferences = { set: data.remotePreferences };
  }
  if (data.workAuthorization !== undefined) {
    u.workAuthorization = data.workAuthorization;
  }
  if (data.visaStatus !== undefined) u.visaStatus = data.visaStatus;
  if (data.salaryMin !== undefined) u.salaryMin = data.salaryMin;
  if (data.salaryMax !== undefined) u.salaryMax = data.salaryMax;
  if (data.linkedinUrl !== undefined) u.linkedinUrl = data.linkedinUrl;
  if (data.portfolioUrl !== undefined) u.portfolioUrl = data.portfolioUrl;
  if (data.outreachTonePreference !== undefined) {
    u.outreachTonePreference = data.outreachTonePreference;
  }
  return u;
}

function buildProfileCreate(
  userId: string,
  data: ProfilePatchInput,
): Prisma.ProfileUncheckedCreateInput {
  return {
    userId,
    targetRoles: data.targetRoles ?? [],
    targetLocations: data.targetLocations ?? [],
    industries: data.industries ?? [],
    headline: data.headline ?? null,
    yearsExperience: data.yearsExperience ?? null,
    skillsText: data.skillsText ?? null,
    remotePreferences: data.remotePreferences ?? [],
    workAuthorization: data.workAuthorization ?? null,
    visaStatus: data.visaStatus ?? null,
    salaryMin: data.salaryMin ?? null,
    salaryMax: data.salaryMax ?? null,
    linkedinUrl: data.linkedinUrl ?? null,
    portfolioUrl: data.portfolioUrl ?? null,
    outreachTonePreference: data.outreachTonePreference ?? null,
  };
}

/**
 * Applies a validated partial profile update for the Clerk user. Creates `Profile` if missing.
 */
export async function upsertProfileForClerkUserId(
  clerkUserId: string,
  data: ProfilePatchInput,
) {
  const user = await prisma.user.findUnique({
    where: { clerkId: clerkUserId },
  });
  if (!user) {
    return null;
  }

  return prisma.profile.upsert({
    where: { userId: user.id },
    create: buildProfileCreate(user.id, data),
    update: buildProfileUpdate(data),
  });
}
