import { auth } from "@clerk/nextjs/server";
import { patchCampaignTargetForUser } from "@job-outbound/core";
import { patchCampaignTargetBodySchema } from "@job-outbound/validation";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

type RouteParams = {
  params: Promise<{ campaignId: string; targetId: string }>;
};

export async function PATCH(request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { campaignId, targetId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchCampaignTargetBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await patchCampaignTargetForUser(
    userId,
    campaignId,
    targetId,
    parsed.data,
  );
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ target: updated });
}
