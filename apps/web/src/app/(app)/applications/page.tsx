import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { Suspense } from "react";

import { ROUTES } from "@job-outbound/config";
import {
  applicationListQueryToFilters,
  getUserIdByClerkId,
  listApplicationsForUser,
} from "@job-outbound/core";
import { applicationListQuerySchema } from "@job-outbound/validation";

import { ApplicationFilters } from "@/components/applications/application-filters";
import { cn } from "@/lib/utils";

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return null;
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    return null;
  }

  const sp = await searchParams;
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    flat[k] = Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
  }

  const cleaned: Record<string, string> = {};
  for (const [k, v] of Object.entries(flat)) {
    if (v !== "") {
      cleaned[k] = v;
    }
  }

  const parsed = applicationListQuerySchema.safeParse(cleaned);
  const query = parsed.success
    ? parsed.data
    : applicationListQuerySchema.parse({});
  const filters = applicationListQueryToFilters(query);
  const { items, total } = await listApplicationsForUser(userId, filters);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 border-b border-border/60 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Applications</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            One row per job you applied to. Links to the normalized job record and
            stores the resume version used.
          </p>
        </div>
        <Link
          href={`${ROUTES.applications}/new`}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          New application
        </Link>
      </header>

      <Suspense
        fallback={
          <div className="h-24 animate-pulse rounded-lg bg-muted/40" />
        }
      >
        <ApplicationFilters />
      </Suspense>

      <p className="text-sm text-muted-foreground">
        {total} application{total === 1 ? "" : "s"}
      </p>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No applications yet. Create one from a job id and optional resume
          version.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-left text-xs font-medium text-muted-foreground">
                <th className="px-3 py-2">Company / role</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Stage</th>
                <th className="px-3 py-2">Applied</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr
                  key={a.id}
                  className="border-b border-border/60 transition-colors hover:bg-muted/20"
                >
                  <td className="px-3 py-2">
                    <Link
                      href={`${ROUTES.applications}/${a.id}`}
                      className="font-medium hover:underline"
                    >
                      {a.job.companyName} — {a.job.title}
                    </Link>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={cn(
                        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium",
                        "bg-muted text-muted-foreground",
                      )}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">{a.stage}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">
                    {a.appliedAt
                      ? new Date(a.appliedAt).toLocaleDateString(undefined, {
                          dateStyle: "medium",
                        })
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
