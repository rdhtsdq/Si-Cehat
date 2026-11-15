import { eq } from "drizzle-orm";
import { drizzleDb } from "../db";
import { botConfigs } from "../db/schema";
import { dailyAssistantSystemPrompt } from "@/lib/chat";
import { getServerEnv } from "../env";

export type BotProvider = "openai" | "deepseek" | "google" | "gemini-openai";

const KNOWN_PROVIDERS: BotProvider[] = [
  "openai",
  "deepseek",
  "google",
  "gemini-openai",
];

export function normalizeBotProvider(provider: string | null | undefined): BotProvider {
  const normalized = (provider || "").trim().toLowerCase();
  return (KNOWN_PROVIDERS as string[]).includes(normalized)
    ? (normalized as BotProvider)
    : "openai";
}

export interface BotProviderPreset {
  baseUrl: string;
  model: string;
}

export const BOT_PRESETS: Record<BotProvider, BotProviderPreset> = {
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-chat",
  },
  google: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/interactions",
    model: "gemini-4-hydrogen",
  },
  // Gemini via the OpenAI-compatible REST surface (free-tier friendly).
  "gemini-openai": {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-3.1-flash-lite",
  },
};

export function resolveBotPreset(provider: string): BotProviderPreset {
  return BOT_PRESETS[normalizeBotProvider(provider)];
}

function resolveEnvBotKey(provider: BotProvider): string {
  const env = getServerEnv();
  if (provider === "deepseek") {
    return env.DEEPSEEK_API_KEY || env.AI_API_KEY;
  }
  if (provider === "google" || provider === "gemini-openai") {
    return env.GEMINI_API_KEY || env.AI_API_KEY;
  }
  return env.AI_API_KEY;
}

export interface ResolvedBotConfig {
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

export function maskApiKey(key: string | null | undefined): string {
  if (!key) return "";
  const trimmed = key.trim();
  if (trimmed.length <= 8) return "••••••••";
  const start = trimmed.slice(0, 7);
  const end = trimmed.slice(-4);
  return `${start}••••••••${end}`;
}

export async function getResolvedBotConfig(): Promise<ResolvedBotConfig> {
  const env = getServerEnv();
  const envProvider: BotProvider = "openai";
  const envPreset = BOT_PRESETS[envProvider];
  const envBaseUrl = (env.AI_BASE_URL || envPreset.baseUrl).replace(/\/$/, "");
  const envApiKey = resolveEnvBotKey(envProvider);
  const envModel = env.AI_MODEL || envPreset.model;

  try {
    const [record] = await drizzleDb
      .select()
      .from(botConfigs)
      .where(eq(botConfigs.id, "default"))
      .limit(1);

    if (record) {
      const provider = normalizeBotProvider(record.provider);
      const preset = BOT_PRESETS[provider];
      const recordBaseUrl = record.baseUrl?.trim();
      const activeApiKey =
        record.apiKey && record.apiKey.trim().length > 0
          ? record.apiKey
          : resolveEnvBotKey(provider);
      const activeBaseUrl = (
        recordBaseUrl && recordBaseUrl.length > 0 ? recordBaseUrl : preset.baseUrl
      ).replace(/\/$/, "");
      const activeModel =
        record.model && record.model.trim().length > 0
          ? record.model
          : preset.model;
      const activeSystemPrompt =
        record.systemPrompt && record.systemPrompt.trim().length > 0
          ? record.systemPrompt
          : dailyAssistantSystemPrompt;

      return {
        provider,
        model: activeModel,
        baseUrl: activeBaseUrl,
        apiKey: activeApiKey,
        systemPrompt: activeSystemPrompt,
        temperature: record.temperature ?? 0.5,
        maxTokens: record.maxTokens ?? 300,
        isDbOverride: true,
        isApiKeySet: Boolean(activeApiKey && activeApiKey.length > 0),
      };
    }
  } catch (err) {
    console.error("Failed to read botConfig from database, using env fallback:", err);
  }

  return {
    provider: envProvider,
    model: envModel,
    baseUrl: envBaseUrl,
    apiKey: envApiKey,
    systemPrompt: dailyAssistantSystemPrompt,
    temperature: 0.5,
    maxTokens: 300,
    isDbOverride: false,
    isApiKeySet: Boolean(envApiKey && envApiKey.length > 0),
  };
}
