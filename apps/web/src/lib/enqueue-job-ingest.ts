import { Queue } from "bullmq";
import IORedis from "ioredis";

import { JOB_INGEST_QUEUE_NAME } from "@job-outbound/config";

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
    queue = new Queue(JOB_INGEST_QUEUE_NAME, { connection });
  }
  return queue;
}

/**
 * Enqueues static-feed job ingestion. No-op when REDIS_URL is unset.
 */
export async function enqueueJobIngestJob(): Promise<void> {
  const q = getQueue();
  if (!q) {
    return;
  }
  await q.add(
    "ingest",
    {},
    { removeOnComplete: 50, removeOnFail: 100 },
  );
}
