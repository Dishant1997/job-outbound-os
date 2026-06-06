import Link from "next/link";
import { auth } from "@clerk/nextjs/server";

import { ROUTES } from "@job-outbound/config";
import { getUserIdByClerkId, listResumeVersionsForUser } from "@job-outbound/core";

import { ApplicationCreateForm } from "@/components/applications/application-create-form";

export default async function NewApplicationPage() {
  const { userId: clerkId } = await auth();
  const userId = clerkId ? await getUserIdByClerkId(clerkId) : null;

  const versions = userId
    ? await listResumeVersionsForUser(userId, 60)
    : [];
  const resumeVersionOptions = versions.map((v) => ({
    id: v.id,
    label: `${v.resume.title} · v${v.versionNumber} · ${v.fileName}`,
  }));

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <Link
          href={ROUTES.applications}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Applications
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          New application
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Paste a job id from the Jobs page. Optionally attach a resume version
          you used.
        </p>
      </div>
      <ApplicationCreateForm resumeVersionOptions={resumeVersionOptions} />
    </div>
  );
}
