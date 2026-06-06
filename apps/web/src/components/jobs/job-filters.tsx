"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

import { Button } from "@job-outbound/ui";

import { cn } from "@/lib/utils";

const inputClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm";

export function JobFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = useCallback(
    (formData: FormData) => {
      const next = new URLSearchParams(searchParams.toString());
      const search = String(formData.get("search") ?? "").trim();
      const status = String(formData.get("status") ?? "").trim();
      const remoteType = String(formData.get("remoteType") ?? "").trim();
      const sortBy = String(formData.get("sortBy") ?? "finalScore");
      const sortOrder = String(formData.get("sortOrder") ?? "desc");

      if (search) next.set("search", search);
      else next.delete("search");
      if (status) next.set("status", status);
      else next.delete("status");
      if (remoteType) next.set("remoteType", remoteType);
      else next.delete("remoteType");
      next.set("sortBy", sortBy);
      next.set("sortOrder", sortOrder);
      next.set("page", "1");

      startTransition(() => {
        router.push(`/jobs?${next.toString()}`);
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
      <label className="flex min-w-[140px] flex-1 flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Search</span>
        <input
          name="search"
          className={cn(inputClass)}
          placeholder="Title or company"
          defaultValue={searchParams.get("search") ?? ""}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Match status</span>
        <select
          name="status"
          className={cn(inputClass, "min-w-[120px]")}
          defaultValue={searchParams.get("status") ?? ""}
        >
          <option value="">Any</option>
          <option value="NEW">New</option>
          <option value="VIEWED">Viewed</option>
          <option value="SAVED">Saved</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Remote</span>
        <select
          name="remoteType"
          className={cn(inputClass, "min-w-[110px]")}
          defaultValue={searchParams.get("remoteType") ?? ""}
        >
          <option value="">Any</option>
          <option value="REMOTE">Remote</option>
          <option value="HYBRID">Hybrid</option>
          <option value="ONSITE">On-site</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Sort</span>
        <select
          name="sortBy"
          className={cn(inputClass)}
          defaultValue={searchParams.get("sortBy") ?? "finalScore"}
        >
          <option value="finalScore">Score</option>
          <option value="matchedAt">Matched date</option>
          <option value="title">Job title</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Order</span>
        <select
          name="sortOrder"
          className={cn(inputClass)}
          defaultValue={searchParams.get("sortOrder") ?? "desc"}
        >
          <option value="desc">High → low</option>
          <option value="asc">Low → high</option>
        </select>
      </label>
      <Button type="submit" disabled={pending} size="sm" className="h-9">
        {pending ? "…" : "Apply"}
      </Button>
    </form>
  );
}
