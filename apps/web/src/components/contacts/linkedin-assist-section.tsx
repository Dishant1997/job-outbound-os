"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";

const statusOptions = [
  { value: "NONE", label: "Not started" },
  { value: "INVITE_SENT", label: "Invite sent" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REPLIED", label: "Replied" },
] as const;

type LiStatus = (typeof statusOptions)[number]["value"];

export function LinkedInAssistSection({
  contactId,
  linkedinUrl,
  workflowStatus,
}: {
  contactId: string;
  linkedinUrl: string | null;
  workflowStatus: LiStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<LiStatus>(workflowStatus);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    setStatus(workflowStatus);
  }, [workflowStatus]);

  async function patchStatus(next: LiStatus) {
    setBusy("status");
    try {
      const res = await fetch(`/api/contacts/${contactId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkedinWorkflowStatus: next }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      setStatus(next);
      toast.success("Status updated");
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function generate(kind: "connection" | "followup") {
    setBusy(kind);
    try {
      const res = await fetch(
        `/api/contacts/${contactId}/linkedin/generate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind }),
        },
      );
      const json = (await res.json()) as {
        error?: string;
        draft?: { id: string };
      };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Draft saved — open Drafts to edit and copy.");
      if (json.draft?.id) {
        router.push(`${ROUTES.drafts}/${json.draft.id}`);
      } else {
        router.push(ROUTES.drafts);
      }
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-sm font-medium">LinkedIn assist</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Generate connection or follow-up text as a draft (copy manually in
        LinkedIn). Track your manual workflow status here.
      </p>

      {!linkedinUrl?.trim() ? (
        <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">
          Add a LinkedIn profile URL to this contact to enable generation.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => generate("connection")}
          >
            {busy === "connection" ? "…" : "Connection note"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => generate("followup")}
          >
            {busy === "followup" ? "…" : "Follow-up"}
          </Button>
        </div>
      )}

      <div className="mt-6 space-y-2">
        <label className="text-xs font-medium text-muted-foreground">
          Workflow status
        </label>
        <div className="flex flex-wrap gap-2">
          {statusOptions.map((o) => (
            <Button
              key={o.value}
              type="button"
              size="sm"
              variant={status === o.value ? "default" : "outline"}
              disabled={busy !== null}
              onClick={() => patchStatus(o.value)}
            >
              {busy === "status" && status === o.value ? "…" : o.label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
