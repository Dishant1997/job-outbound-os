"use client";

import type { CampaignStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

type Props = {
  campaignId: string;
  status: CampaignStatus;
};

export function CampaignLifecycleButtons({ campaignId, status }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function post(path: string, label: string) {
    setBusy(label);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/${path}`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Updated");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "DRAFT" || status === "PAUSED" ? (
        <Button
          type="button"
          size="sm"
          disabled={busy !== null}
          onClick={() => void post("start", "start")}
        >
          {busy === "start" ? "…" : "Start"}
        </Button>
      ) : null}
      {status === "ACTIVE" ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busy !== null}
          onClick={() => void post("pause", "pause")}
        >
          {busy === "pause" ? "…" : "Pause"}
        </Button>
      ) : null}
      {status !== "COMPLETED" && status !== "ARCHIVED" ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy !== null}
          onClick={() => void post("complete", "complete")}
        >
          {busy === "complete" ? "…" : "Complete"}
        </Button>
      ) : null}
    </div>
  );
}
