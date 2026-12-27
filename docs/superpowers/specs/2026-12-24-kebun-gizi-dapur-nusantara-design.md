# Kebun Gizi × Dapur Nusantara — Design Spec

**Date:** 2026-12-24
**Target App:** `public/kebun-gizi/` (served at `/kebun-gizi` and `/kebun-gizi/index.html`)
**Reference Source:** `/home/sectra/Downloads/Si-Cehat-Gabungan(1).html` (`APPS.dapur` — Dapur Nusantara)

---

## 1. Intent & Why

Anak-anak di mode anak Si Cehat saat ini memainkan **Kebun Gizi** (tanam → siram → panen → poin gizi) secara terpisah dari inspirasi **Dapur Nusantara** (31 resep makanan lokal Indonesia lengkap dengan ilustrasi bergaya buku cerita dan mini-game memasak + plating).

Dengan menggabungkan keduanya menjadi satu siklus permainan mobile-first:
1. **Berkebun** terasa punya tujuan nyata: menanam sayur dan bumbu lokal yang benar-benar dipakai di masakan Nusantara.
2. **Ekonomi sederhana ramah anak**: hasil panen masuk ke stok bahan — **bisa langsung dipakai memasak** jika cocok dengan resep, **sekaligus bisa dijual ke Penjual** untuk mendapatkan **Koin** guna membeli bahan pelengkap non-kebun (ikan, ayam, daging, telur, tahu, tempe, santan, kelapa, gula merah, buah, rempah khusus, maupun sayur tambahan).
3. **Edukasi gizi utuh dari kebun sampai piring**: anak mengenal manfaat tiap tanaman saat panen, belajar memilih bahan, mengolahnya lewat mini-game memasak, dan menatanya menjadi 31 hidangan sehat khas daerah Indonesia.

---

## 2. Goals, Non-Goals, & Anti-Goals

### Goals
- **Mobile-first layout** (portrait smartphone `360px–480px` sebagai tampilan utama, centered app shell pada layar desktop).
- **100% sinkronisasi ilustrasi & resep** dengan Dapur Nusantara di `Si-Cehat-Gabungan(1).html`:
  - Seluruh **31 resep** (`gado`, `urap`, `asem`, `bening`, `soto`, `papeda`, `kolak`, `rawon`, `rendang`, `gulai`, `juhu`, `cincane`, `binte`, `gethuk`, `pepes`, `lilit`, `ayam`, `bubur`, `rujak`, `tumpeng`, `tempoyak`, `pindang`, `palubasa`, `bau`, `pala`, `betutu`, `choipan`, `soka`, `woku`, `bulayak`, `sagusep`).
  - Seluruh **85 aset ilustrasi WebP aktif** (53 bahan/alat + 32 hidangan jadi/piring) diekstrak menjadi file statis lokal di `public/kebun-gizi/assets/`, ditambah gambar Canvas 2D bergaris tepi untuk 9 bahan non-WebP & kuah/potongan.
  - Ilustrasi WebP yang sama dipakai di dock benih kebun, tanaman siap panen (tahap 3), Kartu Edukasi Gizi, Buku Gizi, Pasar Penjual, dan seluruh panggung Dapur Nusantara.
- **14 benih kebun yang kompatibel langsung dengan resep** (menggantikan 5 sayur lama yang tidak masuk resep):
  - Sayur (8): `bayam`, `kangkung`, `wortel`, `tomat`, `jagung`, `labu` (Labu Siam), `kacangpanjang`, `timun`
  - Bumbu & Daun Aromatik (6): `cabai` (Cabai Merah), `bawang` (Bawang Merah), `kemangi`, `serai`, `kunyit`, `jahe`
- **Unified Inventory & Pasar Penjual**:
  - Panen kebun menambah stok di `inventory[cropId]`.
  - Di **Pasar Penjual**: Tab **Jual Panen** (jual satuan / jual semua untuk Koin) dan Tab **Beli Bahan** (filter kategori + pintasan **"Belanja untuk Resep"** 1-ketuk untuk membeli semua bahan yang kurang).
- **Dapur Nusantara penuh**: semua 7 jenis langkah mini-game (`pilih`, `iris`, `ulek`, `aduk`, `matang`, `tuang`, `lilit`) + **Plating** drag-and-drop + animasi tuang kuah (`sajikuah`) + skor 1–3 bintang + hadiah Poin Gizi & Koin.
- **Persistensi aman** di `localStorage` dengan migrasi aman dari `kebun-gizi-pixel-v1`.

### Non-Goals
- Tidak menggunakan backend database baru atau API server; semua state permainan tetap session/device-local di `localStorage`.
- Tidak menggunakan bundler/framework baru untuk `public/kebun-gizi/` (tetap modular vanilla HTML/CSS/JS tanpa `<script type="module">` agar bebas CORS trap).
- Tidak memodifikasi file `/home/sectra/Downloads/Si-Cehat-Gabungan(1).html`.

