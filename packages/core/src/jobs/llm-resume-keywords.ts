import { generateOpenAIText } from "@job-outbound/integrations";

function parseKeywordsJson(text: string): string[] {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    const data = JSON.parse(cleaned) as { keywords?: unknown };
    if (!Array.isArray(data.keywords)) return [];
    return data.keywords
      .filter((k): k is string => typeof k === "string" && k.trim().length > 0)
      .map((k) => k.trim())
      .slice(0, 32);
  } catch {
    return [];
  }
}

/**
 * One OpenAI call per matching run: extracts high-signal phrases for job-posting overlap.
 * Returns [] when no API key or on failure (callers fall back to lexical scoring only).
 */
export async function extractResumeKeywordsForMatching(
  resumeCorpus: string,
): Promise<string[]> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
  const trimmed = resumeCorpus.trim();
  if (!apiKey || trimmed.length < 40) {
    return [];
  }

  try {
    const { text } = await generateOpenAIText({
      apiKey,
      model,
      temperature: 0.15,
      maxOutputTokens: 600,
      messages: [
        {
          role: "system",
          content:
            "You output compact JSON only. Extract skills, domains, and role phrases useful for matching resumes to job descriptions.",
        },
        {
          role: "user",
          content: `Resume text:\n${trimmed.slice(0, 20_000)}\n\nReturn JSON: {"keywords":["...", ...]} with 18-28 items (short phrases, no duplicates).`,
        },
      ],
    });
    return parseKeywordsJson(text);
  } catch {
    return [];
  }
}
