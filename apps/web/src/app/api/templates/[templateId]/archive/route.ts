import { auth } from "@clerk/nextjs/server";
import { archiveUserTemplate } from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ templateId: string }> };

export async function POST(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { templateId } = await context.params;
  const ok = await archiveUserTemplate(userId, templateId);
  if (!ok) {
    return NextResponse.json(
      { error: "Not found or cannot archive system template" },
      { status: 404 },
    );
  }

  return NextResponse.json({ success: true });
}
