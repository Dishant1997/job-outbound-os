import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import { getContactWithContextsForUser, getUserIdByClerkId } from "@job-outbound/core";

import { EnrichContactButton } from "@/components/contacts/enrich-contact-button";
import { LinkedInAssistSection } from "@/components/contacts/linkedin-assist-section";

type PageProps = { params: Promise<{ contactId: string }> };

export default async function ContactDetailPage(props: PageProps) {
  const { contactId } = await props.params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const contact = await getContactWithContextsForUser(userId, contactId);
  if (!contact) {
    notFound();
  }

  const primaryContext = contact.contexts[0];

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={ROUTES.contacts}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← All contacts
        </Link>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {contact.fullName}
            </h1>
            <p className="mt-1 text-lg text-muted-foreground">
              {contact.title ?? "Contact"}
              {contact.companyName ? ` · ${contact.companyName}` : ""}
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <EnrichContactButton
              contactId={contact.id}
              status={contact.enrichmentStatus}
            />
            {contact.jobId ? (
              <Link
                href={`${ROUTES.jobs}/${contact.jobId}`}
                className="text-sm text-primary underline-offset-4 hover:underline"
              >
                View job
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <section className="grid gap-4 rounded-xl border border-border bg-card p-6 shadow-sm sm:grid-cols-2">
        <div>
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Type
          </h2>
          <p className="mt-1 font-medium">{contact.contactType}</p>
        </div>
        <div>
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Confidence
          </h2>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {contact.confidenceScore}
            <span className="text-base font-normal text-muted-foreground">
              /100
            </span>
          </p>
        </div>
        <div>
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Email
          </h2>
          <p className="mt-1 text-sm">{contact.email ?? "—"}</p>
        </div>
        <div>
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Reachability / relevance
          </h2>
          <p className="mt-1 text-sm tabular-nums">
            {contact.reachabilityScore ?? "—"} /{" "}
            {contact.relevanceScore ?? "—"}
          </p>
        </div>
      </section>

      <LinkedInAssistSection
        contactId={contact.id}
        linkedinUrl={contact.linkedinUrl}
        workflowStatus={contact.linkedinWorkflowStatus}
      />

      {primaryContext?.summary ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium">Context</h2>
          <div className="rounded-lg border border-border/80 bg-muted/10 p-4 text-sm leading-relaxed">
            {primaryContext.summary}
          </div>
          {primaryContext.professionalBackground ? (
            <p className="text-sm text-muted-foreground">
              {primaryContext.professionalBackground}
            </p>
          ) : null}
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">No context rows yet.</p>
      )}

      {contact.contexts.length > 1 ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium">History</h2>
          <ul className="space-y-3 text-sm text-muted-foreground">
            {contact.contexts.slice(1).map((c) => (
              <li key={c.id} className="rounded-md border border-border/60 p-3">
                <p className="text-foreground">{c.summary}</p>
                <p className="mt-1 text-xs">
                  {c.source} · {new Date(c.fetchedAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
