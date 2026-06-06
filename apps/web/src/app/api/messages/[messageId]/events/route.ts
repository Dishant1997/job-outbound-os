import { auth } from "@clerk/nextjs/server";
import type { Prisma } from "@prisma/client";
import {
  appendMessageEventForUser,
  getMessageWithEventsForUser,
} from "@job-outbound/core";
import { appendMessageEventBodySchema } from "@job-outbound/validation";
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

  return NextResponse.json({ events: message.events });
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

  const { messageId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = appendMessageEventBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await appendMessageEventForUser(userId, messageId, {
    eventType: parsed.data.eventType,
    metadataJson: parsed.data.metadataJson as Prisma.InputJsonValue | undefined,
    providerEventId: parsed.data.providerEventId,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  if ("event" in result) {
    return NextResponse.json({ event: result.event }, { status: 201 });
  }

  return NextResponse.json({ duplicate: true }, { status: 200 });
}
