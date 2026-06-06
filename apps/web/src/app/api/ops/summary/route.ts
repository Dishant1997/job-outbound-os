import { auth } from "@clerk/nextjs/server";
import {
  CONTACT_DISCOVERY_QUEUE_NAME,
  CONTACT_ENRICH_QUEUE_NAME,
  JOB_INGEST_QUEUE_NAME,
  RESUME_PARSE_QUEUE_NAME,
} from "@job-outbound/config";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

/**
 * Authenticated ops snapshot: queue names and infra flags (no secrets).
 * For dashboards / on-call; not a substitute for real APM.
 */
export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appUserId = await getAppUserIdFromSession();
  if (!appUserId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const redisUrl = process.env.REDIS_URL?.trim();
  return NextResponse.json({
    queues: {
      jobIngest: { name: JOB_INGEST_QUEUE_NAME, redisConfigured: !!redisUrl },
      resumeParse: { name: RESUME_PARSE_QUEUE_NAME, redisConfigured: !!redisUrl },
      contactDiscovery: {
        name: CONTACT_DISCOVERY_QUEUE_NAME,
        redisConfigured: !!redisUrl,
      },
      contactEnrich: {
        name: CONTACT_ENRICH_QUEUE_NAME,
        redisConfigured: !!redisUrl,
      },
    },
    redis: redisUrl ? "configured" : "not_configured",
    commit:
      process.env.VERCEL_GIT_COMMIT_SHA ??
      process.env.GITHUB_SHA ??
      process.env.GIT_COMMIT ??
      null,
  });
}
