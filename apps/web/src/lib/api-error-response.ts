import { ApiError, createLog } from "@job-outbound/core";
import { NextResponse } from "next/server";

const log = createLog("api");

/**
 * Maps thrown values to JSON responses. Use in route `catch` blocks for consistent errors.
 */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status },
    );
  }
  log.error("unhandled_route_error", {
    message: err instanceof Error ? err.message : String(err),
  });
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
