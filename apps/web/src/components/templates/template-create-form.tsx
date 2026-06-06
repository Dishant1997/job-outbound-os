"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

export function TemplateCreateForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const category = String(fd.get("category") ?? "");
    const channel = String(fd.get("channel") ?? "");
    const subjectTemplate = String(fd.get("subjectTemplate") ?? "").trim();
    const bodyTemplate = String(fd.get("bodyTemplate") ?? "").trim();

    if (!name || !bodyTemplate) {
      toast.error("Name and body are required");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          channel,
          subjectTemplate: subjectTemplate || null,
          bodyTemplate,
        }),
      });
      const json = (await res.json()) as { error?: string; template?: { id: string } };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Template created");
      if (json.template?.id) {
        router.push(`${ROUTES.templates}/${json.template.id}`);
      } else {
        router.push(ROUTES.templates);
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
        <span>Name</span>
        <input name="name" className={inputClass} required maxLength={200} />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Category</span>
        <select name="category" className={inputClass} required>
          <option value="COLD_EMAIL">Cold email</option>
          <option value="FOLLOW_UP">Follow up</option>
          <option value="REFERRAL">Referral</option>
          <option value="NETWORKING">Networking</option>
          <option value="APPLICATION_FOLLOWUP">Application follow-up</option>
          <option value="LINKEDIN_CONNECT">LinkedIn connect</option>
          <option value="LINKEDIN_FOLLOWUP">LinkedIn follow-up</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Channel</span>
        <select name="channel" className={inputClass} required>
          <option value="EMAIL">Email</option>
          <option value="LINKEDIN">LinkedIn</option>
          <option value="MANUAL">Manual</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Subject (email)</span>
        <input name="subjectTemplate" className={inputClass} maxLength={500} />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Body</span>
        <textarea
          name="bodyTemplate"
          className={`${inputClass} min-h-[200px] font-mono text-xs`}
          required
          maxLength={50_000}
          placeholder="Hi {{firstName}}, ..."
        />
      </label>
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Create"}
      </Button>
    </form>
  );
}
