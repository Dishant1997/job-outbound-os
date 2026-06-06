"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

import { Button } from "@job-outbound/ui";

import { cn } from "@/lib/utils";

const inputClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm";

export function ApplicationFilters() {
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

      setOrDelete("status", String(formData.get("status") ?? "").trim());
      setOrDelete("stage", String(formData.get("stage") ?? "").trim());
      setOrDelete("jobId", String(formData.get("jobId") ?? "").trim());
      next.set("page", "1");

      startTransition(() => {
        router.push(`/applications?${next.toString()}`);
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
      <label className="flex min-w-[140px] flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Status</span>
        <select
          name="status"
          className={cn(inputClass, "min-w-[130px]")}
          defaultValue={searchParams.get("status") ?? ""}
        >
          <option value="">Any</option>
          <option value="SAVED">Saved</option>
          <option value="APPLIED">Applied</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="REJECTED">Rejected</option>
          <option value="OFFER">Offer</option>
          <option value="WITHDRAWN">Withdrawn</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </label>
      <label className="flex min-w-[140px] flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Stage</span>
        <select
          name="stage"
          className={cn(inputClass, "min-w-[130px]")}
          defaultValue={searchParams.get("stage") ?? ""}
        >
          <option value="">Any</option>
          <option value="NONE">None</option>
          <option value="SCREENING">Screening</option>
          <option value="RECRUITER_CALL">Recruiter call</option>
          <option value="HIRING_MANAGER">Hiring manager</option>
          <option value="TECHNICAL">Technical</option>
          <option value="PANEL">Panel</option>
          <option value="FINAL">Final</option>
          <option value="OFFER">Offer</option>
          <option value="CLOSED">Closed</option>
        </select>
      </label>
      <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Job id (filter)</span>
        <input
          name="jobId"
          className={cn(inputClass)}
          placeholder="cuid…"
          defaultValue={searchParams.get("jobId") ?? ""}
        />
      </label>
      <Button type="submit" disabled={pending} size="sm" className="h-9">
        {pending ? "…" : "Apply"}
      </Button>
    </form>
  );
}
