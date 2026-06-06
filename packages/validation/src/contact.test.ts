import { describe, expect, it } from "vitest";

import {
  contactListQuerySchema,
  linkedInGenerateBodySchema,
  patchContactBodySchema,
} from "./contact";

describe("contactListQuerySchema", () => {
  it("applies defaults for page and pageSize", () => {
    const parsed = contactListQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(20);
  });

  it("parses jobId and confidenceMin", () => {
    const parsed = contactListQuerySchema.parse({
      jobId: "job_abc",
      confidenceMin: "70",
      page: "2",
    });
    expect(parsed.jobId).toBe("job_abc");
    expect(parsed.confidenceMin).toBe(70);
    expect(parsed.page).toBe(2);
  });

  it("rejects invalid contactType", () => {
    const result = contactListQuerySchema.safeParse({
      contactType: "CEO",
    });
    expect(result.success).toBe(false);
  });
});

describe("patchContactBodySchema", () => {
  it("accepts linkedin workflow status", () => {
    const p = patchContactBodySchema.parse({
      linkedinWorkflowStatus: "INVITE_SENT",
    });
    expect(p.linkedinWorkflowStatus).toBe("INVITE_SENT");
  });
});

describe("linkedInGenerateBodySchema", () => {
  it("accepts kind", () => {
    const p = linkedInGenerateBodySchema.parse({ kind: "connection" });
    expect(p.kind).toBe("connection");
  });
});
