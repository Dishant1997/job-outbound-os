"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

type ResumeVersionUploadProps = {
  resumeId: string;
};

export function ResumeVersionUpload({ resumeId }: ResumeVersionUploadProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/resumes/${resumeId}/versions`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Upload failed");
        return;
      }
      toast.success("File uploaded — parsing queued");
      router.refresh();
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        accept=".pdf,.txt,.doc,.docx,application/pdf,text/plain"
        onChange={onFileChange}
      />
      <Button
        type="button"
        variant="outline"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? "Uploading…" : "Upload new version"}
      </Button>
      <span className="text-xs text-muted-foreground">
        PDF or plain text (max 10MB). Word files are stored; text extraction comes later.
      </span>
    </div>
  );
}
