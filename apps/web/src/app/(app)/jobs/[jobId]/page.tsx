import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import {
  getJobWithMatchForUser,
  getLatestDiscoverySessionForJob,
  getUserIdByClerkId,
  listContactsForUser,
} from "@job-outbound/core";

import { DiscoverContactsButton } from "@/components/contacts/discover-contacts-button";
import { JobDetailActions } from "@/components/jobs/job-detail-actions";

type PageProps = { params: Promise<{ jobId: string }> };

export default async function JobDetailPage(props: PageProps) {
  const { jobId } = await props.params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const { job, match } = await getJobWithMatchForUser(userId, jobId);
  if (!job) {
    notFound();
  }

  const [{ items: jobContacts }, discoverySession] = await Promise.all([
    listContactsForUser(userId, {
      jobId,
      page: 1,
      pageSize: 12,
    }),
    getLatestDiscoverySessionForJob(userId, jobId),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={ROUTES.jobs}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← All jobs
        </Link>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {job.title}
            </h1>
            <p className="mt-1 text-lg text-muted-foreground">
              {job.companyName}
              {job.location ? ` · ${job.location}` : ""}
            </p>
          </div>
          {match ? <JobDetailActions jobId={job.id} /> : null}
        </div>
      </div>

      {match ? (
        <section className="grid gap-4 rounded-xl border border-border bg-card p-6 shadow-sm sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Fit score
            </h2>
            <p className="mt-1 text-3xl font-semibold tabular-nums">
              {match.finalScore}
              <span className="text-base font-normal text-muted-foreground">
                /100
              </span>
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Semantic {match.semanticScore} · Rules {match.rulesScore} ·
              Outreach {match.outreachOpportunityScore}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Recommendation
            </h2>
            <p className="mt-1 font-medium">{match.recommendation}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Resume v{match.resumeVersion.versionNumber}
            </p>
          </div>
          {match.fitSummary ? (
            <div className="sm:col-span-2">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Summary
              </h2>
              <p className="mt-2 text-sm leading-relaxed">{match.fitSummary}</p>
            </div>
          ) : null}
          {match.gapsSummary ? (
            <div className="sm:col-span-2">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Gaps
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {match.gapsSummary}
              </p>
            </div>
          ) : null}
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          No match record for your account yet. Run refresh from the jobs list
          after uploading a resume.
        </p>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Description</h2>
        <div className="rounded-lg border border-border/80 bg-muted/10 p-4 text-sm leading-relaxed whitespace-pre-wrap">
          {job.descriptionClean ?? job.descriptionRaw}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-medium">Contacts</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Discover recruiter and hiring personas for this role (demo
              heuristic). Results are scoped to your account.
            </p>
            {discoverySession?.status === "PROCESSING" ||
            discoverySession?.status === "PENDING" ? (
              <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                Discovery {discoverySession.status.toLowerCase()}… refresh in a
                moment if you use a background worker.
              </p>
            ) : null}
            {discoverySession?.status === "FAILED" &&
            discoverySession.errorMessage ? (
              <p className="mt-2 text-xs text-destructive">
                {discoverySession.errorMessage}
              </p>
            ) : null}
          </div>
          {match ? (
            <DiscoverContactsButton jobId={job.id} />
          ) : (
            <p className="text-xs text-muted-foreground">
              Match this job first to unlock discovery.
            </p>
          )}
        </div>

        {jobContacts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No contacts yet for this job.{" "}
            <Link
              href={ROUTES.contacts}
              className="text-primary underline-offset-4 hover:underline"
            >
              View all contacts
            </Link>
          </p>
        ) : (
          <ul className="space-y-3">
            {jobContacts.map((c) => (
              <li
                key={c.id}
                className="flex flex-col gap-1 rounded-lg border border-border/70 bg-muted/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Link
                    href={`${ROUTES.contacts}/${c.id}`}
                    className="font-medium text-foreground hover:underline"
                  >
                    {c.fullName}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {c.contactType}
                    {c.title ? ` · ${c.title}` : ""}
                  </p>
                </div>
                <div className="text-xs text-muted-foreground">
                  <span className="font-mono tabular-nums">
                    {c.confidenceScore}
                  </span>{" "}
                  confidence · {c.enrichmentStatus}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
