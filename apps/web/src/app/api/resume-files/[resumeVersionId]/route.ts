import fs from "node:fs/promises";
import path from "node:path";

import { auth } from "@clerk/nextjs/server";
import { getResumeVersionForUser } from "@job-outbound/core";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";
import { getResumeUploadRoot } from "@/lib/resume-upload-path";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ resumeVersionId: string }> };

export async function GET(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { resumeVersionId } = await context.params;
  const v = await getResumeVersionForUser(resumeVersionId, userId);
  if (!v?.storageKey) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const abs = path.join(getResumeUploadRoot(), v.storageKey);
  let buf: Buffer;
  try {
    buf = await fs.readFile(abs);
  } catch {
    return NextResponse.json({ error: "File missing" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": v.fileType || "application/octet-stream",
      "Content-Disposition": `inline; filename="${encodeURIComponent(v.fileName)}"`,
    },
  });
}
