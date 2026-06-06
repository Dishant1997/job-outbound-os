"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

export function ApplicationCreateForm({
  resumeVersionOptions,
}: {
  resumeVersionOptions: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const jobId = String(fd.get("jobId") ?? "").trim();
    const resumeVersionId = String(fd.get("resumeVersionId") ?? "").trim();
    const source = String(fd.get("source") ?? "MANUAL");
    const status = String(fd.get("status") ?? "APPLIED");
    const stage = String(fd.get("stage") ?? "SCREENING");
    const appliedAtRaw = String(fd.get("appliedAt") ?? "").trim();
    const notes = String(fd.get("notes") ?? "").trim();

    if (!jobId) {
      toast.error("Job id is required");
      return;
    }

    const body: Record<string, unknown> = {
      jobId,
      source,
      status,
      stage,
      notes: notes || null,
    };
    if (resumeVersionId) {
      body.resumeVersionId = resumeVersionId;
    }
    if (appliedAtRaw) {
      const d = new Date(appliedAtRaw);
      if (!Number.isNaN(d.getTime())) {
        body.appliedAt = d.toISOString();
      }
    }

    setBusy(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as {
        error?: string;
        application?: { id: string };
      };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Application saved");
      if (json.application?.id) {
        router.push(`${ROUTES.applications}/${json.application.id}`);
      } else {
        router.push(ROUTES.applications);
      }
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block space-y-1 text-sm">
        <span>Job id</span>
        <input name="jobId" className={inputClass} required placeholder="cuid" />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Resume version (recommended)</span>
        <select name="resumeVersionId" className={inputClass} defaultValue="">
          <option value="">None</option>
          {resumeVersionOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Source</span>
        <select name="source" className={inputClass}>
          <option value="LINKEDIN">LinkedIn</option>
          <option value="INDEED">Indeed</option>
          <option value="COMPANY_SITE">Company site</option>
          <option value="REFERRAL">Referral</option>
          <option value="OTHER">Other</option>
          <option value="MANUAL">Manual</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Status</span>
        <select name="status" className={inputClass}>
          <option value="SAVED">Saved</option>
          <option value="APPLIED">Applied</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="REJECTED">Rejected</option>
          <option value="OFFER">Offer</option>
          <option value="WITHDRAWN">Withdrawn</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Stage</span>
        <select name="stage" className={inputClass}>
          <option value="NONE">None</option>
          <option value="SCREENING">Screening</option>
          <option value="RECRUITER_CALL">Recruiter call</option>
          <option value="HIRING_MANAGER">Hiring manager</option>
          <option value="TECHNICAL">Technical</option>
          <option value="PANEL">Panel</option>
          <option value="FINAL">Final</option>
          <option value="OFFER">Offer</option>
          <option value="CLOSED">Closed</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Applied at (local)</span>
        <input name="appliedAt" type="datetime-local" className={inputClass} />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Notes</span>
        <textarea name="notes" className={`${inputClass} min-h-[80px]`} />
      </label>
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Create application"}
      </Button>
    </form>
  );
}
