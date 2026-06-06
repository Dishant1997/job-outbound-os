import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

import { ROUTES } from "@job-outbound/config";
import {
  campaignListQueryToFilters,
  getUserIdByClerkId,
  listCampaignsForUser,
} from "@job-outbound/core";
import { campaignListQuerySchema } from "@job-outbound/validation";

export default async function CampaignsPage({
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

  const parsed = campaignListQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : campaignListQuerySchema.parse({});
  const filters = campaignListQueryToFilters(query);
  const { items, total } = await listCampaignsForUser(userId, filters);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 border-b border-border/60 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Campaigns</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Group outreach by theme. Add targets (job + contact + optional
            resume version), start the campaign, then send from drafts with an
            optional campaign link. Email delivery uses a stub transport until
            Gmail OAuth is wired.
          </p>
        </div>
        <Link
          href={`${ROUTES.campaigns}/new`}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          New campaign
        </Link>
      </header>

      <p className="text-sm text-muted-foreground">
        {total} campaign{total === 1 ? "" : "s"}
      </p>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/10 p-8 text-center text-sm text-muted-foreground">
          Create a campaign to organize sends. Targets require a matched job
          and one of your contacts.
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((c) => (
            <li
              key={c.id}
              className="rounded-lg border border-border bg-card px-4 py-3 shadow-sm"
            >
              <Link
                href={`${ROUTES.campaigns}/${c.id}`}
                className="font-medium hover:underline"
              >
                {c.name}
              </Link>
              <p className="text-xs text-muted-foreground">
                {c.status} · {c.channel} · {c.sendMode}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
