# Kebun Gizi × Dapur Nusantara Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menggabungkan seluruh 31 resep, 85 ilustrasi WebP, dan mekanik memasak Dapur Nusantara ke dalam Kebun Gizi dengan 14 benih kompatibel, sistem jual-panen/beli-bahan (Penjual/Pasar), stok terpadu (hasil panen bisa dimasak langsung atau dijual), dan layout mobile-first.

**Architecture:** Aplikasi web vanilla HTML/CSS/JS modular tanpa ESM (`type="module"`) di `public/kebun-gizi/` yang berbagi satu global namespace `window.KebunGizi`, satu state persisten `localStorage` (`kebun-gizi-nusantara-v2`), satu mesin ilustrasi WebP + Canvas 2D (`artEngine.js`), serta satu mobile-first shell 3 tab (`Kebun` | `Pasar` | `Dapur`).

**Tech Stack:** Vanilla ES2020 JavaScript (IIFE), HTML5 Canvas 2D, CSS3 Mobile-First, Web Audio API, static WebP assets, Bun test (`bun:test`) + Node `vm` for unit testing.

**Spec:** `docs/superpowers/specs/2026-12-24-kebun-gizi-dapur-nusantara-design.md`

## Global Constraints

- Tidak boleh ada `<script type="module">` di `public/kebun-gizi/index.html`; semua script dimuat via `<script defer>` dan mengekspor simbol ke `root.KebunGizi`.
- Tidak boleh embed data URI base64 raksasa di file JS; semua 85 gambar aktif WebP harus berupa file statis di `public/kebun-gizi/assets/art/` (53 file) dan `public/kebun-gizi/assets/dishes/` (32 file).
- Tidak memodifikasi `/home/sectra/Downloads/Si-Cehat-Gabungan(1).html`.
- Semua copy UI, edukasi gizi, kuis, dan pesan error menggunakan Bahasa Indonesia ramah anak tanpa diagnosis medis.
- Mobile-first portrait (`360px–480px`), seluruh target sentuh `>= 44px`, kanvas interaktif memakai `touch-action: none`, dan mendukung `prefers-reduced-motion`.
- Verification gates di akhir: `bun test src/server/__tests__/kebun-gizi.test.ts`, `bun run typecheck`, `bun run build`.

## Review Focus

1. **Stok tidak pernah negatif & konsumsi atomik saat selesai masak:** Keluar di tengah memasak tidak mengurangi stok; saat selesai masak, stok setiap bahan resep berkurang 1 dengan batas bawah 0, dan klik ganda "Mulai Masak" / "Sajikan" tidak mengonsumsi bahan dua kali. (Dipin di Task 3 & Task 7.)
2. **Gambar WebP belum selesai dimuat (`naturalWidth === 0`):** Pemanggilan render di Kebun (`garden.js`) maupun Dapur (`artEngine.js` / `kitchen.js`) tidak boleh throw saat gambar masih loading atau gagal load, dan harus jatuh aman ke gambar Canvas 2D `BAHAN` / placeholder lalu redraw saat `onload`. (Dipin di Task 4 & Task 5.)
3. **Migrasi state `localStorage` lama (`kebun-gizi-pixel-v1`) & JSON korup:** ID sayur lama yang dihapus (`brokoli`, `terong`, `sawi`, `kentang`, `paprika`) di `plots`, `harvestedIds`, atau `missionIds` disaring aman, `missionIds` di-regenerate bila tidak lengkap 3 ID valid, dan `points` lama dipertahankan. (Dipin di Task 8.)
4. **Validasi transaksi Pasar (`sellCrop`, `buyIngredient`, `buyMissingForRecipe`):** Menolak `qty <= 0`, menolak jual melebihi stok, menolak beli jika `coins < totalCost` (koin tidak pernah negatif), dan pembelian batch resep bersifat atomik (gagal bersih tanpa memotong sebagian koin jika dana kurang). (Dipin di Task 3.)
5. **Konversi pointer & sentuhan mobile di kanvas portrait Kebun (`360x420`) dan Dapur (`720x960`):** `hitTestPlot` akurat pada skala CSS berapa pun, serta `touch-action: none` dan `setPointerCapture` mencegah layar HP ikut menggulir saat mengiris, mengulek, mengaduk, atau drag plating. (Dipin di Task 5 & Task 7.)

---

