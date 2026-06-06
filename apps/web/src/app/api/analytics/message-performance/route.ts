import { auth } from "@clerk/nextjs/server";
import {
  analyticsQueryToDateRange,
  getMessagePerformance,
} from "@job-outbound/core";
import { analyticsDateRangeQuerySchema } from "@job-outbound/validation";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const parsed = analyticsDateRangeQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const range = analyticsQueryToDateRange(parsed.data);
  const messagePerformance = await getMessagePerformance(userId, range);

  return NextResponse.json({ messagePerformance });
}
