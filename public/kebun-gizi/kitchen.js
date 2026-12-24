(function (root) {
  'use strict';

  const {
    RECIPES,
    RECIPE_MAP,
    INGREDIENT_MAP,
    BELANJA_POOL,
    getRecipeRequiredIngredients,
    getMissingIngredients,
    canCookRecipe,
    consumeRecipeIngredients,
    ArtEngine,
    audio,
  } = root.KebunGizi;

  const {
    TAU,
    TEPI,
    BAHAN,
    WARNA_KUAH,
    kuahDari,
    padat,
    pk,
    el,
    box,
    garis,
    acak,
    nada,
    bentuk,
    lengkung,
    daun,
  } = ArtEngine;

  const AX = 340;
  const AY = 560;
  const rakPos = (i) => [76 + (i % 5) * 142, 730 + Math.floor(i / 5) * 140];
  const halus = (v) => {
    const c = Math.max(0, Math.min(1, v));
    return c * c * (3 - 2 * c);
  };
  const bin = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

  // Rice grain simulation for Tumpeng / nasi kuning stirring scene
  const BUTIR = (() => {
    const r = acak(41);
    const q = acak(97);
    return Array.from({ length: 1100 }, (_, i) => {
      const d = Math.sqrt((i + 0.5) / 1100);
      const a = i * 2.39996;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      return {
        d,
        a,
        arah: r[i % 120] * 6 + i,
        z: q[(i * 7) % 120],
        campur: Math.max(
          0,
          Math.min(
            1,
            0.5 +
              0.3 * Math.sin(x * 5.2 + 1) +
              0.3 * Math.sin(y * 6.1 + x * 3) +
              (r[(i * 3) % 120] - 0.5) * 0.35,
          ),
        ),
      };
    });
  })();

  const WARNA_BUTIR = {};
  function gambarButir(c) {
    if (!WARNA_BUTIR[c] && typeof document !== 'undefined') {
      const k = document.createElement('canvas');
      k.width = 60;
      k.height = 36;
      const x = k.getContext('2d');
      const g = x.createLinearGradient(0, 4, 0, 32);
      g.addColorStop(0, nada(c, 0.45));
      g.addColorStop(0.55, c);
      g.addColorStop(1, nada(c, -0.22));
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(30, 18, 28, 11, 0, 0, TAU);
      x.fill();
      x.strokeStyle = nada(c, -0.34);
      x.lineWidth = 2.5;
      x.stroke();
      WARNA_BUTIR[c] = k;
    }
    return WARNA_BUTIR[c];
  }

  class KitchenController {
    constructor(containerEl, callbacks) {
      this.container = containerEl;
      this.callbacks = callbacks || {};
      this.filter = 'all'; // 'all' | 'ready' | 'unstarred'
      this.mode = 'menu'; // 'menu' | 'cook' | 'result'
      this.G = null;
      this.S = null;
      this.tekan = false;
      this.activePointerId = null;
      this.last = null;
      this.sajiLocked = false;
      this.stepAdvanceTimer = null;

      this.cv = null;
      this.cx = null;
      this.elTitik = null;
      this.elJudul = null;
      this.elPetunjuk = null;
      this.elSaji = null;
      this.lastResult = null;
      this._prepRecipeId = null;
    }

    isCooking() {
      return this.mode === 'cook';
    }

    _getState() {
      return this.callbacks.getState
        ? this.callbacks.getState()
        : { coins: 0, points: 0, inventory: {}, recipeStars: {} };
    }

    _setCookingMode(active) {
      if (this.callbacks.onCookingModeChange) {
        this.callbacks.onCookingModeChange(active);
      }
    }

    _notify(msg) {
      if (this.callbacks.onNotify) this.callbacks.onNotify(msg);
    }

    render() {
      if (this.mode === 'cook' && this.G) {
        // Keep active cooking stage intact
        return;
      }
      if (this.mode === 'result' && this.lastResult) {
        this._renderResultView();
        return;
      }
      this.renderMenu();
    }

    renderMenu() {
      if (this.stepAdvanceTimer) {
        clearTimeout(this.stepAdvanceTimer);
        this.stepAdvanceTimer = null;
      }
      this.G = null;
      this.S = null;
      this.tekan = false;
      this.activePointerId = null;
      this.sajiLocked = false;
      this.mode = 'menu';
      this._setCookingMode(false);

      if (!this.container) return;
      const state = this._getState();
      const starsMap = state.recipeStars || {};
      const totalStars = RECIPES.reduce((sum, r) => sum + (starsMap[r.id] || 0), 0);
      const readyCount = RECIPES.filter((r) => canCookRecipe(r, state.inventory)).length;

      this.container.innerHTML = '';

      // Header + Progress + Filter Pills
      const head = document.createElement('div');
      head.className = 'kitchen-head';
      head.innerHTML = `
        <div class="kitchen-title-row">
          <div>
            <h2 class="section-heading">Dapur Nusantara</h2>
            <p class="section-sub">Masak 31 resep lokal dari hasil kebun & pasar</p>
          </div>
          <div class="stars-pill" aria-label="Total bintang dapur">
            <span>★</span><strong>${totalStars}/${RECIPES.length * 3}</strong>
          </div>
        </div>
        <div class="filter-pills" role="tablist" aria-label="Filter Resep">
          <button type="button" class="filter-pill${this.filter === 'all' ? ' active' : ''}" data-filter="all">Semua (${RECIPES.length})</button>
          <button type="button" class="filter-pill${this.filter === 'ready' ? ' active' : ''}" data-filter="ready">🍲 Siap Masak (${readyCount})</button>
          <button type="button" class="filter-pill${this.filter === 'unstarred' ? ' active' : ''}" data-filter="unstarred">☆ Belum 3★</button>
        </div>
      `;
      head.querySelectorAll('[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playClick();
          this.filter = btn.dataset.filter;
          this.renderMenu();
        });
      });
      this.container.appendChild(head);

      // Sort: ready-to-cook recipes first, then fewest missing ingredients
      const filtered = RECIPES.filter((r) => {
        if (this.filter === 'ready') return canCookRecipe(r, state.inventory);
        if (this.filter === 'unstarred') return (starsMap[r.id] || 0) < 3;
        return true;
      }).sort((a, b) => {
        const ma = getMissingIngredients(a, state.inventory).length;
        const mb = getMissingIngredients(b, state.inventory).length;
        return ma - mb;
      });

      const body = document.createElement('div');
      body.className = 'kitchen-body';

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-card';
        empty.innerHTML = `
          <div class="empty-emoji" aria-hidden="true">🍲</div>
          <h3>${this.filter === 'ready' ? 'Belum Ada Resep yang Siap' : 'Semua Resep Sudah 3 Bintang!'}</h3>
          <p>${
            this.filter === 'ready'
              ? 'Panen sayur di Kebun lalu jual dan beli bahan pelengkap di Pasar untuk mulai memasak!'
              : 'Hebat sekali! Kamu sudah menguasai seluruh 31 resep Nusantara.'
          }</p>
          <button type="button" class="primary-pill" id="kitchen-empty-cta">${
            this.filter === 'ready' ? 'Lihat Semua Resep' : 'Tampilkan Semua'
          }</button>
        `;
        empty.querySelector('#kitchen-empty-cta').addEventListener('click', () => {
          audio.playClick();
          this.filter = 'all';
          this.renderMenu();
        });
        body.appendChild(empty);
        this.container.appendChild(body);
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'recipe-grid';

      for (const r of filtered) {
        const missing = getMissingIngredients(r, state.inventory);
        const isReady = missing.length === 0;
        const stars = starsMap[r.id] || 0;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `recipe-card${isReady ? ' ready' : ''}`;

        const thumb = document.createElement('canvas');
        thumb.width = 240;
        thumb.height = 240;
        thumb.className = 'recipe-thumb';
        thumb.setAttribute('aria-hidden', 'true');
        ArtEngine.drawDishThumbnail(thumb, r);

        const statusBadge = document.createElement('span');
        statusBadge.className = `recipe-status ${isReady ? 'is-ready' : 'is-missing'}`;
        statusBadge.textContent = isReady ? '✓ Siap Masak' : `Kurang ${missing.length} bahan`;

        const title = document.createElement('strong');
        title.className = 'recipe-name';
        title.textContent = r.n;

        const origin = document.createElement('small');
        origin.className = 'recipe-origin';
        origin.textContent = r.asal;

        const gizi = document.createElement('small');
        gizi.className = 'recipe-gizi';
        gizi.textContent = r.gizi;

        const starEl = document.createElement('span');
        starEl.className = 'recipe-stars';
        starEl.setAttribute('aria-label', `${stars} dari 3 bintang`);
        starEl.textContent = bin(stars);

        card.appendChild(statusBadge);
        card.appendChild(thumb);
        card.appendChild(title);
        card.appendChild(origin);
        card.appendChild(gizi);
        card.appendChild(starEl);

        card.addEventListener('click', () => {
          audio.playClick();
          this.openRecipePrep(r.id);
        });

        grid.appendChild(card);
      }

      body.appendChild(grid);
      this.container.appendChild(body);
    }

    openRecipePrep(recipeId) {
      const recipe = RECIPE_MAP[recipeId];
      if (!recipe) return;
      this._prepRecipeId = recipeId;

      const dlg = document.getElementById('modal-recipe-prep');
      if (!dlg) {
        if (canCookRecipe(recipe, this._getState().inventory)) {
          this.startCooking(recipeId);
        }
        return;
      }

      const state = this._getState();
      const reqIds = getRecipeRequiredIngredients(recipe);
      const missing = getMissingIngredients(recipe, state.inventory);
      const isReady = missing.length === 0;
      const missingCost = missing.reduce((sum, m) => sum + m.buyPrice, 0);

      document.getElementById('prep-title').textContent = recipe.n;
      document.getElementById('prep-origin').textContent = `${recipe.asal} · ${recipe.gizi}`;
      document.getElementById('prep-desk').textContent = recipe.desk;
      ArtEngine.drawDishThumbnail(document.getElementById('prep-dish-canvas'), recipe);

      const listEl = document.getElementById('prep-ingredients');
      listEl.innerHTML = '';
      for (const id of reqIds) {
        const info = INGREDIENT_MAP[id];
        if (!info) continue;
        const stock = state.inventory[id] || 0;
        const have = stock >= 1;

        const row = document.createElement('div');
        row.className = `prep-ing-row ${have ? 'have' : 'missing'}`;
        const icon = document.createElement('canvas');
        icon.width = 48;
        icon.height = 48;
        icon.className = 'prep-ing-icon';
        ArtEngine.drawIngredientThumbnail(icon, id);

        const textWrap = document.createElement('div');
        textWrap.className = 'prep-ing-text';
        textWrap.innerHTML = `
          <strong>${info.name}</strong>
          <small>${info.plantable ? '🌱 Dari Kebun / Pasar' : '🏪 Beli di Pasar'} · 🪙 ${info.buyPrice}</small>
        `;

        const pill = document.createElement('span');
        pill.className = `prep-stock-pill ${have ? 'ok' : 'no'}`;
        pill.textContent = have ? `✓ Stok ${stock}` : 'Kurang';

        row.appendChild(icon);
        row.appendChild(textWrap);
        row.appendChild(pill);
        listEl.appendChild(row);
      }

      const actionBtn = document.getElementById('prep-primary-btn');
      actionBtn.className = isReady ? 'btn-green full-btn' : 'primary-pill full-btn';
      actionBtn.textContent = isReady
        ? '🔥 Mulai Masak Sekarang!'
        : `🛒 Beli ${missing.length} Bahan Kurang di Pasar (🪙 ${missingCost})`;

      actionBtn.onclick = () => {
        audio.playClick();
        dlg.close();
        if (isReady) {
          this.startCooking(recipe.id);
        } else if (this.callbacks.onBuyForRecipe) {
          this.callbacks.onBuyForRecipe(recipe.id);
        }
      };

      if (typeof dlg.showModal === 'function') {
        if (!dlg.open) dlg.showModal();
      }
    }

    startCooking(recipeId) {
      const recipe = RECIPE_MAP[recipeId];
      if (!recipe) return;
      const state = this._getState();
      if (!canCookRecipe(recipe, state.inventory)) {
        audio.playError();
        this._notify('Bahan belum lengkap! Yuk panen di Kebun atau beli di Pasar dulu.');
        this.openRecipePrep(recipeId);
        return;
      }

      this.mode = 'cook';
      this.sajiLocked = false;
      this.G = { r: recipe, i: 0, nilai: [] };
      this._setCookingMode(true);

      this.container.innerHTML = `
        <div class="cook-stage-wrap">
          <div class="cook-hud">
            <div class="cook-hud-top">
              <button type="button" class="cook-back-btn" id="cook-exit">← Menu</button>
              <div class="titik" id="cook-titik"></div>
            </div>
            <h2 id="cook-judul"></h2>
            <p id="cook-petunjuk" aria-live="polite"></p>
          </div>
          <div class="cook-canvas-box">
            <canvas id="dapur-canvas" width="720" height="960" aria-label="Area memasak Dapur Nusantara"></canvas>
          </div>
          <div class="cook-actions">
            <button type="button" id="cook-saji" class="primary-pill full-btn" hidden>🍽️ Sajikan Hidangan</button>
          </div>
        </div>
      `;

      this.cv = this.container.querySelector('#dapur-canvas');
      this.cx = this.cv.getContext('2d');
      this.elTitik = this.container.querySelector('#cook-titik');
      this.elJudul = this.container.querySelector('#cook-judul');
      this.elPetunjuk = this.container.querySelector('#cook-petunjuk');
      this.elSaji = this.container.querySelector('#cook-saji');

      this.container.querySelector('#cook-exit').addEventListener('click', () => {
        audio.playClick();
        // Review Focus #1: Exiting mid-cook does NOT consume ingredients
        this._notify('Kembali ke menu Dapur. Bahan masakanmu masih aman di stok!');
        this.renderMenu();
      });

      this.elSaji.addEventListener('click', () => this._handleSajiClick());
      this._bindCanvasEvents();
      this._startStep();
    }

    _atur(j, p) {
      if (this.elJudul) this.elJudul.textContent = j;
      if (this.elPetunjuk) this.elPetunjuk.textContent = p;
    }

    _startStep() {
      if (!this.G) return;
      const L = this.G.r.langkah;
      const s = L[this.G.i];
      if (this.elSaji) this.elSaji.hidden = true;
      if (this.elTitik) {
        this.elTitik.innerHTML = Array.from(
          { length: L.length + 1 },
          (_, i) => `<i class="${i <= this.G.i ? 'on' : ''}"></i>`,
        ).join('');
      }
      if (!s) return this._siapPlating();

      this.S = { ...s, p: 0, salah: 0, selesai: 0, w: 0 };
      const S = this.S;

      if (s.t === 'pilih') {
        const lain = BELANJA_POOL.filter((k) => !s.b.includes(k))
          .sort(() => Math.random() - 0.5)
          .slice(0, Math.max(0, 12 - s.b.length));
        S.rak = [...s.b, ...lain].sort(() => Math.random() - 0.5);
        S.ambil = [];
        this._atur('Siapkan bahan ' + this.G.r.n, 'Ketuk bahan dari stok yang ada di daftar resep.');
      } else if (s.t === 'iris') {
        S.gx = Array.from({ length: s.n }, (_, i) => 170 + (i * 380) / (s.n - 1));
        S.kena = S.gx.map(() => null);
        const label = BAHAN[s.k] ? BAHAN[s.k][0].toLowerCase() : s.k;
        this._atur('Iris ' + label, 'Geser pisau dari atas ke bawah di setiap garis putus-putus.');
      } else if (s.t === 'ulek') {
        this._atur('Ulek bumbu', 'Putar jarimu melingkar di atas cobek sampai halus.');
      } else if (s.t === 'aduk') {
        this._atur(s.judul, 'Putar jarimu melingkar untuk mengaduk.');
      } else if (s.t === 'matang') {
        S.jum = 3;
        S.idx = 0;
        S.hasil = [];
        this._atur(s.judul, 'Ketuk saat jarum berada di zona hijau. Lakukan 3 kali.');
      } else if (s.t === 'tuang') {
        S.isi = 0;
        S.tahan = false;
        this._atur(s.judul, 'Tekan dan tahan untuk menuang, lepas tepat di garis.');
      } else if (s.t === 'lilit') {
        S.jadi = 0;
        this._atur(s.judul, 'Putar jarimu melingkar untuk melilitkan adonan.');
      }
    }

    _beres(skor) {
      if (!this.S || this.S.selesai || !this.G) return;
      this.S.selesai = performance.now();
      this.S.skor = Math.round(Math.max(40, Math.min(100, skor)));
      this.G.nilai.push([this.elJudul ? this.elJudul.textContent : 'Langkah', this.S.skor]);
      audio.playCookStep(660);
      setTimeout(() => audio.playCookStep(880), 110);
      const currentGame = this.G;
      this.stepAdvanceTimer = setTimeout(() => {
        if (this.G === currentGame && this.mode === 'cook') {
          this.G.i++;
          this._startStep();
        }
      }, 1050);
    }

    _siapPlating() {
      const r = this.G.r;
      const jenis = [...new Set(padat(r).map((p) => p[0]))];
      const tambah = ['seledri', 'kemangi', 'jeruk', 'tomat', 'timun', 'rawit', 'telurr', 'cabai', 'wortel', 'buncis']
        .filter((k) => !jenis.includes(k))
        .slice(0, Math.max(0, 10 - jenis.length));
      this.S = { t: 'plat', rak: [...jenis, ...tambah], item: [], seret: null, contoh: true };
      this._atur(
        'Plating ' + r.n,
        'Seret bahan dari rak ke ' +
          r.wadah +
          '. Ikuti bayangan contoh. Seret keluar untuk membuang.' +
          (kuahDari(r) ? ' Kuah dituang setelah kamu menyajikan.' : ''),
      );
      if (this.elSaji) this.elSaji.hidden = false;
    }

    _nilaiPlat() {
      const bebas = [...this.S.item];
      let total = 0;
      const solids = padat(this.G.r);
      solids.forEach(([k, dx, dy]) => {
        let bi = -1;
        let bd = 1e9;
        bebas.forEach((o, i) => {
          const d = Math.hypot(o.x - 360 - dx, o.y - 340 - dy);
          if (o.k === k && d < bd) {
            bd = d;
            bi = i;
          }
        });
        if (bi >= 0) {
          bebas.splice(bi, 1);
          total += 100 - Math.min(50, Math.max(0, bd - 35) * 0.4);
        }
      });
      return Math.max(0, total / Math.max(1, solids.length) - Math.max(0, bebas.length - 2) * 5);
    }

    _handleSajiClick() {
      if (this.sajiLocked || !this.S || !this.G) return;
      if (!this.S.item || !this.S.item.length) {
        if (this.elPetunjuk) {
          this.elPetunjuk.textContent = 'Piringnya masih kosong. Seret dulu bahannya ke atas piring.';
        }
        audio.playError();
        return;
      }
      if (this.S.t !== 'plat') return;

      this.sajiLocked = true;
      const plat = Math.round(this._nilaiPlat());
      const k = kuahDari(this.G.r);
      if (!k) {
        this._selesaiSaji(plat);
        return;
      }
      this.S = { t: 'sajikuah', item: this.S.item, w: 0, plat, warna: WARNA_KUAH[k], selesai: true };
      if (this.elSaji) this.elSaji.hidden = true;
      this._atur('Plating ' + this.G.r.n, 'Tuangkan kuah perlahan. Bahan tetap terlihat.');
    }

    _selesaiSaji(plat) {
      if (!this.G) return;
      const g = this.G;
      const r = g.r;

      // Capture final plated canvas snapshot
      ArtEngine.setContext(this.cx);
      this._meja();
      if (this.S && this.S.t === 'sajikuah' && ArtEngine.getDishImage(r.dishArtKey)) {
        ArtEngine.drawDish(this.cx, r, 360, 345, 640, 540, 1);
      } else if (this.S && this.S.t === 'sajikuah') {
        ArtEngine.wadah(this.cx, r.wadah);
        this.S.item.forEach((o) => ArtEngine.drawIngredient(this.cx, pk(o.k, r), o.x, o.y, o.s));
        ArtEngine.lapisKuah(this.cx, 1, this.S.warna, 0);
      } else {
        this._gambarPlat(false);
      }

      const snap = document.createElement('canvas');
      snap.width = 640;
      snap.height = 640;
      snap.getContext('2d').drawImage(this.cv, 40, 30, 640, 640, 0, 0, 640, 640);
      const snapshotUrl = snap.toDataURL();

      g.nilai.push(['Plating', plat]);
      const cookScores = g.nilai.slice(0, -1);
      const masak =
        cookScores.length > 0
          ? cookScores.reduce((a, b) => a + b[1], 0) / cookScores.length
          : 100;
      const skor = Math.round(masak * 0.6 + plat * 0.4);
      const b = skor >= 85 ? 3 : skor >= 65 ? 2 : 1;

      // Review Focus #1: Atomically consume ingredients once on completion
      const state = this._getState();
      consumeRecipeIngredients(state, r.id);

      const prevBest = (state.recipeStars && state.recipeStars[r.id]) || 0;
      const isFirstCook = prevBest === 0;
      if (!state.recipeStars) state.recipeStars = {};
      if (b > prevBest) {
        state.recipeStars[r.id] = b;
      }

      const earnedPoints = r.rewardPoints * b + (isFirstCook ? 25 : 0);
      const earnedCoins = r.rewardCoins * b;
      state.points = Math.max(0, Math.floor(state.points || 0)) + earnedPoints;
      state.coins = Math.max(0, Math.floor(state.coins || 0)) + earnedCoins;

      if (this.callbacks.onStateChanged) {
        this.callbacks.onStateChanged();
      }

      const kata = [
        'Sudah matang dan bisa dimakan. Coba lagi supaya lebih rapi.',
        'Enak! Sedikit lagi jadi juara dapur.',
        'Mantap sekali, rasa dan tampilannya juara!',
      ][b - 1];

      this.G = null;
      this.S = null;
      this.mode = 'result';
      this._setCookingMode(false);
      this.lastResult = {
        recipe: r,
        snapshotUrl,
        stars: b,
        skor,
        kata,
        nilai: g.nilai,
        earnedPoints,
        earnedCoins,
        isFirstCook,
      };

      audio.playCookSuccess();
      this._renderResultView();
    }

    _renderResultView() {
      if (!this.container || !this.lastResult) return;
      const res = this.lastResult;
      const state = this._getState();
      const canCookAgain = canCookRecipe(res.recipe, state.inventory);

      this.container.innerHTML = `
        <div class="cook-result-card">
          <h2>${res.recipe.n} siap disajikan!</h2>
          <img class="result-dish-img" alt="Hasil plating ${res.recipe.n}" src="${res.snapshotUrl}">
          <div class="result-stars" aria-label="${res.stars} dari 3 bintang">${bin(res.stars)}</div>
          <h3 class="result-score">Skor ${res.skor}</h3>
          <p class="result-kata">${res.kata}</p>
          <div class="result-rewards">
            <span class="reward-pill points">★ +${res.earnedPoints} Poin Gizi${res.isFirstCook ? ' (Termasuk +25 Resep Baru!)' : ''}</span>
            <span class="reward-pill coins">🪙 +${res.earnedCoins} Koin</span>
          </div>
          <p class="result-gizi"><b>Kandungan utama:</b> ${res.recipe.gizi}</p>
          <ul class="result-breakdown"></ul>
          <div class="result-actions">
            <button type="button" class="primary-pill" id="res-again">
              ${canCookAgain ? '🔥 Masak Lagi' : '🛒 Belanja Bahan di Pasar'}
            </button>
            <button type="button" class="secondary-pill" id="res-menu">Pilih Menu Lain</button>
          </div>
        </div>
      `;

      const ul = this.container.querySelector('.result-breakdown');
      res.nilai.forEach(([name, val]) => {
        const li = document.createElement('li');
        const sp = document.createElement('span');
        sp.textContent = name;
        const b = document.createElement('b');
        b.textContent = String(val);
        li.appendChild(sp);
        li.appendChild(b);
        ul.appendChild(li);
      });

      this.container.querySelector('#res-again').addEventListener('click', () => {
        audio.playClick();
        if (canCookAgain) {
          this.startCooking(res.recipe.id);
        } else if (this.callbacks.onBuyForRecipe) {
          this.callbacks.onBuyForRecipe(res.recipe.id);
        }
      });

      this.container.querySelector('#res-menu').addEventListener('click', () => {
        audio.playClick();
        this.lastResult = null;
        this.renderMenu();
      });
    }

    _jarum() {
      const f = (this.S.w * (0.55 + this.S.idx * 0.12)) % 2;
      return f < 1 ? f : 2 - f;
    }

    _bindCanvasEvents() {
      const cv = this.cv;
      const pos = (e) => {
        const b = cv.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) return [360, 480];
        return [((e.clientX - b.left) * 720) / b.width, ((e.clientY - b.top) * 960) / b.height];
      };

      cv.onpointerdown = (e) => {
        if (!this.G || !this.S || this.S.selesai) return;
        if (this.tekan && this.activePointerId !== null && this.activePointerId !== e.pointerId) {
          return;
        }
        e.preventDefault();
        if (typeof cv.setPointerCapture === 'function') {
          try {
            cv.setPointerCapture(e.pointerId);
          } catch {}
        }
        this.tekan = true;
        this.activePointerId = e.pointerId;
        const [x, y] = pos(e);
        this.last = [x, y];
        const S = this.S;

        if (S.t === 'pilih') {
          S.rak.forEach((k, i) => {
            const cxp = 132 + (i % 3) * 228;
            const cyp = 330 + Math.floor(i / 3) * 170;
            if (Math.abs(x - cxp) < 100 && Math.abs(y - cyp) < 78 && !S.ambil.includes(k)) {
              if (S.b.includes(k)) {
                S.ambil.push(k);
                audio.playCookStep(500 + S.ambil.length * 60);
                if (S.ambil.length === S.b.length) this._beres(100 - S.salah * 10);
              } else {
                S.salah++;
                S.goyang = [i, performance.now()];
                audio.playError();
              }
            }
          });
        } else if (S.t === 'matang') {
          const j = this._jarum();
          const d = Math.abs(j - 0.68);
          const v = d < 0.09 ? 100 : d < 0.2 ? 80 : 55;
          S.hasil.push(v);
          S.kilat = [
            v === 100 ? 'Pas!' : v === 80 ? 'Lumayan' : j < 0.68 ? 'Masih mentah' : 'Agak gosong',
            performance.now(),
          ];
          audio.playCookStep(v === 100 ? 800 : v === 80 ? 500 : 200);
          S.idx++;
          S.w = 0;
          if (S.idx >= S.jum) {
            this._beres(S.hasil.reduce((a, b) => a + b, 0) / S.jum);
          }
        } else if (S.t === 'tuang') {
          S.tahan = true;
        } else if (S.t === 'plat') {
          let ada = false;
          S.rak.forEach((k, i) => {
            const [rx, ry] = rakPos(i);
            if (Math.abs(x - rx) < 66 && Math.abs(y - ry) < 66) {
              const c = this.G.r.plat.find((p) => p[0] === k);
              S.seret = { k, x, y, s: c ? c[3] : 0.8 };
              ada = true;
            }
          });
          if (!ada) {
            for (let i = S.item.length - 1; i >= 0; i--) {
              const o = S.item[i];
              if (Math.hypot(x - o.x, y - o.y) < Math.min(90, 45 * o.s)) {
                S.item.splice(i, 1);
                S.seret = { ...o, x, y };
                break;
              }
            }
          }
        }
      };

      cv.onpointermove = (e) => {
        if (!this.tekan || !this.G || !this.S || this.S.selesai) return;
        if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
        const [x, y] = pos(e);
        const [px, py] = this.last || [x, y];
        const S = this.S;

        if (S.t === 'iris') {
          S.pisau = [x, y];
          S.gx.forEach((g, i) => {
            if (S.kena[i] === null && Math.abs(x - g) < 40) {
              S.jejak = S.jejak || {};
              const j = S.jejak[i] || (S.jejak[i] = { a: y, b: y, e: 0, n: 0 });
              j.a = Math.min(j.a, y);
              j.b = Math.max(j.b, y);
              j.e += Math.abs(x - g);
              j.n++;
              if (j.b - j.a > 170) {
                S.kena[i] = Math.max(0, j.e / j.n - 8);
                audio.playCookStep(300);
                if (S.kena.every((v) => v !== null)) {
                  this._beres(100 - (S.kena.reduce((a, b) => a + b, 0) / S.n) * 1.5);
                }
              }
            }
          });
        } else if (S.t === 'ulek' || S.t === 'aduk' || S.t === 'lilit') {
          const [mx, my] = S.t === 'aduk' ? [AX, AY] : [360, 500];
          const a = Math.atan2(y - my, x - mx);
          const b = Math.atan2(py - my, px - mx);
          const d = Math.atan2(Math.sin(a - b), Math.cos(a - b));
          if (Math.hypot(x - mx, y - my) < 360 && Math.abs(d) < 1.5) {
            S.w += d;
            S.ang = a;
            S.ux = x;
            S.uy = y;
            const butuh = S.t === 'lilit' ? 2 : 5;
            const sblm = Math.floor(S.p * 12);
            S.p += Math.abs(d) / (TAU * butuh);
            if (Math.floor(S.p * 12) > sblm) audio.playCookStep(180 + S.p * 200);
            if (S.t === 'lilit') {
              if (S.p >= 1) {
                S.jadi++;
                S.p = 0;
                audio.playCookStep(700);
                if (S.jadi >= S.n) this._beres(100);
              }
            } else if (S.p >= 1) {
              S.p = 1;
              this._beres(100);
            }
          }
        } else if (S.t === 'plat' && S.seret) {
          S.seret.x = x;
          S.seret.y = y;
        }
        this.last = [x, y];
      };

      const onUp = (e) => {
        if (
          e &&
          this.activePointerId !== null &&
          typeof e.pointerId !== 'undefined' &&
          e.pointerId !== this.activePointerId
        ) {
          return;
        }
        this.tekan = false;
        this.activePointerId = null;
        if (!this.G || !this.S) return;
        const S = this.S;
        if (S.t === 'iris') S.jejak = {};
        if (S.t === 'tuang' && S.tahan && !S.selesai) {
          S.tahan = false;
          if (S.isi > 0.3) {
            this._beres(100 - Math.max(0, Math.abs(S.isi - 0.7) - 0.03) * 250);
          }
        }
        if (S.t === 'plat' && S.seret) {
          const o = S.seret;
          if (Math.hypot(o.x - 360, o.y - 345) < 290 && S.item.length < 30) {
            S.item.push(o);
            audio.playCookStep(420);
          }
          S.seret = null;
        }
      };

      cv.onpointerup = onUp;
      cv.onpointercancel = onUp;
    }

    // ---------- Canvas Render Loop ----------

    tick(now, dt) {
      if (this.mode !== 'cook' || !this.G || !this.S || !this.cx) return;
      ArtEngine.setContext(this.cx);
      this._frame(now, dt);
    }

    _teks(t, x, y, u = 30, c = '#24211f', w = 800) {
      this.cx.font = `${w} ${u}px "Trebuchet MS", Nunito, system-ui, sans-serif`;
      this.cx.fillStyle = c;
      this.cx.textAlign = 'center';
      this.cx.textBaseline = 'middle';
      this.cx.fillText(t, x, y);
    }

    _bar(p) {
      box(110, 880, 500, 30, 15, '#0004');
      box(110, 880, Math.max(30, 500 * Math.min(1, p)), 30, 15, '#ffc531');
    }

    _meja() {
      this.cx.fillStyle = '#b9773f';
      this.cx.fillRect(0, 0, 720, 960);
      for (let y = 0; y < 960; y += 120) {
        this.cx.fillStyle = '#00000018';
        this.cx.fillRect(0, y, 720, 4);
        garis([40, y + 50, 260, y + 62, 500, y + 48], '#ffffff14', 5);
      }
    }

    _frame(t, dt) {
      this._meja();
      const s = this.S;
      const r = this.G.r;

      if (s.t === 'plat') {
        this._gambarPlat(true);
        return;
      }
      if (s.t === 'sajikuah') {
        this._gambarSajiKuah(dt);
        return;
      }

      if (s.t === 'pilih') {
        box(24, 24, 672, 200, 24, '#fffaf0');
        this._teks('Daftar bahan', 360, 56, 30);
        s.b.forEach((k, i) => {
          const x = 360 + (i - (s.b.length - 1) / 2) * 108;
          const ada = s.ambil.includes(k);
          ArtEngine.drawIngredient(this.cx, k, x, 125, 0.8);
          const label = (BAHAN[k] && BAHAN[k][0]) || (INGREDIENT_MAP[k] && INGREDIENT_MAP[k].name) || k;
          const n = label.split(' ');
          this._teks(n[0], x, 180, 19);
          if (n[1]) this._teks(n.slice(1).join(' '), x, 202, 19);
          if (ada) {
            el(x + 32, 95, 19, 19, '#2f8f46');
            garis([x + 23, 95, x + 30, 103, x + 43, 87], '#fff', 6);
          }
        });
        s.rak.forEach((k, i) => {
          let x = 132 + (i % 3) * 228;
          const y = 330 + Math.floor(i / 3) * 170;
          if (s.goyang && s.goyang[0] === i && t - s.goyang[1] < 350) {
            x += Math.sin(t / 25) * 9;
          }
          box(x - 100, y - 76, 200, 156, 20, s.ambil.includes(k) ? '#bfe3a8' : '#f7e4bd');
          ArtEngine.drawIngredient(this.cx, k, x, y - 14, 1);
          const label = (BAHAN[k] && BAHAN[k][0]) || (INGREDIENT_MAP[k] && INGREDIENT_MAP[k].name) || k;
          this._teks(label, x, y + 58, 21);
        });
      } else if (s.t === 'iris') {
        this._adeganIris(s, t);
      } else if (s.t === 'ulek') {
        this._adeganUlek(s, t);
      } else if (s.t === 'aduk') {
        this._adeganAduk(t, s);
      } else if (s.t === 'matang') {
        if (!s.selesai) s.w += dt;
        if (s.alat === 'bara') {
          box(60, 320, 600, 400, 30, '#3b2a22');
          for (let i = 0; i < 40; i++) {
            el(100 + ((i * 137) % 520), 360 + ((i * 89) % 320), 30, 22, Math.sin(t / 200 + i) > 0 ? '#e8561c' : '#8f2a12');
          }
          for (let y = 350; y < 700; y += 55) garis([80, y, 640, y], '#15100e', 10);
        } else if (s.alat === 'kukus') {
          el(360, 520, 300, 300, '#8a5a28');
          el(360, 520, 272, 272, '#d9a862');
          for (let i = 120; i < 620; i += 40) garis([i, 300, i, 740], '#b9833f', 9);
          el(360, 520, 235, 235, '#3d8b37');
          for (let i = 0; i < 6; i++) {
            const y = 470 - ((t / 6 + i * 70) % 280);
            el(160 + i * 80 + Math.sin(t / 260 + i) * 24, y + 90, 30, 40, '#ffffff30');
          }
        } else {
          el(360, 520, 290, 290, '#2b2a29');
          el(360, 520, 255, 255, '#8fc7d4');
          for (let i = 0; i < 34; i++) {
            const rad = (t / 30 + i * 23) % 30;
            el(360 + Math.cos(i * 2.4) * ((i * 41) % 230), 520 + Math.sin(i * 2.4) * ((i * 41) % 230), rad / 2, rad / 2, '#ffffff55');
          }
        }
        [[-120, -60], [110, -30], [-10, 110]].forEach(([x, y], i) => {
          ArtEngine.drawIngredient(
            this.cx,
            s.k,
            360 + x,
            520 + y + Math.sin(t / 220 + i) * 5,
            s.k === 'tumpeng' ? 1.4 : 1.6,
          );
          if (i < s.idx) {
            this.cx.globalAlpha = s.hasil[i] > 60 ? 0.0 : 0.35;
            el(360 + x, 520 + y, 55, 40, '#000');
            this.cx.globalAlpha = 1;
          }
        });
        box(60, 90, 600, 70, 35, '#fff');
        box(60 + 600 * 0.48, 90, 600 * 0.4, 70, 0, '#ffd56b');
        box(60 + 600 * 0.59, 90, 600 * 0.18, 70, 0, '#46a758');
        const j = 60 + 600 * this._jarum();
        box(j - 7, 72, 14, 106, 7, '#d8392b');
        if (s.kilat && t - s.kilat[1] < 900) {
          this._teks(s.kilat[0], 360, 230, 56, '#fff');
        } else {
          this._teks(`Ketuk! (${Math.min(s.idx + 1, s.jum)}/${s.jum})`, 360, 230, 40, '#fff');
        }
      } else if (s.t === 'tuang') {
        if (s.tahan && !s.selesai) {
          s.isi = Math.min(1, s.isi + dt * 0.33);
          if (s.isi >= 1) {
            s.tahan = false;
            this._beres(40);
          }
        }
        this._adeganTuang(s, t, r);
        this._bar(s.isi);
      } else if (s.t === 'lilit') {
        box(40, 190, 640, 640, 30, '#2f7d32');
        for (let i = 0; i < s.n; i++) {
          const x = 150 + (i % 3) * 210;
          const y = 260 + Math.floor(i / 3) * 80;
          if (i < s.jadi) ArtEngine.drawIngredient(this.cx, 'satelilit', x, y, 1.3);
          else box(x - 60, y - 8, 120, 16, 8, '#0004');
        }
        garis([130, 590, 590, 590], '#4a2416', 40);
        garis([132, 590, 588, 590], '#d5d89a', 30);
        const q = s.p;
        const w = 60 + 260 * q;
        this.cx.save();
        this.cx.translate(430, 590);
        bentuk(() => this.cx.ellipse(0, 0, w / 2, 62 - q * 8, 0, 0, TAU), '#e9a06a', 5);
        this.cx.restore();
        const a = acak(4);
        for (let i = 0; i < 22 * q; i++) {
          el(430 + (a[i] - 0.5) * w * 0.8, 590 + (a[i + 30] - 0.5) * 70, 7, 4, i % 2 ? '#3c8a32' : '#c4462a');
        }
        if (q < 0.15) ArtEngine.drawIngredient(this.cx, 'lilit', 360, 720, 1.6);
        this._bar((s.jadi + s.p) / s.n);
      }

      if (s.selesai) {
        box(120, 420, 480, 150, 30, '#fffaf0ee');
        this._teks(s.skor >= 90 ? 'Sempurna!' : s.skor >= 70 ? 'Bagus!' : 'Selesai', 360, 470, 54, '#2f8f46');
        this._teks('Skor ' + s.skor, 360, 533, 32);
      }
    }

    _adeganIris(s, t) {
      box(36, 270, 590, 400, 70, '#b9813f');
      box(590, 300, 110, 76, 36, '#b9813f');
      el(665, 338, 16, 16, '#7a4a24');
      box(36, 262, 590, 392, 70, '#eab866');
      s.wk = s.wk || [];
      s.kena.forEach((v, i) => {
        if (v !== null && !s.wk[i]) s.wk[i] = t;
      });
      const buka = s.kena.map((v, i) => (v === null ? 0 : Math.min(1, (t - s.wk[i]) / 160)));
      const tot = buka.reduce((a, b) => a + b, 0);
      const b = [0, ...s.gx, 720];
      let lalu = 0;
      for (let j = 0; j < b.length - 1; j++) {
        if (j) lalu += buka[j - 1];
        this.cx.save();
        this.cx.translate((lalu - tot / 2) * 30, 0);
        this.cx.beginPath();
        this.cx.rect(b[j], 180, b[j + 1] - b[j], 560);
        this.cx.clip();
        ArtEngine.drawIngredient(this.cx, s.k, 360, 460, 4.6);
        this.cx.restore();
      }
      s.gx.forEach((g, i) => {
        if (s.kena[i] === null) {
          this.cx.setLineDash([16, 14]);
          garis([g, 300, g, 620], '#4a2416', 6);
          this.cx.setLineDash([]);
        }
      });
      const [x, y] = this.tekan && s.pisau ? s.pisau : [600, 250];
      this.cx.save();
      this.cx.translate(x, y);
      this.cx.rotate(0.5);
      bentuk(() => {
        this.cx.moveTo(-4, 30);
        this.cx.lineTo(-22, -110);
        this.cx.lineTo(20, -110);
        this.cx.lineTo(16, 0);
        this.cx.closePath();
      }, '#d8dde0', 4);
      box(-22, -200, 42, 96, 14, '#5a3418');
      this.cx.restore();
      ArtEngine.tangan(this.cx, x + 78, y - 168);
      if (!this.tekan) this._teks('Geser ↓ di garis', 360, 760, 34, '#fff');
      this._bar(s.kena.filter((v) => v !== null).length / s.n);
    }

    _adeganUlek(s) {
      const h = (k) => s.b.includes(k);
      const c = h('kluwek')
        ? '#4a2a18'
        : h('kacang')
          ? '#b06a24'
          : h('singkong')
            ? '#e6c27a'
            : h('cabai')
              ? h('kunyit')
                ? '#df6d12'
                : '#cc3a10'
              : h('kunyit')
                ? '#dc9a14'
                : '#b98a3a';
      const oval = (x, y, a, b, f, g) => {
        el(x, y, a, b, f);
        if (g) {
          this.cx.strokeStyle = TEPI;
          this.cx.lineWidth = g;
          this.cx.stroke();
        }
      };
      const batu = (x, y, rx, ry, n, seed, isi = 0) => {
        const a = acak(seed);
        for (let i = 0; i < n; i++) {
          const q = a[i] * TAU;
          const d = Math.sqrt(isi + (1 - isi) * a[i + n]) * 0.98;
          el(x + Math.cos(q) * rx * d, y + Math.sin(q) * ry * d, 3 + a[i] * 6, 2 + a[i + n] * 4, i % 2 ? '#ffffff1c' : '#00000030', q);
        }
      };

      oval(385, 545, 335, 295, '#3a1c0840');
      oval(360, 520, 325, 290, '#46423f', 5);
      oval(360, 480, 325, 285, '#77726e', 5);
      batu(360, 480, 322, 282, 170, 5, 0.66);
      oval(360, 478, 266, 226, '#8a8580');
      oval(360, 482, 254, 214, '#3f3b39');
      batu(360, 482, 250, 210, 90, 9);

      this.cx.save();
      this.cx.beginPath();
      this.cx.ellipse(360, 482, 250, 210, 0, 0, TAU);
      this.cx.clip();
      const p = s.p;
      const a = acak(31);
      this.cx.globalAlpha = Math.min(1, p * 1.6);
      for (let i = 0; i < 46; i++) {
        const q = a[i] * TAU + s.w * 0.25;
        const d = Math.sqrt(a[i + 46]) * (60 + 130 * p);
        el(
          360 + Math.cos(q) * d * 1.15,
          505 + Math.sin(q) * d * 0.85,
          22 + a[i] * 34,
          13 + a[i + 46] * 18,
          i % 3 === 0 ? nada(c, 0.14) : i % 3 === 1 ? c : nada(c, -0.12),
          q + 1.5,
        );
      }
      this.cx.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const r = 50 + i * 11 * (0.4 + p * 0.6);
        const q = a[i] * TAU + s.w * 0.4;
        this.cx.beginPath();
        this.cx.ellipse(360, 505, r * 1.15, r * 0.82, 0, q, q + 0.7);
        this.cx.strokeStyle = i % 2 ? nada(c, 0.3) : nada(c, -0.22);
        this.cx.lineWidth = 7;
        this.cx.stroke();
      }
      for (let i = 0; i < 60; i++) {
        const q = a[i + 20] * TAU + s.w * 0.25;
        const d = Math.sqrt(a[i + 80]) * (70 + 140 * p);
        el(360 + Math.cos(q) * d * 1.15, 505 + Math.sin(q) * d * 0.85, 4, 3, i % 4 ? nada(c, 0.25) : '#ffe9b0', q);
      }
      this.cx.globalAlpha = 1;
      const sisa = Math.round(9 * (1 - p * 0.9));
      for (let i = 0; i < sisa; i++) {
        const q = 1.5 + i * 0.62 + s.w * 0.12;
        const d = 75 + (i % 3) * 42;
        ArtEngine.drawIngredient(this.cx, s.b[i % s.b.length], 360 + Math.cos(q) * d * 1.15, 500 + Math.sin(q) * d * 0.85, 1.15 - p * 0.45, q);
      }
      this.cx.restore();

      const x = this.tekan ? Math.max(190, Math.min(530, s.ux || 450)) : 450;
      const y = this.tekan ? Math.max(360, Math.min(620, s.uy || 480)) : 480;
      oval(x, y + 26, 72, 34, '#00000045');
      this.cx.save();
      this.cx.translate(x, y);
      this.cx.rotate(0.55 + (x - 360) * 0.0008);
      const alu = () => {
        this.cx.moveTo(-66, -10);
        this.cx.bezierCurveTo(-72, 48, 72, 48, 66, -10);
        this.cx.bezierCurveTo(52, -90, 42, -200, 36, -290);
        this.cx.bezierCurveTo(30, -340, -30, -340, -36, -290);
        this.cx.bezierCurveTo(-42, -200, -52, -90, -66, -10);
      };
      bentuk(alu, '#7d7771', 5);
      this.cx.save();
      this.cx.beginPath();
      alu();
      this.cx.clip();
      box(-70, -330, 40, 370, 16, '#ffffff20');
      box(32, -330, 40, 370, 16, '#00000030');
      batu(0, -145, 62, 185, 80, 13);
      for (let i = 0; i < 30; i++) {
        el(-60 + a[i] * 120, 30 - a[i + 30] * a[i + 30] * 95, 5 + a[i] * 8, 4 + a[i + 30] * 6, i % 3 ? c : nada(c, 0.25));
      }
      this.cx.restore();
      this.cx.restore();
      if (!s.p) this._teks('Putar ulekan melingkar', 360, 850, 32, '#fff');
      this._bar(s.p);
    }

    _elipsAduk(y, rx, ry, c, w = 0, t = '#2a1c17') {
      this.cx.beginPath();
      this.cx.ellipse(AX, y, rx, ry, 0, 0, TAU);
      this.cx.fillStyle = c;
      this.cx.fill();
      if (w) {
        this.cx.strokeStyle = t;
        this.cx.lineWidth = w;
        this.cx.stroke();
      }
    }

    _wadahAduk(alat) {
      const c = alat === 'wajan' ? '#57514e' : alat === 'panci' ? '#aab3b8' : '#e9e4d8';
      el(AX + 10, AY + 215, 300, 70, '#3a1c0838');
      if (alat !== 'baskom') {
        [-1, 1].forEach((a) => {
          this.cx.beginPath();
          this.cx.ellipse(AX + a * 312, AY + 8, 50, 66, 0, 0, TAU);
          this.cx.lineWidth = 38;
          this.cx.strokeStyle = '#2a1c17';
          this.cx.stroke();
          this.cx.lineWidth = 28;
          this.cx.strokeStyle = c;
          this.cx.stroke();
        });
      }
      this.cx.beginPath();
      this.cx.moveTo(AX - 312, AY);
      this.cx.bezierCurveTo(AX - 290, AY + 345, AX + 290, AY + 345, AX + 312, AY);
      const g = this.cx.createLinearGradient(AX - 312, 0, AX + 312, 0);
      g.addColorStop(0, nada(c, -0.2));
      g.addColorStop(0.3, nada(c, 0.2));
      g.addColorStop(1, nada(c, -0.45));
      this.cx.fillStyle = g;
      this.cx.fill();
      this.cx.strokeStyle = '#2a1c17';
      this.cx.lineWidth = 7;
      this.cx.stroke();

      this._elipsAduk(AY, 312, 222, nada(c, 0.18), 7);
      this._elipsAduk(AY + 4, 286, 200, nada(c, -0.3), 4);
      this._elipsAduk(AY + 26, 262, 174, c);

      if (alat === 'wajan') {
        const r = acak(63);
        for (let i = 0; i < 170; i++) {
          const d = Math.sqrt(r[i % 120]);
          const a = i * 2.4;
          el(AX + Math.cos(a) * d * 255, AY + 20 + Math.sin(a) * d * 170, 7 + r[(i + 9) % 120] * 9, 5, i % 2 ? '#ffffff12' : '#00000018', a);
        }
      }
      if (alat === 'baskom') {
        this.cx.beginPath();
        this.cx.ellipse(AX, AY + 4, 299, 212, 0, 0, TAU);
        this.cx.strokeStyle = '#2f6fa8';
        this.cx.lineWidth = 9;
        this.cx.stroke();
      }
      this.cx.beginPath();
      this.cx.ellipse(AX, AY - 2, 302, 213, 0, 3.5, 4.6);
      this.cx.strokeStyle = '#ffffff77';
      this.cx.lineWidth = 7;
      this.cx.lineCap = 'round';
      this.cx.stroke();
    }

    _satuButir(x, y, rot, c, u = 1) {
      const spr = gambarButir(c);
      if (!spr) return;
      this.cx.save();
      this.cx.translate(x, y);
      this.cx.rotate(rot);
      this.cx.drawImage(spr, -13 * u, -8 * u, 26 * u, 16 * u);
      this.cx.restore();
    }

    _adeganAduk(t, s) {
      const nasi = s.b.includes('nasi');
      const tx = Math.max(AX - 170, Math.min(AX + 170, this.tekan && s.ux ? s.ux : AX + 55));
      const ty = Math.max(AY - 100, Math.min(AY + 120, this.tekan && s.uy ? s.uy : AY + 25));
      this._wadahAduk(s.alat);

      if (nasi) {
        this.cx.globalAlpha = 0.9;
        this._elipsAduk(AY + 32, 232, 142, s.p > 0.5 ? '#e9a81c' : '#e8dfc8');
        this.cx.globalAlpha = 1;
        BUTIR.map((b) => {
          const a = b.a + s.w * (0.25 + 0.45 * (1 - b.d));
          let x = AX + Math.cos(a) * b.d * 235;
          let y = AY + 30 + Math.sin(a) * b.d * 145 - (1 - b.d * b.d) * 62 + b.z * 12;
          const j = Math.hypot(x - tx, y - ty);
          if (j < 75 && j > 0) {
            x += ((x - tx) / j) * (75 - j) * 0.2;
            y += ((y - ty) / j) * (75 - j) * 0.1 - (75 - j) * 0.2;
          }
          const m = s.p * 1.55 - b.campur;
          return {
            x,
            y,
            rot: b.arah + s.w * 0.6,
            c: m > 0.3 ? (b.campur < 0.38 ? '#f7a511' : '#ffc41f') : m > 0 ? '#ffe27a' : b.z > 0.55 ? '#fffdf4' : '#f6efdc',
          };
        })
          .sort((a, b) => a.y - b.y)
          .forEach((g) => this._satuButir(g.x, g.y, g.rot, g.c, 1.2));
        s.b
          .filter((k) => k !== 'nasi')
          .forEach((k, i) => {
            const a = s.w * 0.5 + i * 3 + 1;
            ArtEngine.drawIngredient(this.cx, k, AX + Math.cos(a) * 140, AY - 5 + Math.sin(a) * 75, 0.75, a * 0.4);
          });
      } else {
        this.cx.globalAlpha = 0.45 + s.p * 0.55;
        this._elipsAduk(AY + 30, 252, 162, s.c, 3, nada(s.c, -0.35));
        this.cx.globalAlpha = 1;
        if (s.alat === 'panci') {
          for (let i = 0; i < 4; i++) {
            this.cx.beginPath();
            this.cx.ellipse(AX, AY + 30, 70 + i * 52, 45 + i * 33, 0, s.w * 0.8 + i * 1.7, s.w * 0.8 + i * 1.7 + 1.3);
            this.cx.strokeStyle = '#ffffff66';
            this.cx.lineWidth = 5;
            this.cx.stroke();
          }
        }
        Array.from({ length: 11 }, (_, i) => {
          const d = i % 3 === 0 ? 0.35 : 0.8;
          const a = (i * TAU) / 11 + s.w * (d < 0.5 ? 0.8 : 0.55);
          return {
            k: s.b[i % s.b.length],
            x: AX + Math.cos(a) * d * 205,
            y: AY + 22 + Math.sin(a) * d * 125,
            rot: Math.sin(a * 2 + i) * 0.5,
          };
        })
          .sort((a, b) => a.y - b.y)
          .forEach((o) => {
            el(o.x, o.y + 22, 38, 14, '#00000022');
            ArtEngine.drawIngredient(this.cx, o.k, o.x, o.y, 1.15 - s.p * 0.2, o.rot);
          });
      }

      const kunyitBowl = ArtEngine.getArtImage('kunyitmangkuk');
      if (kunyitBowl && nasi && s.b.length && s.c === '#ffcf24') {
        this.cx.drawImage(kunyitBowl, 14, AY + 150, 210, (210 * kunyitBowl.naturalHeight) / kunyitBowl.naturalWidth);
      }

      const sutilImg = ArtEngine.getArtImage('sutil');
      const goyang = this.tekan ? Math.sin(t / 70) * 0.025 : 0;
      this.cx.save();
      this.cx.translate(tx, ty);
      this.cx.rotate(goyang);
      if (sutilImg) {
        const ox = -135 * 1.02;
        const oy = -362 * 1.02;
        this.cx.beginPath();
        this.cx.moveTo(ox + 274, oy + 7);
        this.cx.quadraticCurveTo(ox + 345, oy - 130, ox + 430, oy - 330);
        this.cx.lineTo(ox + 600, oy - 270);
        this.cx.quadraticCurveTo(ox + 490, oy - 100, ox + 424, oy + 7);
        this.cx.fillStyle = '#fed6b6';
        this.cx.fill();
        lengkung([ox + 274, oy + 7, ox + 345, oy - 130, ox + 430, oy - 330], '#c4805a', 3);
        lengkung([ox + 424, oy + 7, ox + 490, oy - 100, ox + 600, oy - 270], '#c4805a', 3);
        this.cx.drawImage(sutilImg, ox, oy, sutilImg.naturalWidth * 1.02, sutilImg.naturalHeight * 1.02);
      } else {
        // Fallback wooden spatula while WebP loads
        garis([0, 0, 120, -240], '#4a2416', 24);
        garis([0, 0, 120, -240], '#c48a46', 16);
      }
      this.cx.restore();

      if (nasi) {
        BUTIR.slice(0, 75).forEach((b, i) =>
          this._satuButir(
            tx + Math.cos(b.a) * b.d * 250 - 8,
            ty + 14 + Math.sin(b.a) * b.d * 100,
            b.arah + s.w,
            (i * 0.618) % 1 < s.p * 1.2 ? (i % 2 ? '#ffc41f' : '#ffe27a') : '#fffaf0',
            1.15,
          ),
        );
      } else {
        this.cx.globalAlpha = 0.45 + s.p * 0.55;
        el(tx - 12, ty + 16, 78, 24, s.c);
        this.cx.globalAlpha = 1;
        this.cx.beginPath();
        this.cx.ellipse(tx - 12, ty + 18, 86, 28, 0, 0.1, 3);
        this.cx.strokeStyle = '#ffffff99';
        this.cx.lineWidth = 4;
        this.cx.stroke();
      }

      if (this.tekan) {
        this.cx.strokeStyle = '#4a2416';
        this.cx.lineWidth = 5;
        this.cx.lineCap = 'round';
        [0, 24].forEach((o) => {
          this.cx.beginPath();
          this.cx.arc(tx + 185 + o, ty - 190, 62, 2.7, 3.6);
          this.cx.stroke();
        });
        for (let i = 0; i < 6; i++) {
          const f = (t / 320 + i / 6) % 1;
          this._satuButir(
            tx - 40 + (i - 3) * 30 * f,
            ty - Math.sin(f * Math.PI) * 75,
            f * 7 + i,
            nasi && s.p > i / 6 ? '#ffc41f' : nasi ? '#fffaf0' : nada(s.c, 0.25),
            0.8,
          );
        }
      }

      if (s.alat !== 'baskom') {
        for (let i = 0; i < 4; i++) {
          const f = (t / 2600 + i / 4) % 1;
          el(AX - 150 + i * 95 + Math.sin(t / 400 + i) * 22, AY - 80 - f * 260, 24 + f * 22, 34 + f * 26, `rgba(255,255,255,${0.3 * (1 - f)})`);
        }
      }
      this._bar(s.p);
    }

    _adeganTuang(s, t, r) {
      const Y = 520;
      const RX = 270;
      const RY = 95;
      const sy = Y + (0.7 - s.isi) * 150;
      const rx = 250 - Math.max(0, 0.7 - s.isi) * 90;
      const c = s.c;
      const oval = (x, y, a, b, f, w, stroke) => {
        el(x, y, a, b, f);
        if (w) {
          this.cx.strokeStyle = stroke;
          this.cx.lineWidth = w;
          this.cx.stroke();
        }
      };

      el(360, 800, 250, 48, '#3a1c0848');
      oval(360, 795, 120, 28, '#d9d3c6', 4, TEPI);
      this.cx.beginPath();
      this.cx.moveTo(90, Y);
      this.cx.bezierCurveTo(100, 690, 200, 800, 360, 800);
      this.cx.bezierCurveTo(520, 800, 620, 690, 630, Y);
      const g = this.cx.createLinearGradient(90, 0, 630, 0);
      g.addColorStop(0, '#e4ded2');
      g.addColorStop(0.35, '#fffdf7');
      g.addColorStop(1, '#cfc8ba');
      this.cx.fillStyle = g;
      this.cx.fill();
      this.cx.strokeStyle = TEPI;
      this.cx.lineWidth = 5;
      this.cx.stroke();

      oval(360, Y, RX, RY, '#fffdf7', 5, TEPI);
      oval(360, Y + 4, RX - 18, RY - 14, '#ddd6c8');

      this.cx.save();
      this.cx.beginPath();
      this.cx.ellipse(360, Y + 4, RX - 18, RY - 14, 0, 0, TAU);
      this.cx.clip();
      oval(360, sy, rx, RY - 18, c, 4, '#ffffff90');
      (r.hias || [])
        .filter(([k]) => !/^(kuah|bubur$|susu)/.test(k))
        .forEach(([k, x, y, u = 1, rot = 0], i) =>
          ArtEngine.drawIngredient(this.cx, k, 360 + x * 1.25, sy + y * 0.45 + Math.sin(t / 400 + i) * 2, u * 0.62, rot),
        );
      el(360, sy, rx, RY - 18, nada(c, 0.1) + '30');
      if (s.tahan) {
        for (let i = 0; i < 3; i++) {
          const p = (t / 700 + i / 3) % 1;
          this.cx.beginPath();
          this.cx.ellipse(360, sy, 25 + p * 100, 8 + p * 30, 0, 0, TAU);
          this.cx.strokeStyle = 'rgba(255,255,255,' + 0.8 * (1 - p) + ')';
          this.cx.lineWidth = 5;
          this.cx.stroke();
        }
      }
      this.cx.restore();

      [[175, 680, 0.6], [215, 715, 1], [545, 680, -0.6], [505, 715, -1]].forEach(([x, y, rot]) => {
        daun(x, y, 42, 16, '#4c8a3c', rot - 1.6);
      });
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5;
        el(360 + Math.cos(a) * 25, 725 + Math.sin(a) * 21, 23, 19, '#c8382c', a);
      }
      el(360, 725, 13, 12, '#f2b632');

      if (s.tahan) {
        const w = Math.sin(t / 60) * 3;
        garis([350, 235, 358 + w, (235 + sy) / 2, 360, sy], nada(c, -0.12), 40);
        garis([350, 235, 358 + w, (235 + sy) / 2, 360, sy], nada(c, 0.25), 24);
        garis([344, 245, 352 + w, (235 + sy) / 2], '#ffffffaa', 6);
        for (let i = 0; i < 6; i++) {
          const p = (t / 450 + i / 6) % 1;
          const d = i % 2 ? 1 : -1;
          el(360 + d * (20 + p * 60), sy - Math.sin(p * 3.14) * 55, 6, 9, nada(c, 0.2));
        }
      }

      this.cx.save();
      this.cx.translate(430, 180);
      this.cx.rotate(s.tahan ? -0.28 : 0.02);
      garis([80, -20, 240, -130], TEPI, 42);
      garis([80, -20, 240, -130], '#aeb4b8', 32);
      garis([90, -34, 236, -134], '#e8ecee', 8);
      bentuk(() => {
        this.cx.moveTo(-115, 0);
        this.cx.bezierCurveTo(-105, 125, 105, 125, 115, 0);
      }, '#a9afb3', 5);
      oval(0, 0, 115, 52, '#d9dee1', 5, TEPI);
      oval(0, 4, 97, 39, c);
      [[-35, 0], [20, -10], [35, 18]].forEach(([x, y]) => {
        this.cx.beginPath();
        this.cx.ellipse(x, y, 13, 8, 0, 0, TAU);
        this.cx.strokeStyle = '#3c8a32';
        this.cx.lineWidth = 6;
        this.cx.stroke();
      });
      ArtEngine.kilap(-50, -10, 25, 7);
      this.cx.restore();

      this.cx.setLineDash([22, 14]);
      garis([95, Y, 605, Y], '#fff', 13);
      garis([95, Y, 605, Y], '#d8392b', 8);
      this.cx.setLineDash([]);
      box(612, Y - 28, 100, 56, 18, '#d8392b');
      this._teks('garis', 662, Y, 30, '#fff');
    }

    _platLukis() {
      const r = this.G.r;
      const solids = padat(r);
      const sisa = [...this.S.item];
      let n = 0;
      solids.forEach(([k, dx, dy]) => {
        const i = sisa.findIndex((o) => o.k === k && Math.hypot(o.x - 360 - dx, o.y - 340 - dy) < 110);
        if (i >= 0) {
          sisa.splice(i, 1);
          n++;
        }
      });
      if (n === solids.length && ArtEngine.getDishImage(r.dishArtKey)) {
        ArtEngine.drawDish(this.cx, r, 360, 345, 640, 540, 1);
        return;
      }
      ArtEngine.alas(this.cx, r);
      this.cx.globalAlpha = 0.22;
      solids.forEach((p) => ArtEngine.drawIngredient(this.cx, pk(p[0], r), 360 + p[1], 340 + p[2], p[3]));
      this.cx.globalAlpha = 1;
      this.S.item.forEach((o) => ArtEngine.drawIngredient(this.cx, pk(o.k, r), o.x, o.y, o.s));
    }

    _gambarPlat(rak = true) {
      const r = this.G.r;
      if (ArtEngine.getDishImage(r.dishArtKey)) {
        if (rak) this._platLukis();
        else ArtEngine.drawDish(this.cx, r, 360, 345, 640, 540, 1);
      } else {
        ArtEngine.alas(this.cx, r);
        if (rak && this.S.contoh) {
          this.cx.globalAlpha = 0.22;
          padat(r).forEach((p) => ArtEngine.drawIngredient(this.cx, pk(p[0], r), 360 + p[1], 340 + p[2], p[3]));
          this.cx.globalAlpha = 1;
        }
        this.S.item.forEach((o) => ArtEngine.drawIngredient(this.cx, pk(o.k, r), o.x, o.y, o.s));
      }

      if (rak) {
        box(8, 660, 704, 292, 24, '#6e4321');
        this.S.rak.forEach((k, i) => {
          const [x, y] = rakPos(i);
          box(x - 64, y - 62, 128, 128, 18, '#fff6e0');
          ArtEngine.drawIngredient(this.cx, pk(k, r), x, y - 10, 0.85);
          const n = (BAHAN[k] && BAHAN[k][0]) || (INGREDIENT_MAP[k] && INGREDIENT_MAP[k].name) || k;
          this._teks(n.length > 13 ? n.slice(0, 12) + '…' : n, x, y + 48, 18);
        });
        if (this.S.seret) {
          ArtEngine.drawIngredient(this.cx, pk(this.S.seret.k, r), this.S.seret.x, this.S.seret.y, this.S.seret.s);
          ArtEngine.tangan(this.cx, this.S.seret.x + 45, this.S.seret.y + 30);
        }
      }
    }

    _gambarSajiKuah(dt) {
      const s = this.S;
      const r = this.G.r;
      s.w += dt;
      const w = s.w;
      const p = halus((w - 0.8) / 3.5);
      const tuang = w > 0.8 && w < 4.3;

      ArtEngine.wadah(this.cx, r.wadah);
      s.item.forEach((o) => ArtEngine.drawIngredient(this.cx, pk(o.k, r), o.x, o.y, o.s));
      ArtEngine.lapisKuah(this.cx, p, s.warna, tuang ? w : 0);

      if (ArtEngine.getDishImage(r.dishArtKey)) {
        const fade = halus((w - 3) / 1.8);
        this.cx.save();
        this.cx.globalAlpha = fade;
        this._meja();
        this.cx.restore();
        ArtEngine.drawDish(this.cx, r, 360, 345, 640, 540, fade);
      }

      const masuk = halus(w / 0.8) * (1 - halus((w - 4.3) / 0.7));
      const x = 430 + (1 - masuk) * 230;
      const y = 105 - (1 - masuk) * 260;
      if (tuang) {
        const a = [x - 62, y + 8, 362 + Math.sin(w * 14) * 3, 200, 360, 335];
        garis(a, s.warna + 'cc', 17);
        garis(a, '#ffffff99', 5);
      }
      if (masuk > 0) {
        this.cx.save();
        this.cx.translate(x, y);
        this.cx.rotate(-0.35 * halus((w - 0.5) / 0.4));
        garis([50, -8, 190, -105], TEPI, 30);
        garis([50, -8, 190, -105], '#c5cbd0', 22);
        bentuk(() => {
          this.cx.moveTo(-68, 0);
          this.cx.bezierCurveTo(-60, 72, 60, 72, 68, 0);
        }, '#b9c0c5', 5);
        this.cx.beginPath();
        this.cx.ellipse(0, 0, 68, 30, 0, 0, TAU);
        this.cx.fillStyle = '#dfe4e7';
        this.cx.fill();
        this.cx.strokeStyle = TEPI;
        this.cx.lineWidth = 5;
        this.cx.stroke();
        if (w < 3.8) {
          this.cx.beginPath();
          this.cx.ellipse(0, 3, 56, 21, 0, 0, TAU);
          this.cx.fillStyle = s.warna;
          this.cx.fill();
        }
        this.cx.restore();
      }

      const siap = w >= 5;
      box(40, 690, 640, 180, 24, '#fff6e0');
      this._teks(r.n.toUpperCase(), 360, 735, 30, '#a0522d');
      this._teks(siap ? 'Siap disajikan!' : w < 0.8 ? 'Siapkan kuahnya' : 'Tuangkan kuah perlahan', 360, 785, 28);
      this._teks(siap ? 'Kuah hangat dengan sayur dan lauk matang' : 'Kuah mengalir, bahan tetap terlihat', 360, 830, 22, '#7a5a40');
      if (w >= 6.4) {
        this._selesaiSaji(s.plat);
      }
    }
  }

  root.KebunGizi = Object.assign(root.KebunGizi || {}, { KitchenController });
})(typeof globalThis !== 'undefined' ? globalThis : window);
