import { eq } from "drizzle-orm";
import { drizzleDb } from "../db";
import { visionConfigs } from "../db/schema";
import { getServerEnv } from "../env";

export type VisionProvider = "openai" | "deepseek" | "google" | "gemini-openai";

export const DEFAULT_VISION_PROMPT = [
  "Analisis foto makanan/minuman.",
  "Keluarkan HANYA array JSON tanpa teks lain.",
  "Setiap item berisi:",
  '{"name": string, "weightGram": number, "caloriesKkal": number,',
  '"carbsGram": number, "proteinGram": number, "fatGram": number,',
  '"sugarGram": number, "fiberGram": number}.',
  "Estimasi berat dalam gram dan nilai gizi per item.",
  "Jangan memberi diagnosis atau saran medis.",
].join(" ");

export interface VisionProviderPreset {
  baseUrl: string;
  model: string;
}

export const VISION_PRESETS: Record<VisionProvider, VisionProviderPreset> = {
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-flash",
  },
  google: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/interactions",
    model: "gemini-4-hydrogen",
  },
  // Gemini via the OpenAI-compatible REST surface. Free-tier friendly
  // (e.g. gemini-3.1-flash-lite) and reuses the OpenAI chat/completions path.
  "gemini-openai": {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-3.1-flash-lite",
  },
};

export function resolveVisionPreset(provider: string): VisionProviderPreset {
  const normalized = provider.trim().toLowerCase();
  if (
    normalized === "deepseek" ||
    normalized === "google" ||
    normalized === "gemini-openai"
  ) {
    return VISION_PRESETS[normalized];
  }
  return VISION_PRESETS.openai;
}

function resolveEnvVisionKey(provider: string): string {
  const env = getServerEnv();
  const normalized = provider.trim().toLowerCase();
  if (normalized === "deepseek") {
    return env.DEEPSEEK_API_KEY || env.VISION_API_KEY || env.AI_API_KEY;
  }
  if (normalized === "google" || normalized === "gemini-openai") {
    return env.GEMINI_API_KEY || env.VISION_API_KEY || env.AI_API_KEY;
  }
  return env.VISION_API_KEY || env.AI_API_KEY;
}

export interface ResolvedVisionConfig {
  provider: string;
  model: string;
  baseUrl: string;
  apiKey: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  isDbOverride: boolean;
  isApiKeySet: boolean;
}

export async function getResolvedVisionConfig(): Promise<ResolvedVisionConfig> {
  const env = getServerEnv();
  const preset = resolveVisionPreset(env.VISION_PROVIDER || "openai");
  const envBaseUrl = env.VISION_BASE_URL?.trim() || preset.baseUrl;
  const envModel = env.VISION_MODEL?.trim() || preset.model;
  const envApiKey = resolveEnvVisionKey(env.VISION_PROVIDER || "openai");

  try {
    const [record] = await drizzleDb
      .select()
      .from(visionConfigs)
      .where(eq(visionConfigs.id, "default"))
      .limit(1);

    if (record) {
      const provider = record.provider?.trim() || "openai";
      const recordPreset = resolveVisionPreset(provider);
      const activeApiKey =
        record.apiKey && record.apiKey.trim().length > 0
          ? record.apiKey
          : envApiKey;
      const activeBaseUrl =
        record.baseUrl && record.baseUrl.trim().length > 0
          ? record.baseUrl.replace(/\/$/, "")
          : envBaseUrl;
      const activeModel =
        record.model && record.model.trim().length > 0
          ? record.model
          : recordPreset.model;

      return {
        provider,
        model: activeModel,
        baseUrl: activeBaseUrl,
        apiKey: activeApiKey,
        systemPrompt: record.systemPrompt || DEFAULT_VISION_PROMPT,
        temperature: record.temperature ?? 0.1,
        maxTokens: record.maxTokens ?? 400,
        isDbOverride: true,
        isApiKeySet: Boolean(activeApiKey && activeApiKey.length > 0),
      };
    }
  } catch (err) {
    console.error(
      "Failed to read visionConfig from database, using env fallback:",
      err
    );
  }

  return {
    provider: env.VISION_PROVIDER || "openai",
    model: envModel,
    baseUrl: envBaseUrl.replace(/\/$/, ""),
    apiKey: envApiKey,
    systemPrompt: DEFAULT_VISION_PROMPT,
    temperature: 0.1,
    maxTokens: 400,
    isDbOverride: false,
    isApiKeySet: Boolean(envApiKey && envApiKey.length > 0),
  };
}