### Task 1: Ekstraksi 85 Aset WebP Dapur Nusantara ke `public/kebun-gizi/assets/`

**Files:**
- Create: `scripts/extract-dapur-assets.ts`
- Create: `public/kebun-gizi/assets/art/*.webp` (53 files)
- Create: `public/kebun-gizi/assets/dishes/*.webp` (32 files)
- Test: `src/server/__tests__/kebun-gizi.test.ts`

**Interfaces:**
- Produces: Static files `public/kebun-gizi/assets/art/<artKey>.webp` (53 files: 16 base `tempe..strawberry`, 35 `s_*`, `sutil`, `kunyitmangkuk`) and `public/kebun-gizi/assets/dishes/<dishKey>.webp` (32 files: 23 `GBR` keys with `sagusep` overwritten by URI_77, plus `piring`, `sagupotong`, `bubur`, `rujak`, `tumpeng`, `pindang`, `palubasa`, `bau`, `pala`).

- [ ] **Step 1: Write failing asset-presence test in `src/server/__tests__/kebun-gizi.test.ts`**

Add a test checking that `public/kebun-gizi/assets/art/` has all 53 expected `.webp` files (including `spinach.webp`, `carrot.webp`, `s_kangkung.webp`, `s_serai.webp`, `sutil.webp`, `kunyitmangkuk.webp`) and `public/kebun-gizi/assets/dishes/` has all 32 expected `.webp` files (including `gado.webp`, `bening.webp`, `sagusep.webp`, `piring.webp`, `sagupotong.webp`, `pala.webp`), each non-empty (`statSync(p).size > 1000`).

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: FAIL because `public/kebun-gizi/assets/` does not exist yet.

- [ ] **Step 3: Implement `scripts/extract-dapur-assets.ts` and run it**

Implement a Bun TypeScript script taking optional source path arg (default `/home/sectra/Downloads/Si-Cehat-Gabungan(1).html`) that:
1. Parses `APPS.dapur` JSON string from the HTML without modifying the source file.
2. Extracts all key→dataURI pairs from `const ART={...}`, `Object.assign(ART,{...})`, `const GBR={...}`, and the 10 `LUKIS.<key>.src=...` / `(LUKIS.<key>=new Image()).src=...` assignments (ensuring `LUKIS.sagusep.src` overrides the earlier `GBR.sagusep`).
3. Writes decoded binary buffers to `public/kebun-gizi/assets/art/<key>.webp` (53 files) and `public/kebun-gizi/assets/dishes/<key>.webp` (32 files), printing a summary count.

Run: `bun run scripts/extract-dapur-assets.ts`
Expected: Logs `Extracted 53 art WebP files and 32 dish WebP files.`

- [ ] **Step 4: Run test to verify asset check passes**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: New asset-presence test PASSES.

- [ ] **Step 5: Commit**

```bash
git add scripts/extract-dapur-assets.ts public/kebun-gizi/assets src/server/__tests__/kebun-gizi.test.ts
git commit -m "feat(kebun-gizi): extract 85 Dapur Nusantara WebP illustrations to static assets"
```

---

### Task 2: Perbarui 14 Benih Kompatibel, Kuis Gizi, dan Misi di `nutritionData.js`

**Files:**
- Modify: `public/kebun-gizi/nutritionData.js`
- Modify: `public/kebun-gizi/nutritionData.d.ts`
- Test: `src/server/__tests__/kebun-gizi.test.ts`

**Interfaces:**
- Produces (on `root.KebunGizi`):
  - `GARDEN_CROPS`: array of 14 `GardenCropDefinition` objects (`bayam`, `kangkung`, `wortel`, `tomat`, `jagung`, `labu`, `kacangpanjang`, `timun`, `cabai`, `bawang`, `kemangi`, `serai`, `kunyit`, `jahe`), each with `{ id, name, category: 'sayur' | 'bumbu', sproutType: 'leafy' | 'vine' | 'stalk', accent, points, sellPrice, buyPrice, artKey, nutrients, benefit, tip }`.
  - `VEGETABLES`: alias of `GARDEN_CROPS`.
  - `VEGETABLE_MAP`: `Record<string, GardenCropDefinition>`.
  - `QUIZ_QUESTIONS`: >= 10 child-friendly 3-option Bahasa Indonesia questions matching the 14 crops and local Nusantara nutrition.
  - `generatePlateMission(previousIds?: string[]): string[]` returning 3 distinct valid crop IDs.

