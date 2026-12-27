(function (root) {
  'use strict';

  const {
    audio,
    ArtEngine,
    GardenRenderer,
    MarketController,
    KitchenController,
    SpriteCache,
    GARDEN_CROPS,
    VEGETABLE_MAP,
    RECIPES,
    QUIZ_QUESTIONS,
    generatePlateMission,
    getRecipeRequiredIngredients,
    getSellableHarvest,
    canCookRecipe,
    migrateState,
  } = root.KebunGizi;

  const STORAGE_KEY_V2 = 'kebun-gizi-nusantara-v2';
  const STORAGE_KEY_V1 = 'kebun-gizi-pixel-v1';

  function loadInitialState() {
    let savedV2 = null;
    let legacyV1 = null;
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) savedV2 = JSON.parse(rawV2);
    } catch {}
    if (!savedV2) {
      try {
        const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
        if (rawV1) legacyV1 = JSON.parse(rawV1);
      } catch {}
    }
    return migrateState(savedV2, legacyV1);
  }

  const persisted = loadInitialState();

  const state = {
    ...persisted,
    activeTab: 'kebun', // 'kebun' | 'pasar' | 'dapur'
    activeTool: 'seed', // 'seed' | 'water' | 'harvest'
    selectedVegId: GARDEN_CROPS[0].id,
    quizIndex: 0,
    quizAnswered: false,
  };

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY_V2,
        JSON.stringify({
          version: 2,
          points: state.points,
          coins: state.coins,
          plots: state.plots,
          harvestedIds: state.harvestedIds,
          inventory: state.inventory,
          missionIds: state.missionIds,
          missionCompletedIds: state.missionCompletedIds,
          recipeStars: state.recipeStars,
        }),
      );
    } catch {}
  }

  // DOM References
  const elShell = document.getElementById('app-shell');
  const elPoints = document.getElementById('nutrition-points');
  const elCoins = document.getElementById('coin-balance');
  const elLevel = document.getElementById('farmer-level');
  const elMissionTargets = document.getElementById('mission-targets');
  const elSeedsList = document.getElementById('seeds-list');
  const elToolWater = document.getElementById('tool-water');
  const elToolHarvest = document.getElementById('tool-harvest');
  const elBtnSound = document.getElementById('btn-sound');
  const elSoundIcon = document.getElementById('sound-icon');
  const elBadgePasar = document.getElementById('badge-pasar');
  const elBadgeDapur = document.getElementById('badge-dapur');

  const viewEls = {
    kebun: document.getElementById('view-kebun'),
    pasar: document.getElementById('view-pasar'),
    dapur: document.getElementById('view-dapur'),
  };

  const tabEls = {
    kebun: document.getElementById('tab-kebun'),
    pasar: document.getElementById('tab-pasar'),
    dapur: document.getElementById('tab-dapur'),
  };

  // Sprites & Renderers
  const sprites = new SpriteCache();
  const canvas = document.getElementById('garden-canvas');
  const renderer = new GardenRenderer(canvas, sprites);

  function drawIntoCanvas(el, sourceCanvas) {
    if (!el || !sourceCanvas) return;
    el.width = sourceCanvas.width;
    el.height = sourceCanvas.height;
    const ctx = el.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.drawImage(sourceCanvas, 0, 0);
  }

  drawIntoCanvas(document.getElementById('farmer-avatar'), sprites.farmerAvatar);
  drawIntoCanvas(document.getElementById('icon-star'), sprites.starIcon);
  drawIntoCanvas(document.getElementById('icon-coin'), sprites.coinIcon);
  drawIntoCanvas(document.getElementById('icon-book'), sprites.bookIcon);
  drawIntoCanvas(document.getElementById('icon-quiz'), sprites.quizIcon);
  drawIntoCanvas(document.getElementById('icon-water'), sprites.waterTool);
  drawIntoCanvas(document.getElementById('icon-harvest'), sprites.harvestTool);
  drawIntoCanvas(document.getElementById('icon-nav-kebun'), sprites.navGardenIcon);
  drawIntoCanvas(document.getElementById('icon-nav-pasar'), sprites.navMarketIcon);
  drawIntoCanvas(document.getElementById('icon-nav-dapur'), sprites.navKitchenIcon);

  function setStatus() {
    // Status banner intentionally removed to keep the mobile stage spacious and uncluttered.
  }

  function switchTab(tab) {
    if (!viewEls[tab]) return;
    if (state.activeTab === 'dapur' && kitchen.isCooking() && tab !== 'dapur') {
      kitchen.renderMenu();
    }
    state.activeTab = tab;
    for (const [key, view] of Object.entries(viewEls)) {
      view.hidden = key !== tab;
    }
    for (const [key, btn] of Object.entries(tabEls)) {
      const active = key === tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    if (tab === 'pasar') market.render();
    if (tab === 'dapur') kitchen.render();
  }

  const market = new MarketController(viewEls.pasar, {
    getState: () => state,
    onStateChanged: () => {
      saveState();
      syncAllHud();
    },
    onNotify: setStatus,
    onGoToGarden: () => switchTab('kebun'),
    onGoToCook: (recipeId) => {
      switchTab('dapur');
      kitchen.openRecipePrep(recipeId);
    },
  });

  const kitchen = new KitchenController(viewEls.dapur, {
    getState: () => state,
    onStateChanged: () => {
      saveState();
      syncAllHud();
    },
    onNotify: setStatus,
    onBuyForRecipe: (recipeId) => {
      switchTab('pasar');
      market.openBuyForRecipe(recipeId);
    },
    onCookingModeChange: (isCooking) => {
      if (elShell) elShell.classList.toggle('cooking-active', Boolean(isCooking));
    },
  });

  function updateProfileHud() {
    elPoints.textContent = String(state.points);
    elCoins.textContent = String(state.coins);
    const level = 1 + Math.floor(state.points / 100);
    elLevel.textContent = `Lv. ${level}`;
  }

  function updateTabBadges() {
    const harvestTotal = getSellableHarvest(state.inventory).reduce((sum, x) => sum + x.qty, 0);
    if (elBadgePasar) {
      elBadgePasar.hidden = harvestTotal <= 0;
      elBadgePasar.textContent = String(harvestTotal);
    }

    const readyRecipes = RECIPES.filter((r) => canCookRecipe(r, state.inventory)).length;
    if (elBadgeDapur) {
      elBadgeDapur.hidden = readyRecipes <= 0;
      elBadgeDapur.textContent = String(readyRecipes);
    }
  }

  function updateMissionHud() {
    elMissionTargets.innerHTML = '';
    for (const vegId of state.missionIds) {
      const veg = VEGETABLE_MAP[vegId];
      if (!veg) continue;
      const done = state.missionCompletedIds.includes(vegId);
      const chip = document.createElement('div');
      chip.className = `mission-chip${done ? ' done' : ''}`;
      chip.title = veg.name;
      chip.setAttribute('aria-label', done ? `${veg.name} selesai` : veg.name);
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      ArtEngine.drawIngredientThumbnail(c, veg.id);
      chip.appendChild(c);
      if (done) {
        const check = document.createElement('span');
        check.className = 'mission-check';
        check.textContent = '✓';
        check.setAttribute('aria-hidden', 'true');
        chip.appendChild(check);
      }
      elMissionTargets.appendChild(chip);
    }
  }

  function buildSeedsDock() {
    elSeedsList.innerHTML = '';
    for (const veg of GARDEN_CROPS) {
      const stock = state.inventory[veg.id] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seed-card';
      btn.dataset.vegId = veg.id;
      btn.setAttribute('role', 'option');

      const c = document.createElement('canvas');
      c.width = 56;
      c.height = 56;
      ArtEngine.drawIngredientThumbnail(c, veg.id);

      const label = document.createElement('span');
      label.className = 'seed-label';
      label.textContent = veg.name;

      btn.appendChild(c);
      btn.appendChild(label);

      if (stock > 0) {
        const badge = document.createElement('span');
        badge.className = 'seed-stock-badge';
        badge.textContent = `x${stock}`;
        btn.appendChild(badge);
      }

      btn.addEventListener('click', () => {
        audio.playClick();
        state.activeTool = 'seed';
        state.selectedVegId = veg.id;
        syncToolUi();
        setStatus(`Benih ${veg.name} dipilih! Ketuk petak tanah kosong untuk menanam.`);
      });

      elSeedsList.appendChild(btn);
    }
    syncToolUi();
  }

  function syncToolUi() {
    elToolWater.classList.toggle('active', state.activeTool === 'water');
    elToolWater.setAttribute('aria-pressed', String(state.activeTool === 'water'));

    elToolHarvest.classList.toggle('active', state.activeTool === 'harvest');
    elToolHarvest.setAttribute('aria-pressed', String(state.activeTool === 'harvest'));

    elSeedsList.querySelectorAll('.seed-card').forEach((card) => {
      const selected =
        state.activeTool === 'seed' && card.dataset.vegId === state.selectedVegId;
      card.classList.toggle('active', selected);
      card.setAttribute('aria-selected', String(selected));
    });
  }

  function syncSoundUi() {
    drawIntoCanvas(elSoundIcon, audio.muted ? sprites.soundOffIcon : sprites.soundOnIcon);
    elBtnSound.classList.toggle('muted', audio.muted);
    elBtnSound.setAttribute('aria-pressed', String(!audio.muted));
    elBtnSound.setAttribute('aria-label', audio.muted ? 'Suara mati' : 'Suara aktif');
  }

  function syncAllHud() {
    updateProfileHud();
    updateTabBadges();
    updateMissionHud();
    buildSeedsDock();
  }

  // Tool & Navigation Listeners
  elToolWater.addEventListener('click', () => {
    audio.playClick();
    state.activeTool = 'water';
    syncToolUi();
    setStatus('Alat Siram aktif! Ketuk petak tanaman untuk mempercepat tumbuh.');
  });

  elToolHarvest.addEventListener('click', () => {
    audio.playClick();
    state.activeTool = 'harvest';
    syncToolUi();
    setStatus('Keranjang Panen aktif! Ketuk tanaman siap panen (berkilau bintang).');
  });

  elBtnSound.addEventListener('click', () => {
    audio.toggleMute();
    syncSoundUi();
  });

  for (const [key, btn] of Object.entries(tabEls)) {
    btn.addEventListener('click', () => {
      audio.playClick();
      switchTab(key);
    });
  }

  // Modals: Kartu Edukasi Gizi, Buku Gizi, Kuis Gizi
  function openFactModal(veg, isFirstHarvest) {
    document.getElementById('fact-tag').textContent = isFirstHarvest
      ? 'Panen Pertama!'
      : 'Info Gizi';
    document.getElementById('fact-title').textContent = veg.name;
    ArtEngine.drawIngredientThumbnail(document.getElementById('fact-sprite'), veg.id);

    document.getElementById('fact-price').textContent = `🪙 ${veg.sellPrice} Koin`;

    const nutBox = document.getElementById('fact-nutrients');
    nutBox.innerHTML = '';
    for (const n of veg.nutrients) {
      const span = document.createElement('span');
      span.className = 'nutrient-chip';
      span.textContent = n;
      nutBox.appendChild(span);
    }

    document.getElementById('fact-benefit').textContent = veg.benefit;
    document.getElementById('fact-tip').textContent = veg.tip;

    const matchingRecipes = RECIPES.filter((r) =>
      getRecipeRequiredIngredients(r).includes(veg.id),
    ).map((r) => r.n);
    const recBox = document.getElementById('fact-recipes');
    recBox.innerHTML = `<strong>Resep (${matchingRecipes.length}):</strong> ${matchingRecipes
      .slice(0, 5)
      .join(', ')}${matchingRecipes.length > 5 ? ', dll.' : ''}`;

    document.getElementById('modal-fact').showModal();
  }

  function renderBookModal() {
    const grid = document.getElementById('book-grid');
    grid.innerHTML = '';
    document.getElementById('book-progress').textContent =
      `${state.harvestedIds.length} / ${GARDEN_CROPS.length} Terkumpul`;

    for (const veg of GARDEN_CROPS) {
      const unlocked = state.harvestedIds.includes(veg.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `book-item ${unlocked ? 'unlocked' : 'locked'}`;
      btn.disabled = !unlocked;
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      ArtEngine.drawIngredientThumbnail(c, veg.id);
      const title = document.createElement('span');
      title.textContent = unlocked ? veg.name : '???';
      btn.appendChild(c);
      btn.appendChild(title);
      if (unlocked) {
        btn.addEventListener('click', () => {
          audio.playClick();
          openFactModal(veg, false);
        });
      }
      grid.appendChild(btn);
    }
  }

  function renderQuizModal() {
    const q = QUIZ_QUESTIONS[state.quizIndex % QUIZ_QUESTIONS.length];
    state.quizAnswered = false;
    document.getElementById('quiz-question').textContent = q.question;
    const feedback = document.getElementById('quiz-feedback');
    feedback.hidden = true;
    feedback.textContent = '';

    const optsBox = document.getElementById('quiz-options');
    optsBox.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (state.quizAnswered) return;
        state.quizAnswered = true;
        const isRight = idx === q.answerIndex;
        btn.classList.add(isRight ? 'correct' : 'wrong');
        if (!isRight) {
          optsBox.children[q.answerIndex]?.classList.add('correct');
        }
        if (isRight) {
          audio.playQuizCorrect();
          state.points += 15;
          state.coins += 10;
          updateProfileHud();
          saveState();
          feedback.textContent = `Benar sekali! +15 Poin Gizi & +10 Koin. ${q.explanation}`;
        } else {
          audio.playQuizWrong();
          feedback.textContent = `Belum tepat, yuk pelajari: ${q.explanation}`;
        }
        feedback.hidden = false;
      });
      optsBox.appendChild(btn);
    });
  }

  document.getElementById('btn-book').addEventListener('click', () => {
    audio.playClick();
    renderBookModal();
    document.getElementById('modal-book').showModal();
  });

  document.getElementById('btn-quiz').addEventListener('click', () => {
    audio.playClick();
    renderQuizModal();
    document.getElementById('modal-quiz').showModal();
  });

  document.getElementById('quiz-next').addEventListener('click', () => {
    audio.playClick();
    state.quizIndex = (state.quizIndex + 1) % QUIZ_QUESTIONS.length;
    renderQuizModal();
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      document.getElementById(btn.dataset.close)?.close();
    });
  });

  document.querySelectorAll('dialog.pixel-modal').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) {
        audio.playClick();
        dlg.close();
      }
    });
  });

  // Plot interactions
  function harvestPlot(plotIndex) {
    const plot = state.plots[plotIndex];
    const veg = VEGETABLE_MAP[plot.vegId];
    if (!veg || plot.stage < 3) return;

    audio.playHarvest();
    renderer.spawnHarvestParticles(plotIndex, veg.points, veg.name);

    state.points += veg.points;
    state.inventory[veg.id] = (state.inventory[veg.id] || 0) + 1;

    const isFirst = !state.harvestedIds.includes(veg.id);
    if (isFirst) {
      state.harvestedIds.push(veg.id);
    }

    if (
      state.missionIds.includes(veg.id) &&
      !state.missionCompletedIds.includes(veg.id)
    ) {
      state.missionCompletedIds.push(veg.id);
      if (state.missionCompletedIds.length === state.missionIds.length) {
        state.points += 50;
        state.coins += 25;
        audio.playMissionComplete();
        setStatus('Misi Panen selesai! Bonus +50★ & +25🪙! Misi baru dimulai.');
        state.missionIds = generatePlateMission(state.missionIds);
        state.missionCompletedIds = [];
      } else {
        setStatus(`Panen ${veg.name}! Masuk stok (bisa dijual di Pasar atau dimasak di Dapur).`);
      }
    } else {
      setStatus(`Panen +1 ${veg.name}! Jual di Pasar (+${veg.sellPrice}🪙) atau pakai masak di Dapur.`);
    }

    plot.vegId = null;
    plot.stage = 0;
    plot.watered = false;
    plot.growTimer = 0;

    syncAllHud();
    saveState();

    if (isFirst) {
      setTimeout(() => openFactModal(veg, true), 380);
    }
  }

  function handlePlotClick(plotIndex) {
    if (plotIndex < 0) return;
    const plot = state.plots[plotIndex];

    // Direct harvest shortcut when crop is mature (stage 3)
    if (plot.vegId && plot.stage === 3) {
      harvestPlot(plotIndex);
      return;
    }

    if (state.activeTool === 'seed') {
      if (!plot.vegId) {
        const veg = VEGETABLE_MAP[state.selectedVegId];
        if (!veg) return;
        plot.vegId = veg.id;
        plot.stage = 0;
        plot.watered = false;
        plot.growTimer = 0;
        audio.playPlant();
        renderer.spawnPlantParticles(plotIndex);
        setStatus(`${veg.name} ditanam! Pilih Siram lalu ketuk untuk mempercepat tumbuh.`);
        saveState();
      } else {
        setStatus('Petak sudah terisi. Ketuk tombol Siram untuk merawatnya!');
      }
      return;
    }

    if (state.activeTool === 'water') {
      if (!plot.vegId) {
        setStatus('Petak masih kosong! Pilih benih di bawah untuk menanam.');
        return;
      }
      if (plot.stage < 3) {
        plot.watered = true;
        plot.stage = Math.min(3, plot.stage + 1);
        plot.growTimer = 0;
        audio.playWater();
        renderer.spawnWaterParticles(plotIndex);
        const veg = VEGETABLE_MAP[plot.vegId];
        if (plot.stage === 3) {
          setStatus(`${veg.name} sudah matang & berkilau! Ketuk untuk memanen.`);
        } else {
          setStatus(`${veg.name} disiram dan tumbuh ke tahap ${plot.stage + 1}/4!`);
        }
        saveState();
      }
      return;
    }

    if (state.activeTool === 'harvest') {
      if (!plot.vegId) {
        setStatus('Petak masih kosong, belum ada tanaman untuk dipanen.');
      } else {
        setStatus('Tanaman belum matang. Siram dulu sampai berkilau bintang!');
      }
    }
  }

  canvas.addEventListener('pointermove', (e) => {
    renderer.hoveredPlot = renderer.hitTestPlot(e.clientX, e.clientY);
  });

  canvas.addEventListener('pointerleave', () => {
    renderer.hoveredPlot = -1;
  });

  canvas.addEventListener('click', (e) => {
    const idx = renderer.hitTestPlot(e.clientX, e.clientY);
    handlePlotClick(idx);
  });

  // Re-render thumbnails cleanly as WebP assets finish decoding
  let refreshQueued = false;
  ArtEngine.onReady(() => {
    if (refreshQueued) return;
    refreshQueued = true;
    setTimeout(() => {
      refreshQueued = false;
      updateMissionHud();
      buildSeedsDock();
      if (state.activeTab === 'pasar') market.render();
      if (state.activeTab === 'dapur' && !kitchen.isCooking()) kitchen.render();
    }, 120);
  });

  // Initialize UI & preload 85 WebP illustrations
  syncSoundUi();
  syncAllHud();
  ArtEngine.preloadAll();

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastTs = null;

  function frame(now) {
    const rawDt = lastTs === null ? 0 : (now - lastTs) / 1000;
    const dt = Math.max(0, Math.min(rawDt, 0.1));
    lastTs = now;

    // Gentle passive growth for watered crops (continues even while shopping/cooking!)
    let dirty = false;
    for (const plot of state.plots) {
      if (plot.vegId && plot.watered && plot.stage < 3) {
        plot.growTimer += dt;
        if (plot.growTimer >= 4.0) {
          plot.growTimer = 0;
          plot.stage += 1;
          plot.watered = plot.stage >= 3;
          dirty = true;
        }
      }
    }
    if (dirty) saveState();

    const reduced = reducedMotionQuery.matches;
    if (state.activeTab === 'kebun') {
      renderer.update(dt, reduced);
      renderer.render(state.plots, reduced);
    } else if (state.activeTab === 'dapur' && kitchen.isCooking()) {
      kitchen.tick(now, dt);
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})(typeof globalThis !== 'undefined' ? globalThis : window);
