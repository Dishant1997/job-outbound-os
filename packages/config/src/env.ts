import { serverEnvSchema, type ServerEnv } from "@job-outbound/validation";

export type LoadedServerEnv = ServerEnv;

/**
 * Parse and validate process.env for server-side usage (Node, Next.js server, worker).
 * Call once at startup in long-running processes.
 */
export function loadServerEnv(
  env: NodeJS.ProcessEnv = process.env,
): LoadedServerEnv {
  const parsed = serverEnvSchema.safeParse(env);
  if (!parsed.success) {
    const message = parsed.error.flatten().fieldErrors;
    throw new Error(
      `Invalid environment: ${JSON.stringify(message, null, 2)}`,
    );
  }
  return parsed.data;
}
