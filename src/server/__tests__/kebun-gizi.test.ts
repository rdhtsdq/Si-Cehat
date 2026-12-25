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
  category: "sayur" | "bumbu";
  sproutType: string;
  accent: string;
  points: number;
  sellPrice: number;
  buyPrice: number;
  artKey: string;
  nutrients: string[];
  benefit: string;
  tip: string;
}

function loadKebunGiziModules(files: string[]): Record<string, unknown> {
  const sandbox: Record<string, unknown> = { window: {} };
  sandbox.globalThis = sandbox;
  for (const file of files) {
    const src = readFileSync(join(process.cwd(), "public/kebun-gizi", file), "utf8");
    vm.runInNewContext(src, sandbox, { filename: file });
  }
  return sandbox.KebunGizi as Record<string, unknown>;
}

function loadKebunGiziData(): {
  GARDEN_CROPS: Vegetable[];
  VEGETABLES: Vegetable[];
  VEGETABLE_MAP: Record<string, Vegetable>;
  QUIZ_QUESTIONS: QuizQuestion[];
  generatePlateMission: (prev?: string[]) => string[];
} {
  return loadKebunGiziModules(["nutritionData.js"]) as {
    GARDEN_CROPS: Vegetable[];
    VEGETABLES: Vegetable[];
    VEGETABLE_MAP: Record<string, Vegetable>;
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
      "recipesData.js",
      "artEngine.js",
      "audio.js",
      "sprites.js",
      "garden.js",
      "market.js",
      "kitchen.js",
      "main.js",
    ]) {
      expect(existsSync(join(dir, file))).toBe(true);
    }

    const html = readFileSync(join(dir, "index.html"), "utf8");
    expect(html.includes('type="module"')).toBe(false);
    expect(html.includes('id="status-banner"')).toBe(false);
    expect(html.includes("./main.js")).toBe(true);

    for (const jsFile of [
      "nutritionData.js",
      "recipesData.js",
      "artEngine.js",
      "audio.js",
      "sprites.js",
      "garden.js",
      "market.js",
      "kitchen.js",
      "main.js",
    ]) {
      const code = readFileSync(join(dir, jsFile), "utf8");
      expect(() => new vm.Script(code, { filename: jsFile })).not.toThrow();
    }
  });

  it("defines 14 Nusantara-compatible garden crops covering sayur, bumbu, and all sprout types with valid WebP art keys", () => {
    const { GARDEN_CROPS, VEGETABLES, VEGETABLE_MAP } = loadKebunGiziData();
    const expectedIds = [
      "bayam", "kangkung", "wortel", "tomat", "jagung", "labu", "kacangpanjang", "timun",
      "cabai", "bawang", "kemangi", "serai", "kunyit", "jahe",
    ];

    expect(GARDEN_CROPS).toHaveLength(14);
    expect(VEGETABLES).toBe(GARDEN_CROPS);
    expect(GARDEN_CROPS.map((v) => v.id)).toEqual(expectedIds);

    const sproutTypes = new Set(GARDEN_CROPS.map((v) => v.sproutType));
    expect(sproutTypes.has("leafy")).toBe(true);
    expect(sproutTypes.has("vine")).toBe(true);
    expect(sproutTypes.has("stalk")).toBe(true);

    const categories = new Set(GARDEN_CROPS.map((v) => v.category));
    expect(categories.has("sayur")).toBe(true);
    expect(categories.has("bumbu")).toBe(true);

    const artDir = join(process.cwd(), "public/kebun-gizi/assets/art");
    for (const crop of GARDEN_CROPS) {
      expect(VEGETABLE_MAP[crop.id]).toBe(crop);
      expect(crop.sellPrice).toBeGreaterThan(0);
      expect(crop.buyPrice).toBeGreaterThan(crop.sellPrice);
      expect(existsSync(join(artDir, `${crop.artKey}.webp`))).toBe(true);
      expect(crop.nutrients.length).toBeGreaterThanOrEqual(2);
      expect(crop.benefit.length).toBeGreaterThan(10);
      expect(crop.tip.length).toBeGreaterThan(10);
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

  it("defines all 31 Dapur Nusantara recipes, 51 ingredients, and 100% garden-crop compatibility", () => {
    const kg = loadKebunGiziModules(["nutritionData.js", "recipesData.js"]) as any;
    expect(kg.RECIPES).toHaveLength(31);
    expect(kg.INGREDIENTS).toHaveLength(51);

    const dishDir = join(process.cwd(), "public/kebun-gizi/assets/dishes");
    const usedInRecipes = new Set<string>();

    for (const recipe of kg.RECIPES) {
      expect(recipe.desk.length).toBeGreaterThan(10);
      expect(existsSync(join(dishDir, `${recipe.dishArtKey}.webp`))).toBe(true);
      const reqs: string[] = kg.getRecipeRequiredIngredients(recipe);
      expect(reqs.length).toBeGreaterThanOrEqual(4);
      for (const ingId of reqs) {
        expect(kg.INGREDIENT_MAP[ingId]).toBeDefined();
        usedInRecipes.add(ingId);
      }
    }

    for (const crop of kg.GARDEN_CROPS) {
      expect(usedInRecipes.has(crop.id)).toBe(true);
      const ing = kg.INGREDIENT_MAP[crop.id];
      expect(ing.plantable).toBe(true);
      expect(ing.sellPrice).toBe(crop.sellPrice);
      expect(ing.buyPrice).toBe(crop.buyPrice);
    }
  });

  it("enforces economy invariants for selling, buying, batch recipe shopping, and atomic cooking consumption", () => {
    const kg = loadKebunGiziModules(["nutritionData.js", "recipesData.js"]) as any;
    const state: { coins: number; inventory: Record<string, number> } = {
      coins: 30,
      inventory: { bayam: 2, jagung: 1, wortel: 1 },
    };

    // Invalid sell rejected
    expect(kg.sellCrop(state, "bayam", 0).ok).toBe(false);
    expect(kg.sellCrop(state, "bayam", 5).ok).toBe(false);
    expect(kg.sellCrop(state, "ayam", 1).ok).toBe(false);
    expect(state.coins).toBe(30);
    expect(state.inventory.bayam).toBe(2);

    // Valid sell adds coins & reduces stock
    const sold = kg.sellCrop(state, "bayam", 1);
    expect(sold.ok).toBe(true);
    expect(sold.earnedCoins).toBe(kg.VEGETABLE_MAP.bayam.sellPrice);
    expect(state.inventory.bayam).toBe(1);
    expect(state.coins).toBe(30 + kg.VEGETABLE_MAP.bayam.sellPrice);

    // Invalid buy rejected without mutating coins/inventory
    expect(kg.buyIngredient(state, "daging", 0).ok).toBe(false);
    expect(kg.buyIngredient(state, "daging", 10).ok).toBe(false);
    expect(state.inventory.daging ?? 0).toBe(0);

    // Sayur Bening Bayam needs: bayam, jagung, wortel, bawang, salam, jahe
    // Already have bayam, jagung, wortel -> missing bawang (25), salam (16), jahe (26) = 67 coins
    const bening = kg.RECIPE_MAP.bening;
    expect(kg.canCookRecipe(bening, state.inventory)).toBe(false);
    const missing = kg.getMissingIngredients(bening, state.inventory);
    expect(missing.map((m: any) => m.id)).toEqual(["bawang", "salam", "jahe"]);

    // Atomic batch purchase fails cleanly when coins insufficient
    const coinsBefore = state.coins;
    const failBatch = kg.buyMissingForRecipe(state, "bening");
    expect(failBatch.ok).toBe(false);
    expect(failBatch.reason).toBe("insufficient_coins");
    expect(state.coins).toBe(coinsBefore);
    expect(state.inventory.bawang ?? 0).toBe(0);

    // Give enough coins and buy batch
    state.coins = 100;
    const okBatch = kg.buyMissingForRecipe(state, "bening");
    expect(okBatch.ok).toBe(true);
    expect(okBatch.boughtIds).toEqual(["bawang", "salam", "jahe"]);
    expect(state.coins).toBe(100 - okBatch.spentCoins);
    expect(kg.canCookRecipe(bening, state.inventory)).toBe(true);

    // Consume on cooking completion decrements each required ingredient by 1
    const consumed = kg.consumeRecipeIngredients(state, "bening");
    expect(consumed.ok).toBe(true);
    for (const id of kg.getRecipeRequiredIngredients(bening)) {
      expect(state.inventory[id]).toBe(0);
    }

    // Second consume fails cleanly and never goes negative
    const secondConsume = kg.consumeRecipeIngredients(state, "bening");
    expect(secondConsume.ok).toBe(false);
    for (const id of kg.getRecipeRequiredIngredients(bening)) {
      expect(state.inventory[id]).toBe(0);
    }
  });

  it("safely migrates legacy kebun-gizi-pixel-v1 state dropping removed crop IDs", () => {
    const kg = loadKebunGiziModules(["nutritionData.js", "recipesData.js"]) as any;
    const legacyV1 = {
      points: 185,
      harvestedIds: ["wortel", "brokoli", "bayam", "paprika"],
      missionIds: ["brokoli", "terong", "wortel"],
      missionCompletedIds: ["brokoli", "wortel"],
      plots: [
        { vegId: "wortel", stage: 3, watered: true, growTimer: 0 },
        { vegId: "brokoli", stage: 2, watered: true, growTimer: 1.5 },
        { vegId: "bayam", stage: 1, watered: false, growTimer: 0 },
      ],
    };

    const migrated = kg.migrateState(null, legacyV1);
    expect(migrated.points).toBe(185);
    expect(migrated.coins).toBe(30);
    expect(migrated.harvestedIds).toEqual(["wortel", "bayam"]);
    expect(migrated.plots).toHaveLength(12);
    expect(migrated.plots[0].vegId).toBe("wortel");
    expect(migrated.plots[1].vegId).toBeNull();
    expect(migrated.plots[2].vegId).toBe("bayam");
    expect(migrated.missionIds).toHaveLength(3);
    for (const id of migrated.missionIds) {
      expect(kg.VEGETABLE_MAP[id]).toBeDefined();
    }
    expect(migrated.inventory).toEqual({});
    expect(migrated.recipeStars).toEqual({});
  });

  it("loads artEngine with valid WebP mappings, procedural fallbacks, and safe rendering when images are unloaded", () => {
    const noopCtx = {
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      scale() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      bezierCurveTo() {},
      quadraticCurveTo() {},
      ellipse() {},
      arc() {},
      roundRect() {},
      rect() {},
      fill() {},
      stroke() {},
      clip() {},
      fillRect() {},
      clearRect() {},
      drawImage() {},
      fillText() {},
      setLineDash() {},
      createLinearGradient() {
        return { addColorStop() {} };
      },
    };
    const fakeDocument = {
      createElement() {
        return {
          width: 0,
          height: 0,
          getContext() {
            return noopCtx;
          },
        };
      },
    };
    class UnloadedImage {
      complete = false;
      naturalWidth = 0;
      naturalHeight = 0;
      src = "";
      addEventListener() {}
    }

    const sandbox: Record<string, unknown> = {
      window: {},
      document: fakeDocument,
      Image: UnloadedImage,
    };
    sandbox.globalThis = sandbox;
    for (const file of ["nutritionData.js", "recipesData.js", "artEngine.js"]) {
      const src = readFileSync(join(process.cwd(), "public/kebun-gizi", file), "utf8");
      vm.runInNewContext(src, sandbox, { filename: file });
    }
    const kg = sandbox.KebunGizi as any;
    const art = kg.ArtEngine;
    expect(art).toBeDefined();
    expect(art.ART_KEYS).toHaveLength(53);
    expect(art.DISH_KEYS).toHaveLength(32);

    const artDir = join(process.cwd(), "public/kebun-gizi/assets/art");
    for (const key of Object.values(art.PAKAI) as string[]) {
      expect(existsSync(join(artDir, `${key}.webp`))).toBe(true);
    }

    for (const nonWebp of [
      "daging", "kepiting", "kluwek", "pala", "rotan", "singkong", "tauge", "tempoyak", "ubi",
    ]) {
      expect(Array.isArray(art.BAHAN[nonWebp])).toBe(true);
    }

    // Review Focus #2: calling drawIngredient / drawDish while images have naturalWidth === 0 must not throw
    expect(() => art.drawIngredient(noopCtx, "bayam", 100, 100, 1, 0)).not.toThrow();
    expect(() => art.drawIngredient(noopCtx, "daging", 100, 100, 1, 0)).not.toThrow();
    expect(() => art.drawDish(noopCtx, kg.RECIPE_MAP.bening, 150, 150, 296, 296, 1)).not.toThrow();
  });

  it("renders mobile portrait 3x4 garden with accurate scaled hitTestPlot and new economy/cooking audio SFX", () => {
    const noopCtx = {
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      scale() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      bezierCurveTo() {},
      quadraticCurveTo() {},
      ellipse() {},
      arc() {},
      roundRect() {},
      rect() {},
      fill() {},
      stroke() {},
      clip() {},
      fillRect() {},
      clearRect() {},
      drawImage() {},
      fillText() {},
      setLineDash() {},
      createLinearGradient() {
        return { addColorStop() {} };
      },
    };
    const fakeDocument = {
      createElement() {
        return {
          width: 0,
          height: 0,
          getContext() {
            return noopCtx;
          },
        };
      },
    };
    class UnloadedImage {
      complete = false;
      naturalWidth = 0;
      naturalHeight = 0;
      src = "";
      addEventListener() {}
    }

    const sandbox: Record<string, unknown> = {
      window: {},
      document: fakeDocument,
      Image: UnloadedImage,
    };
    sandbox.globalThis = sandbox;
    for (const file of [
      "nutritionData.js",
      "recipesData.js",
      "artEngine.js",
      "audio.js",
      "sprites.js",
      "garden.js",
    ]) {
      const src = readFileSync(join(process.cwd(), "public/kebun-gizi", file), "utf8");
      vm.runInNewContext(src, sandbox, { filename: file });
    }
    const kg = sandbox.KebunGizi as any;
    expect(kg.LOGICAL_W).toBe(720);
    expect(kg.LOGICAL_H).toBe(840);
    expect(kg.GRID_COLS).toBe(3);
    expect(kg.GRID_ROWS).toBe(4);
    expect(kg.SPRITE_SIZE).toBe(64);
    expect(kg.HUD_ICON_SIZE).toBe(32);

    // Mock scaled canvas rect (quarter scale of 720x840 -> 180x210 at offset 20, 60)
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext() {
        return noopCtx;
      },
      getBoundingClientRect() {
        return { left: 20, top: 60, width: 180, height: 210 };
      },
    };

    const sprites = new kg.SpriteCache();
    expect(sprites.seedMound.width).toBe(64);
    expect(sprites.seedMound.height).toBe(64);
    expect(sprites.sprouts.leafy.width).toBe(64);
    expect(sprites.sprouts.vine.height).toBe(64);
    expect(sprites.youngShoots.bayam.width).toBe(64);
    expect(sprites.farmerAvatar.width).toBe(32);
    expect(sprites.farmerAvatar.height).toBe(32);
    expect(sprites.waterTool.width).toBe(32);
    expect(sprites.harvestTool.height).toBe(32);
    expect(sprites.bookIcon.width).toBe(32);
    expect(sprites.quizIcon.width).toBe(32);
    expect(sprites.soundOnIcon.width).toBe(32);
    expect(sprites.soundOffIcon.width).toBe(32);
    expect(sprites.navGardenIcon.width).toBe(32);
    expect(sprites.navMarketIcon.width).toBe(32);
    expect(sprites.navKitchenIcon.width).toBe(32);
    expect(sprites.starIcon.width).toBe(24);
    expect(sprites.coinIcon.width).toBe(24);

    const renderer = new kg.GardenRenderer(mockCanvas, sprites);
    const p0 = renderer.getPlotRect(0);
    const p11 = renderer.getPlotRect(11);

    // Center of plot 0 & plot 11 in client coordinates
    expect(
      renderer.hitTestPlot(20 + (p0.x + p0.w / 2) * 0.25, 60 + (p0.y + p0.h / 2) * 0.25),
    ).toBe(0);
    expect(
      renderer.hitTestPlot(20 + (p11.x + p11.w / 2) * 0.25, 60 + (p11.y + p11.h / 2) * 0.25),
    ).toBe(11);
    // Outside fence (sky area) returns -1
    expect(renderer.hitTestPlot(25, 65)).toBe(-1);

    // Stage 3 render with unloaded WebP must not throw
    const plots = Array.from({ length: 12 }, (_, idx) => ({
      vegId: idx === 0 ? "bayam" : idx === 1 ? "serai" : null,
      stage: idx === 0 ? 3 : 2,
      watered: idx === 0,
      growTimer: 0,
    }));
    expect(() => renderer.render(plots, false)).not.toThrow();

    // New AudioEngine SFX methods
    for (const method of ["playCoin", "playBuy", "playCookStep", "playCookSuccess", "playError"]) {
      expect(typeof kg.audio[method]).toBe("function");
      expect(() => kg.audio[method]()).not.toThrow();
    }
  });

  it("wires mobile-first 3-tab shell in index.html & style.css with exact script load order and touch-action none", () => {
    const html = readFileSync(join(process.cwd(), "public/kebun-gizi/index.html"), "utf8");
    const css = readFileSync(join(process.cwd(), "public/kebun-gizi/style.css"), "utf8");

    expect(html.includes('type="module"')).toBe(false);
    expect(html.includes('id="status-banner"')).toBe(false);
    for (const id of [
      'id="coin-balance"',
      'id="view-kebun"',
      'id="view-pasar"',
      'id="view-dapur"',
      'id="tab-kebun"',
      'id="tab-pasar"',
      'id="tab-dapur"',
      'id="modal-recipe-prep"',
    ]) {
      expect(html.includes(id)).toBe(true);
    }

    const orderedScripts = [
      "./nutritionData.js",
      "./recipesData.js",
      "./artEngine.js",
      "./audio.js",
      "./sprites.js",
      "./garden.js",
      "./market.js",
      "./kitchen.js",
      "./main.js",
    ];
    let prevPos = -1;
    for (const src of orderedScripts) {
      const pos = html.indexOf(src);
      expect(pos).toBeGreaterThan(prevPos);
      prevPos = pos;
    }

    expect(css.includes("touch-action: none")).toBe(true);
  });

  it("preserves mobile canvas aspect ratios without vertical stretch and keeps Sajikan above the fold", () => {
    const css = readFileSync(join(process.cwd(), "public/kebun-gizi/style.css"), "utf8");
    expect(css.includes("container-type: size")).toBe(true);
    expect(css.includes("min(100cqw, calc(100cqh * 360 / 420))")).toBe(true);
    expect(css.includes("min(100cqw, calc(100cqh * 3 / 4))")).toBe(true);
  });

  it("ignores secondary multi-touch pointer events during active KitchenController gestures", () => {
    const noopCtx = {
      save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
      bezierCurveTo() {}, quadraticCurveTo() {}, ellipse() {}, arc() {},
      roundRect() {}, rect() {}, fill() {}, stroke() {}, clip() {},
      fillRect() {}, clearRect() {}, drawImage() {}, fillText() {},
      setLineDash() {}, createLinearGradient() { return { addColorStop() {} }; },
    };
    const fakeCanvas: any = {
      width: 720,
      height: 960,
      getContext: () => noopCtx,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 480 }),
      setPointerCapture() {},
    };
    const fakeBtn = { hidden: true, textContent: "", addEventListener() {} };
    const fakeContainer: any = {
      innerHTML: "",
      querySelector(sel: string) {
        if (sel === "#dapur-canvas") return fakeCanvas;
        if (sel === "#cook-saji" || sel === "#cook-exit") return fakeBtn;
        return { innerHTML: "", textContent: "" };
      },
    };
    const sandbox: Record<string, unknown> = {
      window: {},
      document: { createElement: () => ({ width: 0, height: 0, getContext: () => noopCtx }) },
      Image: class { complete = false; naturalWidth = 0; naturalHeight = 0; src = ""; },
      performance: { now: () => 1000 },
    };
    sandbox.globalThis = sandbox;
    for (const file of ["nutritionData.js", "recipesData.js", "artEngine.js", "audio.js", "kitchen.js"]) {
      const src = readFileSync(join(process.cwd(), "public/kebun-gizi", file), "utf8");
      vm.runInNewContext(src, sandbox, { filename: file });
    }
    const kg = sandbox.KebunGizi as any;
    const state = {
      coins: 50,
      points: 0,
      inventory: { bayam: 1, jagung: 1, wortel: 1, bawang: 1, salam: 1, jahe: 1 },
      recipeStars: {},
    };
    const kitchen = new kg.KitchenController(fakeContainer, { getState: () => state });
    kitchen.startCooking("bening");
    // Advance directly to iris step (step index 1) so pointer drag stays active
    kitchen.G.i = 1;
    kitchen._startStep();

    fakeCanvas.onpointerdown({ pointerId: 1, clientX: 100, clientY: 200, preventDefault() {} });
    expect(kitchen.tekan).toBe(true);
    expect(kitchen.activePointerId).toBe(1);

    // Secondary finger lifting must NOT cancel the primary pointer gesture
    fakeCanvas.onpointerup({ pointerId: 2 });
    expect(kitchen.tekan).toBe(true);
    expect(kitchen.activePointerId).toBe(1);

    // Primary finger lifting DOES release the gesture
    fakeCanvas.onpointerup({ pointerId: 1 });
    expect(kitchen.tekan).toBe(false);
    expect(kitchen.activePointerId).toBeNull();
  });
});
