import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

import { ROUTES } from "@job-outbound/config";
import { getOverviewMetrics, getUserIdByClerkId } from "@job-outbound/core";

import { PercentBar } from "@/components/analytics/metric-bars";

export default async function DashboardPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return null;
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    return null;
  }

  const overview = await getOverviewMetrics(userId, {});

  return (
    <div className="space-y-8">
      <header className="border-b border-border/60 pb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Snapshot of your pipeline. Open{" "}
          <Link href={ROUTES.analytics} className="underline hover:text-foreground">
            Analytics
          </Link>{" "}
          for date filters and breakdowns.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi title="Resumes" value={overview.totalResumes} />
        <Kpi title="Job matches" value={overview.totalMatchedJobs} />
        <Kpi title="Contacts" value={overview.contactsDiscovered} />
        <Kpi title="Drafts" value={overview.draftsGenerated} />
        <Kpi title="Messages (sent)" value={overview.messagesSent} />
        <Kpi title="Applications" value={overview.applicationsTotal} />
        <Kpi title="Interviews (events)" value={overview.interviewsBooked} />
        <Kpi title="Replies" value={overview.messagesReplied} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <h2 className="text-sm font-medium">Rates</h2>
          <div className="mt-4 space-y-4">
            {overview.openRate != null ? (
              <PercentBar
                label="Open rate"
                value={overview.openRate}
                colorClass="bg-sky-500"
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                Send messages to see open rate.
              </p>
            )}
            {overview.replyRate != null ? (
              <PercentBar
                label="Reply rate"
                value={overview.replyRate}
                colorClass="bg-emerald-500"
              />
            ) : null}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <h2 className="text-sm font-medium">Shortcuts</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href={ROUTES.jobs} className="text-primary hover:underline">
                Review jobs
              </Link>
            </li>
            <li>
              <Link
                href={ROUTES.applications}
                className="text-primary hover:underline"
              >
                Applications
              </Link>
            </li>
            <li>
              <Link href={ROUTES.inbox} className="text-primary hover:underline">
                Inbox
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function Kpi({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
      <p className="text-xs text-muted-foreground">{title}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
