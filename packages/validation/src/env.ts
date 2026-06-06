import { z } from "zod";

export const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_MODEL: z.string().min(1).optional().default("gpt-4.1-mini"),
  /** Optional: SerpAPI for public LinkedIn URL discovery (contact discovery). */
  SERPAPI_KEY: z.string().min(1).optional(),
  /** Absolute path to `tools/contact-discovery/discover_contacts.py` — when set, Find contacts runs Python first. */
  CONTACT_DISCOVERY_SCRIPT: z.string().min(1).optional(),
  /** Python binary (default `python3`). Use venv path for reproducible runs. */
  CONTACT_DISCOVERY_PYTHON: z.string().min(1).optional(),
  /** Max ms for Python subprocess (default 120000, max 300000). */
  CONTACT_DISCOVERY_TIMEOUT_MS: z.coerce.number().int().positive().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
