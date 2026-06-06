"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

type ResumePrimaryButtonProps = {
  resumeId: string;
  isPrimary: boolean;
};

export function ResumePrimaryButton({
  resumeId,
  isPrimary,
}: ResumePrimaryButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onClick() {
    if (isPrimary) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/resumes/${resumeId}/set-primary`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Could not update");
        return;
      }
      toast.success("Primary resume updated");
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant={isPrimary ? "secondary" : "outline"}
      size="sm"
      disabled={isPrimary || loading}
      onClick={onClick}
    >
      {isPrimary ? "Primary" : loading ? "…" : "Set as primary"}
    </Button>
  );
}
