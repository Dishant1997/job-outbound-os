"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

import { Button } from "@job-outbound/ui";

import { cn } from "@/lib/utils";

const inputClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm";

function isoToDatetimeLocal(iso: string | null): string {
  if (!iso) {
    return "";
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return "";
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localDatetimeToIso(v: string): string {
  if (!v.trim()) {
    return "";
  }
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) {
    return "";
  }
  return d.toISOString();
}

export function MessageFilters({
  campaigns,
  basePath,
}: {
  campaigns: { id: string; name: string }[];
  basePath: "/inbox" | "/messages";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = useCallback(
    (formData: FormData) => {
      const next = new URLSearchParams(searchParams.toString());

      const setOrDelete = (key: string, value: string) => {
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
      };

      setOrDelete("campaignId", String(formData.get("campaignId") ?? "").trim());
      setOrDelete("status", String(formData.get("status") ?? "").trim());
      setOrDelete("channel", String(formData.get("channel") ?? "").trim());
      setOrDelete("direction", String(formData.get("direction") ?? "").trim());

      const fromLocal = String(formData.get("fromDate") ?? "").trim();
      const toLocal = String(formData.get("toDate") ?? "").trim();
      const fromIso = localDatetimeToIso(fromLocal);
      const toIso = localDatetimeToIso(toLocal);
      setOrDelete("fromDate", fromIso);
      setOrDelete("toDate", toIso);

      const needsFollowUp = formData.get("needsFollowUp") === "on";
      if (needsFollowUp) {
        next.set("needsFollowUp", "true");
      } else {
        next.delete("needsFollowUp");
      }

      next.set("page", "1");

      startTransition(() => {
        router.push(`${basePath}?${next.toString()}`);
      });
    },
    [router, searchParams, basePath],
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(new FormData(e.currentTarget));
      }}
      className="flex flex-col gap-3 rounded-lg border border-border/80 bg-muted/10 p-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <label className="flex min-w-[160px] flex-1 flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Campaign</span>
        <select
          name="campaignId"
          className={cn(inputClass)}
          defaultValue={searchParams.get("campaignId") ?? ""}
        >
          <option value="">Any</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Status</span>
        <select
          name="status"
          className={cn(inputClass, "min-w-[120px]")}
          defaultValue={searchParams.get("status") ?? ""}
        >
          <option value="">Any</option>
          <option value="SENT">Sent</option>
          <option value="OPENED">Opened</option>
          <option value="REPLIED">Replied</option>
          <option value="BOUNCED">Bounced</option>
          <option value="FAILED">Failed</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Channel</span>
        <select
          name="channel"
          className={cn(inputClass, "min-w-[100px]")}
          defaultValue={searchParams.get("channel") ?? ""}
        >
          <option value="">Any</option>
          <option value="EMAIL">Email</option>
          <option value="LINKEDIN">LinkedIn</option>
          <option value="MANUAL">Manual</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Direction</span>
        <select
          name="direction"
          className={cn(inputClass, "min-w-[110px]")}
          defaultValue={searchParams.get("direction") ?? ""}
        >
          <option value="">Any</option>
          <option value="OUTBOUND">Outbound</option>
          <option value="INBOUND">Inbound</option>
        </select>
      </label>
      <label className="flex min-w-[180px] flex-col gap-1 text-xs">
        <span className="text-muted-foreground">From</span>
        <input
          name="fromDate"
          type="datetime-local"
          className={cn(inputClass)}
          defaultValue={isoToDatetimeLocal(searchParams.get("fromDate"))}
        />
      </label>
      <label className="flex min-w-[180px] flex-col gap-1 text-xs">
        <span className="text-muted-foreground">To</span>
        <input
          name="toDate"
          type="datetime-local"
          className={cn(inputClass)}
          defaultValue={isoToDatetimeLocal(searchParams.get("toDate"))}
        />
      </label>
      <label className="flex items-center gap-2 text-xs">
        <input
          name="needsFollowUp"
          type="checkbox"
          defaultChecked={searchParams.get("needsFollowUp") === "true"}
          className="h-4 w-4 rounded border border-input"
        />
        <span className="text-muted-foreground">Needs follow-up</span>
      </label>
      <Button type="submit" disabled={pending} size="sm" className="h-9">
        {pending ? "…" : "Apply"}
      </Button>
    </form>
  );
}
