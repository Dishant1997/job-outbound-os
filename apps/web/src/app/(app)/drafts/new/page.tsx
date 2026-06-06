import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import {
  contactListQueryToFilters,
  getUserIdByClerkId,
  jobListQueryToFilters,
  listContactsForUser,
  listJobMatchesForUser,
  listResumeVersionsForUser,
  listTemplatesForUser,
  templateListQueryToFilters,
} from "@job-outbound/core";
import {
  contactListQuerySchema,
  jobListQuerySchema,
  templateListQuerySchema,
} from "@job-outbound/validation";

import { GenerateDraftForm } from "@/components/drafts/generate-draft-form";

export default async function NewDraftPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const jobQuery = jobListQuerySchema.parse({});
  const contactQuery = contactListQuerySchema.parse({ page: 1, pageSize: 100 });
  const templateQuery = templateListQuerySchema.parse({ page: 1, pageSize: 50 });

  const [matches, contacts, versions, templates] = await Promise.all([
    listJobMatchesForUser(userId, jobListQueryToFilters(jobQuery)),
    listContactsForUser(userId, contactListQueryToFilters(contactQuery)),
    listResumeVersionsForUser(userId, 40),
    listTemplatesForUser(userId, templateListQueryToFilters(templateQuery)),
  ]);

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div>
        <Link
          href={ROUTES.drafts}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Drafts
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          Generate draft
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pick a matched job, contact, resume version, and template. Channel
          must match the template (e.g. EMAIL for cold email).
        </p>
      </div>

      <GenerateDraftForm
        jobOptions={matches.items.map((m) => ({
          id: m.jobId,
          label: `${m.job.title} · ${m.job.companyName}`,
        }))}
        contactOptions={contacts.items.map((c) => ({
          id: c.id,
          label: `${c.fullName} · ${c.companyName}`,
        }))}
        resumeVersionOptions={versions.map((v) => ({
          id: v.id,
          label: `${v.resume.title} · v${v.versionNumber}`,
        }))}
        templates={templates.items.map((t) => ({
          id: t.id,
          name: t.name,
          channel: t.channel,
        }))}
      />
    </div>
  );
}
