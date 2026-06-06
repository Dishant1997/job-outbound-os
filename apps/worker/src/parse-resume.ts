import fs from "node:fs/promises";
import path from "node:path";

import type { Prisma } from "@prisma/client";
import { parseResumeTextToStructured } from "@job-outbound/core";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

import { prisma } from "@job-outbound/db";

function getUploadRoot(): string {
  if (process.env.RESUME_UPLOAD_DIR?.trim()) {
    return path.resolve(process.env.RESUME_UPLOAD_DIR);
  }
  return path.resolve(process.cwd(), "../web/uploads/resumes");
}

async function readBufferForVersion(storageKey: string | null): Promise<Buffer | null> {
  if (!storageKey) {
    return null;
  }
  const abs = path.join(getUploadRoot(), storageKey);
  try {
    return await fs.readFile(abs);
  } catch {
    return null;
  }
}

async function extractPlainText(
  buffer: Buffer,
  fileType: string,
): Promise<{ text: string; error?: string }> {
  if (fileType === "text/plain") {
    return { text: buffer.toString("utf8") };
  }
  if (fileType === "application/pdf") {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return { text: result.text ?? "" };
    } catch (e) {
      return {
        text: "",
        error: e instanceof Error ? e.message : "Failed to parse PDF",
      };
    } finally {
      await parser.destroy();
    }
  }
  if (fileType === "application/msword") {
    return {
      text: "",
      error: "Legacy .doc format is stored but not extracted; upload PDF or .docx.",
    };
  }
  if (fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    try {
      const result = await mammoth.extractRawText({ buffer });
      return { text: result.value ?? "" };
    } catch (e) {
      return {
        text: "",
        error: e instanceof Error ? e.message : "Failed to extract DOCX text",
      };
    }
  }
  return { text: "", error: `Unsupported type for parsing: ${fileType}` };
}

export async function processResumeParseJob(data: {
  resumeVersionId: string;
}): Promise<void> {
  const { resumeVersionId } = data;

  const version = await prisma.resumeVersion.findUnique({
    where: { id: resumeVersionId },
  });
  if (!version) {
    return;
  }

  await prisma.resumeVersion.update({
    where: { id: resumeVersionId },
    data: { parsingStatus: "PROCESSING" },
  });

  const buffer = await readBufferForVersion(version.storageKey);
  if (!buffer) {
    await prisma.resumeVersion.update({
      where: { id: resumeVersionId },
      data: {
        parsingStatus: "FAILED",
        summary: "No local file found for this version (external-only uploads need a fetch step).",
      },
    });
    return;
  }

  const { text, error } = await extractPlainText(buffer, version.fileType);
  const trimmed = text.trim();

  if (error && !trimmed) {
    await prisma.resumeVersion.update({
      where: { id: resumeVersionId },
      data: {
        parsingStatus: "FAILED",
        rawText: null,
        summary: error,
      },
    });
    return;
  }

  const summary =
    trimmed.length > 280 ? `${trimmed.slice(0, 277)}…` : trimmed;

  await prisma.resumeVersion.update({
    where: { id: resumeVersionId },
    data: {
      rawText: trimmed.length > 0 ? trimmed : null,
      parsedJson: parseResumeTextToStructured(trimmed) as unknown as Prisma.InputJsonValue,
      summary: error ? `${summary}\n\nNote: ${error}` : summary || null,
      parsingStatus: "COMPLETED",
    },
  });
}
