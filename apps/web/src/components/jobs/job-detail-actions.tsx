"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

type JobDetailActionsProps = {
  jobId: string;
};

export function JobDetailActions({ jobId }: JobDetailActionsProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function post(path: string, label: string) {
    setSaving(true);
    try {
      const res = await fetch(path, { method: "POST" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success(label);
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={saving}
        onClick={() =>
          void post(`/api/jobs/${jobId}/save`, "Saved to your list")
        }
      >
        Save
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={saving}
        onClick={() =>
          void post(`/api/jobs/${jobId}/archive`, "Archived")
        }
      >
        Archive
      </Button>
    </div>
  );
}
