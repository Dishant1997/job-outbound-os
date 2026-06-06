"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

type EnrichContactButtonProps = {
  contactId: string;
  status: string;
};

export function EnrichContactButton({
  contactId,
  status,
}: EnrichContactButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (status === "COMPLETED") {
    return (
      <span className="text-xs text-muted-foreground">Enrichment complete</span>
    );
  }

  async function enrich() {
    setBusy(true);
    try {
      const res = await fetch(`/api/contacts/${contactId}/enrich`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        error?: string;
        success?: boolean;
        data?: { status?: string };
      };
      if (!res.ok) {
        toast.error(json.error ?? "Enrichment failed");
        return;
      }
      toast.success(
        json.data?.status === "PROCESSING"
          ? "Enrichment running…"
          : "Enrichment finished.",
      );
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      disabled={busy || status === "PROCESSING"}
      onClick={() => void enrich()}
    >
      {status === "PROCESSING"
        ? "Enriching…"
        : busy
          ? "…"
          : "Run enrichment"}
    </Button>
  );
}
