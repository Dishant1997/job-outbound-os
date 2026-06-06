import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

import { ROUTES } from "@job-outbound/config";
import { getUserIdByClerkId, listResumesForUser } from "@job-outbound/core";

import { CreateResumeForm } from "@/components/resumes/create-resume-form";

export default async function ResumesPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return null;
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    return null;
  }

  const { items } = await listResumesForUser(userId, {
    page: 1,
    pageSize: 50,
  });

  return (
    <div className="space-y-10">
      <header className="border-b border-border/60 pb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Resumes</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Add a title and file on this page, then manage versions anytime. Parsing
          runs in the background when{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">REDIS_URL</code>{" "}
          is set and the worker is running.
        </p>
      </header>

      <div className="mx-auto max-w-2xl space-y-10">
        <CreateResumeForm />

        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-base font-semibold">Your resumes</h2>
          {items.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No resumes yet. Use the form above.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {items.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      href={`${ROUTES.resumes}/${r.id}`}
                      className="font-medium text-foreground hover:underline"
                    >
                      {r.title}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.status}
                      {r.isPrimary ? " · Primary" : ""}
                    </p>
                  </div>
                  <Link
                    href={`${ROUTES.resumes}/${r.id}`}
                    className="shrink-0 text-sm text-primary hover:underline"
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