- [ ] **Step 1: Update & add failing tests in `src/server/__tests__/kebun-gizi.test.ts`**

Update the vegetable count assertion to expect 14 `GARDEN_CROPS` (`VEGETABLES` alias) with the exact 14 IDs from the spec, verify every crop has `sellPrice > 0`, `buyPrice > sellPrice`, valid `artKey` matching an existing file in `public/kebun-gizi/assets/art/<artKey>.webp`, `category` in `['sayur', 'bumbu']`, all 3 `sproutType`s covered, and 10+ valid 3-option quiz questions with all 3 answer indices represented.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: FAIL (currently 10 old vegetables, missing `sellPrice`/`artKey`).

- [ ] **Step 3: Implement updated `public/kebun-gizi/nutritionData.js` and `public/kebun-gizi/nutritionData.d.ts`**

Replace the 10 old vegetables with the 14 spec crops (complete child-friendly Indonesian `nutrients`, `benefit`, `tip`, `sellPrice`, `buyPrice`, `artKey`), update `QUIZ_QUESTIONS` to cover the new Nusantara crops (bayam, kangkung, wortel, tomat, jagung, labu siam, kacang panjang, timun, kemangi, kunyit/jahe), and update TypeScript declarations in `nutritionData.d.ts`.

- [ ] **Step 4: Run test and typecheck to verify pass**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts && bun run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add public/kebun-gizi/nutritionData.js public/kebun-gizi/nutritionData.d.ts src/server/__tests__/kebun-gizi.test.ts
git commit -m "feat(kebun-gizi): align 14 garden crops and quiz with Nusantara recipes"
```

---

### Task 3: Data 31 Resep Nusantara, 51 Bahan Pasar, & Engine Ekonomi Murni (`recipesData.js`)

**Files:**
- Create: `public/kebun-gizi/recipesData.js`
- Test: `src/server/__tests__/kebun-gizi.test.ts`

**Interfaces:**
- Consumes: `root.KebunGizi.GARDEN_CROPS`, `root.KebunGizi.VEGETABLE_MAP`.
- Produces (on `root.KebunGizi`):
  - `INGREDIENTS`: array of all 51 recipe ingredients (`{ id, name, category: 'sayur' | 'bumbu' | 'protein' | 'karbo' | 'buah' | 'olahan', buyPrice, sellPrice: number | null, plantable: boolean, artKey: string | null }`), plus `INGREDIENT_MAP`.
  - `RECIPES`: array of all 31 Dapur Nusantara recipes verbatim (`{ id, n, asal, wadah, gizi, desk, langkah, plat, hias, dishArtKey, rewardPoints, rewardCoins }`), plus `RECIPE_MAP` and `BELANJA_POOL`.
  - `getRecipeRequiredIngredients(recipe): string[]` (unique IDs from `langkah[0].b`).
  - `getMissingIngredients(recipe, inventory): Array<{ id, name, buyPrice }>`
  - `canCookRecipe(recipe, inventory): boolean`
  - `getSellableHarvest(inventory): Array<{ id, name, qty, sellPrice, artKey }>`
  - `sellCrop(state, cropId, qty): { ok: boolean, earnedCoins: number, soldQty: number, reason?: string }`
  - `buyIngredient(state, ingredientId, qty): { ok: boolean, spentCoins: number, reason?: string }`
  - `buyMissingForRecipe(state, recipeId): { ok: boolean, boughtIds: string[], spentCoins: number, reason?: string }`
  - `consumeRecipeIngredients(state, recipeId): { ok: boolean, consumedIds: string[] }`
  - `migrateState(savedV2, legacyV1): GameState` (pure state normalizer & v1→v2 migrator).

- [ ] **Step 1: Write failing unit tests in `src/server/__tests__/kebun-gizi.test.ts`**

Add tests pinning:
1. `RECIPES` has exact length 31; every recipe has non-empty `desk`, valid `dishArtKey` pointing to an existing `assets/dishes/<dishArtKey>.webp` (note `ayam` maps to `cincane`), and every ingredient in `langkah[0].b` exists in `INGREDIENT_MAP`.
2. Every one of the 14 `GARDEN_CROPS` is used in at least 1 recipe's `langkah[0].b` and marked `plantable: true` in `INGREDIENT_MAP` with matching `sellPrice`/`buyPrice`.
3. **Review Focus #1 & #4 (Economy & Stock invariants):**
   - `sellCrop` rejects `qty <= 0` and `qty > stock`, increases `coins` by `qty * sellPrice`, decreases stock without going `< 0`.
   - `buyIngredient` rejects `qty <= 0` and `coins < qty * buyPrice` (leaves `coins` & `inventory` unchanged).
   - `buyMissingForRecipe` buys only missing items atomically; if `coins < totalMissingCost`, buys nothing and returns `{ ok: false, reason: 'insufficient_coins' }`.
   - `consumeRecipeIngredients` decrements each required ingredient by 1, never goes `< 0`, and returns `{ ok: false }` without mutating if any required ingredient is missing.
4. **Review Focus #3 (Migration):**
   - `migrateState(null, legacyV1)` preserves `points`, drops deleted IDs (`brokoli`, `terong`, `sawi`, `kentang`, `paprika`) from `plots` and `harvestedIds`, regenerates invalid `missionIds` to 3 valid `GARDEN_CROPS`, and initializes `coins: 30`, `inventory: {}`, `recipeStars: {}`.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: FAIL because `recipesData.js` does not exist.

- [ ] **Step 3: Implement `public/kebun-gizi/recipesData.js`**

Port all 31 recipes (`R`, `DESK`, `HIAS`) verbatim from `Si-Cehat-Gabungan(1).html`, define the 51 `INGREDIENTS` catalog synced with `GARDEN_CROPS`, and implement the pure economy, recipe-readiness, and `migrateState` functions on `root.KebunGizi`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add public/kebun-gizi/recipesData.js src/server/__tests__/kebun-gizi.test.ts
git commit -m "feat(kebun-gizi): add 31 Nusantara recipes, 51 market ingredients, and economy engine"
```

