import { describe, expect, it } from "vitest";

import { ApiError } from "./api-error";

describe("ApiError", () => {
  it("carries status and code", () => {
    const e = new ApiError("nope", 404, "NOT_FOUND");
    expect(e.status).toBe(404);
    expect(e.code).toBe("NOT_FOUND");
    expect(e.message).toBe("nope");
  });
});
