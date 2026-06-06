import { auth } from "@clerk/nextjs/server";
import {
  processContactDiscoveryJob,
  startOrReuseContactDiscovery,
  userHasJobMatch,
} from "@job-outbound/core";
import { prisma } from "@job-outbound/db";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";
import { enqueueContactDiscoveryJob } from "@/lib/enqueue-contact-discovery";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ jobId: string }> };

export async function POST(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { jobId } = await context.params;

  const job = await prisma.job.findUnique({ where: { id: jobId }, select: { id: true } });
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const allowed = await userHasJobMatch(userId, jobId);
  if (!allowed) {
    return NextResponse.json(
      { error: "No match for this job; refresh matches from the jobs list first." },
      { status: 403 },
    );
  }

  const { sessionId, status } = await startOrReuseContactDiscovery(userId, jobId);

  if (status === "PROCESSING") {
    return NextResponse.json(
      {
        success: true,
        data: {
          jobId,
          sessionId,
          status: "PROCESSING",
        },
      },
      { status: 202 },
    );
  }

  const queued = await enqueueContactDiscoveryJob(sessionId);
  if (!queued) {
    await processContactDiscoveryJob(sessionId);
    const session = await prisma.contactDiscoverySession.findUnique({
      where: { id: sessionId },
    });
    return NextResponse.json({
      success: true,
      data: {
        jobId,
        sessionId,
        status: session?.status ?? "COMPLETED",
        errorMessage: session?.errorMessage,
      },
    });
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        jobId,
        sessionId,
        status: "PROCESSING",
      },
    },
    { status: 202 },
  );
}
