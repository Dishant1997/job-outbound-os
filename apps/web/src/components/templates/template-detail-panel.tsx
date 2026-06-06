"use client";

import type { Template } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

type TemplateDetailPanelProps = {
  template: Template;
};

export function TemplateDetailPanel({ template }: TemplateDetailPanelProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<"dup" | "arch" | "save" | null>(null);
  const isUser = !template.isSystemTemplate;

  async function duplicate() {
    setBusy("dup");
    try {
      const res = await fetch(`/api/templates/${template.id}/duplicate`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        error?: string;
        template?: { id: string };
      };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Duplicated");
      if (json.template?.id) {
        router.push(`${ROUTES.templates}/${json.template.id}`);
      }
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  async function archive() {
    setBusy("arch");
    try {
      const res = await fetch(`/api/templates/${template.id}/archive`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Archived");
      router.push(ROUTES.templates);
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isUser) return;
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const subjectTemplate = String(fd.get("subjectTemplate") ?? "").trim();
    const bodyTemplate = String(fd.get("bodyTemplate") ?? "").trim();
    setBusy("save");
    try {
      const res = await fetch(`/api/templates/${template.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          subjectTemplate: subjectTemplate || null,
          bodyTemplate,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success("Saved");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy !== null}
          onClick={() => void duplicate()}
        >
          {busy === "dup" ? "…" : "Duplicate to my templates"}
        </Button>
        {isUser ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy !== null}
            onClick={() => void archive()}
          >
            {busy === "arch" ? "…" : "Archive"}
          </Button>
        ) : null}
      </div>

      {isUser ? (
        <form onSubmit={save} className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span>Name</span>
            <input
              name="name"
              className={inputClass}
              required
              maxLength={200}
              defaultValue={template.name}
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>Subject</span>
            <input
              name="subjectTemplate"
              className={inputClass}
              maxLength={500}
              defaultValue={template.subjectTemplate ?? ""}
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>Body</span>
            <textarea
              name="bodyTemplate"
              className={`${inputClass} min-h-[240px] font-mono text-xs`}
              required
              maxLength={50_000}
              defaultValue={template.bodyTemplate}
            />
          </label>
          <Button type="submit" disabled={busy !== null}>
            {busy === "save" ? "Saving…" : "Save"}
          </Button>
        </form>
      ) : (
        <div className="space-y-2 rounded-lg border border-border bg-muted/10 p-4 text-sm">
          <p className="font-medium">System template (read-only)</p>
          {template.subjectTemplate ? (
            <p>
              <span className="text-muted-foreground">Subject: </span>
              {template.subjectTemplate}
            </p>
          ) : null}
          <pre className="mt-2 max-h-[320px] overflow-auto whitespace-pre-wrap rounded-md bg-muted/40 p-3 font-mono text-xs">
            {template.bodyTemplate}
          </pre>
        </div>
      )}
    </div>
  );
}
