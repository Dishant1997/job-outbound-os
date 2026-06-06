import { Queue } from "bullmq";
import IORedis from "ioredis";

import { CONTACT_ENRICH_QUEUE_NAME } from "@job-outbound/config";

let queue: Queue | undefined;
let connection: IORedis | undefined;

function getQueue(): Queue | undefined {
  const url = process.env.REDIS_URL?.trim();
  if (!url) {
    return undefined;
  }
  if (!connection) {
    connection = new IORedis(url, { maxRetriesPerRequest: null });
  }
  if (!queue) {
    queue = new Queue(CONTACT_ENRICH_QUEUE_NAME, { connection });
  }
  return queue;
}

/** Returns true when the job was enqueued; false when Redis is not configured. */
export async function enqueueContactEnrichJob(
  contactId: string,
): Promise<boolean> {
  const q = getQueue();
  if (!q) {
    return false;
  }
  await q.add(
    "enrich",
    { contactId },
    {
      jobId: `contact-enrich-${contactId}`,
      removeOnComplete: 100,
      removeOnFail: 200,
    },
  );
  return true;
}
