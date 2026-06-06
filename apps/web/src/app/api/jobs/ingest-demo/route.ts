import { auth } from "@clerk/nextjs/server";
import { ingestDemoJobs } from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

/**
 * Seeds five demo `Job` rows (idempotent by `normalizedHash`).
 * Enables local matching without external ingestion yet.
 */
export async function POST() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { created } = await ingestDemoJobs();
  return NextResponse.json({ ok: true, upserted: created });
}
