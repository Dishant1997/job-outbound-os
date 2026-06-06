import Link from "next/link";
import { Show } from "@clerk/nextjs";

import { APP_NAME, ROUTES } from "@job-outbound/config";
import { Button } from "@job-outbound/ui";

export default async function MarketingHomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-6 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
          Job Outbound OS
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          {APP_NAME}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Outbound job search infrastructure: web app, workers, and shared
          packages—ready to build on.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Show when="signed-out">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild>
                <Link href={ROUTES.signIn}>Sign in</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={ROUTES.signUp}>Sign up</Link>
              </Button>
            </div>
          </Show>
          <Show when="signed-in">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild>
                <Link href={ROUTES.dashboard}>Go to dashboard</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={ROUTES.settings}>Settings</Link>
              </Button>
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
}
