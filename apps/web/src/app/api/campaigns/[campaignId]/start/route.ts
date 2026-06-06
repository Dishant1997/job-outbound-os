import { auth } from "@clerk/nextjs/server";
import { startCampaignForUser } from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ campaignId: string }> };

export async function POST(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { campaignId } = await context.params;
  const campaign = await startCampaignForUser(userId, campaignId);
  if (!campaign) {
    return NextResponse.json(
      { error: "Not found or cannot start from this state" },
      { status: 400 },
    );
  }

  return NextResponse.json({ campaign });
}
