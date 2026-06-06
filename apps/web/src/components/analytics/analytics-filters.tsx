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

export function AnalyticsFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = useCallback(
    (formData: FormData) => {
      const next = new URLSearchParams(searchParams.toString());
      const fromIso = localDatetimeToIso(
        String(formData.get("fromDate") ?? "").trim(),
      );
      const toIso = localDatetimeToIso(
        String(formData.get("toDate") ?? "").trim(),
      );
      if (fromIso) {
        next.set("fromDate", fromIso);
      } else {
        next.delete("fromDate");
      }
      if (toIso) {
        next.set("toDate", toIso);
      } else {
        next.delete("toDate");
      }
      startTransition(() => {
        router.push(`/analytics?${next.toString()}`);
      });
    },
    [router, searchParams],
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(new FormData(e.currentTarget));
      }}
      className="flex flex-col gap-3 rounded-lg border border-border/80 bg-muted/10 p-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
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
      <Button type="submit" disabled={pending} size="sm" className="h-9">
        {pending ? "…" : "Apply range"}
      </Button>
    </form>
  );
}
