import { Redis } from "ioredis";

export const redisUrl =
  process.env.REDIS_URL ?? "redis://127.0.0.1:6379";

/** Shared connection for BullMQ queues and workers (foundation setup). */
export const connection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
});