---

### Task 4: Mesin Ilustrasi Terpadu WebP + Canvas 2D (`artEngine.js`)

**Files:**
- Create: `public/kebun-gizi/artEngine.js`
- Test: `src/server/__tests__/kebun-gizi.test.ts`

**Interfaces:**
- Consumes: `root.KebunGizi.INGREDIENT_MAP`, `root.KebunGizi.RECIPE_MAP`.
- Produces (on `root.KebunGizi.ArtEngine`):
  - `ART_KEYS`: exact list of 53 art file keys (`assets/art/<key>.webp`).
  - `DISH_KEYS`: exact list of 32 dish file keys (`assets/dishes/<key>.webp`).
  - `PAKAI`: ingredient-ID → artKey mapping identical to Dapur Nusantara.
  - `BAHAN`: ingredient-ID → `[label, drawFn]` procedural outlined-watercolor dictionary (all non-WebP ingredients + kuah + potong `p_*` + cooked states `ayamg`, `ikanm`, `dagingm`, `suwir`, `gohu`, `sagu`, `pepes`, `lilit`, `satelilit`, `gethuk`, `choipan`, `sate`, `sambal`, `urap`, `irtomat`, `ircabai`, `goreng`, `selada`).
  - `WARNA_KUAH`, `kuahDari(recipe)`, `padat(recipe)`, `pk(k, activeRecipe)`.
  - `preloadAll(): Promise<void>` (loads images from `./assets/art/*.webp` and `./assets/dishes/*.webp`, resolving cleanly even if an image fails).
  - `onReady(cb): void` (notifies renderers when newly loaded WebPs arrive).
  - `getArtImage(artKey): HTMLImageElement | null` (returns image only when `complete && naturalWidth > 0`).
  - `getDishImage(dishKey): HTMLImageElement | null` (`ayam` → `cincane`).
  - `drawIngredient(ctx, key, x, y, scale, rot)` — safely uses loaded WebP if available, otherwise falls back seamlessly to procedural `BAHAN[key]` without throwing (**Review Focus #2**).
  - `drawDish(ctx, recipe, cx, cy, maxW, maxH, alpha)` — draws dish WebP if loaded, otherwise falls back to `wadah` + `HIAS`.
  - `drawDishThumbnail(canvas, recipe)` — draws 300×300 menu card preview.
  - `drawIngredientThumbnail(canvas, key)` — draws 64×64 crisp icon for UI cards/modals/seed dock/market/Buku Gizi.
  - `wadah(ctx, jenis)`, `lapisKuah(ctx, p, c, w)`, `alas(ctx, recipe)` — shared plating/cooking helpers.

- [ ] **Step 1: Add failing unit tests in `src/server/__tests__/kebun-gizi.test.ts`**

Add tests verifying `artEngine.js` parses cleanly in `vm.Script`, exports `ArtEngine`, maps all 42 WebP-backed recipe ingredients in `PAKAI` to existing files in `assets/art/`, provides procedural `BAHAN` entries for all 9 non-WebP recipe ingredients (`daging`, `kepiting`, `kluwek`, `pala`, `rotan`, `singkong`, `tauge`, `tempoyak`, `ubi`), and `drawIngredient` / `drawDish` do not throw when `Image` has `naturalWidth === 0` (**Review Focus #2**).

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: FAIL because `artEngine.js` does not exist.

- [ ] **Step 3: Implement `public/kebun-gizi/artEngine.js`**

Port the exact `BAHAN` procedural drawing routines, `PAKAI` map, `wadah`, `lapisKuah`, `tangan`, and sprite cache from Dapur Nusantara, replacing base64 strings with `./assets/art/<key>.webp` and `./assets/dishes/<key>.webp` loaders with safe fallback when `naturalWidth === 0`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add public/kebun-gizi/artEngine.js src/server/__tests__/kebun-gizi.test.ts
git commit -m "feat(kebun-gizi): add unified Dapur Nusantara WebP and Canvas art engine"
```

---

### Task 5: Upgrade Kebun Portrait Mobile-First (`garden.js`, `sprites.js`, `audio.js`)

**Files:**
- Modify: `public/kebun-gizi/sprites.js`
- Modify: `public/kebun-gizi/garden.js`
- Modify: `public/kebun-gizi/audio.js`
- Test: `src/server/__tests__/kebun-gizi.test.ts`

**Interfaces:**
- Consumes: `root.KebunGizi.VEGETABLE_MAP`, `root.KebunGizi.ArtEngine`.
- Produces:
  - `GardenRenderer`: portrait logical resolution `LOGICAL_W = 360`, `LOGICAL_H = 420`, `GRID_COLS = 3`, `GRID_ROWS = 4` (12 squircle raised beds with large thumb-friendly hit targets `PLOT_W = 86`, `PLOT_H = 56`, `PLOT_GAP_X = 12`, `PLOT_GAP_Y = 12`), rendering stages `0–2` via `SpriteCache` and stage `3` (mature crop) using the unified Dapur Nusantara WebP illustration from `ArtEngine` with soft ground shadow & twinkling harvest sparkles.
  - `GardenRenderer.spawnHarvestParticles(plotIndex, points, label)` showing `+points Poin` and `+1 <name>`.
  - `AudioEngine`: adds `playCoin()`, `playBuy()`, `playCookStep()`, `playCookSuccess()`, `playError()`.

- [ ] **Step 1: Write failing tests in `src/server/__tests__/kebun-gizi.test.ts`**

Add tests verifying:
1. `garden.js` exports portrait dimensions `LOGICAL_W === 360`, `LOGICAL_H === 420`, `GRID_COLS === 3`, `GRID_ROWS === 4` (12 plots total).
2. **Review Focus #5 (Portrait hitTestPlot):** Mock a scaled bounding rect (`width: 180, height: 210, left: 20, top: 60`), verify center of plot 0 maps to index `0`, center of plot 11 maps to index `11`, and coordinates outside the fence return `-1`.
3. `audio.js` exposes `playCoin`, `playBuy`, `playCookStep`, `playCookSuccess`, `playError` without throwing in headless context.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: FAIL (`GRID_COLS` is 4, `LOGICAL_W` is 480, new audio methods missing).

- [ ] **Step 3: Update `sprites.js`, `garden.js`, and `audio.js`**

- In `sprites.js`: build `youngShoots` dynamically from `GARDEN_CROPS` (`veg.accent`) instead of hardcoded 10 old IDs, keeping `seedMound`, `sprouts` (`leafy`/`vine`/`stalk`), `farmerAvatar`, `waterTool`, and `harvestTool`.
- In `garden.js`: refactor scene background & squircle fence to crisp portrait `360x420` (sky + rolling hills + sun + clouds on top, 3×4 large squircle beds in center, wooden barrel & garden sign framing neatly), render stage 3 via `ArtEngine.drawIngredient` (with fallback to `youngShoots` if image not yet decoded — **Review Focus #2**).
- In `audio.js`: add `playCoin()`, `playBuy()`, `playCookStep()`, `playCookSuccess()`, `playError()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add public/kebun-gizi/sprites.js public/kebun-gizi/garden.js public/kebun-gizi/audio.js src/server/__tests__/kebun-gizi.test.ts
git commit -m "feat(kebun-gizi): redesign garden canvas for mobile portrait 3x4 with unified illustrations"
```

---

### Task 6: Modul Pasar Penjual — Jual Panen & Beli Bahan (`market.js`)

**Files:**
- Create: `public/kebun-gizi/market.js`
- Test: `src/server/__tests__/kebun-gizi.test.ts`

**Interfaces:**
- Consumes: `root.KebunGizi.INGREDIENTS`, `root.KebunGizi.INGREDIENT_MAP`, `root.KebunGizi.RECIPES`, `root.KebunGizi.RECIPE_MAP`, `root.KebunGizi.getSellableHarvest`, `root.KebunGizi.getMissingIngredients`, `root.KebunGizi.sellCrop`, `root.KebunGizi.buyIngredient`, `root.KebunGizi.buyMissingForRecipe`, `root.KebunGizi.ArtEngine`, `root.KebunGizi.audio`.
- Produces (on `root.KebunGizi`):
  - `MarketController(containerEl, callbacks)`:
    - `callbacks`: `{ getState, onStateChanged, onNotify, onGoToCook(recipeId) }`
    - Methods: `render()`, `openBuyForRecipe(recipeId)` (switches Pasar sub-tab to `beli` and pins that recipe's missing-ingredient shopping banner), `setSubTab('jual' | 'beli')`.

- [ ] **Step 1: Add syntax & contract check test for `market.js` in `src/server/__tests__/kebun-gizi.test.ts`**

Ensure `market.js` is listed in required modular JS files and parses cleanly via `vm.Script`.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: FAIL because `market.js` does not exist yet.

- [ ] **Step 3: Implement `public/kebun-gizi/market.js`**

Build mobile-first Pasar Penjual UI:
- Header sub-tab pill: **Jual Panen** (shows count of harvestable stock) | **Beli Bahan**.
- **Jual Panen view:**
  - Friendly tip banner: *"Hasil panenmu bisa dijual jadi Koin, atau disimpan untuk langsung dimasak di Dapur!"*
  - Empty state with button *"Ke Kebun untuk Menanam"* if no crops harvested yet.
  - Cards per crop owned: WebP thumbnail (`ArtEngine.drawIngredientThumbnail`), name, stock `xN`, unit price (`🪙 X`), buttons `Jual 1` and `Jual Semua`.
  - Sticky summary bar `"Jual Semua Panen (+Y Koin)"`.
- **Beli Bahan view:**
  - **Pintasan Belanja per Resep**: `<select>` or horizontal recipe-target bar; when a recipe is active, displays a highlighted card showing required ingredients (✓ punya / ✕ kurang), total cost of missing items, and 1-tap button **"Beli Semua Kurang (🪙 X)"** (or **"Bahan Lengkap! Masak Sekarang →"** once complete).
  - Category filter pills: `Semua`, `Protein`, `Sayur`, `Bumbu`, `Buah & Olahan`.
  - 2-column mobile grid of ingredients: WebP/Canvas thumbnail, name, badge `Stok: N` + `Tanam di Kebun` tag for plantable items, price `🪙 X`, and `Beli` button (disabled/toast hint if coins insufficient).

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add public/kebun-gizi/market.js src/server/__tests__/kebun-gizi.test.ts
git commit -m "feat(kebun-gizi): implement Pasar Penjual harvest selling and recipe-aware ingredient shop"
```

---

### Task 7: Modul Dapur Nusantara — 31 Resep, 7 Mini-Game Masak, & Plating (`kitchen.js`)

**Files:**
- Create: `public/kebun-gizi/kitchen.js`
- Test: `src/server/__tests__/kebun-gizi.test.ts`

**Interfaces:**
- Consumes: `root.KebunGizi.RECIPES`, `root.KebunGizi.RECIPE_MAP`, `root.KebunGizi.INGREDIENT_MAP`, `root.KebunGizi.BELANJA_POOL`, `root.KebunGizi.getRecipeRequiredIngredients`, `root.KebunGizi.getMissingIngredients`, `root.KebunGizi.canCookRecipe`, `root.KebunGizi.consumeRecipeIngredients`, `root.KebunGizi.ArtEngine`, `root.KebunGizi.audio`.
- Produces (on `root.KebunGizi`):
  - `KitchenController(containerEl, callbacks)`:
    - `callbacks`: `{ getState, onStateChanged, onNotify, onBuyForRecipe(recipeId), onCookingModeChange(isCooking) }`
    - Methods: `renderMenu()`, `openRecipePrep(recipeId)`, `startCooking(recipeId)`, `isCooking()`, `tick(now, dt)`.

- [ ] **Step 1: Add syntax & contract check test for `kitchen.js` in `src/server/__tests__/kebun-gizi.test.ts`**

Ensure `kitchen.js` is listed in required modular JS files and parses cleanly via `vm.Script`.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: FAIL because `kitchen.js` does not exist yet.

- [ ] **Step 3: Implement `public/kebun-gizi/kitchen.js`**

Port the complete Dapur Nusantara interactive cooking engine cleanly onto `root.KebunGizi`:
1. **Menu Resep (Mobile 2-column grid):**
   - Progress bar: `Total bintang: X / 93 ★` + filter pills (`Semua (31)`, `Siap Masak`, `Belum 3★`).
   - Each card renders the dish WebP thumbnail via `ArtEngine.drawDishThumbnail`, recipe name, origin (`asal`), nutrition highlight (`gizi`), best stars (`★★★`), and readiness badge (`Siap Masak` green / `Kurang N bahan` amber).
2. **Sheet / Modal Persiapan Resep:**
   - Shows dish illustration, description (`desk`), and all required ingredients with live stock (`Stok: N`) and source tag (`Kebun` / `Pasar`).
   - If ready (`canCookRecipe === true`): primary CTA **"Mulai Masak!"** (guarded against double-click).
   - If missing ingredients: primary CTA **"Beli N Bahan di Pasar (🪙 X)"** → calls `onBuyForRecipe(recipe.id)` which jumps straight to Pasar filtered to that recipe!
3. **Interactive Cooking Stage (`<canvas width="720" height="960">` with `touch-action: none`):**
   - Step progress dots, title, live instruction (`aria-live="polite"`), buttons `"Kembali ke Menu"` (cancels safely WITHOUT consuming inventory — **Review Focus #1**) and `"Sajikan"` (shown at plating).
   - Verbatim mechanics from Dapur Nusantara: `pilih`, `iris`, `ulek`, `aduk` (including rice grain simulation & `sutil`/`kunyitmangkuk` WebPs), `matang` (`rebus`/`kukus`/`bara`), `tuang` (ladle + target line), `lilit`, `plat` (drag-and-drop onto plate/bowl/tampah/tanah with shadow guide), and `sajikuah` (ladle pouring animation).
   - Guard against double-submission on `saji` (`sajiClicked` lock).
4. **Layar Hasil (Result Card):**
   - Atomically calls `consumeRecipeIngredients(state, recipe.id)` once when dish is completed (**Review Focus #1**).
   - Computes 1–3 stars, updates `state.recipeStars[recipe.id]`, awards `+20*stars` Poin Gizi (`+25` first-cook bonus) and `+15*stars` Koin, renders plating snapshot, score breakdown list, and buttons `"Masak Lagi"` (enabled only if ingredients still sufficient, else `"Belanja Lagi di Pasar"`) + `"Pilih Resep Lain"`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add public/kebun-gizi/kitchen.js src/server/__tests__/kebun-gizi.test.ts
git commit -m "feat(kebun-gizi): integrate full Dapur Nusantara 31-recipe cooking and plating engine"
```

---

### Task 8: Shell Mobile-First 3-Tab, Integrasi `main.js`, `index.html`, `style.css` & Verifikasi Penuh

**Files:**
- Modify: `public/kebun-gizi/index.html`
- Modify: `public/kebun-gizi/style.css`
- Modify: `public/kebun-gizi/main.js`
- Test: `src/server/__tests__/kebun-gizi.test.ts`

**Interfaces:**
- Consumes: All modules (`nutritionData.js`, `recipesData.js`, `artEngine.js`, `audio.js`, `sprites.js`, `garden.js`, `market.js`, `kitchen.js`).
- Produces: Unified mobile-first app at `/kebun-gizi/index.html` with Top Resource Bar (Lv, Poin Gizi, Koin, Buku Gizi, Kuis, Suara), 3 Views (`view-kebun`, `view-pasar`, `view-dapur`), Bottom Nav (`tab-kebun`, `tab-pasar`, `tab-dapur`) with live badges, and safe `kebun-gizi-nusantara-v2` persistence.

- [ ] **Step 1: Add HTML structure & script-order verification assertions in `src/server/__tests__/kebun-gizi.test.ts`**

Verify `index.html`:
- Still has NO `type="module"`.
- Loads scripts in exact dependency order: `nutritionData.js` → `recipesData.js` → `artEngine.js` → `audio.js` → `sprites.js` → `garden.js` → `market.js` → `kitchen.js` → `main.js`.
- Contains the 3 bottom navigation tabs (`tab-kebun`, `tab-pasar`, `tab-dapur`), Koin display (`coin-balance`), and all 3 view containers (`view-kebun`, `view-pasar`, `view-dapur`).

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/server/__tests__/kebun-gizi.test.ts`
Expected: FAIL because `index.html` still has the old single-view layout.

- [ ] **Step 3: Implement mobile-first `index.html`, `style.css`, and unified `main.js`**

- **`index.html`:**
  - Single-column mobile-first `.app-shell` (`max-width: 480px` centered on desktop):
    - Compact `<header class="top-bar">`: avatar + level + Poin Gizi + **Koin (`#coin-balance`)** + compact icon buttons (Buku Gizi, Kuis, Suara).
    - `<main class="stage-stack">`:
      - `<section id="view-kebun">` (compact Misi Piring Sehat strip + portrait `<canvas id="garden-canvas">` + status pill + bottom tools `Siram`/`Panen` + horizontal scrollable 14 seeds with WebP icons & stock badges).
      - `<section id="view-pasar" hidden>` (mounted by `MarketController`).
      - `<section id="view-dapur" hidden>` (mounted by `KitchenController`).
    - `<nav class="bottom-nav">`: 3 thumb-friendly tabs (`Kebun`, `Pasar` + harvest badge, `Dapur` + cookable-recipes badge).
    - Existing modals updated: `modal-fact` (uses WebP crop illustration + shows sell price & compatible recipes!), `modal-book` (14 crops with WebP illustrations), `modal-quiz`, plus `modal-recipe-prep`.
- **`style.css`:**
  - Mobile-first base styles (`360px–480px`), `100dvh`, `env(safe-area-inset-top)` & `env(safe-area-inset-bottom)`, `touch-action: none` on `#garden-canvas` and `#dapur-canvas`, min 44px touch targets, warm Nusantara cream/honey/teal/terracotta theme, crisp desktop framing (`@media (min-width: 520px)` centers `.app-shell` with soft shadow over sunlit meadow backdrop), and `@media (prefers-reduced-motion: reduce)`.
- **`main.js`:**
  - Loads & migrates state via `migrateState` (`kebun-gizi-nusantara-v2` with fallback migration from `kebun-gizi-pixel-v1`).
  - Initializes `ArtEngine.preloadAll()`, re-renders thumbnails/canvas on asset load.
  - Connects `GardenRenderer`, `MarketController`, and `KitchenController` with synchronized HUD & tab badges (`syncHud()`).
  - On harvest: adds `+1` to `state.inventory[veg.id]`, awards points & mission bonus (`+50` Poin & `+25` Koin), plays harvest SFX, shows floating feedback, updates Pasar & Dapur badges immediately.
  - Runs single `requestAnimationFrame` loop driving active renderer (Kebun when on `kebun` tab, Dapur when cooking on `dapur` tab) with clamped `dt <= 0.1`.

- [ ] **Step 4: Run full verification gates**

Run:
```bash
bun test src/server/__tests__/kebun-gizi.test.ts
bun run typecheck
bun run build
```
Expected: All unit tests PASS, `tsc --noEmit` exits 0, production build succeeds and copies `dist/kebun-gizi/assets/` cleanly.

- [ ] **Step 5: Update graphify index & commit**

Run:
```bash
graphify update .
git add public/kebun-gizi/index.html public/kebun-gizi/style.css public/kebun-gizi/main.js src/server/__tests__/kebun-gizi.test.ts
git commit -m "feat(kebun-gizi): ship mobile-first Kebun Gizi x Dapur Nusantara 3-tab web game"
```
