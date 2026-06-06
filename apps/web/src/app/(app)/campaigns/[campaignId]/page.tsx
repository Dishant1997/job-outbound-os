import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import {
  getCampaignForUser,
  getUserIdByClerkId,
  listTargetsForCampaign,
} from "@job-outbound/core";

import { AddTargetsForm } from "@/components/campaigns/add-targets-form";
import { CampaignLifecycleButtons } from "@/components/campaigns/campaign-lifecycle-buttons";

type PageProps = { params: Promise<{ campaignId: string }> };

export default async function CampaignDetailPage(props: PageProps) {
  const { campaignId } = await props.params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const campaign = await getCampaignForUser(userId, campaignId);
  if (!campaign) {
    notFound();
  }

  const targets = await listTargetsForCampaign(userId, campaignId);

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={ROUTES.campaigns}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Campaigns
        </Link>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {campaign.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {campaign.status} · {campaign.channel} · {campaign.sendMode} ·{" "}
              {campaign._count.targets} target
              {campaign._count.targets === 1 ? "" : "s"}
            </p>
            {campaign.description ? (
              <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
                {campaign.description}
              </p>
            ) : null}
          </div>
          <CampaignLifecycleButtons
            campaignId={campaign.id}
            status={campaign.status}
          />
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Add targets</h2>
        <p className="text-xs text-muted-foreground">
          Each target needs a job you have matched, a contact, and optionally a
          resume version and template id.
        </p>
        <AddTargetsForm campaignId={campaign.id} />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Targets</h2>
        {targets.length === 0 ? (
          <p className="text-sm text-muted-foreground">No targets yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {targets.map((t) => (
              <li
                key={t.id}
                className="rounded-md border border-border/80 bg-muted/10 px-3 py-2"
              >
                <span className="font-mono text-xs">{t.id.slice(0, 8)}…</span>{" "}
                · job {t.jobId.slice(0, 8)}… · contact{" "}
                {t.contactId.slice(0, 8)}… · {t.status}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
