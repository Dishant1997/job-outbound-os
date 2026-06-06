import Link from "next/link";

import { ROUTES } from "@job-outbound/config";

import { TemplateCreateForm } from "@/components/templates/template-create-form";

export default function NewTemplatePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <Link
          href={ROUTES.templates}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Templates
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          New template
        </h1>
      </div>
      <TemplateCreateForm />
    </div>
  );
}
