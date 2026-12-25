import { describe, expect, it } from "bun:test";
import { apiApp } from "../app";
import {
  normalizeRecipeCategory,
  parseRecipeJsonList,
  serializeRecipe,
} from "../utils/recipe-helpers";

describe("recipe-helpers", () => {
  it("normalizes recipe categories including legacy cemilan spelling", () => {
    expect(normalizeRecipeCategory("Cemilan")).toBe("camilan");
    expect(normalizeRecipeCategory("cemilan")).toBe("camilan");
    expect(normalizeRecipeCategory("CAMILAN")).toBe("camilan");
    expect(normalizeRecipeCategory("Makanan")).toBe("makanan");
    expect(normalizeRecipeCategory("Minuman")).toBe("minuman");
    expect(normalizeRecipeCategory("Semua")).toBeUndefined();
    expect(normalizeRecipeCategory("  ")).toBeUndefined();
    expect(normalizeRecipeCategory(undefined)).toBeUndefined();
  });

  it("parses JSON string arrays and falls back safely for plain strings", () => {
    expect(parseRecipeJsonList('["Tahu 2 potong","Wortel 50 gr"]')).toEqual([
      "Tahu 2 potong",
      "Wortel 50 gr",
    ]);
    expect(parseRecipeJsonList(["Bayam", "Jagung"])).toEqual([
      "Bayam",
      "Jagung",
    ]);
    expect(parseRecipeJsonList("Kukus 10 menit")).toEqual(["Kukus 10 menit"]);
    expect(parseRecipeJsonList("")).toEqual([]);
    expect(parseRecipeJsonList(null)).toEqual([]);
  });

  it("serializes a DB recipe row with parsed ingredients, instructions, and normalized category", () => {
    const serialized = serializeRecipe({
      id: "rec-1",
      title: "Klepon Modifikasi Rendah Gula",
      category: "cemilan",
      description: "Kue tradisional rendah gula.",
      caloriesKkal: 150,
      carbsGram: 29,
      proteinGram: 2,
      fatGram: 3,
      fiberGram: 1,
      sugarGram: 5,
      imageUrl: "https://example.com/klepon.jpg",
      ingredients: JSON.stringify(["Tepung ketan 100 gr", "Gula aren 10 gr"]),
      instructions: JSON.stringify(["Bentuk bulat", "Rebus hingga mengapung"]),
    });

    expect(serialized.category).toBe("camilan");
    expect(serialized.ingredients).toEqual([
      "Tepung ketan 100 gr",
      "Gula aren 10 gr",
    ]);
    expect(serialized.instructions).toEqual([
      "Bentuk bulat",
      "Rebus hingga mengapung",
    ]);
    expect(serialized.sugarGram).toBe(5);
  });
});

describe("API CORS support for cross-origin mobile web", () => {
  it("returns Access-Control-Allow-Origin on API requests with Origin header", async () => {
    const res = await apiApp.request("http://localhost/api/health", {
      headers: {
        Origin: "https://app.sicehat.id",
      },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe(
      "https://app.sicehat.id"
    );
  });

  it("handles preflight OPTIONS requests for /api/recipes", async () => {
    const res = await apiApp.request("http://localhost/api/recipes", {
      method: "OPTIONS",
      headers: {
        Origin: "https://app.sicehat.id",
        "Access-Control-Request-Method": "GET",
      },
    });

    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe(
      "https://app.sicehat.id"
    );
  });
});
