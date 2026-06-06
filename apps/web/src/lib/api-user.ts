import { auth } from "@clerk/nextjs/server";

import { getUserIdByClerkId } from "@job-outbound/core";

/** Returns the app `User.id` for the current Clerk session, or null if missing. */
export async function getAppUserIdFromSession(): Promise<string | null> {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return null;
  }
  return getUserIdByClerkId(clerkId);
}
