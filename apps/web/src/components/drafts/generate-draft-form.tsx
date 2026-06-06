"use client";

import type { MessageChannel } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";

const selectClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

type Opt = { id: string; label: string };

type TemplateOpt = { id: string; name: string; channel: MessageChannel };

type GenerateDraftFormProps = {
  jobOptions: Opt[];
  contactOptions: Opt[];
  resumeVersionOptions: Opt[];
  templates: TemplateOpt[];
};

export function GenerateDraftForm({
  jobOptions,
  contactOptions,
  resumeVersionOptions,
  templates,
}: GenerateDraftFormProps) {
  const router = useRouter();
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [busy, setBusy] = useState(false);

  const channel = useMemo(() => {
    const t = templates.find((x) => x.id === templateId);
    return t?.channel ?? "EMAIL";
  }, [templateId, templates]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const jobId = String(fd.get("jobId") ?? "");
    const contactId = String(fd.get("contactId") ?? "");
    const resumeVersionId = String(fd.get("resumeVersionId") ?? "");
    const generationMode = String(fd.get("generationMode") ?? "TEMPLATE_ONLY") as
      | "TEMPLATE_ONLY"
      | "AI_ASSISTED";

    if (!jobId || !contactId || !resumeVersionId || !templateId) {
      toast.error("Fill all fields");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/drafts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          contactId,
          templateId,
          resumeVersionId,
          channel,
          generationMode,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        draft?: { id: string };
      };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Draft generated");
      if (json.draft?.id) {
        router.push(`${ROUTES.drafts}/${json.draft.id}`);
      } else {
        router.push(ROUTES.drafts);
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
        <span>Template</span>
        <select
          name="templateId"
          className={selectClass}
          value={templateId}
          onChange={(e) => setTemplateId(e.target.value)}
          required
          aria-label="Template"
        >
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.channel})
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-muted-foreground">
        Channel for this request: <strong>{channel}</strong> (must match
        template)
      </p>

      <label className="block space-y-1 text-sm">
        <span>Job (matched)</span>
        <select name="jobId" className={selectClass} required>
          <option value="">Select…</option>
          {jobOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1 text-sm">
        <span>Contact</span>
        <select name="contactId" className={selectClass} required>
          <option value="">Select…</option>
          {contactOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1 text-sm">
        <span>Resume version</span>
        <select name="resumeVersionId" className={selectClass} required>
          <option value="">Select…</option>
          {resumeVersionOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1 text-sm">
        <span>Generation</span>
        <select name="generationMode" className={selectClass} defaultValue="TEMPLATE_ONLY">
          <option value="TEMPLATE_ONLY">Template only</option>
          <option value="AI_ASSISTED">Template + AI-style paragraph (stub)</option>
        </select>
      </label>

      <Button type="submit" disabled={busy}>
        {busy ? "Generating…" : "Generate"}
      </Button>
    </form>
  );
}
