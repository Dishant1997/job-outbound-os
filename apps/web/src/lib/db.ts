import { prisma } from "@job-outbound/db";

/** Example server-side data access (Prisma). Not used by placeholder pages yet. */
export async function listRecentUsers() {
  return prisma.user.findMany({
    take: 10,
    orderBy: { createdAt: "desc" },
    include: { profile: true },
  });
}
