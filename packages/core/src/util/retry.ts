function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export type RetryOptions = {
  /** Max attempts including the first try. Default 3. */
  retries?: number;
  /** Base delay in ms (exponential backoff). Default 50. */
  delayMs?: number;
  /** Optional predicate to retry only certain failures. */
  retryIf?: (err: unknown) => boolean;
};

/**
 * Retries async work with exponential backoff. Use for transient I/O (DB, HTTP).
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const retries = options.retries ?? 3;
  const delayMs = options.delayMs ?? 50;
  const retryIf = options.retryIf ?? (() => true);

  let lastError: unknown;
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === retries - 1 || !retryIf(err)) {
        throw err;
      }
      const backoff = delayMs * 2 ** attempt;
      await sleep(backoff);
    }
  }
  throw lastError;
}
