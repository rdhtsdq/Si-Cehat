import { describe, expect, it } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  VEGETABLES,
  QUIZ_QUESTIONS,
  generatePlateMission,
} from "../../../public/kebun-gizi/nutritionData.js";

describe("Kebun Gizi Pixel static assets & nutrition data", () => {
  it("contains all required modular vanilla JS/HTML/CSS files", () => {
    const dir = join(process.cwd(), "public/kebun-gizi");
    for (const file of [
      "index.html",
      "style.css",
      "nutritionData.js",
      "audio.js",
      "sprites.js",
      "garden.js",
      "main.js",
    ]) {
      expect(existsSync(join(dir, file))).toBe(true);
    }
  });

  it("defines 10 distinct vegetables covering leafy, vine, and stalk sprout types", () => {
    expect(VEGETABLES).toHaveLength(10);
    const ids = new Set(VEGETABLES.map((v) => v.id));
    expect(ids.size).toBe(10);

    const sproutTypes = new Set(VEGETABLES.map((v) => v.sproutType));
    expect(sproutTypes.has("leafy")).toBe(true);
    expect(sproutTypes.has("vine")).toBe(true);
    expect(sproutTypes.has("stalk")).toBe(true);

    for (const veg of VEGETABLES) {
      expect(veg.nutrients.length).toBeGreaterThanOrEqual(2);
      expect(veg.benefit.length).toBeGreaterThan(10);
      expect(veg.tip.length).toBeGreaterThan(10);
    }
  });

  it("defines 10 valid 3-option nutrition quiz questions and 3-veg plate missions", () => {
    expect(QUIZ_QUESTIONS.length).toBeGreaterThanOrEqual(10);
    for (const q of QUIZ_QUESTIONS) {
      expect(q.options).toHaveLength(3);
      expect(q.answerIndex).toBeGreaterThanOrEqual(0);
      expect(q.answerIndex).toBeLessThan(3);
    }

    const mission = generatePlateMission();
    expect(mission).toHaveLength(3);
    expect(new Set(mission).size).toBe(3);
  });
});
