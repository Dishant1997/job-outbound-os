"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

import { Button } from "@job-outbound/ui";

import { cn } from "@/lib/utils";

const inputClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm";

export function ContactFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = useCallback(
    (formData: FormData) => {
      const next = new URLSearchParams(searchParams.toString());
      const search = String(formData.get("search") ?? "").trim();
      const contactType = String(formData.get("contactType") ?? "").trim();
      const confidenceMin = String(formData.get("confidenceMin") ?? "").trim();

      if (search) next.set("search", search);
      else next.delete("search");
      if (contactType) next.set("contactType", contactType);
      else next.delete("contactType");
      if (confidenceMin) next.set("confidenceMin", confidenceMin);
      else next.delete("confidenceMin");
      next.set("page", "1");

      startTransition(() => {
        router.push(`/contacts?${next.toString()}`);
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
          placeholder="Name, title, company, email"
          defaultValue={searchParams.get("search") ?? ""}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Type</span>
        <select
          name="contactType"
          className={cn(inputClass, "min-w-[140px]")}
          defaultValue={searchParams.get("contactType") ?? ""}
        >
          <option value="">Any</option>
          <option value="RECRUITER">Recruiter</option>
          <option value="HIRING_MANAGER">Hiring manager</option>
          <option value="TEAM_MEMBER">Team member</option>
          <option value="FOUNDER">Founder</option>
          <option value="ALUMNI">Alumni</option>
          <option value="OTHER">Other</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-muted-foreground">Min confidence</span>
        <input
          name="confidenceMin"
          type="number"
          min={0}
          max={100}
          className={cn(inputClass, "w-24")}
          placeholder="0–100"
          defaultValue={searchParams.get("confidenceMin") ?? ""}
        />
      </label>
      <Button type="submit" disabled={pending} size="sm" className="h-9">
        {pending ? "…" : "Apply"}
      </Button>
    </form>
  );
}
