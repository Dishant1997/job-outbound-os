export type LlmRole = "system" | "user" | "assistant";

export type LlmInputMessage = {
  role: LlmRole;
  content: string;
};

export type GenerateLlmTextInput = {
  apiKey: string;
  model: string;
  messages: LlmInputMessage[];
  maxOutputTokens?: number;
  temperature?: number;
};

export type GenerateLlmTextResult = {
  text: string;
  requestId: string | null;
};

type ResponsesApiResponse = {
  id?: string;
  output_text?: string;
  output?: Array<{
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
};

function extractText(payload: ResponsesApiResponse): string {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  const parts: string[] = [];
  for (const item of payload.output ?? []) {
    for (const c of item.content ?? []) {
      if (c.type === "output_text" && c.text?.trim()) {
        parts.push(c.text.trim());
      }
    }
  }
  return parts.join("\n").trim();
}

/**
 * Server-side OpenAI Responses API adapter.
 * Keeps API key usage centralized and out of route/component code.
 */
export async function generateOpenAIText(
  input: GenerateLlmTextInput,
): Promise<GenerateLlmTextResult> {
  const apiKey = input.apiKey.trim();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for LLM generation");
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: input.model,
      input: input.messages.map((m) => ({
        role: m.role,
        content: [{ type: "input_text", text: m.content }],
      })),
      max_output_tokens: input.maxOutputTokens ?? 240,
      temperature: input.temperature ?? 0.4,
    }),
  });

  if (!response.ok) {
    let message = `OpenAI request failed (${response.status})`;
    try {
      const errPayload = (await response.json()) as {
        error?: { message?: string };
      };
      if (errPayload.error?.message) {
        message = `${message}: ${errPayload.error.message}`;
      }
    } catch {
      // Keep the generic message when response JSON cannot be parsed.
    }
    throw new Error(message);
  }

  const payload = (await response.json()) as ResponsesApiResponse;
  return {
    text: extractText(payload),
    requestId: payload.id ?? null,
  };
}
