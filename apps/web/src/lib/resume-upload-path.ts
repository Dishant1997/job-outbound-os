import path from "node:path";

export function getResumeUploadRoot(): string {
  const fromEnv = process.env.RESUME_UPLOAD_DIR?.trim();
  if (fromEnv) {
    return path.resolve(fromEnv);
  }
  return path.join(process.cwd(), "uploads", "resumes");
}

export function sanitizeUploadedFileName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]+/g, "_");
  return base.slice(0, 200) || "resume.bin";
}
