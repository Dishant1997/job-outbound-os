import { auth } from "@clerk/nextjs/server";
import { getMessageWithEventsForUser } from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ messageId: string }> };

export async function GET(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { messageId } = await context.params;
  const message = await getMessageWithEventsForUser(userId, messageId);
  if (!message) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ message });
}
