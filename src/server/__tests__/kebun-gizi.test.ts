import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

interface QuizQuestion {
  question: string;
  options: [string, string, string];
  answerIndex: number;
  explanation: string;
}

interface Vegetable {
  id: string;
  name: string;
  sproutType: string;
  nutrients: string[];
  benefit: string;
  tip: string;
}

function loadKebunGiziData(): {
  VEGETABLES: Vegetable[];
  QUIZ_QUESTIONS: QuizQuestion[];
  generatePlateMission: (prev?: string[]) => string[];
} {
  const src = readFileSync(
    join(process.cwd(), "public/kebun-gizi/nutritionData.js"),
    "utf8",
  );
  const sandbox: Record<string, unknown> = { window: {} };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(src, sandbox, { filename: "nutritionData.js" });
  return sandbox.KebunGizi as {
    VEGETABLES: Vegetable[];
    QUIZ_QUESTIONS: QuizQuestion[];
    generatePlateMission: (prev?: string[]) => string[];
  };
}

describe("Kebun Gizi Pixel static assets & nutrition data", () => {
  it("contains all required modular vanilla JS/HTML/CSS files without ESM CORS traps", () => {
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

    const html = readFileSync(join(dir, "index.html"), "utf8");
    expect(html.includes('type="module"')).toBe(false);
    expect(html.includes("./main.js")).toBe(true);

    for (const jsFile of [
      "nutritionData.js",
      "audio.js",
      "sprites.js",
      "garden.js",
      "main.js",
    ]) {
      const code = readFileSync(join(dir, jsFile), "utf8");
      expect(() => new vm.Script(code, { filename: jsFile })).not.toThrow();
    }
  });

  it("defines 10 distinct vegetables covering leafy, vine, and stalk sprout types", () => {
    const { VEGETABLES } = loadKebunGiziData();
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

  it("defines 10 valid 3-option nutrition quiz questions with varied answer indices and 3-veg plate missions", () => {
    const { QUIZ_QUESTIONS, generatePlateMission } = loadKebunGiziData();
    expect(QUIZ_QUESTIONS.length).toBeGreaterThanOrEqual(10);

    const answerIndices = new Set<number>();
    for (const q of QUIZ_QUESTIONS) {
      expect(q.options).toHaveLength(3);
      expect(q.answerIndex).toBeGreaterThanOrEqual(0);
      expect(q.answerIndex).toBeLessThan(3);
      answerIndices.add(q.answerIndex);
    }
    expect(answerIndices.size).toBe(3);

    const mission = generatePlateMission();
    expect(mission).toHaveLength(3);
    expect(new Set(mission).size).toBe(3);
  });

  it("includes all 53 Dapur Nusantara art WebP files and 32 dish WebP files", () => {
    const expectedArtKeys = [
      "tempe", "rice", "chicken", "fish", "tomato", "egg", "carrot", "corn",
      "tofu", "spinach", "broccoli", "potato", "milk", "banana", "apple", "strawberry",
      "s_santan", "s_serai", "s_telurr", "s_lontong", "s_lengkuas", "s_putih",
      "s_cabai", "s_bawang", "s_kunyit", "s_selada", "s_nanas", "s_kangkung",
      "s_kacang", "s_kelapa", "s_seledri", "s_kacangpanjang", "s_kemangi",
      "s_salam", "s_adonan", "s_labu", "s_pepaya", "s_kol", "s_jeruk",
      "s_pandan", "s_bengkuang", "s_rawit", "s_nasimerah", "s_bumburujak",
      "s_buncis", "s_asam", "s_jahe", "s_gula", "s_mangga", "s_timun", "s_saus",
      "sutil", "kunyitmangkuk",
    ];
    const expectedDishKeys = [
      "tempoyak", "betutu", "choipan", "soka", "woku", "bulayak", "sagusep",
      "rendang", "gulai", "juhu", "cincane", "binte", "gethuk", "pepes",
      "lilit", "gado", "urap", "asem", "bening", "soto", "papeda", "kolak",
      "rawon", "piring", "sagupotong", "bubur", "rujak", "tumpeng", "pindang",
      "palubasa", "bau", "pala",
    ];

    expect(expectedArtKeys).toHaveLength(53);
    expect(expectedDishKeys).toHaveLength(32);

    const artDir = join(process.cwd(), "public/kebun-gizi/assets/art");
    for (const key of expectedArtKeys) {
      const filePath = join(artDir, `${key}.webp`);
      expect(existsSync(filePath)).toBe(true);
      expect(statSync(filePath).size).toBeGreaterThan(1000);
    }

    const dishDir = join(process.cwd(), "public/kebun-gizi/assets/dishes");
    for (const key of expectedDishKeys) {
      const filePath = join(dishDir, `${key}.webp`);
      expect(existsSync(filePath)).toBe(true);
      expect(statSync(filePath).size).toBeGreaterThan(1000);
    }
  });
});
