import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

import { ROUTES } from "@job-outbound/config";
import { getUserIdByClerkId, listTemplatesForUser } from "@job-outbound/core";

export default async function TemplatesPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return null;
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    return null;
  }

  const { items, total } = await listTemplatesForUser(userId, {
    page: 1,
    pageSize: 50,
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 border-b border-border/60 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Templates</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            System defaults plus your own. Use{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              {"{{firstName}}}"}
            </code>{" "}
            style placeholders; drafts replace them from job, contact, and
            resume context.
          </p>
        </div>
        <Link
          href={`${ROUTES.templates}/new`}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          New template
        </Link>
      </header>

      <div className="text-sm text-muted-foreground">
        {total} template{total === 1 ? "" : "s"}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-border bg-muted/40">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Category</th>
              <th className="px-4 py-2 font-medium">Channel</th>
              <th className="px-4 py-2 font-medium">Type</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t) => (
              <tr
                key={t.id}
                className="border-b border-border/70 last:border-0"
              >
                <td className="px-4 py-2">
                  <Link
                    href={`${ROUTES.templates}/${t.id}`}
                    className="font-medium text-foreground hover:underline"
                  >
                    {t.name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-muted-foreground">{t.category}</td>
                <td className="px-4 py-2 text-muted-foreground">{t.channel}</td>
                <td className="px-4 py-2 text-xs">
                  {t.isSystemTemplate ? "System" : "Yours"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
