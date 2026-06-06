import { auth } from "@clerk/nextjs/server";
import {
  contactListQueryToFilters,
  listContactsForUser,
} from "@job-outbound/core";
import { contactListQuerySchema } from "@job-outbound/validation";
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
  const parsed = contactListQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const filters = contactListQueryToFilters(parsed.data);
  const { items, total } = await listContactsForUser(userId, filters);

  return NextResponse.json({
    contacts: items,
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
    total,
  });
}
