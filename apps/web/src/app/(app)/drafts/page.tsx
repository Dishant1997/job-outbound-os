import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

import { ROUTES } from "@job-outbound/config";
import {
  draftListQueryToFilters,
  getUserIdByClerkId,
  listDraftsForUser,
} from "@job-outbound/core";
import { draftListQuerySchema } from "@job-outbound/validation";

export default async function DraftsPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return null;
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    return null;
  }

  const query = draftListQuerySchema.parse({});
  const filters = draftListQueryToFilters(query);
  const { items, total } = await listDraftsForUser(userId, filters);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 border-b border-border/60 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Drafts</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Generated outreach from templates. Edit before sending in a later
            phase.
          </p>
        </div>
        <Link
          href={`${ROUTES.drafts}/new`}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Generate draft
        </Link>
      </header>

      <div className="text-sm text-muted-foreground">
        {total} draft{total === 1 ? "" : "s"}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/10 p-8 text-center text-sm text-muted-foreground">
          <p>No drafts yet.</p>
          <p className="mt-2">
            <Link
              href={`${ROUTES.drafts}/new`}
              className="text-primary underline-offset-4 hover:underline"
            >
              Generate one from a template
            </Link>
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((d) => (
            <li
              key={d.id}
              className="rounded-lg border border-border bg-card px-4 py-3 shadow-sm"
            >
              <Link
                href={`${ROUTES.drafts}/${d.id}`}
                className="font-medium hover:underline"
              >
                {d.subject ?? "(no subject)"}
              </Link>
              <p className="text-xs text-muted-foreground">
                {d.channel} · {d.generationMode} · {d.status}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
