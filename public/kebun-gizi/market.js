(function (root) {
  'use strict';

  const {
    INGREDIENTS,
    INGREDIENT_MAP,
    RECIPES,
    RECIPE_MAP,
    getRecipeRequiredIngredients,
    getMissingIngredients,
    getSellableHarvest,
    sellCrop,
    buyIngredient,
    buyMissingForRecipe,
    ArtEngine,
    audio,
  } = root.KebunGizi;

  const CATEGORY_TABS = [
    { id: 'all', label: 'Semua' },
    { id: 'protein', label: 'Protein' },
    { id: 'sayur', label: 'Sayur' },
    { id: 'bumbu', label: 'Bumbu' },
    { id: 'buah_olahan', label: 'Buah & Olahan' },
  ];

  function matchesCategory(item, catId) {
    if (catId === 'all') return true;
    if (catId === 'buah_olahan') {
      return item.category === 'buah' || item.category === 'karbo' || item.category === 'olahan';
    }
    return item.category === catId;
  }

  function makeThumbCanvas(key, size = 64) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    c.className = 'ing-thumb';
    c.setAttribute('aria-hidden', 'true');
    if (ArtEngine) {
      ArtEngine.drawIngredientThumbnail(c, key);
    }
    return c;
  }

  class MarketController {
    constructor(containerEl, callbacks) {
      this.container = containerEl;
      this.callbacks = callbacks || {};
      this.subTab = 'jual'; // 'jual' | 'beli'
      this.category = 'all';
      this.targetRecipeId = '';
    }

    setSubTab(tab) {
      this.subTab = tab === 'beli' ? 'beli' : 'jual';
      this.render();
    }

    openBuyForRecipe(recipeId) {
      this.targetRecipeId = RECIPE_MAP[recipeId] ? recipeId : '';
      this.subTab = 'beli';
      this.render();
    }

    _notify(msg) {
      if (this.callbacks.onNotify) this.callbacks.onNotify(msg);
    }

    _changed() {
      if (this.callbacks.onStateChanged) this.callbacks.onStateChanged();
      this.render();
    }

    render() {
      if (!this.container) return;
      const state = this.callbacks.getState ? this.callbacks.getState() : { coins: 0, inventory: {} };
      const sellables = getSellableHarvest(state.inventory);
      const totalHarvestUnits = sellables.reduce((sum, item) => sum + item.qty, 0);

      this.container.innerHTML = '';

      // Top Market Banner + Sub-tab Switch
      const head = document.createElement('div');
      head.className = 'market-head';
      head.innerHTML = `
        <div class="market-title-row">
          <div>
            <h2 class="section-heading">Pasar Nusantara</h2>
            <p class="section-sub">Jual hasil panenmu atau beli bahan masakan</p>
          </div>
          <div class="coin-pill-lg" aria-label="Saldo koin">
            <span aria-hidden="true">🪙</span>
            <strong>${state.coins}</strong>
          </div>
        </div>
        <div class="segmented-tabs" role="tablist" aria-label="Mode Pasar">
          <button type="button" class="seg-btn${this.subTab === 'jual' ? ' active' : ''}" data-subtab="jual" role="tab" aria-selected="${this.subTab === 'jual'}">
            🧺 Jual Panen ${totalHarvestUnits > 0 ? `<span class="mini-badge">${totalHarvestUnits}</span>` : ''}
          </button>
          <button type="button" class="seg-btn${this.subTab === 'beli' ? ' active' : ''}" data-subtab="beli" role="tab" aria-selected="${this.subTab === 'beli'}">
            🛒 Beli Bahan
          </button>
        </div>
      `;
      head.querySelectorAll('[data-subtab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playClick();
          this.setSubTab(btn.dataset.subtab);
        });
      });
      this.container.appendChild(head);

      const body = document.createElement('div');
      body.className = 'market-body';

      if (this.subTab === 'jual') {
        this._renderSellView(body, state, sellables);
      } else {
        this._renderBuyView(body, state);
      }

      this.container.appendChild(body);
    }

    _renderSellView(body, state, sellables) {
      const tip = document.createElement('div');
      tip.className = 'info-banner';
      tip.textContent =
        'Hasil panenmu bisa dijual ke Penjual jadi Koin, atau disimpan untuk langsung dimasak di Dapur Nusantara!';
      body.appendChild(tip);

      if (sellables.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-card';
        empty.innerHTML = `
          <div class="empty-emoji" aria-hidden="true">🌱</div>
          <h3>Keranjang Panen Kosong</h3>
          <p>Yuk tanam dan panen sayur atau bumbu di Kebun dulu, lalu jual di sini untuk dapat Koin!</p>
          <button type="button" class="primary-pill" id="market-go-garden">Ke Kebun Sekarang</button>
        `;
        empty.querySelector('#market-go-garden').addEventListener('click', () => {
          audio.playClick();
          if (this.callbacks.onGoToGarden) this.callbacks.onGoToGarden();
        });
        body.appendChild(empty);
        return;
      }

      const list = document.createElement('div');
      list.className = 'sell-list';

      let grandTotal = 0;
      for (const item of sellables) {
        const rowTotal = item.qty * item.sellPrice;
        grandTotal += rowTotal;

        const card = document.createElement('div');
        card.className = 'sell-card';

        const left = document.createElement('div');
        left.className = 'sell-left';
        left.appendChild(makeThumbCanvas(item.id, 60));

        const meta = document.createElement('div');
        meta.className = 'sell-meta';
        meta.innerHTML = `
          <strong>${item.name}</strong>
          <span class="sell-sub">Stok: <b>${item.qty}</b> · 🪙 ${item.sellPrice}/buah</span>
        `;
        left.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'sell-actions';

        const btnOne = document.createElement('button');
        btnOne.type = 'button';
        btnOne.className = 'btn-soft';
        btnOne.textContent = `Jual 1 (+${item.sellPrice})`;
        btnOne.addEventListener('click', () => {
          const res = sellCrop(state, item.id, 1);
          if (res.ok) {
            audio.playCoin();
            this._notify(`Terjual 1 ${item.name}! +${res.earnedCoins} Koin.`);
            this._changed();
          }
        });

        actions.appendChild(btnOne);

        if (item.qty > 1) {
          const btnAll = document.createElement('button');
          btnAll.type = 'button';
          btnAll.className = 'btn-gold';
          btnAll.textContent = `Semua (+${rowTotal})`;
          btnAll.addEventListener('click', () => {
            const res = sellCrop(state, item.id, item.qty);
            if (res.ok) {
              audio.playCoin();
              this._notify(`Terjual ${res.soldQty} ${item.name}! +${res.earnedCoins} Koin.`);
              this._changed();
            }
          });
          actions.appendChild(btnAll);
        }

        card.appendChild(left);
        card.appendChild(actions);
        list.appendChild(card);
      }

      body.appendChild(list);

      const sellAllBar = document.createElement('div');
      sellAllBar.className = 'sell-all-bar';
      const sellAllBtn = document.createElement('button');
      sellAllBtn.type = 'button';
      sellAllBtn.className = 'primary-pill full-btn';
      sellAllBtn.textContent = `🪙 Jual Semua Panen (+${grandTotal} Koin)`;
      sellAllBtn.addEventListener('click', () => {
        let earned = 0;
        let count = 0;
        for (const item of sellables) {
          const res = sellCrop(state, item.id, item.qty);
          if (res.ok) {
            earned += res.earnedCoins;
            count += res.soldQty;
          }
        }
        if (count > 0) {
          audio.playCoin();
          this._notify(`Semua ${count} hasil panen terjual! +${earned} Koin.`);
          this._changed();
        }
      });
      sellAllBar.appendChild(sellAllBtn);
      body.appendChild(sellAllBar);
    }

    _renderBuyView(body, state) {
      // Pintasan Belanja per Resep
      const helper = document.createElement('section');
      helper.className = 'recipe-shop-box';

      const selectRow = document.createElement('div');
      selectRow.className = 'recipe-select-row';
      const label = document.createElement('label');
      label.setAttribute('for', 'market-recipe-select');
      label.textContent = '🎯 Belanja untuk Resep:';
      const select = document.createElement('select');
      select.id = 'market-recipe-select';
      select.className = 'recipe-select';

      const defaultOpt = document.createElement('option');
      defaultOpt.value = '';
      defaultOpt.textContent = '— Pilih resep incaran (opsional) —';
      select.appendChild(defaultOpt);

      for (const r of RECIPES) {
        const missing = getMissingIngredients(r, state.inventory);
        const opt = document.createElement('option');
        opt.value = r.id;
        opt.textContent =
          missing.length === 0 ? `✓ ${r.n} (Siap Masak!)` : `${r.n} (Kurang ${missing.length})`;
        if (r.id === this.targetRecipeId) opt.selected = true;
        select.appendChild(opt);
      }

      select.addEventListener('change', () => {
        audio.playClick();
        this.targetRecipeId = select.value;
        this.render();
      });

      selectRow.appendChild(label);
      selectRow.appendChild(select);
      helper.appendChild(selectRow);

      let highlightMissingIds = new Set();
      if (this.targetRecipeId && RECIPE_MAP[this.targetRecipeId]) {
        const recipe = RECIPE_MAP[this.targetRecipeId];
        const reqIds = getRecipeRequiredIngredients(recipe);
        const missing = getMissingIngredients(recipe, state.inventory);
        highlightMissingIds = new Set(missing.map((m) => m.id));
        const totalMissingCost = missing.reduce((sum, m) => sum + m.buyPrice, 0);

        const chips = document.createElement('div');
        chips.className = 'recipe-req-chips';
        for (const id of reqIds) {
          const info = INGREDIENT_MAP[id];
          if (!info) continue;
          const have = (state.inventory[id] || 0) >= 1;
          const chip = document.createElement('span');
          chip.className = `req-chip ${have ? 'have' : 'need'}`;
          chip.textContent = have ? `✓ ${info.name}` : `✕ ${info.name} (🪙${info.buyPrice})`;
          chips.appendChild(chip);
        }
        helper.appendChild(chips);

        const ctaRow = document.createElement('div');
        ctaRow.className = 'recipe-cta-row';
        if (missing.length === 0) {
          const cookBtn = document.createElement('button');
          cookBtn.type = 'button';
          cookBtn.className = 'btn-green full-btn';
          cookBtn.textContent = `🍲 Bahan Lengkap! Masak ${recipe.n}`;
          cookBtn.addEventListener('click', () => {
            audio.playClick();
            if (this.callbacks.onGoToCook) this.callbacks.onGoToCook(recipe.id);
          });
          ctaRow.appendChild(cookBtn);
        } else {
          const canAfford = state.coins >= totalMissingCost;
          const buyAllBtn = document.createElement('button');
          buyAllBtn.type = 'button';
          buyAllBtn.className = `primary-pill full-btn${canAfford ? '' : ' muted-btn'}`;
          buyAllBtn.textContent = canAfford
            ? `🛒 Beli ${missing.length} Bahan Kurang (🪙 ${totalMissingCost})`
            : `🪙 Koin Kurang (${state.coins}/${totalMissingCost}) — Panen & Jual dulu!`;
          buyAllBtn.addEventListener('click', () => {
            const res = buyMissingForRecipe(state, recipe.id);
            if (res.ok) {
              audio.playBuy();
              this._notify(
                `Berhasil beli ${res.boughtIds.length} bahan untuk ${recipe.n}! (-${res.spentCoins} Koin)`,
              );
              this._changed();
            } else {
              audio.playError();
              this._notify('Koin belum cukup! Yuk panen sayur di Kebun lalu jual ke Penjual.');
            }
          });
          ctaRow.appendChild(buyAllBtn);
        }
        helper.appendChild(ctaRow);
      }

      body.appendChild(helper);

      // Category filter pills
      const catBar = document.createElement('div');
      catBar.className = 'filter-pills';
      catBar.setAttribute('role', 'tablist');
      for (const cat of CATEGORY_TABS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `filter-pill${this.category === cat.id ? ' active' : ''}`;
        btn.textContent = cat.label;
        btn.setAttribute('aria-pressed', String(this.category === cat.id));
        btn.addEventListener('click', () => {
          audio.playClick();
          this.category = cat.id;
          this.render();
        });
        catBar.appendChild(btn);
      }
      body.appendChild(catBar);

      // Ingredient grid (sort missing recipe items first!)
      const items = INGREDIENTS.filter((item) => matchesCategory(item, this.category)).sort(
        (a, b) => {
          const aNeed = highlightMissingIds.has(a.id) ? 0 : 1;
          const bNeed = highlightMissingIds.has(b.id) ? 0 : 1;
          return aNeed - bNeed;
        },
      );

      const grid = document.createElement('div');
      grid.className = 'shop-grid';

      for (const item of items) {
        const stock = state.inventory[item.id] || 0;
        const needed = highlightMissingIds.has(item.id);
        const canAfford = state.coins >= item.buyPrice;

        const card = document.createElement('div');
        card.className = `shop-card${needed ? ' highlight-need' : ''}`;

        const badgeRow = document.createElement('div');
        badgeRow.className = 'shop-badges';
        const stockBadge = document.createElement('span');
        stockBadge.className = `stock-pill${stock > 0 ? ' has-stock' : ''}`;
        stockBadge.textContent = `Stok: ${stock}`;
        badgeRow.appendChild(stockBadge);

        if (item.plantable) {
          const growTag = document.createElement('span');
          growTag.className = 'grow-pill';
          growTag.textContent = '🌱 Kebun';
          badgeRow.appendChild(growTag);
        }

        card.appendChild(badgeRow);
        card.appendChild(makeThumbCanvas(item.id, 64));

        const title = document.createElement('strong');
        title.className = 'shop-name';
        title.textContent = item.name;
        card.appendChild(title);

        const buyBtn = document.createElement('button');
        buyBtn.type = 'button';
        buyBtn.className = `buy-btn${canAfford ? '' : ' cant-afford'}`;
        buyBtn.textContent = `🪙 ${item.buyPrice} · Beli`;
        buyBtn.addEventListener('click', () => {
          const res = buyIngredient(state, item.id, 1);
          if (res.ok) {
            audio.playBuy();
            this._notify(`Membeli 1 ${item.name} (-${res.spentCoins} Koin).`);
            this._changed();
          } else {
            audio.playError();
            this._notify('Koin belum cukup! Jual hasil panenmu dulu di tab Jual Panen.');
          }
        });
        card.appendChild(buyBtn);

        grid.appendChild(card);
      }

      body.appendChild(grid);
    }
  }

  root.KebunGizi = Object.assign(root.KebunGizi || {}, { MarketController });
})(typeof globalThis !== 'undefined' ? globalThis : window);
