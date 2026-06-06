import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

import { auth } from "@clerk/nextjs/server";
import {
  createResumeVersionForUser,
  getResumeForUser,
  listVersionsForResume,
} from "@job-outbound/core";
import {
  createResumeVersionJsonSchema,
  isAllowedResumeMime,
} from "@job-outbound/validation";
import { NextResponse } from "next/server";

import { getAppUserIdFromSession } from "@/lib/api-user";
import { enqueueResumeParseJob } from "@/lib/enqueue-resume-parse";
import {
  getResumeUploadRoot,
  sanitizeUploadedFileName,
} from "@/lib/resume-upload-path";
import { MAX_RESUME_UPLOAD_BYTES } from "@/lib/resume-file-limits";

export const dynamic = "force-dynamic";

const MAX_BYTES = MAX_RESUME_UPLOAD_BYTES;

type RouteParams = { params: Promise<{ resumeId: string }> };

export async function GET(_request: Request, context: RouteParams) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getAppUserIdFromSession();
  if (!userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { resumeId } = await context.params;
  const resume = await getResumeForUser(resumeId, userId);
  if (!resume) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const versions = await listVersionsForResume(resumeId, userId);
  return NextResponse.json({ versions });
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

  const { resumeId } = await context.params;

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Expected multipart field \"file\"" },
        { status: 400 },
      );
    }

    const mime = file.type || "application/octet-stream";
    if (!isAllowedResumeMime(mime)) {
      return NextResponse.json(
        { error: "Unsupported file type", fileType: mime },
        { status: 400 },
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    if (buf.length > MAX_BYTES) {
      return NextResponse.json(
        { error: "File too large (max 10MB)" },
        { status: 400 },
      );
    }

    const safeName = sanitizeUploadedFileName(file.name);
    const versionId = randomUUID();
    const storageKey = path.join(userId, versionId, safeName);
    const root = getResumeUploadRoot();
    const abs = path.join(root, storageKey);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, buf);

    const fileUrl = `/api/resume-files/${versionId}`;

    const version = await createResumeVersionForUser(resumeId, userId, {
      id: versionId,
      fileName: safeName,
      fileUrl,
      fileType: mime,
      fileSize: buf.length,
      storageKey,
    });

    if (!version) {
      await fs.rm(abs, { force: true });
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await enqueueResumeParseJob(version.id);
    return NextResponse.json({ resumeVersion: version }, { status: 201 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createResumeVersionJsonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const version = await createResumeVersionForUser(resumeId, userId, {
    fileName: parsed.data.fileName,
    fileUrl: parsed.data.fileUrl,
    fileType: parsed.data.fileType,
    fileSize: parsed.data.fileSize ?? null,
    storageKey: null,
  });

  if (!version) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await enqueueResumeParseJob(version.id);
  return NextResponse.json({ resumeVersion: version }, { status: 201 });
}
