import { auth } from "@clerk/nextjs/server";
import { runIngestStaticFeedJobs } from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";
import { enqueueJobIngestJob } from "@/lib/enqueue-job-ingest";

export const dynamic = "force-dynamic";

/**
 * Ingests bundled static-feed jobs (Phase 18). Queues to BullMQ when Redis is configured;
 * otherwise runs inline (same pattern as other workers).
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

  const redis = process.env.REDIS_URL?.trim();
  if (redis) {
    await enqueueJobIngestJob();
    return NextResponse.json({
      ok: true,
      queued: true,
      message: "Ingestion queued; ensure the worker process is running.",
    });
  }

  const { upserted } = await runIngestStaticFeedJobs();
  return NextResponse.json({ ok: true, queued: false, upserted });
}
