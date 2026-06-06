import Link from "next/link";

import { ROUTES } from "@job-outbound/config";

import { CampaignCreateForm } from "@/components/campaigns/campaign-create-form";

export default function NewCampaignPage() {
  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <Link
          href={ROUTES.campaigns}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Campaigns
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          New campaign
        </h1>
      </div>
      <CampaignCreateForm />
    </div>
  );
}
