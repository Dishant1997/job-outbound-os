"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@job-outbound/ui";

export function ApplicationTimelineActions({
  applicationId,
  currentStatus,
}: {
  applicationId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function postEvent(
    eventType: string,
    toStatus?: string,
  ) {
    setError(null);
    setPending(eventType);
    try {
      const res = await fetch(`/api/applications/${applicationId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType,
          fromStatus: currentStatus,
          toStatus: toStatus ?? null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Request failed");
        return;
      }
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-2">
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending !== null}
          onClick={() => postEvent("interview_scheduled", "IN_PROGRESS")}
        >
          {pending === "interview_scheduled" ? "…" : "Interview scheduled"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending !== null}
          onClick={() => postEvent("rejected", "REJECTED")}
        >
          {pending === "rejected" ? "…" : "Mark rejected"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending !== null}
          onClick={() => postEvent("offer_received", "OFFER")}
        >
          {pending === "offer_received" ? "…" : "Offer received"}
        </Button>
      </div>
    </div>
  );
}
