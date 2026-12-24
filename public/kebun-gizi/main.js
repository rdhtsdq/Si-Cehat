(function (root) {
  'use strict';

  const {
    audio,
    GardenRenderer,
    GRID_COLS,
    GRID_ROWS,
    generatePlateMission,
    QUIZ_QUESTIONS,
    VEGETABLES,
    VEGETABLE_MAP,
    SpriteCache,
  } = root.KebunGizi;

const STORAGE_KEY = 'kebun-gizi-pixel-v1';

const state = {
  points: 0,
  activeTool: 'seed', // 'seed' | 'water' | 'harvest'
  selectedVegId: VEGETABLES[0].id,
  plots: Array.from({ length: GRID_COLS * GRID_ROWS }, () => ({
    vegId: null,
    stage: 0,
    watered: false,
    growTimer: 0,
  })),
  harvestedIds: [],
  missionIds: generatePlateMission(),
  missionCompletedIds: [],
  quizIndex: 0,
  quizAnswered: false,
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.points === 'number') state.points = saved.points;
    if (Array.isArray(saved.harvestedIds)) {
      state.harvestedIds = saved.harvestedIds.filter((id) => VEGETABLE_MAP[id]);
    }
    if (Array.isArray(saved.missionIds) && saved.missionIds.length === 3) {
      state.missionIds = saved.missionIds;
    }
    if (Array.isArray(saved.missionCompletedIds)) {
      state.missionCompletedIds = saved.missionCompletedIds;
    }
    if (Array.isArray(saved.plots) && saved.plots.length === state.plots.length) {
      state.plots = saved.plots.map((p) => ({
        vegId: p && VEGETABLE_MAP[p.vegId] ? p.vegId : null,
        stage: Number.isInteger(p?.stage) ? Math.max(0, Math.min(3, p.stage)) : 0,
        watered: Boolean(p?.watered),
        growTimer: typeof p?.growTimer === 'number' ? p.growTimer : 0,
      }));
    }
  } catch {}
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        points: state.points,
        harvestedIds: state.harvestedIds,
        missionIds: state.missionIds,
        missionCompletedIds: state.missionCompletedIds,
        plots: state.plots,
      }),
    );
  } catch {}
}

const sprites = new SpriteCache();
const canvas = document.getElementById('garden-canvas');
const renderer = new GardenRenderer(canvas, sprites);

// Draw cached pixel icons into HUD canvases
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
drawIntoCanvas(document.getElementById('icon-water'), sprites.waterTool);
drawIntoCanvas(document.getElementById('icon-harvest'), sprites.harvestTool);

const elPoints = document.getElementById('nutrition-points');
const elLevel = document.getElementById('farmer-level');
const elMissionTargets = document.getElementById('mission-targets');
const elSeedsList = document.getElementById('seeds-list');
const elStatus = document.getElementById('status-banner');
const elToolWater = document.getElementById('tool-water');
const elToolHarvest = document.getElementById('tool-harvest');
const elBtnSound = document.getElementById('btn-sound');
const elSoundIcon = document.getElementById('sound-icon');

function setStatus(msg) {
  elStatus.textContent = msg;
}

function updateProfileHud() {
  elPoints.textContent = String(state.points);
  const level = 1 + Math.floor(state.points / 100);
  elLevel.textContent = `Lv. ${level}`;
}

function updateMissionHud() {
  elMissionTargets.innerHTML = '';
  for (const vegId of state.missionIds) {
    const veg = VEGETABLE_MAP[vegId];
    if (!veg) continue;
    const done = state.missionCompletedIds.includes(vegId);
    const chip = document.createElement('div');
    chip.className = `mission-chip${done ? ' done' : ''}`;
    const c = document.createElement('canvas');
    drawIntoCanvas(c, sprites.vegetables[veg.id]);
    c.className = 'pixel-art';
    const span = document.createElement('span');
    span.textContent = done ? `✓ ${veg.name}` : veg.name;
    chip.appendChild(c);
    chip.appendChild(span);
    elMissionTargets.appendChild(chip);
  }
}

function buildSeedsDock() {
  elSeedsList.innerHTML = '';
  for (const veg of VEGETABLES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seed-card';
    btn.dataset.vegId = veg.id;
    btn.setAttribute('role', 'option');
    const c = document.createElement('canvas');
    c.className = 'pixel-art';
    drawIntoCanvas(c, sprites.vegetables[veg.id]);
    const label = document.createElement('span');
    label.textContent = veg.name;
    btn.appendChild(c);
    btn.appendChild(label);
    btn.addEventListener('click', () => {
      audio.playClick();
      state.activeTool = 'seed';
      state.selectedVegId = veg.id;
      syncToolUi();
      setStatus(`Benih ${veg.name} dipilih! Klik petak tanah kosong untuk menanam.`);
    });
    elSeedsList.appendChild(btn);
  }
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
  elSoundIcon.textContent = audio.muted ? '🔇' : '🔊';
  elBtnSound.classList.toggle('muted', audio.muted);
  elBtnSound.setAttribute('aria-pressed', String(!audio.muted));
  elBtnSound.setAttribute('aria-label', audio.muted ? 'Suara mati' : 'Suara aktif');
}

