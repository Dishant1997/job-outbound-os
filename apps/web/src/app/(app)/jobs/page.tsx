import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { Suspense } from "react";

import { ROUTES } from "@job-outbound/config";
import {
  getUserIdByClerkId,
  jobListQueryToFilters,
  listJobMatchesForUser,
  listResumeVersionsForUser,
} from "@job-outbound/core";
import { jobListQuerySchema } from "@job-outbound/validation";

import { JobFilters } from "@/components/jobs/job-filters";
import { JobsToolbar } from "@/components/jobs/jobs-toolbar";

export default async function JobsPage({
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

  const parsed = jobListQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : jobListQuerySchema.parse({});
  const filters = jobListQueryToFilters(query);
  const { items, total } = await listJobMatchesForUser(userId, filters);

  const versions = await listResumeVersionsForUser(userId, 40);
  const versionOptions = versions.map((v) => ({
    id: v.id,
    label: `${v.resume.title} · v${v.versionNumber} · ${v.fileName}`,
  }));

  return (
    <div className="space-y-8">
      <header className="border-b border-border/60 pb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Jobs</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Matched roles scored against your profile and resume. Use filters to
          narrow the list; open a row for fit details and next actions.
        </p>
      </header>

      <JobsToolbar resumeVersions={versionOptions} />

      <Suspense
        fallback={
          <div className="h-24 animate-pulse rounded-lg bg-muted/40" />
        }
      >
        <JobFilters />
      </Suspense>

      <section className="space-y-3">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {total === 0
              ? "No matches yet"
              : `${total} match${total === 1 ? "" : "es"}`}
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/10 p-8 text-center text-sm text-muted-foreground">
            <p>Load demo jobs, upload a resume, then run &quot;Refresh matches&quot;.</p>
            <p className="mt-2">
              <Link
                href={ROUTES.resumes}
                className="text-primary underline-offset-4 hover:underline"
              >
                Manage resumes
              </Link>
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="px-4 py-2 font-medium">Score</th>
                  <th className="px-4 py-2 font-medium">Role</th>
                  <th className="px-4 py-2 font-medium">Company</th>
                  <th className="px-4 py-2 font-medium">Remote</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border/70 last:border-0"
                  >
                    <td className="px-4 py-2 font-mono tabular-nums">
                      {row.finalScore}
                    </td>
                    <td className="px-4 py-2">
                      <Link
                        href={`${ROUTES.jobs}/${row.jobId}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        {row.job.title}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {row.job.companyName}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {row.job.remoteType}
                    </td>
                    <td className="px-4 py-2">{row.status}</td>
                    <td className="px-4 py-2 text-xs">{row.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
