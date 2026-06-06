import { afterEach, describe, expect, it, vi } from "vitest";

import { extractResumeKeywordsForMatching } from "./llm-resume-keywords";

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
  vi.resetAllMocks();
});

vi.mock("@job-outbound/integrations", () => ({
  generateOpenAIText: vi.fn(async () => ({
    text: '{"keywords":["Python","Kubernetes","distributed systems"]}',
    requestId: "r1",
  })),
}));

describe("extractResumeKeywordsForMatching", () => {
  it("returns empty list without API key", async () => {
    delete process.env.OPENAI_API_KEY;
    const k = await extractResumeKeywordsForMatching(
      "x".repeat(50),
    );
    expect(k).toEqual([]);
  });

  it("parses keywords from OpenAI JSON response", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    const k = await extractResumeKeywordsForMatching(
      "Senior backend engineer with Python and Go experience in production systems.",
    );
    expect(k).toContain("Python");
    expect(k.length).toBeGreaterThanOrEqual(1);
  });
});