### Anti-Goals
- **Jangan memaksa anak menjual dulu sayur kebun lalu beli lagi** — hasil panen harus bisa langsung dipakai memasak sekaligus bisa dijual ke Penjual (user explicitly confirmed).
- **Jangan memotong bahan dari stok sebelum masakan selesai** — jika anak keluar di tengah sesi masak, stok bahan tetap utuh; konsumsi stok dilakukan atomik saat masakan berhasil disajikan.
- **Jangan membebani layar HP** dengan 3 panel HUD melayang horizontal ala desktop — seluruh kontrol harus ramah jempol (`min-height: 44px`, bottom nav 3 tab, grid kebun 3×4 portrait).
- **Jangan embed 3,3 MB base64 ke dalam file JS** — ekstrak ke file `.webp` terpisah agar ringan, dapat di-cache browser, dan mudah dirawat.

---

## 3. Constraints

- **Stack:** Vanilla HTML5, CSS3, ES2020 IIFE JS (`window.KebunGizi`), Canvas 2D, Web Audio API, `localStorage`. Tidak boleh ada `type="module"` di `public/kebun-gizi/index.html`.
- **Route & Build:** Tetap dilayani di `/kebun-gizi` dan `/kebun-gizi/index.html` oleh Vite dev server (`vite.config.ts`) dan Hono production static server (`src/server/index.ts`, disalin otomatis ke `dist/kebun-gizi/` saat `bun run build`).
- **Bahasa & Keamanan:** Seluruh teks ramah anak dalam Bahasa Indonesia, edukatif soal gizi seimbang, tanpa klaim medis/diagnosis.
- **Aksesibilitas:** Kontras baik, `aria-label`/`aria-pressed`/`aria-live`, `touch-action: none` pada kanvas interaktif, dukungan `prefers-reduced-motion`.
- **Verifikasi:** `bun test src/server/__tests__/kebun-gizi.test.ts`, `bun run typecheck`, `bun run build`.

---

## 4. Approaches Considered

### Approach A — Satu Aplikasi Terpadu Mobile-First di `/kebun-gizi` (Dipilih)
Menggabungkan **Kebun**, **Pasar Penjual**, dan **Dapur Nusantara** dalam satu shell aplikasi mobile-first (`max-width: 480px` centered di desktop, `100dvh` full-bleed di mobile) dengan **Bottom Navigation 3 Tab** (🌱 Kebun | 🏪 Pasar | 🍲 Dapur), berbagi satu state in-memory + `localStorage` dan satu `artEngine.js` pemuat WebP.
- **Kelebihan:** Alur *tanam → panen → jual → beli bahan kurang → masak* terasa satu kesatuan tanpa reload; pintasan "Beli Kekurangan di Pasar" dari kartu resep langsung membuka tab Pasar terfilter ke resep itu; UX paling ramah anak di layar HP.
- **Trade-off:** Perlu menata ulang canvas Kebun menjadi portrait `360x420` (3×4 petak) dan memecah kode menjadi modul-modul terpisah agar tetap rapi.

### Approach B — Dua Halaman Terpisah (`/kebun-gizi` dan `/dapur-nusantara`) Berbagi `localStorage`
Mempertahankan `/kebun-gizi` lama (landscape 16:9) dan membuat halaman `/dapur-nusantara` terpisah yang membaca `localStorage` yang sama.
- **Kelebihan:** Perubahan lebih sedikit di halaman Kebun lama.
- **Trade-off:** Anak harus pindah halaman bolak-balik setiap kali kurang bahan, tampilan Kebun 16:9 kurang nyaman di HP portrait, dan duplikasi loader aset/HUD.

**Keputusan:** Approach A dipilih karena sesuai permintaan user untuk menggabungkan keduanya menjadi satu alur ekonomi-memasak dan fokus mobile-first.

---

## 5. Architecture & Detailed Design

