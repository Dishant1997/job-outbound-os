"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

import { cn } from "@/lib/utils";

const inputClass =
  "flex min-h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export function CreateResumeForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fileLabel, setFileLabel] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setFileLabel(f ? f.name : null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    try {
      const createRes = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
        }),
      });
      const createJson = (await createRes.json()) as {
        error?: string;
        resume?: { id: string };
      };
      if (!createRes.ok) {
        toast.error(createJson.error ?? "Could not create resume");
        return;
      }

      const resumeId = createJson.resume?.id;
      if (!resumeId) {
        toast.error("Unexpected response");
        return;
      }

      const file = fileInputRef.current?.files?.[0];
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        const uploadRes = await fetch(`/api/resumes/${resumeId}/versions`, {
          method: "POST",
          body: fd,
        });
        const uploadJson = (await uploadRes.json()) as { error?: string };
        if (!uploadRes.ok) {
          toast.error(
            uploadJson.error ??
              "Resume was created but the file upload failed. Open it from the list to try again.",
            { duration: 6000 },
          );
          setTitle("");
          setDescription("");
          setFileLabel(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
          router.refresh();
          return;
        }
        toast.success("Resume created and file uploaded", {
          description: "Parsing will run in the background when Redis is available.",
        });
      } else {
        toast.success("Resume created", {
          description: "Add a file anytime from the resume detail page.",
        });
      }

      setTitle("");
      setDescription("");
      setFileLabel(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-xl border border-border bg-card p-6 shadow-sm"
    >
      <h2 className="text-base font-semibold">Add a resume</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Name it, optionally describe it, and attach your file here in one step.
      </p>
      <div className="mt-4 space-y-3">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Title</span>
          <input
            className={cn(inputClass)}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Backend — staff+"
            required
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Description (optional)</span>
          <textarea
            className={cn(inputClass, "min-h-[72px] resize-y")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What this resume is optimized for"
          />
        </label>
        <div className="space-y-1.5">
          <span className="text-sm font-medium">Resume file</span>
          <p className="text-xs text-muted-foreground">
            PDF or plain text (max 10MB). Optional—you can upload later from the
            resume page.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            className="sr-only"
            accept=".pdf,.txt,.doc,.docx,application/pdf,text/plain"
            onChange={onFileChange}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              Choose file
            </Button>
            <span className="min-w-0 truncate text-sm text-muted-foreground">
              {fileLabel ?? "No file chosen"}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-5">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Create resume"}
        </Button>
      </div>
    </form>
  );
}
