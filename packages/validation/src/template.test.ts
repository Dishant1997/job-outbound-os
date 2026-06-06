import { describe, expect, it } from "vitest";

import {
  createTemplateBodySchema,
  patchTemplateBodySchema,
  templateListQuerySchema,
} from "./template";

describe("templateListQuerySchema", () => {
  it("defaults pagination", () => {
    const q = templateListQuerySchema.parse({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });
});

describe("createTemplateBodySchema", () => {
  it("accepts optional null subject", () => {
    const b = createTemplateBodySchema.parse({
      name: "T",
      category: "COLD_EMAIL",
      channel: "EMAIL",
      subjectTemplate: null,
      bodyTemplate: "Hello",
    });
    expect(b.subjectTemplate).toBeNull();
  });
});

describe("patchTemplateBodySchema", () => {
  it("rejects empty patch", () => {
    const r = patchTemplateBodySchema.safeParse({});
    expect(r.success).toBe(false);
  });
});
