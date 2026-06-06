import { prisma } from "@job-outbound/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function redisHealth(): Promise<"up" | "down" | "skipped"> {
  const url = process.env.REDIS_URL?.trim();
  if (!url) {
    return "skipped";
  }
  let client: import("ioredis").default | null = null;
  try {
    const IORedis = (await import("ioredis")).default;
    client = new IORedis(url, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2_000,
    });
    await client.ping();
    return "up";
  } catch {
    return "down";
  } finally {
    if (client) {
      await client.quit().catch(() => {});
    }
  }
}

/** Readiness — database required; Redis optional (workers/queues). */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    return NextResponse.json(
      { ok: false, database: "down", redis: "skipped", ts: new Date().toISOString() },
      { status: 503 },
    );
  }

  const redis = await redisHealth();

  return NextResponse.json({
    ok: true,
    database: "up",
    redis,
    ts: new Date().toISOString(),
  });
}
