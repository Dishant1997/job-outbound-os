import { afterEach, describe, expect, it, vi } from "vitest";

import { buildAIAssistedDraftBody } from "./ai-assisted";

const envBackup = {
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_MODEL: process.env.OPENAI_MODEL,
};

afterEach(() => {
  if (envBackup.OPENAI_API_KEY === undefined) {
    delete process.env.OPENAI_API_KEY;
  } else {
    process.env.OPENAI_API_KEY = envBackup.OPENAI_API_KEY;
  }
  if (envBackup.OPENAI_MODEL === undefined) {
    delete process.env.OPENAI_MODEL;
  } else {
    process.env.OPENAI_MODEL = envBackup.OPENAI_MODEL;
  }
  vi.restoreAllMocks();
});

describe("buildAIAssistedDraftBody", () => {
  it("falls back when OPENAI_API_KEY is absent", async () => {
    delete process.env.OPENAI_API_KEY;
    const out = await buildAIAssistedDraftBody({
      jobTitle: "Backend Engineer",
      companyName: "Acme",
      resumeSummary: "Built resilient APIs.",
      existingBody: "Hi there",
    });
    expect(out).toContain("Hi there");
    expect(out).toContain("Given your focus on Backend Engineer at Acme");
  });

  it("uses OpenAI response text when request succeeds", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    process.env.OPENAI_MODEL = "gpt-4.1-mini";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            id: "resp_123",
            output_text: "Personalized paragraph from model.",
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );

    const out = await buildAIAssistedDraftBody({
      jobTitle: "Backend Engineer",
      companyName: "Acme",
      resumeSummary: "Built resilient APIs.",
      existingBody: "Hi there",
    });

    expect(out).toContain("Personalized paragraph from model.");
  });
});