### 5.1 Mobile-First Layout Structure
```
+------------------------------------+
| [Avatar Lv.X | ★ Poin | 🪙 Koin]  |  <- Compact Top Resource Bar (52px)
|                    [📖] [❓] [🔊]  |
+------------------------------------+
|                                    |
|     ACTIVE VIEW STAGE (flex: 1)    |
|  - Tab 1: Kebun (Misi + 3x4 Canvas |
|           + Status + Alat & Benih) |
|  - Tab 2: Pasar (Jual | Beli +     |
|           Filter Resep & Kategori) |
|  - Tab 3: Dapur (31 Resep Grid /   |
|           3:4 Cooking Canvas)      |
|                                    |
+------------------------------------+
|  🌱 Kebun  |  🏪 Pasar  | 🍲 Dapur |  <- Sticky Bottom Nav (60px + safe-area)
|               (badge)     (badge)  |
+------------------------------------+
```
- Pada layar lebar (`>= 520px`), `.app-shell` berukuran `max-width: 480px; height: min(100dvh, 920px)` terpusat dengan border lembut & latar padang rumput/krem agar terasa seperti aplikasi mobile yang rapi.
- Saat sesi memasak aktif di Dapur Nusantara, bottom nav disembunyikan sementara (atau muncul tombol "Kembali ke Menu Resep") agar layar HP memberi ruang maksimal bagi kanvas 3:4 (`720x960`).

### 5.2 Daftar 14 Benih Kebun (100% Kompatibel dengan 31 Resep)

| No | ID | Nama | Kategori | Sprout | Harga Jual Panen | Harga Beli Pasar | Poin Panen | Art Key (WebP) |
|---|---|---|---|---|---:|---:|---:|---|
| 1 | `bayam` | Bayam | sayur | `leafy` | 15 | 25 | 20 | `spinach` |
| 2 | `kangkung` | Kangkung | sayur | `leafy` | 15 | 25 | 20 | `s_kangkung` |
| 3 | `wortel` | Wortel | sayur | `stalk` | 18 | 28 | 20 | `carrot` |
| 4 | `tomat` | Tomat | sayur | `vine` | 18 | 28 | 20 | `tomato` |
| 5 | `jagung` | Jagung | sayur | `stalk` | 20 | 30 | 25 | `corn` |
| 6 | `labu` | Labu Siam | sayur | `vine` | 20 | 30 | 25 | `s_labu` |
| 7 | `kacangpanjang` | Kacang Panjang | sayur | `vine` | 18 | 28 | 20 | `s_kacangpanjang` |
| 8 | `timun` | Timun | sayur | `vine` | 15 | 25 | 20 | `s_timun` |
| 9 | `cabai` | Cabai Merah | bumbu | `vine` | 16 | 25 | 20 | `s_cabai` |
| 10 | `bawang` | Bawang Merah | bumbu | `stalk` | 16 | 25 | 20 | `s_bawang` |
| 11 | `kemangi` | Daun Kemangi | bumbu | `leafy` | 14 | 22 | 20 | `s_kemangi` |
| 12 | `serai` | Serai | bumbu | `stalk` | 15 | 22 | 20 | `s_serai` |
| 13 | `kunyit` | Kunyit | bumbu | `stalk` | 18 | 26 | 25 | `s_kunyit` |
| 14 | `jahe` | Jahe | bumbu | `stalk` | 18 | 26 | 25 | `s_jahe` |

> **Catatan:** Harga jual panen (`14–20` Koin per panen) didesain agar **2–4 kali panen** sudah cukup untuk membeli bahan pelengkap satu resep (total biaya bahan non-kebun per resep berkisar `40–130` Koin). Modal awal pemain baru: `30` Koin agar langsung terasa menyenangkan, namun tetap mendorong berkebun & menjual panen.

### 5.3 Katalog Pasar (51 Bahan Resep + Harga Seimbang)
Semua 51 bahan yang muncul pada langkah `P([...])` di 31 resep tersedia di Pasar Penjual, dikelompokkan dalam 6 kategori:
- **Sayur (13):** 8 sayur kebun di atas + `tauge` (18), `kol` (20), `seledri` (16), `bengkuang` (22), `rotan` (28)
- **Bumbu (12):** 6 bumbu kebun di atas + `putih` (20), `rawit` (20), `lengkuas` (20), `salam` (16), `pandan` (16), `asam` (18), `kluwek` (24), `pala` (25)
- **Protein (8):** `tahu` (22), `tempe` (22), `telurr` (24), `ikan` (35), `ayam` (38), `daging` (45), `kepiting` (48), `kacang` (22)
- **Karbo & Olahan (8):** `nasi` (20), `nasimerah` (24), `lontong` (24), `adonan` (24), `ubi` (22), `singkong` (20), `santan` (22), `kelapa` (20), `gula` (18), `tempoyak` (30)
- **Buah (6):** `jeruk` (18), `pisang` (22), `mangga` (26), `nanas` (26), `pepaya` (24), `apel` (26), `stroberi` (28)

*(Penetapan kategori detail dikunci dalam `recipesData.js` dengan 5 tab filter UI: `Semua`, `Protein`, `Sayur`, `Bumbu`, `Buah & Olahan`.)*

