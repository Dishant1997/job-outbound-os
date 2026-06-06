import { prisma } from "@job-outbound/db";

export async function getUserIdByClerkId(
  clerkId: string,
): Promise<string | null> {
  const u = await prisma.user.findUnique({
    where: { clerkId },
    select: { id: true },
  });
  return u?.id ?? null;
}
