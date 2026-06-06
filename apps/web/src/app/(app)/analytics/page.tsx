import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { Suspense } from "react";

import { ROUTES } from "@job-outbound/config";
import {
  analyticsQueryToDateRange,
  getCampaignAnalytics,
  getMessagePerformance,
  getOverviewMetrics,
  getResumePerformance,
  getTemplateAnalytics,
  getUserIdByClerkId,
} from "@job-outbound/core";
import { analyticsDateRangeQuerySchema } from "@job-outbound/validation";

import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { CountBar, PercentBar } from "@/components/analytics/metric-bars";

export default async function AnalyticsPage({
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

  const parsed = analyticsDateRangeQuerySchema.safeParse(cleaned);
  const q = parsed.success
    ? parsed.data
    : analyticsDateRangeQuerySchema.parse({});
  const range = analyticsQueryToDateRange(q);

  const [overview, campaigns, templates, resumePerf, msgPerf] =
    await Promise.all([
      getOverviewMetrics(userId, range),
      getCampaignAnalytics(userId, range),
      getTemplateAnalytics(userId, range),
      getResumePerformance(userId, range),
      getMessagePerformance(userId, range),
    ]);

  const statusEntries = Object.entries(msgPerf.byStatus);
  const maxStatus = Math.max(1, ...statusEntries.map(([, c]) => c));
  const channelEntries = Object.entries(msgPerf.byChannel);
  const maxChannel = Math.max(1, ...channelEntries.map(([, c]) => c));
  const maxTpl = Math.max(
    1,
    ...templates.map((t) => t.draftsCount + t.messagesCount),
  );
  const maxRv = Math.max(
    1,
    ...resumePerf.map((r) => r.applicationsCount + r.messagesCount),
  );

  return (
    <div className="space-y-10">
      <header className="border-b border-border/60 pb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Analytics</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Aggregates from your resumes, matches, outreach, and applications.
          Adjust the date range to focus on a window (messages and events filter
          by activity timestamps).
        </p>
        <p className="mt-3 text-sm">
          <Link
            href={ROUTES.dashboard}
            className="text-muted-foreground hover:text-foreground"
          >
            ← Dashboard
          </Link>
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-24 animate-pulse rounded-lg bg-muted/40" />
        }
      >
        <AnalyticsFilters />
      </Suspense>

      {overview.range.from || overview.range.to ? (
        <p className="text-xs text-muted-foreground">
          Range: {overview.range.from ?? "…"} → {overview.range.to ?? "…"}
        </p>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi title="Resumes" value={overview.totalResumes} />
        <Kpi title="Job matches" value={overview.totalMatchedJobs} />
        <Kpi title="Contacts" value={overview.contactsDiscovered} />
        <Kpi title="Drafts" value={overview.draftsGenerated} />
        <Kpi title="Messages (sent pipeline)" value={overview.messagesSent} />
        <Kpi title="Applications" value={overview.applicationsTotal} />
        <Kpi title="Interviews (events)" value={overview.interviewsBooked} />
        <Kpi title="Messages opened" value={overview.messagesOpened} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <h2 className="text-sm font-medium">Open & reply rates</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Share of sent pipeline messages (stub transport limits real opens).
          </p>
          <div className="mt-4 space-y-4">
            {overview.openRate != null ? (
              <PercentBar
                label="Open rate"
                value={overview.openRate}
                colorClass="bg-sky-500"
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                No sent messages in range.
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
          <h2 className="text-sm font-medium">Messages by status</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Total in range: {msgPerf.total}
          </p>
          <div className="mt-4 space-y-3">
            {statusEntries.length === 0 ? (
              <p className="text-xs text-muted-foreground">No messages.</p>
            ) : (
              statusEntries.map(([label, count]) => (
                <CountBar
                  key={label}
                  label={label}
                  count={count}
                  max={maxStatus}
                />
              ))
            )}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-medium">Messages by channel</h2>
        <div className="mt-4 space-y-3">
          {channelEntries.length === 0 ? (
            <p className="text-xs text-muted-foreground">No messages.</p>
          ) : (
            channelEntries.map(([label, count]) => (
              <CountBar
                key={label}
                label={label}
                count={count}
                max={maxChannel}
              />
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-medium">Campaigns</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2">Name</th>
                <th className="py-2">Status</th>
                <th className="py-2">Targets</th>
                <th className="py-2">Messages sent</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-4 text-muted-foreground"
                  >
                    No campaigns yet.
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => (
                  <tr key={c.campaignId} className="border-b border-border/50">
                    <td className="py-2 font-medium">{c.name}</td>
                    <td className="py-2 text-muted-foreground">{c.status}</td>
                    <td className="py-2">{c.targetsTotal}</td>
                    <td className="py-2">{c.messagesSent}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-medium">Templates</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Drafts and messages linked to each template in range (drafts use
          createdAt).
        </p>
        <div className="mt-4 space-y-3">
          {templates.length === 0 ? (
            <p className="text-xs text-muted-foreground">No templates.</p>
          ) : (
            templates.map((t) => (
              <CountBar
                key={t.templateId}
                label={`${t.name} — drafts ${t.draftsCount}, msgs ${t.messagesCount}`}
                count={t.draftsCount + t.messagesCount}
                max={maxTpl}
              />
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-medium">Resume versions</h2>
        <div className="mt-4 space-y-3">
          {resumePerf.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No resume activity in range.
            </p>
          ) : (
            resumePerf.map((r) => (
              <CountBar
                key={r.resumeVersionId}
                label={`${r.resumeTitle} v${r.versionNumber} — apps ${r.applicationsCount}, msgs ${r.messagesCount}`}
                count={r.applicationsCount + r.messagesCount}
                max={maxRv}
              />
            ))
          )}
        </div>
      </section>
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