### 5.4 Hadiah & Siklus Permainan
- **Panen di Kebun:** `+1` ke `inventory[cropId]`, `+veg.points` Poin Gizi, buka Kartu Edukasi Gizi (panen pertama), cek Misi Piring Sehat (`+50` Poin Gizi & `+25` Koin saat misi 3 tanaman selesai).
- **Jual di Pasar:** `inventory[cropId] -= qty`, `coins += qty * veg.sellPrice`.
- **Beli di Pasar:** `coins -= qty * item.buyPrice`, `inventory[itemId] += qty`.
- **Masak di Dapur Nusantara:**
  - Syarat mulai: setiap bahan di `recipe.langkah[0].b` memiliki `inventory[id] >= 1`.
  - Langkah `pilih` tetap dimainkan sebagai mini-game memilih bahan resep dari rak, lalu lanjut `iris` / `ulek` / `aduk` / `matang` / `tuang` / `lilit` → `plat` (Plating) → `sajikuah` (jika berkuah).
  - Saat masakan selesai disajikan (`selesaiSaji`):
    - Kurangi `inventory[id] -= 1` untuk setiap bahan di `recipe.langkah[0].b` (dijaga tidak pernah `< 0`).
    - Simpan bintang tertinggi (`1..3`) di `state.recipeStars[recipe.id]`.
    - Beri hadiah: Poin Gizi = `20 * stars` (`20 / 40 / 60`), Koin bonus = `15 * stars` (`15 / 30 / 45`), plus bonus pertama kali memasak resep tersebut `+25` Poin Gizi!

### 5.5 Persistensi & Migrasi `localStorage`
- Key baru: `kebun-gizi-nusantara-v2`.
- Struktur:
  ```js
  {
    version: 2,
    points: 0,
    coins: 30,
    plots: [/* 12 plots: { vegId, stage, watered, growTimer } */],
    harvestedIds: [],      // subset of 14 GARDEN_CROPS
    inventory: {},         // Record<ingredientId, number> (>= 0)
    missionIds: [],        // 3 crop IDs from GARDEN_CROPS
    missionCompletedIds: [],
    recipeStars: {},       // Record<recipeId, 1|2|3>
  }
  ```
- Jika `kebun-gizi-nusantara-v2` belum ada tetapi `kebun-gizi-pixel-v1` ada: migrasi `points`, salin `harvestedIds` & `plots` yang ID-nya masih ada di 14 tanaman baru (`wortel`, `bayam`, `tomat`, `jagung`, `labu`), set `coins: 30`, regenerate `missionIds` jika ada ID lama yang tidak valid.

### 5.6 Struktur File Modul
- `scripts/extract-dapur-assets.ts` — Skrip Bun untuk mengekstrak 85 WebP aktif dari `/home/sectra/Downloads/Si-Cehat-Gabungan(1).html` ke `public/kebun-gizi/assets/`.
- `public/kebun-gizi/assets/art/*.webp` (53 file) & `public/kebun-gizi/assets/dishes/*.webp` (32 file).
- `public/kebun-gizi/nutritionData.js` — 14 benih kebun, kuis gizi, generator Misi Piring Sehat.
- `public/kebun-gizi/recipesData.js` — 51 bahan pasar, 31 resep Nusantara, fungsi ekonomi & validasi stok murni.
- `public/kebun-gizi/artEngine.js` — Loader WebP + mesin gambar Canvas 2D bergaris tepi Dapur Nusantara (`BAHAN`, `HIAS`, `wadah`, `gb`, `hidangan`).
- `public/kebun-gizi/sprites.js` — Sprite tahap tumbuh 0–2 (`seedMound`, `sprouts`, `youngShoots`) & ikon HUD petani/siram/panen.
- `public/kebun-gizi/garden.js` — Renderer Kebun portrait `360x420` (3×4 petak squircle) dengan tanaman matang memakai ilustrasi WebP `artEngine`.
- `public/kebun-gizi/audio.js` — Web Audio SFX (kebun, koin, beli, masak, bintang).
- `public/kebun-gizi/market.js` — Controller UI Tab Pasar Penjual (Jual Panen + Beli Bahan + Pintasan Belanja per Resep).
- `public/kebun-gizi/kitchen.js` — Controller UI Tab Dapur Nusantara (31 Kartu Resep + Modal Detail Bahan + Panggung Canvas 3:4 memasak & plating + Layar Hasil).
- `public/kebun-gizi/main.js` — State store, migrasi `localStorage`, navigasi 3 tab mobile, loop animasi, modal Buku Gizi/Kartu Gizi/Kuis.
- `public/kebun-gizi/index.html`, `public/kebun-gizi/style.css`, `public/kebun-gizi/nutritionData.d.ts`.
- `src/server/__tests__/kebun-gizi.test.ts` — Unit test integritas aset, data 14 benih, 31 resep, ekonomi, dan migrasi.
