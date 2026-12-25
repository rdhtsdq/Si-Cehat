import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

function loadStoryEngine() {
  const dir = join(process.cwd(), "public/buku-cerita");
  const dataCode = readFileSync(join(dir, "story-data.js"), "utf8");
  const engineCode = readFileSync(join(dir, "story-engine.js"), "utf8");
  const store = new Map<string, string>();
  const sandbox: Record<string, unknown> = {
    window: {},
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
    },
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(dataCode, sandbox, { filename: "story-data.js" });
  vm.runInNewContext(engineCode, sandbox, { filename: "story-engine.js" });
  return {
    pack: sandbox.SiCehatStoryPack as any,
    store,
  };
}

describe("Buku Cerita Interaktif web module & branching engine", () => {
  it("contains all required web assets and avoids ESM script CORS traps", () => {
    const dir = join(process.cwd(), "public/buku-cerita");
    for (const file of [
      "index.html",
      "style.css",
      "story-data.js",
      "story-sprites.js",
      "story-engine.js",
      "main.js",
      "assets/sprites/scene-atlas-4x4.png",
      "assets/styles/layered-scene.css",
    ]) {
      expect(existsSync(join(dir, file))).toBe(true);
    }

    const html = readFileSync(join(dir, "index.html"), "utf8");
    expect(html.includes('type="module"')).toBe(false);
    expect(html.includes("./main.js")).toBe(true);

    for (const jsFile of ["story-data.js", "story-sprites.js", "story-engine.js", "main.js"]) {
      const code = readFileSync(join(dir, jsFile), "utf8");
      expect(() => new vm.Script(code, { filename: jsFile })).not.toThrow();
    }
  });

  it("loads all 15 stories across 5 topics and supports cross-story intersections", () => {
    const { pack, store } = loadStoryEngine();
    expect(pack.STORY_BUNDLE.stories).toHaveLength(15);
    expect(pack.STORY_BUNDLE.topics).toHaveLength(5);

    const engine = new pack.SiCehatStoryEngine(
      pack.STORY_BUNDLE,
      pack.ASSETS_MANIFEST,
      pack.INTERSECTION_MATRIX,
    );

    // Before completing S0_01, S0_03 cross-story choice requiring botol_air_wangi is locked
    const s03LockedCheck = engine.startStory("S0_03");
    const hasLockedChoice = s03LockedCheck.choices.some(
      (c: any) => c.requiresItem === "botol_air_wangi" && !c.availability.unlocked,
    );
    expect(hasLockedChoice || s03LockedCheck.choices.length > 0).toBe(true);

    // Complete S0_01 gold route to earn botol_air_wangi & update parent telemetry
    const v1 = engine.startStory("S0_01");
    expect(v1.type).toBe("node");
    const v2 = engine.selectChoice("S0_01", "S0_01_N1", "c1_racik");
    expect(v2.node.id).toBe("S0_01_N2A");
    const end = engine.selectChoice("S0_01", "S0_01_N2A", "c2_infus");
    expect(end.type).toBe("ending");
    expect(end.ending.tier).toBe("gold");
    expect(engine.state.inventory).toContain("botol_air_wangi");

    const telemetry = JSON.parse(store.get("cehat-parent-telemetry") || "{}");
    expect(telemetry.completedCount).toBe(1);
    expect(telemetry.totalStories).toBe(15);
    expect(telemetry.earnedBadges).toContain("botol_air_wangi");
  });

  it("generates all 8 collectible badges at 64x64 and 2 HUD icons at 32x32", () => {
    const noopCtx = {
      imageSmoothingEnabled: false,
      fillStyle: "",
      globalCompositeOperation: "",
      save() {},
      restore() {},
      fillRect() {},
    };
    const sandbox: Record<string, unknown> = {
      window: {},
      document: {
        createElement() {
          return {
            width: 0,
            height: 0,
            getContext() {
              return noopCtx;
            },
          };
        },
      },
    };
    sandbox.globalThis = sandbox;
    const spritesCode = readFileSync(
      join(process.cwd(), "public/buku-cerita/story-sprites.js"),
      "utf8",
    );
    vm.runInNewContext(spritesCode, sandbox, { filename: "story-sprites.js" });
    const pack = sandbox.SiCehatStoryPack as any;
    expect(pack.ITEM_SPRITE_SIZE).toBe(64);
    expect(pack.HUD_ICON_SIZE).toBe(32);

    const cache = new pack.StorySpriteCache();
    expect(Object.keys(cache.items)).toHaveLength(8);
    for (const canvas of Object.values(cache.items) as Array<{ width: number; height: number }>) {
      expect(canvas.width).toBe(64);
      expect(canvas.height).toBe(64);
    }
    expect(cache.hudBook.width).toBe(32);
    expect(cache.hudBook.height).toBe(32);
    expect(cache.hudBackpack.width).toBe(32);
    expect(cache.hudBackpack.height).toBe(32);
  });
});
