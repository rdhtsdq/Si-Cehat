import type { ChatMessage } from "@/lib/chat";
import { normalizeBotProvider, type ResolvedBotConfig } from "./bot-config";

/**
 * Builds a provider-specific chat request. Pure (no DB / no fetch) so it can be
 * unit-tested and shared by the orchestrator and the admin playground.
 */
export function buildChatRequestBody(
  config: ResolvedBotConfig,
  messages: ChatMessage[]
): { url: string; headers: Record<string, string>; body: unknown } {
  const provider = normalizeBotProvider(config.provider);
  const baseUrl = config.baseUrl.replace(/\/$/, "");

  if (provider === "google") {
    // Native Gemini Interactions API takes a single text input, so fold the
    // conversation history into the prompt.
    const history = messages
      .map(
        (m) => `${m.role === "user" ? "Pengguna" : "Asisten"}: ${m.content}`
      )
      .join("\n");
    const text = `${config.systemPrompt}\n\nRiwayat percakapan:\n${history}\n\nBalas sebagai Asisten:`;

    return {
      url: config.baseUrl,
      headers: {
        "x-goog-api-key": config.apiKey,
        "Content-Type": "application/json",
        "Api-Revision": "2026-05-20",
      },
      body: {
        model: config.model,
        generationConfig: {
          temperature: config.temperature,
          maxOutputTokens: config.maxTokens,
        },
        input: [{ type: "text", text }],
      },
    };
  }

  // OpenAI-compatible (openai + deepseek + gemini-openai)
  const body: Record<string, unknown> = {
    model: config.model,
    temperature: config.temperature,
    max_tokens: config.maxTokens,
    messages: [
      { role: "system", content: config.systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ],
  };

  if (provider === "deepseek") {
    body.thinking = { type: "disabled" };
  }

  return {
    url: `${baseUrl}/chat/completions`,
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body,
  };
}

/**
 * Extracts the textual reply from a provider response.
 */
export function extractChatContent(provider: string, json: unknown): string {
  const p = normalizeBotProvider(provider);
  const obj = json as Record<string, any> | null;
  if (!obj || typeof obj !== "object") return "";

  if (p === "google") {
    if (typeof obj.outputText === "string") return obj.outputText.trim();
    if (typeof obj.output_text === "string") return obj.output_text.trim();
    // Interactions API (v1beta2)
    if (Array.isArray(obj.steps)) {
      const text = obj.steps
        .filter((step: any) => step?.type === "model_output")
        .flatMap((step: any) => step?.content ?? [])
        .map((part: any) => (typeof part?.text === "string" ? part.text : ""))
        .join("");
      if (text) return text.trim();
    }
    const parts = obj.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
      const text = parts
        .map((part: any) => (typeof part?.text === "string" ? part.text : ""))
        .join("");
      if (text) return text.trim();
    }
    if (typeof obj.interaction?.output_text === "string") {
      return obj.interaction.output_text.trim();
    }
    return "";
  }

  const content = obj.choices?.[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
}
