import { describe, expect, it } from "bun:test";
import {
  buildChatRequestBody,
  extractChatContent,
} from "../services/chat-request";
import type { ResolvedBotConfig } from "../services/bot-config";

function config(overrides: Partial<ResolvedBotConfig> = {}): ResolvedBotConfig {
  return {
    provider: "openai",
    model: "gpt-4o-mini",
    baseUrl: "https://api.openai.com/v1",
    apiKey: "test-key",
    systemPrompt: "Kamu adalah Si Cehat.",
    temperature: 0.5,
    maxTokens: 300,
    isDbOverride: false,
    isApiKeySet: true,
    ...overrides,
  };
}

const messages = [
  { role: "user" as const, content: "Kenapa harus makan sayur?" },
  { role: "assistant" as const, content: "Sayur kaya serat." },
];

describe("buildChatRequestBody", () => {
  it("builds an OpenAI-compatible body with system + history", () => {
    const req = buildChatRequestBody(config(), messages);
    expect(req.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(req.headers.Authorization).toBe("Bearer test-key");
    const body = req.body as any;
    expect(body.model).toBe("gpt-4o-mini");
    expect(body.messages[0]).toEqual({
      role: "system",
      content: "Kamu adalah Si Cehat.",
    });
    expect(body.messages[1]).toEqual(messages[0]);
    expect(body.messages[2]).toEqual(messages[1]);
  });

  it("adds thinking:disabled for deepseek", () => {
    const req = buildChatRequestBody(
      config({
        provider: "deepseek",
        baseUrl: "https://api.deepseek.com",
        model: "deepseek-chat",
      }),
      messages
    );
    expect(req.url).toBe("https://api.deepseek.com/chat/completions");
    expect((req.body as any).thinking).toEqual({ type: "disabled" });
  });

  it("routes gemini-openai through the OpenAI-compatible endpoint", () => {
    const req = buildChatRequestBody(
      config({
        provider: "gemini-openai",
        baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
        model: "gemini-3.1-flash-lite",
        apiKey: "gemini-free-key",
      }),
      messages
    );
    expect(req.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    );
    expect(req.headers.Authorization).toBe("Bearer gemini-free-key");
    expect((req.body as any).thinking).toBeUndefined();
  });

  it("builds a Google Interactions body and folds the history", () => {
    const req = buildChatRequestBody(
      config({
        provider: "google",
        baseUrl: "https://generativelanguage.googleapis.com/v1beta/interactions",
        model: "gemini-4-hydrogen",
      }),
      messages
    );
    expect(req.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/interactions"
    );
    expect(req.headers["x-goog-api-key"]).toBe("test-key");
    expect(req.headers.Authorization).toBeUndefined();
    const body = req.body as any;
    expect(body.input).toHaveLength(1);
    expect(body.input[0].type).toBe("text");
    expect(body.input[0].text).toContain("Kamu adalah Si Cehat.");
    expect(body.input[0].text).toContain("Pengguna: Kenapa harus makan sayur?");
    expect(body.input[0].text).toContain("Asisten: Sayur kaya serat.");
  });
});

describe("extractChatContent", () => {
  it("extracts OpenAI chat content", () => {
    expect(
      extractChatContent("openai", {
        choices: [{ message: { content: "  Sayur itu sehat.  " } }],
      })
    ).toBe("Sayur itu sehat.");
  });

  it("extracts Google output_text", () => {
    expect(
      extractChatContent("google", { output_text: "Halo!" })
    ).toBe("Halo!");
  });

  it("extracts Google Interactions v1beta2 steps", () => {
    expect(
      extractChatContent("google", {
        steps: [
          { type: "user_input", content: [{ type: "text", text: "Halo" }] },
          {
            type: "model_output",
            content: [{ type: "text", text: "Hai juga!" }],
          },
        ],
      })
    ).toBe("Hai juga!");
  });

  it("returns empty string for unknown shapes", () => {
    expect(extractChatContent("openai", null)).toBe("");
    expect(extractChatContent("google", {})).toBe("");
  });
});