elToolWater.addEventListener('click', () => {
  audio.playClick();
  state.activeTool = 'water';
  syncToolUi();
  setStatus('Alat Siram aktif! Klik petak tanaman untuk mempercepat pertumbuhan.');
});

elToolHarvest.addEventListener('click', () => {
  audio.playClick();
  state.activeTool = 'harvest';
  syncToolUi();
  setStatus('Keranjang Panen aktif! Klik tanaman siap panen (berkilau bintang).');
});

elBtnSound.addEventListener('click', () => {
  audio.toggleMute();
  syncSoundUi();
});

// Modals
function openFactModal(veg, isFirstHarvest) {
  document.getElementById('fact-tag').textContent = isFirstHarvest
    ? 'Panen Pertama! Kartu Gizi Terbuka'
    : 'Kartu Edukasi Gizi';
  document.getElementById('fact-title').textContent = veg.name;
  drawIntoCanvas(document.getElementById('fact-sprite'), sprites.vegetables[veg.id]);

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
  document.getElementById('modal-fact').showModal();
}

function renderBookModal() {
  const grid = document.getElementById('book-grid');
  grid.innerHTML = '';
  document.getElementById('book-progress').textContent =
    `${state.harvestedIds.length} / ${VEGETABLES.length} Sayur Terkumpul`;

  for (const veg of VEGETABLES) {
    const unlocked = state.harvestedIds.includes(veg.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `book-item ${unlocked ? 'unlocked' : 'locked'}`;
    btn.disabled = !unlocked;
    const c = document.createElement('canvas');
    c.className = 'pixel-art';
    drawIntoCanvas(c, sprites.vegetables[veg.id]);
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
        updateProfileHud();
        saveState();
        feedback.textContent = `Benar sekali! +15 Poin Gizi. ${q.explanation}`;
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
  renderer.spawnHarvestParticles(plotIndex, veg.points);

  state.points += veg.points;
  const isFirst = !state.harvestedIds.includes(veg.id);
  if (isFirst) {
    state.harvestedIds.push(veg.id);
  }

  // Check Misi Piring Sehat
  if (
    state.missionIds.includes(veg.id) &&
    !state.missionCompletedIds.includes(veg.id)
  ) {
    state.missionCompletedIds.push(veg.id);
    if (state.missionCompletedIds.length === state.missionIds.length) {
      state.points += 50;
      audio.playMissionComplete();
      setStatus('Misi Piring Sehat selesai! Bonus +50 Poin Gizi! Misi baru dimulai.');
      state.missionIds = generatePlateMission(state.missionIds);
      state.missionCompletedIds = [];
    } else {
      setStatus(`Panen ${veg.name}! Bagian dari Misi Piring Sehat selesai.`);
    }
  } else {
    setStatus(`Panen ${veg.name} berhasil! +${veg.points} Poin Gizi.`);
  }

  plot.vegId = null;
  plot.stage = 0;
  plot.watered = false;
  plot.growTimer = 0;

  updateProfileHud();
  updateMissionHud();
  saveState();

  if (isFirst) {
    setTimeout(() => openFactModal(veg, true), 380);
  }
}

function handlePlotClick(plotIndex) {
  if (plotIndex < 0) return;
  const plot = state.plots[plotIndex];

  // Direct harvest shortcut if stage 3 and user clicked with harvest or any non-planting intent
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
      setStatus(`${veg.name} ditanam! Sekarang siram agar cepat tumbuh.`);
      saveState();
    } else {
      setStatus('Petak ini sudah ada tanamannya. Pilih alat Siram untuk merawatnya!');
    }
    return;
  }

  if (state.activeTool === 'water') {
    if (!plot.vegId) {
      setStatus('Petak masih kosong! Pilih benih dulu di bawah.');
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
        setStatus(`${veg.name} sudah matang & berkilau! Klik untuk memanen.`);
      } else {
        setStatus(`${veg.name} disiram dan tumbuh ke tahap ${plot.stage + 1}/4!`);
      }
      saveState();
    }
    return;
  }

  if (state.activeTool === 'harvest') {
    if (!plot.vegId) {
      setStatus('Petak masih kosong, belum ada sayur untuk dipanen.');
    } else {
      setStatus('Sayur belum matang. Siram dulu sampai berkilau bintang!');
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

// Initialize & 60 FPS loop
loadState();
buildSeedsDock();
syncToolUi();
syncSoundUi();
updateProfileHud();
updateMissionHud();

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastTs = null;

  function frame(now) {
    const rawDt = lastTs === null ? 0 : (now - lastTs) / 1000;
    const dt = Math.max(0, Math.min(rawDt, 0.1));
    lastTs = now;

  // Gentle passive growth for watered crops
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
  renderer.update(dt, reduced);
  renderer.render(state.plots, reduced);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
})(typeof globalThis !== 'undefined' ? globalThis : window);
