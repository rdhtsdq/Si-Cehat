import {
  normalizeNutritionTotals,
  sumNutrition,
  type NutritionValues,
} from "./nutrition";
import {
  getResolvedVisionConfig,
  type ResolvedVisionConfig,
} from "./vision-config";

export class VisionUnavailableError extends Error {
  constructor(message = "Analisis foto tidak tersedia saat ini.") {
    super(message);
    this.name = "VisionUnavailableError";
  }
}

export interface PhotoFoodItem {
  foodId: string | null;
  foodName: string;
  weightGram: number;
  caloriesKkal: number;
  carbsGram: number;
  proteinGram: number;
  fatGram: number;
  sugarGram: number;
  fiberGram: number;
  isEstimate: boolean;
}

export interface PhotoAnalysis {
  items: PhotoFoodItem[];
  totals: NutritionValues;
}

export interface VisionItem {
  name: string;
  weightGram: number;
  caloriesKkal: number;
  carbsGram: number;
  proteinGram: number;
  fatGram: number;
  sugarGram: number;
  fiberGram: number;
}

function toNum(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const GEMINI_ITEM_SCHEMA = {
  type: "array",
  items: {
    type: "object",
    properties: {
      name: { type: "string" },
      weightGram: { type: "number" },
      caloriesKkal: { type: "number" },
      carbsGram: { type: "number" },
      proteinGram: { type: "number" },
      fatGram: { type: "number" },
      sugarGram: { type: "number" },
      fiberGram: { type: "number" },
    },
    required: ["name"],
  },
};

/**
 * Builds a provider-specific vision request. Returns the URL, headers and body
 * for a single `fetch`. Pure (no DB) so it can be unit-tested.
 */
export function buildVisionRequestBody(
  config: ResolvedVisionConfig,
  opts: { prompt: string; imageBase64?: string | null }
): { url: string; headers: Record<string, string>; body: unknown } {
  const provider = config.provider.trim().toLowerCase();

  if (provider === "google") {
    const input: unknown[] = [{ type: "text", text: opts.prompt }];
    if (opts.imageBase64) {
      input.push({
        type: "image",
        data: opts.imageBase64,
        mime_type: "image/jpeg",
      });
    }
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
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: GEMINI_ITEM_SCHEMA,
        },
        input,
      },
    };
  }

  // OpenAI-compatible (openai + deepseek)
  const content: unknown[] = [{ type: "text", text: opts.prompt }];
  if (opts.imageBase64) {
    const imageUrl: Record<string, unknown> = {
      url: `data:image/jpeg;base64,${opts.imageBase64}`,
    };
    if (provider === "deepseek") {
      imageUrl.detail = "low";
    }
    content.push({ type: "image_url", image_url: imageUrl });
  }

  const body: Record<string, unknown> = {
    model: config.model,
    temperature: config.temperature,
    max_tokens: config.maxTokens,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content }],
  };

  if (provider === "deepseek") {
    body.thinking = { type: "disabled" };
  }

  return {
    url: `${config.baseUrl.replace(/\/$/, "")}/chat/completions`,
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body,
  };
}

/**
 * Extracts the textual model output from a provider response.
 */
export function extractVisionContent(provider: string, json: unknown): string {
  const p = provider.trim().toLowerCase();
  const obj = json as Record<string, any> | null;
  if (!obj || typeof obj !== "object") return "";

  if (p === "google") {
    if (typeof obj.outputText === "string") return obj.outputText;
    if (typeof obj.output_text === "string") return obj.output_text;
    // Interactions API (v1beta2): { steps: [{ type: "model_output", content: [...] }] }
    if (Array.isArray(obj.steps)) {
      const text = obj.steps
        .filter((step: any) => step?.type === "model_output")
        .flatMap((step: any) => step?.content ?? [])
        .map((part: any) => (typeof part?.text === "string" ? part.text : ""))
        .join("");
      if (text) return text;
    }
    const parts = obj.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
      const text = parts
        .map((part: any) => (typeof part?.text === "string" ? part.text : ""))
        .join("");
      if (text) return text;
    }
    if (typeof obj.interaction?.output_text === "string") {
      return obj.interaction.output_text;
    }
    return "";
  }

  const content = obj.choices?.[0]?.message?.content;
  return typeof content === "string" ? content : JSON.stringify(content ?? "");
}

/**
 * Parses a terse JSON array of nutrition items from a raw model string.
 */
export function parseVisionNutritionJson(raw: string): VisionItem[] {
  const cleaned = raw.replace(/```(?:json)?/g, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) {
    throw new VisionUnavailableError();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned.slice(start, end + 1)) as unknown;
  } catch {
    throw new VisionUnavailableError();
  }

  if (!Array.isArray(parsed)) {
    throw new VisionUnavailableError();
  }

  return parsed
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null
    )
    .map((item) => ({
      name: typeof item.name === "string" ? item.name.trim() : "",
      weightGram: toNum(item.weightGram, 100),
      caloriesKkal: toNum(item.caloriesKkal),
      carbsGram: toNum(item.carbsGram),
      proteinGram: toNum(item.proteinGram),
      fatGram: toNum(item.fatGram),
      sugarGram: toNum(item.sugarGram),
      fiberGram: toNum(item.fiberGram),
    }))
    .filter((item) => item.name.length > 0);
}

export async function analyzeFoodPhoto(
  imageBase64: string
): Promise<PhotoAnalysis> {
  const config = await getResolvedVisionConfig();

  if (!config.isApiKeySet) {
    throw new VisionUnavailableError();
  }

  const request = buildVisionRequestBody(config, {
    prompt: config.systemPrompt,
    imageBase64,
  });

  let raw: string;
  try {
    const response = await fetch(request.url, {
      method: "POST",
      headers: request.headers,
      body: JSON.stringify(request.body),
    });

    if (!response.ok) {
      console.warn(`Vision upstream error (${response.status})`);
      throw new VisionUnavailableError();
    }

    const json = await response.json();
    raw = extractVisionContent(config.provider, json);
  } catch (error) {
    if (error instanceof VisionUnavailableError) throw error;
    console.warn("Vision upstream request failed:", error);
    throw new VisionUnavailableError();
  }

  const parsed = parseVisionNutritionJson(raw);
  if (parsed.length === 0) {
    throw new VisionUnavailableError();
  }

  const items: PhotoFoodItem[] = parsed.map((item) => ({
    foodId: null,
    foodName: item.name,
    weightGram: item.weightGram > 0 ? item.weightGram : 100,
    caloriesKkal: item.caloriesKkal,
    carbsGram: item.carbsGram,
    proteinGram: item.proteinGram,
    fatGram: item.fatGram,
    sugarGram: item.sugarGram,
    fiberGram: item.fiberGram,
    isEstimate: true,
  }));

  const totals = normalizeNutritionTotals(
    sumNutrition(
      items.map((item) => ({
        caloriesKkal: item.caloriesKkal,
        carbsGram: item.carbsGram,
        proteinGram: item.proteinGram,
        fatGram: item.fatGram,
        sugarGram: item.sugarGram,
        fiberGram: item.fiberGram,
      }))
    )
  );

  return { items, totals };
}
