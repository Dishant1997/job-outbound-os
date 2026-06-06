import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import { getDraftForUser, getUserIdByClerkId } from "@job-outbound/core";

import { DraftEditor } from "@/components/drafts/draft-editor";

type PageProps = { params: Promise<{ draftId: string }> };

export default async function DraftDetailPage(props: PageProps) {
  const { draftId } = await props.params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const draft = await getDraftForUser(userId, draftId);
  if (!draft) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <Link
          href={ROUTES.drafts}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Drafts
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          Edit draft
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {draft.channel} · {draft.generationMode}
          {draft.promptVersion ? ` · ${draft.promptVersion}` : ""}
        </p>
      </div>

      <DraftEditor draft={draft} />
    </div>
  );
}
