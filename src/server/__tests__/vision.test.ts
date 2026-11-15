import { describe, expect, it } from "bun:test";
import {
  buildVisionRequestBody,
  extractVisionContent,
  parseVisionNutritionJson,
  VisionUnavailableError,
} from "../services/vision";
import { resolveVisionPreset } from "../services/vision-config";
import type { ResolvedVisionConfig } from "../services/vision-config";

function config(overrides: Partial<ResolvedVisionConfig> = {}): ResolvedVisionConfig {
  return {
    provider: "openai",
    model: "gpt-4o-mini",
    baseUrl: "https://api.openai.com/v1",
    apiKey: "test-key",
    systemPrompt: "Output JSON saja.",
    temperature: 0.1,
    maxTokens: 400,
    isDbOverride: false,
    isApiKeySet: true,
    ...overrides,
  };
}

describe("parseVisionNutritionJson", () => {
  it("parses a nutrition item array", () => {
    const items = parseVisionNutritionJson(
      '[{"name":"nasi putih","weightGram":150,"caloriesKkal":195,"carbsGram":42,"proteinGram":4,"fatGram":0.5,"sugarGram":0,"fiberGram":1}]'
    );
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe("nasi putih");
    expect(items[0].weightGram).toBe(150);
    expect(items[0].caloriesKkal).toBe(195);
  });

  it("strips markdown fences", () => {
    const items = parseVisionNutritionJson(
      '```json\n[{"name":"apel","weightGram":100}]\n```'
    );
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe("apel");
  });

  it("defaults missing numbers to 0 and weight to 100", () => {
    const items = parseVisionNutritionJson('[{"name":"teh manis"}]');
    expect(items[0].weightGram).toBe(100);
    expect(items[0].caloriesKkal).toBe(0);
  });

  it("throws on non-array output", () => {
    expect(() => parseVisionNutritionJson("tidak ada json di sini")).toThrow();
  });

  it("wraps malformed JSON in VisionUnavailableError", () => {
    expect(() => parseVisionNutritionJson("[{oops")).toThrow(
      VisionUnavailableError
    );
  });
});

describe("buildVisionRequestBody", () => {
  it("builds an OpenAI-compatible body for openai", () => {
    const req = buildVisionRequestBody(config(), {
      prompt: "Analisis.",
      imageBase64: "abc",
    });
    expect(req.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(req.headers.Authorization).toBe("Bearer test-key");
    const body = req.body as any;
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.messages[0].content[0]).toEqual({ type: "text", text: "Analisis." });
    expect(body.messages[0].content[1].type).toBe("image_url");
  });

  it("adds deepseek thinking:disabled and detail:low", () => {
    const req = buildVisionRequestBody(
      config({ provider: "deepseek", baseUrl: "https://api.deepseek.com", model: "deepseek-flash" }),
      { prompt: "Analisis.", imageBase64: "abc" }
    );
    const body = req.body as any;
    expect(body.thinking).toEqual({ type: "disabled" });
    const imageUrl = body.messages[0].content[1].image_url;
    expect(imageUrl.detail).toBe("low");
    expect(req.url).toBe("https://api.deepseek.com/chat/completions");
  });

  it("routes gemini-openai through the OpenAI-compatible endpoint", () => {
    const req = buildVisionRequestBody(
      config({
        provider: "gemini-openai",
        baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
        model: "gemini-3.1-flash-lite",
        apiKey: "gemini-free-key",
      }),
      { prompt: "Analisis.", imageBase64: "abc" }
    );
    expect(req.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    );
    expect(req.headers.Authorization).toBe("Bearer gemini-free-key");
    const body = req.body as any;
    expect(body.model).toBe("gemini-3.1-flash-lite");
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.thinking).toBeUndefined();
  });

  it("builds a Google interactions body", () => {
    const req = buildVisionRequestBody(
      config({
        provider: "google",
        baseUrl: "https://generativelanguage.googleapis.com/v1beta/interactions",
        model: "gemini-4-hydrogen",
      }),
      { prompt: "Analisis.", imageBase64: "abc" }
    );
    expect(req.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/interactions"
    );
    expect(req.headers["x-goog-api-key"]).toBe("test-key");
    expect(req.headers.Authorization).toBeUndefined();
    const body = req.body as any;
    expect(body.input[0]).toEqual({ type: "text", text: "Analisis." });
    expect(body.input[1]).toEqual({
      type: "image",
      data: "abc",
      mime_type: "image/jpeg",
    });
    expect(body.response_format.mime_type).toBe("application/json");
  });
});

describe("extractVisionContent", () => {
  it("extracts OpenAI chat content", () => {
    const text = extractVisionContent("openai", {
      choices: [{ message: { content: '[{"name":"nasi"}]' } }],
    });
    expect(text).toBe('[{"name":"nasi"}]');
  });

  it("extracts Google outputText (camelCase)", () => {
    const text = extractVisionContent("google", {
      outputText: '[{"name":"nasi"}]',
    });
    expect(text).toBe('[{"name":"nasi"}]');
  });

  it("extracts Google legacy candidates parts", () => {
    const text = extractVisionContent("google", {
      candidates: [{ content: { parts: [{ text: "nasi" }] } }],
    });
    expect(text).toBe("nasi");
  });

  it("extracts Google Interactions v1beta2 steps", () => {
    const text = extractVisionContent("google", {
      id: "int_x",
      steps: [
        { type: "user_input", status: "done", content: [{ type: "text", text: "Analisis." }] },
        {
          type: "model_output",
          status: "done",
          content: [{ type: "text", text: '[{"name":"nasi"}]' }],
        },
      ],
    });
    expect(text).toBe('[{"name":"nasi"}]');
  });
});

describe("resolveVisionPreset", () => {
  it("returns provider presets and openai fallback", () => {
    expect(resolveVisionPreset("deepseek")).toEqual({
      baseUrl: "https://api.deepseek.com",
      model: "deepseek-flash",
    });
    expect(resolveVisionPreset("google").model).toBe("gemini-4-hydrogen");
    expect(resolveVisionPreset("gemini-openai")).toEqual({
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: "gemini-3.1-flash-lite",
    });
    expect(resolveVisionPreset("openai").baseUrl).toBe("https://api.openai.com/v1");
    expect(resolveVisionPreset("unknown")).toEqual(resolveVisionPreset("openai"));
  });
});
