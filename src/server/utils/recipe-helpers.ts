export interface RawRecipeRow {
  id: string;
  title: string;
  category: string;
  description: string;
  caloriesKkal: number;
  carbsGram: number;
  proteinGram: number;
  fatGram: number;
  fiberGram: number;
  sugarGram: number;
  imageUrl: string | null;
  ingredients?: string | string[] | null;
  instructions?: string | string[] | null;
}

export interface SerializedRecipe {
  id: string;
  title: string;
  category: string;
  description: string;
  caloriesKkal: number;
  carbsGram: number;
  proteinGram: number;
  fatGram: number;
  fiberGram: number;
  sugarGram: number;
  imageUrl: string | null;
  ingredients: string[];
  instructions: string[];
}

export function normalizeRecipeCategory(
  raw?: string | null
): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === "semua") return undefined;
  if (trimmed === "cemilan") return "camilan";
  return trimmed;
}

export function parseRecipeJsonList(
  raw?: string | string[] | null
): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  const trimmed = raw.trim();
  if (!trimmed) return [];
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean);
    }
    return [trimmed];
  } catch {
    return [trimmed];
  }
}

export function serializeRecipe(row: RawRecipeRow): SerializedRecipe {
  return {
    id: row.id,
    title: row.title,
    category: normalizeRecipeCategory(row.category) ?? "makanan",
    description: row.description,
    caloriesKkal: row.caloriesKkal,
    carbsGram: row.carbsGram,
    proteinGram: row.proteinGram,
    fatGram: row.fatGram,
    fiberGram: row.fiberGram,
    sugarGram: row.sugarGram,
    imageUrl: row.imageUrl ?? null,
    ingredients: parseRecipeJsonList(row.ingredients),
    instructions: parseRecipeJsonList(row.instructions),
  };
}
