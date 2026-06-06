"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono text-xs";

type Props = {
  campaignId: string;
};

export function AddTargetsForm({ campaignId }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const jobId = String(fd.get("jobId") ?? "").trim();
    const contactId = String(fd.get("contactId") ?? "").trim();
    const resumeVersionId = String(fd.get("resumeVersionId") ?? "").trim();
    const templateId = String(fd.get("templateId") ?? "").trim();

    if (!jobId || !contactId) {
      toast.error("Job ID and contact ID are required");
      return;
    }

    const targets = [
      {
        jobId,
        contactId,
        ...(resumeVersionId ? { resumeVersionId } : {}),
        ...(templateId ? { templateId } : {}),
      },
    ];

    setBusy(true);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/targets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targets }),
      });
      const json = (await res.json()) as {
        error?: string;
        created?: number;
        skipped?: number;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success(
        `Added ${json.created ?? 0}, skipped ${json.skipped ?? 0}`,
      );
      e.currentTarget.reset();
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <label className="block space-y-1 text-xs sm:col-span-2">
        <span>Job ID</span>
        <input name="jobId" className={inputClass} required placeholder="cuid" />
      </label>
      <label className="block space-y-1 text-xs sm:col-span-2">
        <span>Contact ID</span>
        <input
          name="contactId"
          className={inputClass}
          required
          placeholder="cuid"
        />
      </label>
      <label className="block space-y-1 text-xs sm:col-span-2">
        <span>Resume version ID (optional)</span>
        <input name="resumeVersionId" className={inputClass} placeholder="cuid" />
      </label>
      <label className="block space-y-1 text-xs sm:col-span-2">
        <span>Template ID (optional)</span>
        <input name="templateId" className={inputClass} placeholder="cuid" />
      </label>
      <div className="sm:col-span-2">
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? "Adding…" : "Add target"}
        </Button>
      </div>
    </form>
  );
}
