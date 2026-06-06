import { describe, expect, it } from "vitest";

import { createStubProviderMessageId, sendOutboundEmailStub } from "./gmail-stub";

describe("gmail-stub", () => {
  it("createStubProviderMessageId returns a stub-prefixed id", () => {
    expect(createStubProviderMessageId()).toMatch(/^stub_\d+_[a-z0-9]+$/);
  });

  it("sendOutboundEmailStub resolves with provider ids", async () => {
    const r = await sendOutboundEmailStub({
      to: "a@b.com",
      subject: "Hi",
      body: "x",
    });
    expect(r.providerMessageId.length).toBeGreaterThan(8);
  });
});
