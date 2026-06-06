import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { ROUTES } from "@job-outbound/config";
import { ensureAppUser } from "@job-outbound/core";

import { AppShell } from "@/components/layout/app-shell";

export default async function AppSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await currentUser();
  if (!user) {
    redirect(ROUTES.signIn);
  }

  const email = user.emailAddresses[0]?.emailAddress;
  if (!email) {
    redirect(ROUTES.signIn);
  }

  await ensureAppUser({
    clerkId: user.id,
    email,
    name: user.fullName ?? user.firstName ?? null,
  });

  return <AppShell>{children}</AppShell>;
}
