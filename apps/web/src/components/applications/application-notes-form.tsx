"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

export function ApplicationNotesForm({
  applicationId,
  initialNotes,
}: {
  applicationId: string;
  initialNotes: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const notes = String(fd.get("notes") ?? "");

    setBusy(true);
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notes || null }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Notes saved");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <textarea
        name="notes"
        className={`${inputClass} min-h-[100px]`}
        defaultValue={initialNotes ?? ""}
        placeholder="Interview prep, follow-ups, recruiter name…"
      />
      <Button type="submit" size="sm" disabled={busy}>
        {busy ? "Saving…" : "Save notes"}
      </Button>
    </form>
  );
}
