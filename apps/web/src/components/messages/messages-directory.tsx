import Link from "next/link";

import { ROUTES } from "@job-outbound/config";
import type { MessageListItem } from "@job-outbound/core";

import { MessageFilters } from "./message-filters";
import { cn } from "@/lib/utils";

function statusBadgeClass(status: string): string {
  switch (status) {
    case "REPLIED":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400";
    case "OPENED":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-400";
    case "BOUNCED":
    case "FAILED":
      return "bg-destructive/15 text-destructive";
    case "SENT":
      return "bg-muted text-muted-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function MessagesDirectory({
  title,
  description,
  basePath,
  campaigns,
  items,
  total,
}: {
  title: string;
  description: string;
  basePath: "/inbox" | "/messages";
  campaigns: { id: string; name: string }[];
  items: MessageListItem[];
  total: number;
}) {
  return (
    <div className="space-y-8">
      <header className="border-b border-border/60 pb-8">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </header>

      <MessageFilters campaigns={campaigns} basePath={basePath} />

      <p className="text-sm text-muted-foreground">
        {total} message{total === 1 ? "" : "s"}
      </p>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No messages match these filters. Adjust filters or send from a draft.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-left text-xs font-medium text-muted-foreground">
                <th className="px-3 py-2">Contact</th>
                <th className="px-3 py-2">Job</th>
                <th className="px-3 py-2">Subject</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Sent</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => {
                const when = m.sentAt ?? m.createdAt;
                return (
                  <tr
                    key={m.id}
                    className="border-b border-border/60 transition-colors hover:bg-muted/20"
                  >
                    <td className="px-3 py-2 align-top">
                      {m.contact ? (
                        <div>
                          <Link
                            href={`${ROUTES.contacts}/${m.contact.id}`}
                            className="font-medium text-foreground hover:underline"
                          >
                            {m.contact.fullName}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {m.contact.companyName}
                          </p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 align-top">
                      {m.job ? (
                        <div>
                          <Link
                            href={`${ROUTES.jobs}/${m.job.id}`}
                            className="hover:underline"
                          >
                            {m.job.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {m.job.companyName}
                          </p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 align-top">
                      <Link
                        href={`${ROUTES.messages}/${m.id}`}
                        className="font-medium hover:underline"
                      >
                        {m.subject ?? "(no subject)"}
                      </Link>
                      {m.campaign ? (
                        <p className="text-xs text-muted-foreground">
                          Campaign: {m.campaign.name}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 align-top">
                      <span
                        className={cn(
                          "inline-flex rounded-md px-2 py-0.5 text-xs font-medium",
                          statusBadgeClass(m.status),
                        )}
                      >
                        {m.status}
                      </span>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {m.channel} · {m.direction}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 align-top text-xs text-muted-foreground">
                      {when
                        ? new Date(when).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
