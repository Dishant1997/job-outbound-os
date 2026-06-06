"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@job-outbound/ui";

import { cn } from "@/lib/utils";

type VersionOption = {
  id: string;
  label: string;
};

type JobsToolbarProps = {
  resumeVersions: VersionOption[];
};

export function JobsToolbar({ resumeVersions }: JobsToolbarProps) {
  const router = useRouter();
  const [resumeVersionId, setResumeVersionId] = useState(
    resumeVersions[0]?.id ?? "",
  );
  const [busy, setBusy] = useState<
    "demo" | "feed" | "import" | "refresh" | null
  >(null);

  async function importJobs() {
    setBusy("import");
    try {
      const res = await fetch("/api/jobs/ingest-google-careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = (await res.json()) as {
        error?: string;
        upserted?: number;
        parsed?: number;
        usedBundledSample?: boolean;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }

      let scored: number | undefined;
      if (resumeVersionId) {
        const refreshRes = await fetch("/api/jobs/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeVersionId }),
        });
        const refreshJson = (await refreshRes.json()) as {
          error?: string;
          upserted?: number;
        };
        if (!refreshRes.ok) {
          toast.error(refreshJson.error ?? "Imported jobs but match refresh failed");
          router.refresh();
          return;
        }
        scored = refreshJson.upserted;
      }

      router.refresh();
      const base = `${json.parsed ?? 0} job postings imported${
        json.usedBundledSample ? " (sample feed)" : ""
      }`;
      if (scored !== undefined) {
        toast.success(`${base}. Matches updated (${scored} scored).`);
      } else {
        toast.success(`${base}. Pick a resume version and use Refresh matches to score.`);
      }
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  async function loadStaticFeed() {
    setBusy("feed");
    try {
      const res = await fetch("/api/jobs/ingest-feed", { method: "POST" });
      const json = (await res.json()) as {
        error?: string;
        upserted?: number;
        queued?: boolean;
        message?: string;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      if (json.queued) {
        toast.success(json.message ?? "Ingestion queued");
      } else {
        toast.success(`Static feed jobs ready (${json.upserted ?? 0} upserted)`);
      }
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  async function loadDemo() {
    setBusy("demo");
    try {
      const res = await fetch("/api/jobs/ingest-demo", { method: "POST" });
      const json = (await res.json()) as { error?: string; upserted?: number };
      if (!res.ok) {
        toast.error(json.error ?? "Failed");
        return;
      }
      toast.success(`Demo jobs ready (${json.upserted ?? 0} upserted)`);
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  async function refreshMatches() {
    if (!resumeVersionId) {
      toast.error("Upload a resume version first");
      return;
    }
    setBusy("refresh");
    try {
      const res = await fetch("/api/jobs/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeVersionId }),
      });
      const json = (await res.json()) as {
        error?: string;
        upserted?: number;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Refresh failed");
        return;
      }
      toast.success(`Matches updated (${json.upserted ?? 0} jobs scored)`);
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="space-y-1">
        <p className="text-sm font-medium">Matching</p>
        <p className="text-xs text-muted-foreground">
          Load demo jobs, static feed, or import postings; with a resume version
          selected, Import jobs also refreshes your match scores.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="outline"
          disabled={busy !== null}
          onClick={() => void loadDemo()}
        >
          {busy === "demo" ? "Loading…" : "Load demo jobs"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy !== null}
          onClick={() => void loadStaticFeed()}
        >
          {busy === "feed" ? "Ingesting…" : "Ingest static feed"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy !== null}
          onClick={() => void importJobs()}
        >
          {busy === "import" ? "Importing…" : "Import jobs"}
        </Button>
        <label className="flex flex-col gap-1 text-xs sm:min-w-[220px]">
          <span className="text-muted-foreground">Resume version</span>
          <select
            className={cn(
              "h-9 rounded-md border border-input bg-background px-2 text-sm",
            )}
            value={resumeVersionId}
            onChange={(e) => setResumeVersionId(e.target.value)}
            disabled={resumeVersions.length === 0}
          >
            {resumeVersions.length === 0 ? (
              <option value="">No versions yet</option>
            ) : (
              resumeVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))
            )}
          </select>
        </label>
        <Button
          type="button"
          disabled={busy !== null || !resumeVersionId}
          onClick={() => void refreshMatches()}
        >
          {busy === "refresh" ? "Scoring…" : "Refresh matches"}
        </Button>
      </div>
    </div>
  );
}
