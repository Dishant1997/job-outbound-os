"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

export function CampaignCreateForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const description = String(fd.get("description") ?? "").trim();
    const channel = String(fd.get("channel") ?? "EMAIL");
    const sendMode = String(fd.get("sendMode") ?? "MANUAL");
    const dailyLimitRaw = String(fd.get("dailyLimit") ?? "").trim();

    if (!name) {
      toast.error("Name is required");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || null,
          channel,
          sendMode,
          dailyLimit: dailyLimitRaw ? Number(dailyLimitRaw) : null,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        campaign?: { id: string };
      };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Campaign created");
      if (json.campaign?.id) {
        router.push(`${ROUTES.campaigns}/${json.campaign.id}`);
      } else {
        router.push(ROUTES.campaigns);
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
        <span>Description</span>
        <textarea name="description" className={`${inputClass} min-h-[80px]`} />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Channel</span>
        <select name="channel" className={inputClass}>
          <option value="EMAIL">Email</option>
          <option value="LINKEDIN">LinkedIn</option>
          <option value="MANUAL">Manual</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Send mode</span>
        <select name="sendMode" className={inputClass}>
          <option value="MANUAL">Manual</option>
          <option value="SCHEDULED">Scheduled</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>Daily limit (optional)</span>
        <input
          name="dailyLimit"
          type="number"
          min={1}
          className={inputClass}
          placeholder="e.g. 20"
        />
      </label>
      <Button type="submit" disabled={busy}>
        {busy ? "Creating…" : "Create"}
      </Button>
    </form>
  );
}
