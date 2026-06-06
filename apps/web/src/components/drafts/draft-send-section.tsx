"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

type CampaignRow = { id: string; name: string; status: string };

type Props = {
  draftId: string;
  channel: string;
};

export function DraftSendSection({ draftId, channel }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [campaignId, setCampaignId] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/campaigns?status=ACTIVE");
        const json = (await res.json()) as {
          campaigns?: CampaignRow[];
        };
        if (!cancelled && res.ok && json.campaigns) {
          setCampaigns(json.campaigns);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function send() {
    setBusy(true);
    try {
      const body: { draftId: string; campaignId?: string } = { draftId };
      if (campaignId) {
        body.campaignId = campaignId;
      }
      const res = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as {
        error?: string;
        duplicate?: boolean;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Send failed");
        return;
      }
      toast.success(
        json.duplicate ? "Already sent (idempotent)" : "Message recorded",
      );
      router.push("/messages");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(false);
    }
  }

  if (channel !== "EMAIL") {
    return (
      <p className="text-xs text-muted-foreground">
        Stub send is wired for email drafts; other channels later.
      </p>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/10 p-4">
      <h3 className="text-sm font-medium">Send (stub transport)</h3>
      <p className="text-xs text-muted-foreground">
        Records a Message with provider INTERNAL_STUB. Link an ACTIVE campaign
        to update matching targets.
      </p>
      <label className="block space-y-1 text-xs">
        <span>Campaign (optional)</span>
        <select
          className="w-full max-w-md rounded-md border border-input bg-background px-2 py-1.5 text-sm"
          value={campaignId}
          onChange={(e) => setCampaignId(e.target.value)}
        >
          <option value="">None</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <Button type="button" size="sm" disabled={busy} onClick={() => void send()}>
        {busy ? "Sending…" : "Send now"}
      </Button>
    </div>
  );
}
