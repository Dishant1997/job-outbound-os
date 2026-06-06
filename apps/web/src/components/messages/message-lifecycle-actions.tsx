"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@job-outbound/ui";

type Props = { messageId: string };

export function MessageLifecycleActions({ messageId }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function postEvent(eventType: string) {
    setError(null);
    setPending(eventType);
    try {
      const res = await fetch(`/api/messages/${messageId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType,
          metadataJson: { source: "manual_ui" },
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
      <p className="text-xs text-muted-foreground">
        Simulate provider events (stub transport). Use when testing lifecycle
        and follow-up filters.
      </p>
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending !== null}
          onClick={() => postEvent("opened")}
        >
          {pending === "opened" ? "…" : "Mark opened"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending !== null}
          onClick={() => postEvent("reply_received")}
        >
          {pending === "reply_received" ? "…" : "Mark replied"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending !== null}
          onClick={() => postEvent("bounced")}
        >
          {pending === "bounced" ? "…" : "Mark bounced"}
        </Button>
      </div>
    </div>
  );
}
