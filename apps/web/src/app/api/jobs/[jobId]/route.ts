import { auth } from "@clerk/nextjs/server";
import { getJobWithMatchForUser } from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ jobId: string }> };

export async function GET(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { jobId } = await context.params;
  const { job, match } = await getJobWithMatchForUser(userId, jobId);

  if (!job) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    job,
    match,
    application: null,
  });
}
