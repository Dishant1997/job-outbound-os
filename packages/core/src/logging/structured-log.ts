/**
 * Minimal structured logging for server code. Swap implementation for Pino/OTel later.
 */
export type LogFields = Record<string, unknown>;

export function createLog(scope: string) {
  function emit(
    level: "info" | "warn" | "error",
    message: string,
    fields?: LogFields,
  ) {
    const line = JSON.stringify({
      ts: new Date().toISOString(),
      level,
      scope,
      message,
      ...fields,
    });
    if (level === "error") {
      console.error(line);
    } else if (level === "warn") {
      console.warn(line);
    } else {
      console.log(line);
    }
  }

  return {
    info: (message: string, fields?: LogFields) =>
      emit("info", message, fields),
    warn: (message: string, fields?: LogFields) =>
      emit("warn", message, fields),
    error: (message: string, fields?: LogFields) =>
      emit("error", message, fields),
  };
}
