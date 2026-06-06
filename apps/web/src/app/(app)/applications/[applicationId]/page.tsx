import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import { getApplicationDetailForUser, getUserIdByClerkId } from "@job-outbound/core";

import { ApplicationNotesForm } from "@/components/applications/application-notes-form";
import { ApplicationTimelineActions } from "@/components/applications/application-timeline-actions";

type PageProps = { params: Promise<{ applicationId: string }> };

export default async function ApplicationDetailPage(props: PageProps) {
  const { applicationId } = await props.params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const app = await getApplicationDetailForUser(userId, applicationId);
  if (!app) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <Link
          href={ROUTES.applications}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Applications
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          {app.job.companyName}
        </h1>
        <p className="mt-1 text-lg text-muted-foreground">{app.job.title}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {app.status} · {app.stage} · source {app.source}
        </p>
      </div>

      <section className="grid gap-3 rounded-lg border border-border bg-muted/10 p-4 text-sm">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Links
        </h2>
        <p>
          <Link
            href={`${ROUTES.jobs}/${app.jobId}`}
            className="font-medium hover:underline"
          >
            Open job
          </Link>
        </p>
        {app.resumeVersion ? (
          <p className="text-muted-foreground">
            Resume version: v{app.resumeVersion.versionNumber}{" "}
            <span className="font-mono text-xs">{app.resumeVersion.fileName}</span>
          </p>
        ) : (
          <p className="text-muted-foreground">No resume version linked.</p>
        )}
        <p className="text-xs text-muted-foreground">
          Applied:{" "}
          {app.appliedAt
            ? new Date(app.appliedAt).toLocaleString()
            : "Not set"}
        </p>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-sm font-medium">Notes</h2>
        <div className="mt-3">
          <ApplicationNotesForm
            applicationId={app.id}
            initialNotes={app.notes}
          />
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-sm font-medium">Quick events</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Appends timeline rows and updates status when a target status is
          included.
        </p>
        <div className="mt-3">
          <ApplicationTimelineActions
            applicationId={app.id}
            currentStatus={app.status}
          />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium">Timeline</h2>
        <ul className="mt-3 space-y-3 text-sm">
          {app.events.map((ev) => (
            <li
              key={ev.id}
              className="border-b border-border/60 pb-3 last:border-0"
            >
              <div className="font-medium text-foreground">{ev.eventType}</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {new Date(ev.eventTime).toLocaleString()}
                {ev.fromStatus || ev.toStatus ? (
                  <span className="ml-2">
                    {ev.fromStatus ?? "—"} → {ev.toStatus ?? "—"}
                  </span>
                ) : null}
              </div>
              {ev.notes ? (
                <p className="mt-2 text-muted-foreground">{ev.notes}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
