import { describe, expect, it } from "vitest";

import { buildLinkedInDraftText } from "./linkedin-draft-service";

describe("buildLinkedInDraftText", () => {
  it("builds connection copy", () => {
    const { subject, body } = buildLinkedInDraftText(
      {
        fullName: "Jane Doe",
        firstName: "Jane",
        companyName: "Acme",
        title: "Engineer",
      },
      { title: "Backend Engineer", companyName: "Acme" },
      "connection",
    );
    expect(subject).toContain("Acme");
    expect(body).toContain("Jane");
    expect(body).toContain("Acme");
  });

  it("builds follow-up without job", () => {
    const { body } = buildLinkedInDraftText(
      {
        fullName: "Bob",
        firstName: null,
        companyName: "Co",
        title: null,
      },
      null,
      "followup",
    );
    expect(body).toContain("Bob");
  });
});
