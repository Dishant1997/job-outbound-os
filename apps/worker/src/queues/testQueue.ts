import { Queue } from "bullmq";

import { connection } from "../redis.js";

export const testQueue = new Queue("testQueue", { connection });
