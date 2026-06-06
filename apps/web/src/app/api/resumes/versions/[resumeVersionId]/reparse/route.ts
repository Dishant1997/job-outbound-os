import { auth } from "@clerk/nextjs/server";
import {
  getResumeVersionForUser,
  markResumeVersionParsingPending,
} from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";
import { enqueueResumeParseJob } from "@/lib/enqueue-resume-parse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ resumeVersionId: string }> };

export async function POST(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { resumeVersionId } = await context.params;
  const existing = await getResumeVersionForUser(resumeVersionId, userId);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await markResumeVersionParsingPending(
    resumeVersionId,
    userId,
  );
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await enqueueResumeParseJob(resumeVersionId);
  return NextResponse.json({ resumeVersion: updated });
}
