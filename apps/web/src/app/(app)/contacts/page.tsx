import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { Suspense } from "react";

import { ROUTES } from "@job-outbound/config";
import {
  contactListQueryToFilters,
  getUserIdByClerkId,
  listContactsForUser,
} from "@job-outbound/core";
import { contactListQuerySchema } from "@job-outbound/validation";

import { ContactFilters } from "@/components/contacts/contact-filters";

export default async function ContactsPage({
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

  const parsed = contactListQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : contactListQuerySchema.parse({});
  const filters = contactListQueryToFilters(query);
  const { items, total } = await listContactsForUser(userId, filters);

  return (
    <div className="space-y-8">
      <header className="border-b border-border/60 pb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Contacts</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          People discovered for your matched roles. Run discovery from a job
          detail page, then review and enrich context before outreach.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-24 animate-pulse rounded-lg bg-muted/40" />
        }
      >
        <ContactFilters />
      </Suspense>

      <section className="space-y-3">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {total === 0
              ? "No contacts yet"
              : `${total} contact${total === 1 ? "" : "s"}`}
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/10 p-8 text-center text-sm text-muted-foreground">
            <p>
              Open a matched job and choose &quot;Find contacts&quot; to seed
              recruiter and hiring personas (demo heuristic).
            </p>
            <p className="mt-2">
              <Link
                href={ROUTES.jobs}
                className="text-primary underline-offset-4 hover:underline"
              >
                Go to jobs
              </Link>
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="px-4 py-2 font-medium">Confidence</th>
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Type</th>
                  <th className="px-4 py-2 font-medium">Title</th>
                  <th className="px-4 py-2 font-medium">Company</th>
                  <th className="px-4 py-2 font-medium">Enrichment</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border/70 last:border-0"
                  >
                    <td className="px-4 py-2 font-mono tabular-nums">
                      {row.confidenceScore}
                    </td>
                    <td className="px-4 py-2">
                      <Link
                        href={`${ROUTES.contacts}/${row.id}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        {row.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-xs">{row.contactType}</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {row.title ?? "—"}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {row.companyName}
                    </td>
                    <td className="px-4 py-2 text-xs">
                      {row.enrichmentStatus}
                    </td>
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
