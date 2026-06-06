"use client";

import type { GeneratedDraft } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";

import { DraftSendSection } from "./draft-send-section";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

type DraftEditorProps = {
  draft: GeneratedDraft;
};

export function DraftEditor({ draft }: DraftEditorProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<"save" | "del" | null>(null);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const subject = String(fd.get("subject") ?? "").trim();
    const body = String(fd.get("body") ?? "");
    setBusy("save");
    try {
      const res = await fetch(`/api/drafts/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject || null,
          body,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Saved");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setBusy("del");
    try {
      const res = await fetch(`/api/drafts/${draft.id}`, { method: "DELETE" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Deleted");
      router.push(ROUTES.drafts);
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <DraftSendSection draftId={draft.id} channel={draft.channel} />

      <form onSubmit={save} className="space-y-4">
        <label className="block space-y-1 text-sm">
          <span>Subject</span>
          <input
            name="subject"
            className={inputClass}
            maxLength={500}
            defaultValue={draft.subject ?? ""}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Body</span>
          <textarea
            name="body"
            className={`${inputClass} min-h-[320px] font-mono text-xs`}
            required
            maxLength={100_000}
            defaultValue={draft.body}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy !== null}>
            {busy === "save" ? "Saving…" : "Save"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="text-destructive hover:bg-destructive/10"
            disabled={busy !== null}
            onClick={() => void remove()}
          >
            {busy === "del" ? "…" : "Delete"}
          </Button>
        </div>
      </form>
    </div>
  );
}
