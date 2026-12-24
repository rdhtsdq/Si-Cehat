// Procedural 16-bit Pixel Art Sprite Engine for Growth Stages (0-2) & HUD Icons
// Mature stage-3 crops use the unified Dapur Nusantara illustrations via ArtEngine.

(function (root) {
  'use strict';

  const SPRITE_SIZE = 32;

  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  }

  function makeGrid(w = SPRITE_SIZE, h = SPRITE_SIZE) {
    return Array.from({ length: h }, () => Array(w).fill(null));
  }

  function setPx(grid, x, y, color) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (yi >= 0 && yi < grid.length && xi >= 0 && xi < grid[0].length) {
      grid[yi][xi] = color;
    }
  }

  function fillEllipse(grid, cx, cy, rx, ry, colorFn) {
    const h = grid.length;
    const w = grid[0].length;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d <= 1.0) {
          const c = colorFn(x, y, dx, dy, d);
          if (c) grid[y][x] = c;
        }
      }
    }
  }

  function applyColoredOutline(grid, outlineResolver) {
    const h = grid.length;
    const w = grid[0].length;
    const toOutline = [];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (grid[y][x] !== null) continue;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && grid[ny][nx] !== null) {
            toOutline.push([x, y, outlineResolver(grid[ny][nx], nx, ny)]);
            break;
          }
        }
      }
    }
    for (const [x, y, col] of toOutline) {
      grid[y][x] = col;
    }
  }

  function addGroundShadow(canvas, rx = 8, cy = 29) {
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = 'rgba(43, 27, 18, 0.28)';
    for (let y = cy - 2; y <= cy + 2; y++) {
      const t = Math.abs(y - cy) / 2.2;
      const half = Math.max(2, Math.round(rx * (1 - t * t * 0.65)));
      ctx.fillRect(Math.floor(canvas.width / 2) - half, y, half * 2, 1);
    }
    ctx.restore();
    return canvas;
  }

  function renderGridToCanvas(grid, withGroundShadow = false, shadowRx = 8) {
    const h = grid.length;
    const w = grid[0].length;
    const { canvas, ctx } = createCanvas(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    if (withGroundShadow) {
      addGroundShadow(canvas, shadowRx, h - 2);
    }
    return canvas;
  }

  function smartOutline(hex) {
    const h = String(hex).toLowerCase();
    if (
      [
        '#8ce878',
        '#6be062',
        '#47b849',
        '#2b8a3e',
        '#226b32',
        '#b8f09c',
        '#74c663',
        '#a3eb8d',
      ].includes(h)
    ) {
      return '#174c24';
    }
    if (['#f0c28b', '#d9a066', '#b87a42', '#8f5526', '#6b3b16'].includes(h)) {
      return '#4d290f';
    }
    return '#2d241c';
  }

  function buildSeedMound() {
    const g = makeGrid();
    const D_L = '#d9a066', D_M = '#8f5526', D_D = '#6b3b16';
    fillEllipse(g, 16, 25, 7.5, 3.2, (_, __, dx, dy) => (dy < -0.2 ? D_L : dy > 0.3 ? D_D : D_M));
    setPx(g, 12, 23, '#f0c28b');
    setPx(g, 16, 22, '#ffe052');
    setPx(g, 19, 24, '#f0c28b');
    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 9);
  }

  function buildSprout(type) {
    const g = makeGrid();
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
    const D_M = '#8f5526';

    fillEllipse(g, 16, 26, 5.2, 2.2, () => D_M);

    if (type === 'leafy') {
      for (let y = 19; y <= 25; y++) setPx(g, 16, y, G_D);
      fillEllipse(g, 12, 18, 3.8, 2.5, (_, __, dx) => (dx < 0 ? G_H : G_L));
      fillEllipse(g, 20, 18, 3.8, 2.5, (_, __, dx) => (dx < 0 ? G_M : G_D));
      setPx(g, 10, 17, '#b8f4ff');
    } else if (type === 'vine') {
      const pts = [
        [16, 25, G_D], [16, 24, G_M], [15, 23, G_M], [14, 22, G_L],
        [15, 20, G_L], [17, 20, G_M], [18, 19, G_H], [19, 18, G_L],
        [20, 19, G_D], [19, 20, G_D], [12, 21, G_H], [13, 20, G_L],
      ];
      for (const [x, y, c] of pts) setPx(g, x, y, c);
      setPx(g, 18, 18, '#b8f4ff');
    } else {
      for (let y = 14; y <= 25; y++) {
        setPx(g, 16, y, y < 19 ? G_M : G_D);
      }
      setPx(g, 13, 16, G_H); setPx(g, 14, 16, G_L); setPx(g, 15, 16, G_M);
      setPx(g, 17, 15, G_M); setPx(g, 18, 15, G_L); setPx(g, 19, 15, G_H);
      setPx(g, 15, 13, G_H); setPx(g, 16, 13, G_L);
      setPx(g, 19, 14, '#b8f4ff');
    }

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 7);
  }

  function buildYoungShoot(accentHex) {
    const g = makeGrid();
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
    for (let y = 14; y <= 27; y++) {
      setPx(g, 15, y, G_M);
      setPx(g, 16, y, G_D);
    }
    fillEllipse(g, 11, 17, 4.2, 2.8, (_, __, dx) => (dx < 0 ? G_H : G_M));
    fillEllipse(g, 21, 17, 4.2, 2.8, (_, __, dx) => (dx < 0 ? G_M : G_D));
    fillEllipse(g, 16, 12, 4.0, 3.2, (_, __, ___, dy) => (dy < 0 ? G_L : G_M));
    setPx(g, 15, 12, accentHex || '#ffe052');
    setPx(g, 16, 12, accentHex || '#ffe052');
    setPx(g, 15, 13, accentHex || '#ffe052');

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 8);
  }

  function buildFarmerAvatar() {
    const g = makeGrid(16, 16);
    for (let x = 4; x <= 11; x++) setPx(g, x, 2, '#f2b824');
    for (let x = 2; x <= 13; x++) setPx(g, x, 4, '#ffe052');
    for (let x = 4; x <= 11; x++) setPx(g, x, 3, '#ff7d26');
    for (let y = 5; y <= 9; y++) {
      for (let x = 5; x <= 10; x++) setPx(g, x, y, '#ffd2a6');
    }
    setPx(g, 6, 7, '#2d241c'); setPx(g, 9, 7, '#2d241c');
    setPx(g, 5, 8, '#ff9482'); setPx(g, 10, 8, '#ff9482');
    for (let y = 10; y <= 14; y++) {
      for (let x = 4; x <= 11; x++) {
        setPx(g, x, y, y > 11 ? '#47b849' : '#ff8a2b');
      }
    }
    setPx(g, 6, 12, '#ffe052'); setPx(g, 9, 12, '#ffe052');
    applyColoredOutline(g, () => '#522e12');
    return renderGridToCanvas(g);
  }

  function buildToolIcon(kind) {
    const g = makeGrid(16, 16);
    if (kind === 'water') {
      for (let y = 6; y <= 12; y++) {
        for (let x = 5; x <= 11; x++) setPx(g, x, y, x < 8 ? '#5cc8ff' : '#268bd2');
      }
      setPx(g, 4, 9, '#5cc8ff'); setPx(g, 3, 8, '#5cc8ff'); setPx(g, 2, 7, '#b8f0ff');
      for (let x = 7; x <= 11; x++) setPx(g, x, 4, '#268bd2');
      setPx(g, 12, 5, '#268bd2'); setPx(g, 12, 6, '#268bd2');
      applyColoredOutline(g, () => '#144973');
    } else {
      for (let y = 7; y <= 12; y++) {
        for (let x = 3; x <= 12; x++) {
          setPx(g, x, y, (x + y) % 2 === 0 ? '#f0c28b' : '#b87a42');
        }
      }
      for (let x = 5; x <= 10; x++) setPx(g, x, 4, '#b87a42');
      setPx(g, 4, 5, '#b87a42'); setPx(g, 11, 5, '#b87a42');
      setPx(g, 4, 6, '#8f5526'); setPx(g, 11, 6, '#8f5526');
      applyColoredOutline(g, () => '#522e12');
    }
    return renderGridToCanvas(g);
  }

  class SpriteCache {
    constructor() {
      this.youngShoots = {};
      this.sprouts = {
        leafy: buildSprout('leafy'),
        vine: buildSprout('vine'),
        stalk: buildSprout('stalk'),
      };
      this.seedMound = buildSeedMound();
      this.farmerAvatar = buildFarmerAvatar();
      this.waterTool = buildToolIcon('water');
      this.harvestTool = buildToolIcon('harvest');

      const crops = (root.KebunGizi && root.KebunGizi.GARDEN_CROPS) || [];
      for (const crop of crops) {
        this.youngShoots[crop.id] = buildYoungShoot(crop.accent);
      }
    }

    getGrowthSprite(veg, stage) {
      if (stage === 0) return this.seedMound;
      if (stage === 1) return this.sprouts[veg.sproutType] || this.sprouts.stalk;
      return this.youngShoots[veg.id] || this.sprouts.stalk;
    }

    // Backwards-compatible alias
    getCropSprite(veg, stage) {
      return this.getGrowthSprite(veg, stage);
    }
  }

  root.KebunGizi = Object.assign(root.KebunGizi || {}, { SpriteCache });
})(typeof globalThis !== 'undefined' ? globalThis : window);
