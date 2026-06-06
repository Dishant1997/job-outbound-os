import { prisma } from "@job-outbound/db";

export type EnsureAppUserInput = {
  clerkId: string;
  email: string;
  name: string | null;
};

/**
 * Idempotently create or update the app `User` row for the signed-in Clerk account.
 * Called from server-rendered app shell after Clerk middleware has authenticated the request.
 */
export async function ensureAppUser(input: EnsureAppUserInput) {
  return prisma.user.upsert({
    where: { clerkId: input.clerkId },
    create: {
      clerkId: input.clerkId,
      email: input.email,
      name: input.name,
      profile: { create: {} },
    },
    update: {
      email: input.email,
      name: input.name,
    },
  });
}
