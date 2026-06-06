import { generateOpenAIText } from "@job-outbound/integrations";

type AIAssistedContext = {
  jobTitle: string;
  companyName: string;
  resumeSummary: string;
  existingBody: string;
};

function fallbackParagraph({
  jobTitle,
  companyName,
  resumeSummary,
}: Omit<AIAssistedContext, "existingBody">): string {
  const clip =
    resumeSummary.length > 220
      ? `${resumeSummary.slice(0, 217)}...`
      : resumeSummary;
  return `Given your focus on ${jobTitle} at ${companyName}, consider weaving in one concrete win from your background, e.g.: ${clip || "(add resume highlights)"}.`;
}

export async function buildAIAssistedDraftBody(
  context: AIAssistedContext,
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";

  const fallback = fallbackParagraph(context);
  if (!apiKey) {
    return `${context.existingBody}\n\n--\n${fallback}`;
  }

  try {
    const llm = await generateOpenAIText({
      apiKey,
      model,
      maxOutputTokens: 220,
      temperature: 0.4,
      messages: [
        {
          role: "system",
          content:
            "You write concise, professional outreach snippets. Return one short paragraph only.",
        },
        {
          role: "user",
          content: [
            `Job title: ${context.jobTitle}`,
            `Company: ${context.companyName}`,
            `Resume summary: ${context.resumeSummary || "(not provided)"}`,
            `Current draft body: ${context.existingBody}`,
            "Write one additional personalization paragraph (2-4 sentences) to append.",
          ].join("\n"),
        },
      ],
    });

    const paragraph = llm.text.trim() || fallback;
    return `${context.existingBody}\n\n--\n${paragraph}`;
  } catch {
    return `${context.existingBody}\n\n--\n${fallback}`;
  }
}
