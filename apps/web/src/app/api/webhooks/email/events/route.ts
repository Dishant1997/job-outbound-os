import type { Prisma } from "@prisma/client";
import { ingestEmailEventByProviderMessageId } from "@job-outbound/core";
import { emailWebhookEventBodySchema } from "@job-outbound/validation";
import { NextResponse } from "next/server";

import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const WEBHOOK_RATE = { limit: 60, windowMs: 60_000 };

/**
 * Provider-style webhook: maps `providerMessageId` → message and appends event.
 * Set `EMAIL_WEBHOOK_SECRET` and send `x-email-webhook-secret` for basic protection.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(
    `webhook:email:${ip}`,
    WEBHOOK_RATE.limit,
    WEBHOOK_RATE.windowMs,
  );
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const secret = process.env.EMAIL_WEBHOOK_SECRET?.trim();
  if (secret) {
    const header = request.headers.get("x-email-webhook-secret");
    if (header !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = emailWebhookEventBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await ingestEmailEventByProviderMessageId({
    providerMessageId: parsed.data.providerMessageId,
    eventType: parsed.data.eventType,
    providerEventId: parsed.data.providerEventId,
    metadataJson: parsed.data.metadataJson as Prisma.InputJsonValue | undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  if ("event" in result) {
    return NextResponse.json({ ok: true, eventId: result.event.id });
  }

  return NextResponse.json({ ok: true, duplicate: true });
}
