import { auth } from "@clerk/nextjs/server";
import {
  getContactWithContextsForUser,
  processContactEnrichmentJob,
} from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";
import { enqueueContactEnrichJob } from "@/lib/enqueue-contact-enrich";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ contactId: string }> };

export async function POST(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { contactId } = await context.params;
  const existing = await getContactWithContextsForUser(userId, contactId);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (existing.enrichmentStatus === "PROCESSING") {
    return NextResponse.json(
      {
        success: true,
        data: {
          contactId,
          status: "PROCESSING",
        },
      },
      { status: 202 },
    );
  }

  if (existing.enrichmentStatus === "COMPLETED") {
    return NextResponse.json({
      success: true,
      data: {
        contactId,
        status: "COMPLETED",
        contact: existing,
      },
    });
  }

  const queued = await enqueueContactEnrichJob(contactId);
  if (!queued) {
    await processContactEnrichmentJob(contactId);
    const contact = await getContactWithContextsForUser(userId, contactId);
    return NextResponse.json({
      success: true,
      data: {
        contactId,
        status: contact?.enrichmentStatus ?? "COMPLETED",
        contact,
      },
    });
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        contactId,
        status: "PROCESSING",
      },
    },
    { status: 202 },
  );
}