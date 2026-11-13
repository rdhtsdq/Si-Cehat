import { asc, eq } from "drizzle-orm";
import { drizzleDb } from "../db";
import { foodItems } from "../db/schema";
import { getResolvedBotConfig } from "./bot-config";
import {
  matchFoodName,
  normalizeNutritionTotals,
  scaleNutrition,
  sumNutrition,
  type NutritionValues,
} from "./nutrition";

export class VisionUnavailableError extends Error {
  constructor(message = "Analisis foto tidak tersedia saat ini.") {
    super(message);
    this.name = "VisionUnavailableError";
  }
}

const GENERIC_FOOD: NutritionValues = {
  caloriesKkal: 120,
  carbsGram: 15,
  proteinGram: 5,
  fatGram: 4,
  sugarGram: 3,
  fiberGram: 2,
};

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

const VISION_PROMPT = [
  "Kamu adalah asisten gizi edukatif, bukan tenaga medis.",
  "Analisis foto makanan/minuman berikut. Sebutkan setiap makanan yang terlihat",
  "beserta perkiraan berat dalam gram (weightGram, angka saja).",
  "Jawab HANYA dengan array JSON tanpa teks lain, contoh:",
  '[{"name":"nasi putih","weightGram":150},{"name":"ayam goreng","weightGram":60}]',
  "Jika tidak yakin, tetap berikan estimasi terbaik. Jangan memberi diagnosis atau saran medis.",
].join(" ");

function toNutritionValues(
  food: typeof foodItems.$inferSelect
): NutritionValues {
  return {
    caloriesKkal: food.caloriesKkal,
    carbsGram: food.carbsGram,
    proteinGram: food.proteinGram,
    fatGram: food.fatGram,
    sugarGram: food.sugarGram,
    fiberGram: food.fiberGram,
  };
}

function parseVisionJson(raw: string): Array<{
  name: string;
  weightGram: number;
}> {
  const cleaned = raw.replace(/```(?:json)?/g, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) {
    throw new VisionUnavailableError();
  }

  const parsed = JSON.parse(cleaned.slice(start, end + 1)) as unknown;
  if (!Array.isArray(parsed)) {
    throw new VisionUnavailableError();
  }

  return parsed
    .filter((item): item is Record<string, unknown> => {
      return typeof item === "object" && item !== null;
    })
    .map((item) => ({
      name: typeof item.name === "string" ? item.name.trim() : "",
      weightGram:
        typeof item.weightGram === "number" && Number.isFinite(item.weightGram)
          ? item.weightGram
          : 100,
    }))
    .filter((item) => item.name.length > 0);
}

export async function analyzeFoodPhoto(
  imageBase64: string
): Promise<PhotoAnalysis> {
  const config = await getResolvedBotConfig();
  const model = process.env.VISION_MODEL || config.model;

  if (!config.isApiKeySet) {
    throw new VisionUnavailableError();
  }

  let raw: string;
  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 800,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: VISION_PROMPT },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      console.warn(`Vision upstream error (${response.status})`);
      throw new VisionUnavailableError();
    }

    const json = await response.json();
    const content = json.choices?.[0]?.message?.content;
    raw = typeof content === "string" ? content : JSON.stringify(content ?? "");
  } catch (error) {
    if (error instanceof VisionUnavailableError) throw error;
    console.warn("Vision upstream request failed:", error);
    throw new VisionUnavailableError();
  }

  const parsed = parseVisionJson(raw);
  if (parsed.length === 0) {
    throw new VisionUnavailableError();
  }

  const catalog = await drizzleDb
    .select()
    .from(foodItems)
    .where(eq(foodItems.isActive, true))
    .orderBy(asc(foodItems.name));

  const items: PhotoFoodItem[] = parsed.map((item) => {
    const index = matchFoodName(catalog, item.name);
    const food = index >= 0 ? catalog[index] : null;
    const grams = item.weightGram > 0 ? item.weightGram : 100;
    const values = scaleNutrition(
      food ? toNutritionValues(food) : GENERIC_FOOD,
      grams
    );

    return {
      foodId: food?.id ?? null,
      foodName: food?.name ?? item.name,
      weightGram: grams,
      caloriesKkal: values.caloriesKkal,
      carbsGram: values.carbsGram,
      proteinGram: values.proteinGram,
      fatGram: values.fatGram,
      sugarGram: values.sugarGram,
      fiberGram: values.fiberGram,
      isEstimate: !food,
    };
  });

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
