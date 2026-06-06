import { readFileSync } from "node:fs";
import path from "node:path";

import { auth } from "@clerk/nextjs/server";
import { ingestGoogleCareersJobsFromMarkdown } from "@job-outbound/core";
import { ingestGoogleCareersBodySchema } from "@job-outbound/validation";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";

export const dynamic = "force-dynamic";

function loadBundledSampleMarkdown(): string {
  const samplePath = path.join(
    process.cwd(),
    "..",
    "..",
    "packages",
    "core",
    "src",
    "jobs",
    "fixtures",
    "google-careers-results-sample.md",
  );
  return readFileSync(samplePath, "utf8");
}

/**
 * Ingests jobs from a Google Careers **search results** Markdown/text export.
 * The live careers site is SPA-heavy; paste/save the results view as text, or POST `markdown`.
 * Without a body, imports the bundled sample fixture for local development.
 */
export async function POST(request: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  let body: unknown = {};
  try {
    if (request.headers.get("content-type")?.includes("application/json")) {
      body = await request.json();
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ingestGoogleCareersBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let markdown = parsed.data.markdown?.trim();
  if (!markdown) {
    try {
      markdown = loadBundledSampleMarkdown();
    } catch {
      return NextResponse.json(
        {
          error:
            "No markdown provided and bundled sample not found. POST { markdown: \"...\" } from your Google Careers export.",
        },
        { status: 400 },
      );
    }
  }

  const { upserted, parsed: jobCount } = await ingestGoogleCareersJobsFromMarkdown(
    markdown,
    parsed.data.sourceUrl,
  );

  return NextResponse.json({
    ok: true,
    upserted,
    parsed: jobCount,
    usedBundledSample: !parsed.data.markdown?.trim(),
  });
}
