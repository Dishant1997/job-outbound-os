import { Queue } from "bullmq";
import IORedis from "ioredis";

import { RESUME_PARSE_QUEUE_NAME } from "@job-outbound/config";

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
    queue = new Queue(RESUME_PARSE_QUEUE_NAME, { connection });
  }
  return queue;
}

/**
 * Enqueues async parsing for a resume version. No-op when REDIS_URL is unset.
 */
export async function enqueueResumeParseJob(
  resumeVersionId: string,
): Promise<void> {
  const q = getQueue();
  if (!q) {
    return;
  }
  await q.add(
    "parse",
    { resumeVersionId },
    { removeOnComplete: 100, removeOnFail: 200 },
  );
}
