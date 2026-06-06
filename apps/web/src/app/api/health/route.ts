import { NextResponse } from "next/server";

/** Liveness probe — no database; safe for orchestrators. */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "job-outbound-web",
    ts: new Date().toISOString(),
  });
}
