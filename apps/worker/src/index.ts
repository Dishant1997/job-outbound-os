import { Worker } from "bullmq";

import {
  CONTACT_DISCOVERY_QUEUE_NAME,
  CONTACT_ENRICH_QUEUE_NAME,
  JOB_INGEST_QUEUE_NAME,
  RESUME_PARSE_QUEUE_NAME,
} from "./constants.js";
import {
  processContactDiscoveryJob,
  processContactEnrichmentJob,
  processJobIngestionJob,
} from "@job-outbound/core";
import { processResumeParseJob } from "./parse-resume.js";
import { connection, redisUrl } from "./redis.js";
import { testQueue } from "./queues/testQueue.js";

const safeRedis =
  redisUrl.includes("@") && redisUrl.includes("://")
    ? redisUrl.replace(/:([^:@/]*)@/, ":****@")
    : redisUrl;

connection.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "ECONNREFUSED") {
    // eslint-disable-next-line no-console
    console.error(
      `[worker] Redis unreachable at ${safeRedis}.\n` +
        `  Start Docker Desktop, then: docker compose up -d redis\n` +
        `  Or install Redis locally (e.g. brew services start redis).`,
    );
    return;
  }
  // eslint-disable-next-line no-console
  console.error("[worker] Redis error:", err.message);
});

const testWorker = new Worker(
  "testQueue",
  async (job) => {
    // eslint-disable-next-line no-console
    console.log(
      `[testQueue] processing job id=${job.id} name=${job.name}`,
      job.data,
    );
    return { processedAt: new Date().toISOString() };
  },
  { connection },
);

testWorker.on("completed", (job) => {
  // eslint-disable-next-line no-console
  console.log(`[testQueue] completed job id=${job.id}`);
});

testWorker.on("failed", (job, err) => {
  // eslint-disable-next-line no-console
  console.error(`[testQueue] failed job id=${job?.id}`, err);
});

const jobIngestWorker = new Worker(
  JOB_INGEST_QUEUE_NAME,
  async () => {
    await processJobIngestionJob();
    return { ok: true };
  },
  { connection },
);

jobIngestWorker.on("completed", (job) => {
  // eslint-disable-next-line no-console
  console.log(`[${JOB_INGEST_QUEUE_NAME}] completed job id=${job.id}`);
});

jobIngestWorker.on("failed", (job, err) => {
  // eslint-disable-next-line no-console
  console.error(`[${JOB_INGEST_QUEUE_NAME}] failed job id=${job?.id}`, err);
});

const resumeParseWorker = new Worker(
  RESUME_PARSE_QUEUE_NAME,
  async (job) => {
    const data = job.data as { resumeVersionId?: string };
    if (!data.resumeVersionId) {
      throw new Error("Missing resumeVersionId");
    }
    await processResumeParseJob({ resumeVersionId: data.resumeVersionId });
    return { ok: true };
  },
  { connection },
);

resumeParseWorker.on("completed", (job) => {
  // eslint-disable-next-line no-console
  console.log(`[${RESUME_PARSE_QUEUE_NAME}] completed job id=${job.id}`);
});

resumeParseWorker.on("failed", (job, err) => {
  // eslint-disable-next-line no-console
  console.error(
    `[${RESUME_PARSE_QUEUE_NAME}] failed job id=${job?.id}`,
    err,
  );
});

const contactDiscoveryWorker = new Worker(
  CONTACT_DISCOVERY_QUEUE_NAME,
  async (job) => {
    const data = job.data as { sessionId?: string };
    if (!data.sessionId) {
      throw new Error("Missing sessionId");
    }
    await processContactDiscoveryJob(data.sessionId);
    return { ok: true };
  },
  { connection },
);

contactDiscoveryWorker.on("completed", (job) => {
  // eslint-disable-next-line no-console
  console.log(`[${CONTACT_DISCOVERY_QUEUE_NAME}] completed job id=${job.id}`);
});

contactDiscoveryWorker.on("failed", (job, err) => {
  // eslint-disable-next-line no-console
  console.error(
    `[${CONTACT_DISCOVERY_QUEUE_NAME}] failed job id=${job?.id}`,
    err,
  );
});

const contactEnrichWorker = new Worker(
  CONTACT_ENRICH_QUEUE_NAME,
  async (job) => {
    const data = job.data as { contactId?: string };
    if (!data.contactId) {
      throw new Error("Missing contactId");
    }
    await processContactEnrichmentJob(data.contactId);
    return { ok: true };
  },
  { connection },
);

contactEnrichWorker.on("completed", (job) => {
  // eslint-disable-next-line no-console
  console.log(`[${CONTACT_ENRICH_QUEUE_NAME}] completed job id=${job.id}`);
});

contactEnrichWorker.on("failed", (job, err) => {
  // eslint-disable-next-line no-console
  console.error(
    `[${CONTACT_ENRICH_QUEUE_NAME}] failed job id=${job?.id}`,
    err,
  );
});

async function shutdown() {
  await testWorker.close();
  await resumeParseWorker.close();
  await contactDiscoveryWorker.close();
  await contactEnrichWorker.close();
  await testQueue.close();
  await connection.quit();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

// eslint-disable-next-line no-console
console.log(
  `[worker] listening on queues testQueue, ${JOB_INGEST_QUEUE_NAME}, ${RESUME_PARSE_QUEUE_NAME}, ${CONTACT_DISCOVERY_QUEUE_NAME}, ${CONTACT_ENRICH_QUEUE_NAME} (redis=${safeRedis})`,
);
