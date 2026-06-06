import { auth } from "@clerk/nextjs/server";
import { profilePatchSchema } from "@job-outbound/validation";
import {
  getUserWithProfileByClerkId,
  upsertProfileForClerkUserId,
} from "@job-outbound/core";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const row = await getUserWithProfileByClerkId(clerkId);
  if (!row) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
    },
    profile: row.profile,
  });
}

export async function PATCH(request: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = profilePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (Object.keys(parsed.data).length === 0) {
    const row = await getUserWithProfileByClerkId(clerkId);
    return NextResponse.json({ profile: row?.profile ?? null });
  }

  const updated = await upsertProfileForClerkUserId(clerkId, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ profile: updated });
}
