import type { TutorMessage, TutorResponse } from "@platform/ai-tutor";

export interface AiProvider {
  readonly name: string;
  readonly model: string;
  complete(messages: readonly TutorMessage[]): Promise<TutorResponse>;
}

interface Usage {
  promptTokens: number;
  completionTokens: number;
}

export function createOpenAiCompatibleProvider(input: {
  baseUrl: string;
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
}): AiProvider {
  const fetchImpl = input.fetchImpl ?? fetch;
  return {
    name: "openai-compatible",
    model: input.model,
    async complete(messages) {
      const response = await fetchImpl(`${input.baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${input.apiKey}`,
        },
        body: JSON.stringify({
          model: input.model,
          messages: messages.map((message) => ({ role: message.role, content: message.content })),
          temperature: 0.2,
        }),
      });
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
        error?: { message?: string };
      };
      if (!response.ok) throw new Error(data.error?.message ?? `Provider HTTP ${response.status}`);
      const answer = data.choices?.[0]?.message?.content;
      if (!answer) throw new Error("Provider trả về phản hồi rỗng");
      const usage: Usage | undefined =
        data.usage?.prompt_tokens !== undefined && data.usage.completion_tokens !== undefined
          ? {
              promptTokens: data.usage.prompt_tokens,
              completionTokens: data.usage.completion_tokens,
            }
          : undefined;
      return {
        answer,
        provider: "openai-compatible",
        model: input.model,
        ...(usage ? { usage } : {}),
      };
    },
  };
}

export function createGeminiProvider(input: {
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
}): AiProvider {
  const fetchImpl = input.fetchImpl ?? fetch;
  return {
    name: "gemini",
    model: input.model,
    async complete(messages) {
      const system = messages
        .filter((message) => message.role === "system")
        .map((message) => message.content)
        .join("\n");
      const transcript = messages
        .filter((message) => message.role !== "system")
        .map((message) => `${message.role}: ${message.content}`)
        .join("\n");
      const response = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(input.model)}:generateContent?key=${encodeURIComponent(input.apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: transcript }] }],
            generationConfig: { temperature: 0.2 },
          }),
        },
      );
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        error?: { message?: string };
      };
      if (!response.ok) throw new Error(data.error?.message ?? `Gemini HTTP ${response.status}`);
      const answer = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("");
      if (!answer) throw new Error("Gemini trả về phản hồi rỗng");
      return { answer, provider: "gemini", model: input.model };
    },
  };
}

/** Returns null when the server has no provider configured; the client is told clearly. */
export function providerFromEnv(
  env: Record<string, string | undefined>,
  fetchImpl?: typeof fetch,
): AiProvider | null {
  if (env.AI_PROVIDER === "gemini" && env.GEMINI_API_KEY) {
    return createGeminiProvider({
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL ?? "gemini-2.0-flash",
      ...(fetchImpl ? { fetchImpl } : {}),
    });
  }
  if (env.AI_PROVIDER === "openai-compatible" && env.OPENAI_API_KEY) {
    return createOpenAiCompatibleProvider({
      baseUrl: env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
      apiKey: env.OPENAI_API_KEY,
      model: env.OPENAI_MODEL ?? "gpt-4o-mini",
      ...(fetchImpl ? { fetchImpl } : {}),
    });
  }
  return null;
}
