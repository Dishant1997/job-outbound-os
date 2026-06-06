"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

type DiscoverContactsButtonProps = {
  jobId: string;
  disabled?: boolean;
};

export function DiscoverContactsButton({
  jobId,
  disabled,
}: DiscoverContactsButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function discover() {
    setBusy(true);
    try {
      const res = await fetch(`/api/jobs/${jobId}/discover-contacts`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        error?: string;
        success?: boolean;
        data?: {
          status?: string;
          sessionId?: string;
          errorMessage?: string | null;
        };
      };
      if (!res.ok) {
        toast.error(json.error ?? "Discovery failed");
        return;
      }
      if (json.data?.errorMessage) {
        toast.error(json.data.errorMessage);
        return;
      }
      toast.success(
        json.data?.status === "PROCESSING"
          ? "Finding contacts… results appear shortly."
          : "Contacts updated for this job.",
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
      size="sm"
      disabled={disabled || busy}
      onClick={() => void discover()}
    >
      {busy ? "Finding…" : "Find contacts"}
    </Button>
  );
}
