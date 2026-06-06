import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import {
  getResumeForUser,
  getUserIdByClerkId,
  listVersionsForResume,
} from "@job-outbound/core";

import { ResumePrimaryButton } from "@/components/resumes/resume-primary-button";
import { ResumeVersionUpload } from "@/components/resumes/resume-version-upload";

type PageProps = { params: Promise<{ resumeId: string }> };

export default async function ResumeDetailPage(props: PageProps) {
  const { resumeId } = await props.params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const resume = await getResumeForUser(resumeId, userId);
  if (!resume) {
    notFound();
  }

  const versions = await listVersionsForResume(resumeId, userId);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <Link
            href={ROUTES.resumes}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← All resumes
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {resume.title}
          </h1>
          {resume.description ? (
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {resume.description}
            </p>
          ) : null}
        </div>
        <ResumePrimaryButton
          resumeId={resume.id}
          isPrimary={resume.isPrimary}
        />
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Versions</h2>
        <ResumeVersionUpload resumeId={resume.id} />
        {versions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No versions yet. Upload a PDF or text file.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="px-4 py-2 font-medium">#</th>
                  <th className="px-4 py-2 font-medium">File</th>
                  <th className="px-4 py-2 font-medium">Parsing</th>
                  <th className="px-4 py-2 font-medium">Download</th>
                </tr>
              </thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.id} className="border-b border-border/80 last:border-0">
                    <td className="px-4 py-2 font-mono text-xs">{v.versionNumber}</td>
                    <td className="px-4 py-2">{v.fileName}</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {v.parsingStatus}
                    </td>
                    <td className="px-4 py-2">
                      {v.storageKey ? (
                        <a
                          href={v.fileUrl}
                          className="text-primary hover:underline"
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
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
