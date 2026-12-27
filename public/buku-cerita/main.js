(function (root) {
  'use strict';

  const {
    STORY_BUNDLE,
    ASSETS_MANIFEST,
    INTERSECTION_MATRIX,
    SiCehatStoryEngine,
    StorySpriteCache,
  } = root.SiCehatStoryPack;

  const engine = new SiCehatStoryEngine(
    STORY_BUNDLE,
    ASSETS_MANIFEST,
    INTERSECTION_MATRIX,
  );
  const sprites = new StorySpriteCache();

  function drawIntoCanvas(el, sourceCanvas) {
    if (!el || !sourceCanvas) return;
    el.width = sourceCanvas.width;
    el.height = sourceCanvas.height;
    const ctx = el.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.drawImage(sourceCanvas, 0, 0);
  }

  drawIntoCanvas(document.getElementById('hud-book-icon'), sprites.hudBook);
  drawIntoCanvas(document.getElementById('hud-bag-icon'), sprites.hudBackpack);

  // Subtle 8-bit sound feedback
  const sound = {
    ctx: null,
    muted: localStorage.getItem('cehat-story-muted') === '1',
    play(freq, duration = 0.07, type = 'triangle', delay = 0) {
      if (this.muted) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.ctx) this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        const start = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.06, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + duration + 0.02);
      } catch (_) {}
    },
    click() {
      this.play(560, 0.05, 'square');
    },
    unlock() {
      this.play(523.25, 0.08, 'triangle', 0);
      this.play(659.25, 0.08, 'triangle', 0.07);
      this.play(783.99, 0.14, 'triangle', 0.14);
    },
  };

  let activeTopic = 'all';
  let currentStoryId = null;

  const elViewLibrary = document.getElementById('view-library');
  const elViewReader = document.getElementById('view-reader');
  const elTopicTabs = document.getElementById('topic-tabs');
  const elStoriesGrid = document.getElementById('stories-grid');
  const elStatsStrip = document.getElementById('stats-strip');
  const elProgressText = document.getElementById('library-progress-text');
  const elInvCount = document.getElementById('inv-count');
  const elBtnSound = document.getElementById('btn-sound');
  const elSoundIcon = document.getElementById('sound-icon');

  const elReaderTopic = document.getElementById('reader-topic-chip');
  const elSceneStage = document.getElementById('scene-stage');
  const elSceneArt = document.getElementById('scene-art');
  const elSceneCaption = document.getElementById('scene-caption');
  const elScenePrimary = document.getElementById('scene-primary');
  const elScenePrimaryCanvas = document.getElementById('scene-primary-canvas');
  const elSceneSecondary = document.getElementById('scene-secondary');
  const elSceneSecondaryCanvas = document.getElementById('scene-secondary-canvas');
  const elNodePhase = document.getElementById('node-phase');
  const elReaderStoryTitle = document.getElementById('reader-story-title');
  const elNodeTitle = document.getElementById('node-title');
  const elNodeText = document.getElementById('node-text');
  const elChoicesList = document.getElementById('choices-list');
  const elEndingBox = document.getElementById('ending-box');
  const elEndingRewards = document.getElementById('ending-rewards');
  const elEndingUnlocks = document.getElementById('ending-unlocks');
  const elUnlocksButtons = document.getElementById('unlocks-buttons');

  const topicMap = new Map(STORY_BUNDLE.topics.map((t) => [t.id, t]));
  const totalOverlays = (ASSETS_MANIFEST.overlayBadges || []).length;

  function syncHeaderAndStats() {
    const completed = Object.keys(engine.state.completedStories).length;
    elProgressText.textContent =
      `${completed} / ${STORY_BUNDLE.stories.length} Cerita Selesai • Rara & Dito`;
    elInvCount.textContent = String(engine.state.inventory.length);

    const s = engine.state.stats;
    const pills = [
      { label: `💧 Hidrasi: ${s.hidrasi}`, warn: false },
      { label: `🥦 Serat: ${s.serat}`, warn: false },
      { label: `⚡ Energi: ${s.energi}`, warn: false },
      { label: `🧠 Pengetahuan: ${s.pengetahuan}`, warn: false },
      { label: `🍬 Gula Harian: ${s.gulaHarian}`, warn: s.gulaHarian > 0 },
    ];
    elStatsStrip.innerHTML = '';
    for (const p of pills) {
      const span = document.createElement('span');
      span.className = `stat-pill${p.warn ? ' sugar-warn' : ''}`;
      span.textContent = p.label;
      elStatsStrip.appendChild(span);
    }
  }

  function syncSoundUi() {
    elSoundIcon.textContent = sound.muted ? '🔇' : '🔊';
    elBtnSound.classList.toggle('muted', sound.muted);
    elBtnSound.setAttribute('aria-pressed', String(!sound.muted));
    elBtnSound.setAttribute('aria-label', sound.muted ? 'Suara mati' : 'Suara aktif');
  }

  function renderTopicTabs() {
    elTopicTabs.innerHTML = '';
    const tabs = [{ id: 'all', name: 'Semua (15)' }, ...STORY_BUNDLE.topics];
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = `topic-tab${activeTopic === t.id ? ' active' : ''}`;
      btn.setAttribute('aria-selected', String(activeTopic === t.id));
      btn.textContent = t.name;
      btn.addEventListener('click', () => {
        sound.click();
        activeTopic = t.id;
        renderTopicTabs();
        renderStoriesGrid();
      });
      elTopicTabs.appendChild(btn);
    }
  }

  function renderStoriesGrid() {
    elStoriesGrid.innerHTML = '';
    const list =
      activeTopic === 'all'
        ? STORY_BUNDLE.stories
        : STORY_BUNDLE.stories.filter((s) => s.topic === activeTopic);

    for (const story of list) {
      const startNode =
        story.nodes.find((n) => n.id === story.startNodeId) || story.nodes[0];
      const spr =
        ASSETS_MANIFEST.baseSprites[startNode?.asset?.baseSpriteIndex ?? 0] ||
        ASSETS_MANIFEST.baseSprites[0];
      const done = engine.state.completedStories[story.id];
      const topic = topicMap.get(story.topic);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `story-card${done?.tier === 'gold' ? ' done-gold' : ''}`;
      card.dataset.storyId = story.id;

      const top = document.createElement('div');
      top.className = 'story-card-top';

      const thumb = document.createElement('div');
      thumb.className = 'story-thumb';
      thumb.style.setProperty('--x', spr.cssVars['--x']);
      thumb.style.setProperty('--y', spr.cssVars['--y']);
      thumb.setAttribute('aria-hidden', 'true');

      const meta = document.createElement('div');
      meta.className = 'story-card-meta';

      const badges = document.createElement('div');
      badges.className = 'story-badges';

      const topicBadge = document.createElement('span');
      topicBadge.className = 'mini-tag';
      topicBadge.textContent = topic ? topic.name : `Topik ${story.topic}`;
      badges.appendChild(topicBadge);

      if (done) {
        const doneBadge = document.createElement('span');
        doneBadge.className = `mini-tag ${done.tier}`;
        doneBadge.textContent = done.tier === 'gold' ? '⭐ Emas' : '✨ Perak';
        badges.appendChild(doneBadge);
      }

      const title = document.createElement('h3');
      title.className = 'story-card-title';
      title.textContent = story.title;

      meta.appendChild(badges);
      meta.appendChild(title);
      top.appendChild(thumb);
      top.appendChild(meta);

      const summary = document.createElement('p');
      summary.className = 'story-card-summary';
      summary.textContent = story.summary;

      const cta = document.createElement('span');
      cta.className = 'story-card-cta';
      cta.textContent = done ? 'Baca ulang cerita →' : 'Mulai petualangan →';

      card.appendChild(top);
      card.appendChild(summary);
      card.appendChild(cta);

      card.addEventListener('click', () => {
        sound.click();
        openStory(story.id);
      });

      elStoriesGrid.appendChild(card);
    }
  }

  function applyLayeredScene(rendered) {
    elSceneStage.dataset.mood = rendered.mood || 'normal';
    elSceneArt.style.setProperty('--x', rendered.cssVars['--x']);
    elSceneArt.style.setProperty('--y', rendered.cssVars['--y']);
    elSceneArt.setAttribute('aria-label', rendered.ariaLabel || 'Ilustrasi cerita');
    elSceneCaption.textContent = rendered.caption || rendered.ariaLabel || '';

    if (rendered.primaryOverlay && sprites.items[rendered.primaryOverlay.id]) {
      drawIntoCanvas(elScenePrimaryCanvas, sprites.items[rendered.primaryOverlay.id]);
      elScenePrimary.title = rendered.primaryOverlay.name;
      elScenePrimary.hidden = false;
    } else {
      elScenePrimary.hidden = true;
    }

    if (rendered.secondaryOverlay && sprites.items[rendered.secondaryOverlay.id]) {
      drawIntoCanvas(elSceneSecondaryCanvas, sprites.items[rendered.secondaryOverlay.id]);
      elSceneSecondary.title = rendered.secondaryOverlay.name;
      elSceneSecondary.hidden = false;
    } else {
      elSceneSecondary.hidden = true;
    }
  }

  function renderStoryView(view) {
    elViewLibrary.hidden = true;
    elViewReader.hidden = false;
    const topic = topicMap.get(view.topic);
    elReaderTopic.textContent = topic ? topic.name : 'Petualangan Si Cehat';
    elReaderStoryTitle.textContent = view.storyTitle;
    applyLayeredScene(view.renderedAsset);

    if (view.type === 'node') {
      elNodePhase.className = 'phase-pill';
      elNodePhase.textContent = view.node.phase || 'Cerita';
      elNodeTitle.textContent = view.node.title;
      elNodeText.textContent = view.node.text;
      elEndingBox.hidden = true;
      elChoicesList.hidden = false;
      elChoicesList.innerHTML = '';

      for (const ch of view.choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.choiceId = ch.id;
        const avail = ch.availability;
        btn.className = 'choice-btn';
        if (!avail.unlocked) {
          btn.classList.add('locked');
          btn.disabled = true;
        } else if (avail.isSecretRoute) {
          btn.classList.add('secret-unlocked');
        }

        if (ch.requiresItem) {
          const ov = ASSETS_MANIFEST.overlayBadges.find(
            (o) => o.linkedItem === ch.requiresItem,
          );
          if (ov && sprites.items[ov.id]) {
            const icWrap = document.createElement('div');
            icWrap.className = 'choice-item-icon';
            const ic = document.createElement('canvas');
            ic.className = 'pixel-art';
            ic.style.width = '100%';
            ic.style.height = '100%';
            drawIntoCanvas(ic, sprites.items[ov.id]);
            icWrap.appendChild(ic);
            btn.appendChild(icWrap);
          }
        }

        const textWrap = document.createElement('div');
        textWrap.className = 'choice-text-wrap';

        const lbl = document.createElement('span');
        lbl.className = 'choice-label';
        lbl.textContent = (!avail.unlocked ? '🔒 ' : '') + ch.label;
        textWrap.appendChild(lbl);

        if (!avail.unlocked && avail.reason) {
          const hint = document.createElement('span');
          hint.className = 'choice-hint';
          hint.textContent = avail.reason;
          textWrap.appendChild(hint);
        } else if (avail.unlocked && avail.isSecretRoute) {
          const hint = document.createElement('span');
          hint.className = 'choice-hint';
          hint.textContent = '✨ Jalur Rahasia Terbuka dari Item/Petunjuk Kamu!';
          textWrap.appendChild(hint);
        }
        btn.appendChild(textWrap);

        if (avail.unlocked) {
          btn.addEventListener('click', () => {
            const nextView = engine.selectChoice(
              view.storyId,
              view.node.id,
              ch.id,
            );
            if (nextView.type === 'ending') {
              sound.unlock();
            } else {
              sound.click();
            }
            syncHeaderAndStats();
            renderStoryView(nextView);
          });
        }

        elChoicesList.appendChild(btn);
      }
      return;
    }

    // ENDING view
    const isGold = view.ending.tier === 'gold';
    elNodePhase.className = `phase-pill ${isGold ? 'ending-gold' : 'ending-silver'}`;
    elNodePhase.textContent = isGold ? '⭐ Ending Emas' : '✨ Ending Perak';
    elNodeTitle.textContent = view.ending.title;
    elNodeText.textContent = view.ending.text;
    elChoicesList.hidden = true;
    elEndingBox.hidden = false;

    elEndingRewards.innerHTML = '';
    for (const itemId of engine.state.inventory) {
      const ov = ASSETS_MANIFEST.overlayBadges.find((o) => o.linkedItem === itemId);
      const chip = document.createElement('span');
      chip.className = 'reward-chip';
      if (ov && sprites.items[ov.id]) {
        const ic = document.createElement('canvas');
        ic.className = 'pixel-art';
        drawIntoCanvas(ic, sprites.items[ov.id]);
        chip.appendChild(ic);
      }
      const txt = document.createElement('span');
      txt.textContent = ov ? ov.name : itemId;
      chip.appendChild(txt);
      elEndingRewards.appendChild(chip);
    }

    const unlocks = Array.isArray(view.ending.unlocksStories)
      ? view.ending.unlocksStories
      : [];
    elUnlocksButtons.innerHTML = '';
    if (unlocks.length > 0) {
      elEndingUnlocks.hidden = false;
      for (const nextId of unlocks) {
        const nextStory = STORY_BUNDLE.stories.find((s) => s.id === nextId);
        if (!nextStory) continue;
        const jb = document.createElement('button');
        jb.type = 'button';
        jb.className = 'unlock-jump-btn';
        jb.textContent = `Lanjut: ${nextStory.title} →`;
        jb.addEventListener('click', () => {
          sound.click();
          openStory(nextId);
        });
        elUnlocksButtons.appendChild(jb);
      }
    } else {
      elEndingUnlocks.hidden = true;
    }
  }

  function openStory(storyId) {
    currentStoryId = storyId;
    const view = engine.startStory(storyId);
    renderStoryView(view);
    window.scrollTo?.({ top: 0, behavior: 'auto' });
  }

  function backToLibrary() {
    currentStoryId = null;
    elViewReader.hidden = true;
    elViewLibrary.hidden = false;
    syncHeaderAndStats();
    renderTopicTabs();
    renderStoriesGrid();
  }

  function renderInventoryModal() {
    const grid = document.getElementById('inv-grid');
    grid.innerHTML = '';
    document.getElementById('inv-modal-sub').textContent =
      `${engine.state.inventory.length} / ${totalOverlays} Item Lencana Terkumpul • ${engine.state.flags.length} Konsep Dikuasai`;

    for (const ov of ASSETS_MANIFEST.overlayBadges) {
      const earned = engine.state.inventory.includes(ov.linkedItem);
      const card = document.createElement('div');
      card.className = `inv-card ${earned ? 'earned' : 'locked'}`;
      const c = document.createElement('canvas');
      c.className = 'pixel-art';
      drawIntoCanvas(c, sprites.items[ov.id]);
      const nameEl = document.createElement('span');
      nameEl.className = 'inv-name';
      nameEl.textContent = ov.name;
      const statusEl = document.createElement('span');
      statusEl.className = 'inv-status';
      statusEl.textContent = earned ? 'Sudah Diraih ✓' : 'Cari di cerita!';
      card.appendChild(c);
      card.appendChild(nameEl);
      card.appendChild(statusEl);
      grid.appendChild(card);
    }
  }

  document.getElementById('btn-back-library').addEventListener('click', () => {
    sound.click();
    backToLibrary();
  });
  document.getElementById('btn-finish-story').addEventListener('click', () => {
    sound.click();
    backToLibrary();
  });
  document.getElementById('btn-replay-story').addEventListener('click', () => {
    sound.click();
    if (currentStoryId) openStory(currentStoryId);
  });

  document.getElementById('btn-inventory').addEventListener('click', () => {
    sound.click();
    renderInventoryModal();
    document.getElementById('modal-inventory').showModal();
  });

  elBtnSound.addEventListener('click', () => {
    sound.muted = !sound.muted;
    try {
      localStorage.setItem('cehat-story-muted', sound.muted ? '1' : '0');
    } catch (_) {}
    if (!sound.muted) sound.click();
    syncSoundUi();
  });

  document.getElementById('btn-reset-progress').addEventListener('click', () => {
    sound.click();
    engine.resetState();
    renderInventoryModal();
    syncHeaderAndStats();
    renderStoriesGrid();
    document.getElementById('modal-inventory').close();
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.click();
      document.getElementById(btn.dataset.close)?.close();
    });
  });

  document.querySelectorAll('dialog.story-modal').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) {
        sound.click();
        dlg.close();
      }
    });
  });

  // Boot Library
  syncSoundUi();
  syncHeaderAndStats();
  renderTopicTabs();
  renderStoriesGrid();
})(typeof globalThis !== 'undefined' ? globalThis : window);
