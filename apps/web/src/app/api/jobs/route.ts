import { auth } from "@clerk/nextjs/server";
import {
  jobListQueryToFilters,
  listJobMatchesForUser,
} from "@job-outbound/core";
import { jobListQuerySchema } from "@job-outbound/validation";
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
  const parsed = jobListQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const filters = jobListQueryToFilters(parsed.data);
  const { items, total } = await listJobMatchesForUser(userId, filters);

  return NextResponse.json({
    jobMatches: items,
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
    total,
  });
}
