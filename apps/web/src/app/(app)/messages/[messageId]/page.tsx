import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import { getMessageWithEventsForUser, getUserIdByClerkId } from "@job-outbound/core";

import { MessageLifecycleActions } from "@/components/messages/message-lifecycle-actions";

type PageProps = { params: Promise<{ messageId: string }> };

export default async function MessageDetailPage(props: PageProps) {
  const { messageId } = await props.params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const message = await getMessageWithEventsForUser(userId, messageId);
  if (!message) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <Link href={ROUTES.inbox} className="hover:text-foreground">
            ← Inbox
          </Link>
          <span aria-hidden>·</span>
          <Link href={ROUTES.messages} className="hover:text-foreground">
            Messages
          </Link>
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          {message.subject ?? "(no subject)"}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {message.status} · {message.channel} · {message.provider} ·{" "}
          {message.direction}
        </p>
      </div>

      <section className="grid gap-2 rounded-lg border border-border bg-muted/10 p-4 text-sm">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Context
        </h2>
        <dl className="grid gap-2 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Contact</dt>
            <dd>
              {message.contactId ? (
                <Link
                  href={`${ROUTES.contacts}/${message.contactId}`}
                  className="font-medium hover:underline"
                >
                  Open contact
                </Link>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Job</dt>
            <dd>
              {message.jobId ? (
                <Link
                  href={`${ROUTES.jobs}/${message.jobId}`}
                  className="font-medium hover:underline"
                >
                  Open job
                </Link>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Campaign</dt>
            <dd>
              {message.campaignId ? (
                <Link
                  href={`${ROUTES.campaigns}/${message.campaignId}`}
                  className="font-medium hover:underline"
                >
                  Open campaign
                </Link>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Thread id</dt>
            <dd className="font-mono text-xs break-all">
              {message.providerThreadId ?? "(none — single message)"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-lg border border-border bg-muted/10 p-4">
        <h2 className="text-sm font-medium">Body</h2>
        <pre className="mt-2 whitespace-pre-wrap font-mono text-xs leading-relaxed">
          {message.body}
        </pre>
      </section>

      {message.threadMessages.length > 1 ? (
        <section>
          <h2 className="text-sm font-medium">Thread</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Messages sharing the same provider thread id (stub transport uses one
            id per send).
          </p>
          <ul className="mt-3 space-y-2">
            {message.threadMessages.map((row) => (
              <li
                key={row.id}
                className="rounded-md border border-border/80 bg-card px-3 py-2 text-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={`${ROUTES.messages}/${row.id}`}
                    className={
                      row.id === message.id
                        ? "font-semibold text-foreground"
                        : "font-medium hover:underline"
                    }
                  >
                    {row.subject ?? "(no subject)"}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {row.status} · {row.direction}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {row.body}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-sm font-medium">Simulate lifecycle</h2>
        <div className="mt-3">
          <MessageLifecycleActions messageId={message.id} />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium">Event timeline</h2>
        <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
          {message.events.map((ev) => (
            <li key={ev.id} className="border-b border-border/40 pb-2 last:border-0">
              <span className="font-medium text-foreground">{ev.eventType}</span>
              <span className="mx-2">·</span>
              {new Date(ev.eventTime).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
              {ev.providerEventId ? (
                <span className="ml-2 font-mono text-xs">
                  providerEvt {ev.providerEventId.slice(0, 20)}…
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
