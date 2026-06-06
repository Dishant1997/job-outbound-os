import { auth } from "@clerk/nextjs/server";

import {
  campaignListQueryToFilters,
  getUserIdByClerkId,
  listCampaignsForUser,
  listMessagesWithContextForUser,
  messageListQueryToFilters,
} from "@job-outbound/core";
import { campaignListQuerySchema, messageListQuerySchema } from "@job-outbound/validation";

import { MessagesDirectory } from "@/components/messages/messages-directory";

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return null;
  }

  const userId = await getUserIdByClerkId(clerkId);
  if (!userId) {
    return null;
  }

  const sp = await searchParams;
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    flat[k] = Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
  }

  const cleaned: Record<string, string> = {};
  for (const [k, v] of Object.entries(flat)) {
    if (v !== "") {
      cleaned[k] = v;
    }
  }

  const parsed = messageListQuerySchema.safeParse(cleaned);
  const query = parsed.success ? parsed.data : messageListQuerySchema.parse({});
  const filters = messageListQueryToFilters(query);
  const { items, total } = await listMessagesWithContextForUser(userId, filters);

  const campQuery = campaignListQuerySchema.parse({ page: 1, pageSize: 100 });
  const campFilters = campaignListQueryToFilters(campQuery);
  const { items: campaigns } = await listCampaignsForUser(userId, campFilters);

  return (
    <MessagesDirectory
      title="Inbox"
      description="Track outbound sends, status, and job/contact context. Use filters for campaign, lifecycle state, and dates. Open a row for the thread and event timeline."
      basePath="/inbox"
      campaigns={campaigns.map((c) => ({ id: c.id, name: c.name }))}
      items={items}
      total={total}
    />
  );
}
