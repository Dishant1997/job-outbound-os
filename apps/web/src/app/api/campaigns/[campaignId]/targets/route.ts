import { auth } from "@clerk/nextjs/server";
import {
  addTargetsToCampaign,
  getCampaignForUser,
  listTargetsForCampaign,
} from "@job-outbound/core";
import { addCampaignTargetsBodySchema } from "@job-outbound/validation";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ campaignId: string }> };

export async function GET(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { campaignId } = await context.params;
  const campaign = await getCampaignForUser(userId, campaignId);
  if (!campaign) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const targets = await listTargetsForCampaign(userId, campaignId);
  return NextResponse.json({ targets });
}

export async function POST(request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { campaignId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = addCampaignTargetsBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await addTargetsToCampaign(userId, campaignId, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    created: result.created,
    skipped: result.skipped,
  });
}
