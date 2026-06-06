import { auth } from "@clerk/nextjs/server";
import { cancelMessageForUser } from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ messageId: string }> };

export async function POST(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { messageId } = await context.params;
  const ok = await cancelMessageForUser(userId, messageId);
  if (!ok) {
    return NextResponse.json(
      { error: "Not found or not scheduled" },
      { status: 400 },
    );
  }

  return NextResponse.json({ success: true });
}
