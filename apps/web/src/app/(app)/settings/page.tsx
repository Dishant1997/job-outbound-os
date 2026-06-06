import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import { getUserWithProfileByClerkId } from "@job-outbound/core";

import { ProfileSettingsForm } from "@/components/profile/profile-settings-form";

export default async function SettingsPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    redirect(ROUTES.signIn);
  }

  const row = await getUserWithProfileByClerkId(clerkId);
  if (!row) {
    redirect(ROUTES.signIn);
  }

  return (
    <div className="space-y-10">
      <header className="border-b border-border/60 pb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Keep your job-search profile accurate so matches and outbound messages
          stay relevant as we add automation in later phases.
        </p>
      </header>

      <ProfileSettingsForm
        user={{
          id: row.id,
          email: row.email,
          name: row.name,
          role: row.role,
        }}
        profile={row.profile}
      />

      <section className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-sm text-muted-foreground">
        <h2 className="font-medium text-foreground">Integrations</h2>
        <p className="mt-2">
          Email and calendar connections will be configured here in a later
          phase.
        </p>
      </section>
    </div>
  );
}
