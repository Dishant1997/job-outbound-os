import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import { getTemplateForUser, getUserIdByClerkId } from "@job-outbound/core";

import { TemplateDetailPanel } from "@/components/templates/template-detail-panel";

type PageProps = { params: Promise<{ templateId: string }> };

export default async function TemplateDetailPage(props: PageProps) {
  const { templateId } = await props.params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    notFound();
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    notFound();
  }

  const template = await getTemplateForUser(userId, templateId);
  if (!template) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <Link
          href={ROUTES.templates}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Templates
        </Link>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {template.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {template.category} · {template.channel}
              {template.isSystemTemplate ? " · System" : ""}
            </p>
          </div>
        </div>
      </div>

      <TemplateDetailPanel template={template} />
    </div>
  );
}
