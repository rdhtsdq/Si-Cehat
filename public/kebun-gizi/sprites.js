// Procedural HD Pixel Art Sprite Engine for Growth Stages (0-2) & HUD Icons
// 64x64 high-detail crop growth sprites and 32x32 HUD/tool icons with colored outlines & multi-tone shading.
// Mature stage-3 crops use the unified Dapur Nusantara illustrations via ArtEngine.

(function (root) {
  'use strict';

  const SPRITE_SIZE = 64;
  const HUD_ICON_SIZE = 32;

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

  function fillRectGrid(grid, x0, y0, w, h, colorFn) {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        const c = typeof colorFn === 'function' ? colorFn(x, y) : colorFn;
        if (c) setPx(grid, x, y, c);
      }
    }
  }

  function fillEllipse(grid, cx, cy, rx, ry, colorFn) {
    const h = grid.length;
    const w = grid[0].length;
    const minY = Math.max(0, Math.floor(cy - ry - 1));
    const maxY = Math.min(h - 1, Math.ceil(cy + ry + 1));
    const minX = Math.max(0, Math.floor(cx - rx - 1));
    const maxX = Math.min(w - 1, Math.ceil(cx + rx + 1));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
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

  function fillRotatedEllipse(grid, cx, cy, rx, ry, angle, colorFn) {
    const h = grid.length;
    const w = grid[0].length;
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const rMax = Math.max(rx, ry) + 1;
    const minY = Math.max(0, Math.floor(cy - rMax));
    const maxY = Math.min(h - 1, Math.ceil(cy + rMax));
    const minX = Math.max(0, Math.floor(cx - rMax));
    const maxX = Math.min(w - 1, Math.ceil(cx + rMax));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const ox = x - cx;
        const oy = y - cy;
        const lx = ox * cos - oy * sin;
        const ly = ox * sin + oy * cos;
        const dx = lx / rx;
        const dy = ly / ry;
        const d = dx * dx + dy * dy;
        if (d <= 1.0) {
          const c = colorFn(x, y, dx, dy, d);
          if (c) grid[y][x] = c;
        }
      }
    }
  }

  function drawLine(grid, x0, y0, x1, y1, color, thickness = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    const half = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = Math.round(x0 + (x1 - x0) * t);
      const cy = Math.round(y0 + (y1 - y0) * t);
      for (let dy = -half; dy <= thickness - 1 - half; dy++) {
        for (let dx = -half; dx <= thickness - 1 - half; dx++) {
          setPx(grid, cx + dx, cy + dy, typeof color === 'function' ? color(cx + dx, cy + dy, t) : color);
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

  function addGroundShadow(canvas, rx = 16, cy = 58) {
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = 'rgba(43, 27, 18, 0.26)';
    for (let y = cy - 4; y <= cy + 4; y++) {
      const t = Math.abs(y - cy) / 4.4;
      const half = Math.max(4, Math.round(rx * (1 - t * t * 0.65)));
      ctx.fillRect(Math.floor(canvas.width / 2) - half, y, half * 2, 1);
    }
    ctx.restore();
    return canvas;
  }

  function renderGridToCanvas(grid, withGroundShadow = false, shadowRx = 16) {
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
      addGroundShadow(canvas, shadowRx, h - 4);
    }
    return canvas;
  }

  function smartOutline(hex) {
    const h = String(hex).toLowerCase();
    if (
      [
        '#b8f09c',
        '#a3eb8d',
        '#8ce878',
        '#6be062',
        '#47b849',
        '#349e44',
        '#2b8a3e',
        '#226b32',
        '#74c663',
      ].includes(h)
    ) {
      return '#154220';
    }
    if (
      [
        '#f5d2a4',
        '#f0c28b',
        '#d9a066',
        '#b87a42',
        '#8f5526',
        '#6b3b16',
        '#593011',
      ].includes(h)
    ) {
      return '#45230b';
    }
    if (['#fff8cc', '#ffe875', '#ffe052', '#f2b824', '#d99212'].includes(h)) {
      return '#6b3e06';
    }
    if (['#ffffff', '#e8f9ff', '#b8f4ff', '#7ad6ff', '#5cc8ff', '#268bd2'].includes(h)) {
      return '#144973';
    }
    return '#2d241c';
  }

  // ==========================================
  // STAGE 0: SEED MOUND (64x64)
  // ==========================================
  function buildSeedMound() {
    const g = makeGrid();
    const D_H = '#f0c28b', D_L = '#d9a066', D_M = '#9e6230', D_D = '#6b3b16', D_S = '#593011';

    // Layered soil mound with soft dome bevel
    fillEllipse(g, 32, 50, 17, 7.5, (x, y, dx, dy, d) => {
      if (dy < -0.45 && dx < 0.25) return D_H;
      if (dy < -0.15) return D_L;
      if (dy > 0.45 || d > 0.82) return D_S;
      if (dy > 0.2 || dx > 0.35) return D_D;
      return (x + y) % 5 === 0 ? D_L : D_M;
    });

    // Small soil clods & warm pebbles around mound
    fillEllipse(g, 21, 51, 3.2, 2.2, (_, __, dx, dy) => (dy < 0 ? D_L : dx > 0 ? D_S : D_D));
    fillEllipse(g, 43, 52, 3.0, 2.0, (_, __, dx, dy) => (dy < 0 ? D_L : dx > 0 ? D_S : D_D));
    fillEllipse(g, 28, 46, 2.5, 1.8, (_, __, ___, dy) => (dy < 0 ? D_H : D_M));
    fillEllipse(g, 38, 47, 2.4, 1.6, (_, __, ___, dy) => (dy < 0 ? D_L : D_D));

    // Three tucked golden-cream seeds peeking from soil crest
    const seeds = [
      [26, 45, -0.3],
      [32, 43, 0.0],
      [38, 46, 0.35],
    ];
    for (const [sx, sy, ang] of seeds) {
      fillRotatedEllipse(g, sx, sy, 2.4, 1.7, ang, (_, __, dx, dy) => {
        if (dy < -0.2 && dx < 0.1) return '#fff8cc';
        if (dy > 0.3) return '#d99212';
        return '#ffe052';
      });
    }

    // Crisp pebbles & texture highlights
    setPx(g, 24, 53, '#f5d2a4');
    setPx(g, 34, 52, '#f0c28b');
    setPx(g, 40, 50, '#593011');
    setPx(g, 19, 49, '#f0c28b');

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 19);
  }

  // ==========================================
  // STAGE 1: SPROUTS (64x64) — leafy | vine | stalk
  // ==========================================
  function buildSprout(type) {
    const g = makeGrid();
    const G_S = '#b8f09c', G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e', G_X = '#226b32';
    const D_L = '#d9a066', D_M = '#8f5526', D_D = '#6b3b16';

    // Base soil mound
    fillEllipse(g, 32, 52, 11.5, 4.8, (x, y, dx, dy) => {
      if (dy < -0.25 && dx < 0.2) return D_L;
      if (dy > 0.35) return D_D;
      return (x + y) % 4 === 0 ? D_L : D_M;
    });

    if (type === 'leafy') {
      // Sturdy central stem with sunlit left highlight
      for (let y = 36; y <= 51; y++) {
        setPx(g, 31, y, y < 42 ? G_L : G_M);
        setPx(g, 32, y, y < 44 ? G_M : G_D);
        setPx(g, 33, y, G_X);
      }

      // Left lush cotyledon leaf (angled up-left)
      fillRotatedEllipse(g, 23, 35, 8.6, 5.2, -0.28, (_, __, dx, dy) => {
        if (Math.abs(dy) < 0.14 && dx > -0.6 && dx < 0.7) return G_S;
        if (dy < -0.25) return dx < 0.2 ? G_S : G_H;
        if (dy > 0.35) return G_D;
        return dx < 0 ? G_H : G_L;
      });

      // Right cotyledon leaf (angled up-right)
      fillRotatedEllipse(g, 41, 35, 8.6, 5.2, 0.28, (_, __, dx, dy) => {
        if (Math.abs(dy) < 0.14 && dx > -0.7 && dx < 0.6) return G_H;
        if (dy < -0.25) return dx < 0 ? G_H : G_L;
        if (dy > 0.35) return G_X;
        return dx < 0 ? G_M : G_D;
      });

      // Tiny budding center sprout tip
      fillEllipse(g, 32, 31, 3.0, 4.0, (_, __, dx, dy) => (dy < 0 ? G_S : dx < 0 ? G_H : G_M));

      // Sparkling morning dewdrop on left leaf
      fillEllipse(g, 19, 33, 1.8, 1.8, (_, __, dx, dy) => (dx < 0 && dy < 0 ? '#ffffff' : '#b8f4ff'));
    } else if (type === 'vine') {
      // Graceful curling vine stem
      const curve = [
        [32, 51], [32, 48], [30, 45], [28, 42], [29, 39], [33, 37],
        [37, 35], [40, 34], [42, 36], [41, 39], [38, 40],
      ];
      for (let i = 0; i < curve.length - 1; i++) {
        const [x0, y0] = curve[i];
        const [x1, y1] = curve[i + 1];
        drawLine(g, x0, y0, x1, y1, (_, __, t) => (i + t < 4 ? G_D : i + t < 7 ? G_M : G_L), 2);
      }

      // Heart-shaped left vine leaf
      fillRotatedEllipse(g, 24, 41, 6.2, 4.0, -0.45, (_, __, dx, dy) => {
        if (Math.abs(dy) < 0.15) return G_S;
        if (dy < -0.2) return G_H;
        if (dy > 0.35) return G_D;
        return dx < 0 ? G_H : G_L;
      });

      // Top curled tendril leaf
      fillRotatedEllipse(g, 36, 32, 5.2, 3.4, 0.35, (_, __, dx, dy) => {
        if (dy < -0.2) return G_S;
        if (dy > 0.35) return G_D;
        return dx < 0 ? G_H : G_M;
      });

      // Dewdrop on upper vine curve
      fillEllipse(g, 37, 31, 1.6, 1.6, (_, __, dx, dy) => (dx < 0 && dy < 0 ? '#ffffff' : '#b8f4ff'));
    } else {
      // Stalk sprout: tall layered blades
      for (let y = 26; y <= 51; y++) {
        setPx(g, 31, y, y < 36 ? G_H : y < 44 ? G_M : G_D);
        setPx(g, 32, y, y < 38 ? G_L : G_D);
        setPx(g, 33, y, G_X);
      }

      // Left arching blade
      drawLine(g, 31, 37, 22, 31, (_, __, t) => (t > 0.5 ? G_S : G_H), 2);
      drawLine(g, 31, 39, 23, 33, G_M, 1);

      // Right arching blade
      drawLine(g, 33, 35, 42, 29, (_, __, t) => (t > 0.5 ? G_H : G_L), 2);
      drawLine(g, 33, 37, 41, 31, G_D, 1);

      // Center fresh spear leaf tip
      fillEllipse(g, 32, 25, 2.8, 5.0, (_, __, dx, dy) => (dy < -0.2 ? G_S : dx < 0 ? G_H : G_M));

      // Dewdrop near right blade tip
      fillEllipse(g, 41, 28, 1.6, 1.6, (_, __, dx, dy) => (dx < 0 && dy < 0 ? '#ffffff' : '#b8f4ff'));
    }

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 15);
  }

  // ==========================================
  // STAGE 2: YOUNG SHOOT (64x64) with crop accent bud
  // ==========================================
  function buildYoungShoot(accentHex) {
    const g = makeGrid();
    const G_S = '#b8f09c', G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e', G_X = '#226b32';
    const D_L = '#d9a066', D_M = '#8f5526', D_D = '#6b3b16';
    const bud = accentHex || '#ffe052';

    // Base soil mound
    fillEllipse(g, 32, 54, 12.5, 4.5, (x, y, dx, dy) => {
      if (dy < -0.25 && dx < 0.2) return D_L;
      if (dy > 0.35) return D_D;
      return (x + y) % 4 === 0 ? D_L : D_M;
    });

    // Thick woody-green main stalk
    for (let y = 26; y <= 53; y++) {
      setPx(g, 30, y, y < 38 ? G_L : G_M);
      setPx(g, 31, y, y < 40 ? G_M : G_D);
      setPx(g, 32, y, G_D);
      setPx(g, 33, y, G_X);
    }

    // Lower pair of fuller leaves
    fillRotatedEllipse(g, 22, 41, 9.2, 5.2, -0.35, (_, __, dx, dy) => {
      if (Math.abs(dy) < 0.14 && dx > -0.65 && dx < 0.65) return G_S;
      if (dy < -0.25) return G_H;
      if (dy > 0.35) return G_D;
      return dx < 0 ? G_L : G_M;
    });
    fillRotatedEllipse(g, 42, 41, 9.2, 5.2, 0.35, (_, __, dx, dy) => {
      if (Math.abs(dy) < 0.14 && dx > -0.65 && dx < 0.65) return G_H;
      if (dy < -0.25) return G_L;
      if (dy > 0.35) return G_X;
      return dx < 0 ? G_M : G_D;
    });

    // Upper pair of young leaves framing the bud
    fillRotatedEllipse(g, 23, 30, 8.2, 4.8, -0.5, (_, __, dx, dy) => {
      if (Math.abs(dy) < 0.15) return G_S;
      if (dy < -0.2) return G_S;
      if (dy > 0.35) return G_D;
      return dx < 0 ? G_H : G_L;
    });
    fillRotatedEllipse(g, 41, 30, 8.2, 4.8, 0.5, (_, __, dx, dy) => {
      if (Math.abs(dy) < 0.15) return G_H;
      if (dy < -0.2) return G_H;
      if (dy > 0.35) return G_X;
      return dx < 0 ? G_L : G_M;
    });

    // Leafy calyx crown holding the emerging crop-colored bud
    fillEllipse(g, 32, 24, 8.4, 6.4, (_, __, dx, dy) => {
      if (dy < -0.2) return dx < 0 ? G_H : G_L;
      if (dy > 0.35) return G_D;
      return G_M;
    });

    // Crop-colored blossom/fruit bud with crisp highlight
    fillEllipse(g, 32, 23, 4.6, 4.2, (_, __, dx, dy) => {
      if (dx < -0.25 && dy < -0.25) return '#ffffff';
      if (dx < 0.2 && dy < 0.15) return '#fff8cc';
      return bud;
    });
    // Re-accent center so crop color reads unmistakably
    fillEllipse(g, 32, 24, 3.8, 3.2, (_, __, dx, dy) => (dx < -0.3 && dy < -0.3 ? '#fff8cc' : bud));

    // Tiny dew sparkle on upper left leaf
    setPx(g, 18, 27, '#ffffff');
    setPx(g, 19, 27, '#b8f4ff');
    setPx(g, 18, 28, '#b8f4ff');

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 17);
  }

  // ==========================================
  // HUD AVATAR: FARMER (32x32)
  // ==========================================
  function buildFarmerAvatar() {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);

    // Woven straw hat crown (y: 3..8)
    fillEllipse(g, 16, 6, 8.5, 3.8, (x, y, dx, dy) => {
      if (dy < -0.25 && dx < 0.2) return '#fff099';
      if ((x + y) % 3 === 0) return '#d99212';
      return dx > 0.35 ? '#d99212' : '#f2b824';
    });
    // Orange ribbon band
    fillRectGrid(g, 8, 7, 16, 2, (x) => (x < 13 ? '#ff9838' : x > 19 ? '#c44d12' : '#ff7d26'));
    // Wide straw brim (y: 8..10)
    fillRectGrid(g, 4, 8, 24, 3, (x, y) => {
      if (y === 8 && x >= 7 && x <= 24) return '#fff099';
      if (y === 10 || x > 23) return '#d99212';
      return (x + y) % 4 === 0 ? '#f2b824' : '#ffe052';
    });

    // Hair tufts peeking beneath brim
    fillRectGrid(g, 8, 11, 2, 3, '#522e12');
    fillRectGrid(g, 22, 11, 2, 3, '#522e12');

    // Warm friendly face (y: 11..20)
    fillRectGrid(g, 10, 11, 12, 9, (x, y) => {
      if (y === 11) return '#f0b684'; // brim shadow
      if (x < 13 && y < 16) return '#ffe0be';
      if (x > 19 || y === 19) return '#f0b684';
      return '#ffd2a6';
    });
    // Ears
    fillRectGrid(g, 9, 14, 1, 3, '#f0b684');
    fillRectGrid(g, 22, 14, 1, 3, '#e39f6b');

    // Bright eyes with white sparkle
    fillRectGrid(g, 12, 13, 2, 3, '#2d241c');
    fillRectGrid(g, 18, 13, 2, 3, '#2d241c');
    setPx(g, 12, 13, '#ffffff');
    setPx(g, 18, 13, '#ffffff');

    // Rosy cheeks & happy smile
    fillRectGrid(g, 10, 16, 2, 2, '#ff9482');
    fillRectGrid(g, 20, 16, 2, 2, '#ff9482');
    setPx(g, 14, 17, '#a84a32');
    setPx(g, 15, 18, '#a84a32');
    setPx(g, 16, 18, '#a84a32');
    setPx(g, 17, 17, '#a84a32');

    // Orange shirt & green farmer overalls (y: 20..29)
    fillRectGrid(g, 8, 20, 16, 10, (x, y) => {
      if (y < 23) return x < 14 ? '#ff9838' : x > 19 ? '#d96216' : '#ff8a2b';
      return x < 14 ? '#6be062' : x > 19 ? '#2b8a3e' : '#47b849';
    });
    // Overall straps & shiny golden buttons
    fillRectGrid(g, 11, 20, 2, 4, '#47b849');
    fillRectGrid(g, 19, 20, 2, 4, '#2b8a3e');
    fillRectGrid(g, 11, 23, 2, 2, (x, y) => (x === 11 && y === 23 ? '#fff099' : '#ffe052'));
    fillRectGrid(g, 19, 23, 2, 2, (x, y) => (x === 19 && y === 23 ? '#fff099' : '#f2b824'));
    // Center bib pocket
    fillRectGrid(g, 14, 25, 4, 3, (_, y) => (y === 25 ? '#8ce878' : '#2b8a3e'));

    applyColoredOutline(g, () => '#522e12');
    return renderGridToCanvas(g);
  }

  // ==========================================
  // HUD TOOL ICONS: WATERING CAN & BASKET (32x32)
  // ==========================================
  function buildToolIcon(kind) {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);

    if (kind === 'water') {
      const B_S = '#ffffff', B_H = '#b8f0ff', B_L = '#5cc8ff', B_M = '#268bd2', B_D = '#17669e';

      // Curved top & back handle
      fillRectGrid(g, 14, 7, 10, 2, (x) => (x < 19 ? B_L : B_M));
      fillRectGrid(g, 24, 9, 2, 10, (_, y) => (y < 14 ? B_M : B_D));
      fillRectGrid(g, 22, 18, 3, 2, B_D);
      fillRectGrid(g, 13, 9, 2, 3, B_L);

      // Angled pouring spout on the left
      for (let i = 0; i < 8; i++) {
        const sx = 11 - i;
        const sy = 20 - i;
        setPx(g, sx, sy, B_L);
        setPx(g, sx + 1, sy, B_M);
        setPx(g, sx, sy + 1, B_M);
        setPx(g, sx + 1, sy + 1, B_D);
      }
      // Flared sprinkler rose head
      fillRotatedEllipse(g, 4, 12, 2.2, 3.6, 0.78, (_, __, dx, dy) => (dy < 0 ? B_H : dx < 0 ? B_L : B_M));
      // Sparkle water droplets from spout
      setPx(g, 2, 16, B_S);
      setPx(g, 2, 17, B_H);
      setPx(g, 5, 17, B_H);

      // Rounded watering can body (x: 11..23, y: 12..25)
      fillRectGrid(g, 11, 12, 13, 14, (x, y) => {
        if (y === 12) return x < 17 ? B_H : B_L;
        if (x === 12 && y >= 14 && y <= 21) return B_S;
        if (x < 15) return B_L;
        if (x > 20 || y >= 24) return B_D;
        return B_M;
      });
      // Top opening rim
      fillRectGrid(g, 13, 11, 9, 2, (x) => (x < 17 ? B_S : B_H));

      applyColoredOutline(g, () => '#144973');
    } else {
      const W_H = '#fff0c8', W_L = '#f0c28b', W_M = '#d9a066', W_D = '#b87a42', W_S = '#8f5526';

      // Arched braided handle
      for (let x = 9; x <= 22; x++) {
        const t = (x - 15.5) / 6.5;
        const y = Math.round(7 + t * t * 7);
        setPx(g, x, y, x < 16 ? W_L : W_M);
        setPx(g, x, y + 1, x < 16 ? W_M : W_D);
      }
      // Handle side anchors
      fillRectGrid(g, 8, 12, 2, 4, W_D);
      fillRectGrid(g, 22, 12, 2, 4, W_S);

      // Thick rolled basket rim (y: 14..16)
      fillRectGrid(g, 5, 14, 22, 3, (x, y) => {
        if (y === 14) return x < 16 ? W_H : W_L;
        if (y === 16) return W_S;
        return x % 3 === 0 ? W_D : W_M;
      });

      // Tapered woven basket body (y: 17..26)
      for (let y = 17; y <= 26; y++) {
        const inset = Math.floor((y - 16) / 3);
        const x0 = 6 + inset;
        const x1 = 25 - inset;
        for (let x = x0; x <= x1; x++) {
          const weave = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0;
          let col = weave ? W_L : W_D;
          if (x <= x0 + 2 && weave) col = W_H;
          if (x >= x1 - 2 || y >= 25) col = weave ? W_D : W_S;
          g[y][x] = col;
        }
      }

      // Fresh little green leaf peeking out of basket rim
      fillRotatedEllipse(g, 12, 13, 3.0, 1.8, -0.3, (_, __, ___, dy) => (dy < 0 ? '#8ce878' : '#47b849'));
      fillRotatedEllipse(g, 19, 13, 2.8, 1.8, 0.25, (_, __, ___, dy) => (dy < 0 ? '#6be062' : '#2b8a3e'));

      applyColoredOutline(g, () => '#522e12');
    }

    return renderGridToCanvas(g);
  }

  // ==========================================
  // CUSTOM PIXEL HUD & NAV ICONS (32x32 / 24x24)
  // ==========================================

  // Buku Gizi: Emerald herbarium book with golden leaf emblem & orange ribbon
  function buildBookIcon() {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);
    fillRectGrid(g, 6, 4, 20, 24, (x, y) => {
      if (x <= 9) return y < 14 ? '#1e6e3c' : '#154f2b';
      if (y === 4) return '#6be062';
      if (y >= 26) return '#154f2b';
      return x < 16 ? '#39a853' : '#2b8a3e';
    });
    fillRectGrid(g, 24, 6, 3, 20, (x, y) => (y % 3 === 0 ? '#e0c69b' : '#fff7e8'));
    fillRectGrid(g, 9, 5, 1, 22, '#6be062');
    fillRotatedEllipse(g, 17, 15, 4.8, 6.2, 0.3, (_, __, dx, dy) => {
      if (Math.abs(dx) < 0.16 && dy > -0.6 && dy < 0.7) return '#ffffff';
      return dy < 0 ? '#fff099' : '#f2b824';
    });
    fillRectGrid(g, 14, 26, 4, 4, (x) => (x < 16 ? '#ff9838' : '#c44d12'));
    setPx(g, 15, 29, null);
    setPx(g, 16, 29, null);

    applyColoredOutline(g, () => '#154220');
    return renderGridToCanvas(g);
  }

  // Kuis Gizi: Glowing golden idea lightbulb with sparkles (distinctive & child-friendly)
  function buildQuizIcon() {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);
    fillEllipse(g, 16, 13, 8.2, 8.4, (_, __, dx, dy, d) => {
      if (dx < -0.25 && dy < -0.25) return '#ffffff';
      if (d < 0.35) return '#fff8cc';
      if (dx > 0.35 || dy > 0.4) return '#f2b824';
      return '#ffe052';
    });
    fillRectGrid(g, 14, 13, 1, 5, '#d99212');
    fillRectGrid(g, 17, 13, 1, 5, '#d99212');
    fillRectGrid(g, 14, 12, 4, 1, '#ff8a2b');
    fillRectGrid(g, 12, 20, 8, 3, (x) => (x < 16 ? '#ffe052' : '#d99212'));
    fillRectGrid(g, 12, 23, 8, 4, (x, y) => {
      if (y === 24 || y === 26) return '#7c8d99';
      return x < 16 ? '#dce6ed' : '#a4b5c2';
    });
    fillRectGrid(g, 14, 27, 4, 2, '#5a6975');

    fillRectGrid(g, 15, 2, 2, 2, '#fff099');
    fillRectGrid(g, 5, 7, 2, 2, '#ffe052');
    fillRectGrid(g, 25, 7, 2, 2, '#ffe052');
    fillRectGrid(g, 4, 14, 2, 1, '#fff099');
    fillRectGrid(g, 26, 14, 2, 1, '#fff099');

    applyColoredOutline(g, (hex) => {
      const h = String(hex).toLowerCase();
      if (['#dce6ed', '#a4b5c2', '#7c8d99', '#5a6975'].includes(h)) return '#34414a';
      return '#6b3e06';
    });
    return renderGridToCanvas(g);
  }

  // Sound Speaker On / Off (32x32)
  function buildSoundIcon(muted) {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);
    const bodyLight = muted ? '#d6c8b2' : '#5cc8ff';
    const bodyMid = muted ? '#b09e86' : '#268bd2';
    const bodyDark = muted ? '#82715c' : '#17669e';

    fillRectGrid(g, 5, 12, 6, 8, (_, y) => (y < 14 ? bodyLight : y > 18 ? bodyDark : bodyMid));
    for (let i = 0; i < 7; i++) {
      const x = 11 + i;
      const top = 12 - i;
      const bot = 19 + i;
      for (let y = top; y <= bot; y++) {
        g[y][x] = y <= top + 2 ? bodyLight : y >= bot - 2 ? bodyDark : bodyMid;
      }
    }

    if (muted) {
      for (let i = 0; i < 8; i++) {
        fillRectGrid(g, 21 + i, 12 + i, 2, 2, i < 4 ? '#ff5c5c' : '#c42b2b');
        fillRectGrid(g, 28 - i, 12 + i, 2, 2, i < 4 ? '#ff5c5c' : '#c42b2b');
      }
    } else {
      for (let y = 12; y <= 19; y++) {
        const dx = Math.abs(y - 15.5) < 2 ? 1 : 0;
        setPx(g, 21 + dx, y, '#47b849');
        setPx(g, 22 + dx, y, '#8ce878');
      }
      for (let y = 9; y <= 22; y++) {
        const dx = Math.abs(y - 15.5) < 3.5 ? 2 : Math.abs(y - 15.5) < 5.5 ? 1 : 0;
        setPx(g, 25 + dx, y, '#47b849');
        setPx(g, 26 + dx, y, '#8ce878');
      }
    }

    applyColoredOutline(g, () => (muted ? '#4f4032' : '#144973'));
    return renderGridToCanvas(g);
  }

  // Bottom Nav: Kebun (Lush sprout in soil mound)
  function buildNavGardenIcon() {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);
    fillEllipse(g, 16, 25, 10.5, 4.2, (_, __, dx, dy) => {
      if (dy < -0.25 && dx < 0.2) return '#d9a066';
      if (dy > 0.3) return '#6b3b16';
      return '#9e6230';
    });
    fillRectGrid(g, 15, 13, 3, 12, (x) => (x === 15 ? '#6be062' : x === 16 ? '#47b849' : '#2b8a3e'));
    fillRotatedEllipse(g, 10, 13, 5.8, 3.6, -0.35, (_, __, dx, dy) => (dy < 0 ? '#8ce878' : dx < 0 ? '#6be062' : '#47b849'));
    fillRotatedEllipse(g, 22, 13, 5.8, 3.6, 0.35, (_, __, dx, dy) => (dy < 0 ? '#6be062' : dx < 0 ? '#47b849' : '#2b8a3e'));
    fillEllipse(g, 16, 8, 2.8, 4.0, (_, __, dx, dy) => (dy < 0 ? '#b8f09c' : dx < 0 ? '#8ce878' : '#47b849'));
    setPx(g, 8, 11, '#ffffff');

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g);
  }

  // Bottom Nav: Pasar (Striped Nusantara market stall awning & wooden counter)
  function buildNavMarketIcon() {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);
    fillRectGrid(g, 7, 13, 18, 13, '#ffe7bd');
    fillRectGrid(g, 7, 13, 3, 13, (x) => (x === 7 ? '#b87a42' : '#8f5526'));
    fillRectGrid(g, 22, 13, 3, 13, (x) => (x === 24 ? '#6b3b16' : '#8f5526'));
    fillEllipse(g, 13, 18, 2.4, 2.0, () => '#47b849');
    fillEllipse(g, 19, 18, 2.4, 2.0, () => '#ff8a2b');
    fillRectGrid(g, 6, 19, 20, 8, (x, y) => {
      if (y === 19) return '#f0c28b';
      if (y === 20) return '#d9a066';
      if (y >= 25) return '#6b3b16';
      return x % 4 === 0 ? '#8f5526' : '#b87a42';
    });
    for (let y = 5; y <= 13; y++) {
      const expand = y < 11 ? Math.floor((y - 5) * 0.4) : 2;
      const x0 = 6 - expand;
      const x1 = 25 + expand;
      for (let x = x0; x <= x1; x++) {
        const stripe = Math.floor((x - x0) / 4) % 2 === 0;
        let col = stripe ? '#e6492d' : '#fff4d6';
        if (y === 5) col = stripe ? '#ff7052' : '#ffffff';
        if (y >= 12) col = stripe ? '#b2311b' : '#e6cf9c';
        g[y][x] = col;
      }
    }

    applyColoredOutline(g, () => '#522e12');
    return renderGridToCanvas(g);
  }

  // Bottom Nav: Dapur (Steaming terracotta Nusantara cooking pot)
  function buildNavKitchenIcon() {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);
    fillRectGrid(g, 11, 5, 2, 4, '#ffffff');
    setPx(g, 12, 4, '#e8f9ff');
    fillRectGrid(g, 16, 4, 2, 5, '#ffffff');
    fillRectGrid(g, 21, 6, 2, 3, '#e8f9ff');

    fillRectGrid(g, 4, 15, 3, 4, (_, y) => (y === 15 ? '#a4b5c2' : '#5a6975'));
    fillRectGrid(g, 25, 15, 3, 4, (_, y) => (y === 15 ? '#a4b5c2' : '#5a6975'));

    fillEllipse(g, 16, 20, 10.2, 7.2, (_, __, dx, dy) => {
      if (dy < -0.35 && dx < 0.2) return '#ff9838';
      if (dx < -0.35 && dy < 0.2) return '#f07829';
      if (dx > 0.35 || dy > 0.45) return '#8f3016';
      return '#c44d12';
    });
    fillRectGrid(g, 10, 17, 2, 4, '#ffd080');

    fillRectGrid(g, 14, 9, 4, 2, (x) => (x < 16 ? '#fff099' : '#f2b824'));
    fillRectGrid(g, 7, 11, 18, 3, (x, y) => {
      if (y === 11) return x < 16 ? '#ffe0a3' : '#f0b684';
      if (y === 13) return '#8f3016';
      return x < 16 ? '#ff9838' : '#c44d12';
    });

    applyColoredOutline(g, () => '#451a0a');
    return renderGridToCanvas(g);
  }

  // Mini HUD Star & Coin icons (24x24)
  function buildHudStarIcon() {
    const g = makeGrid(24, 24);
    const cx = 12, cy = 12;
    for (let y = 2; y <= 21; y++) {
      for (let x = 2; x <= 21; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) + Math.PI / 2;
        const sector = (((angle * 5) / (Math.PI * 2)) % 1 + 1) % 1;
        const tri = sector < 0.5 ? sector * 2 : (1 - sector) * 2;
        const edgeR = 4.5 + 4.8 * (1 - tri);
        if (dist <= edgeR) {
          g[y][x] = dx + dy < -2 ? '#fff8cc' : dx > 2 || dy > 3 ? '#d99212' : '#ffe052';
        }
      }
    }
    applyColoredOutline(g, () => '#6b3e06');
    return renderGridToCanvas(g);
  }

  function buildHudCoinIcon() {
    const g = makeGrid(24, 24);
    fillEllipse(g, 12, 12, 8.5, 8.5, (_, __, dx, dy, d) => {
      if (d > 0.72) return dx + dy < 0 ? '#fff099' : '#c98812';
      if (dx < -0.25 && dy < -0.25) return '#fff8cc';
      if (dx > 0.35 || dy > 0.35) return '#d99212';
      return '#ffe052';
    });
    fillRectGrid(g, 11, 8, 2, 8, (x) => (x === 11 ? '#fff8cc' : '#c98812'));
    applyColoredOutline(g, () => '#6b3e06');
    return renderGridToCanvas(g);
  }

  class SpriteCache {
    constructor() {
      this.spriteSize = SPRITE_SIZE;
      this.hudIconSize = HUD_ICON_SIZE;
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
      this.bookIcon = buildBookIcon();
      this.quizIcon = buildQuizIcon();
      this.soundOnIcon = buildSoundIcon(false);
      this.soundOffIcon = buildSoundIcon(true);
      this.navGardenIcon = buildNavGardenIcon();
      this.navMarketIcon = buildNavMarketIcon();
      this.navKitchenIcon = buildNavKitchenIcon();
      this.starIcon = buildHudStarIcon();
      this.coinIcon = buildHudCoinIcon();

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

  root.KebunGizi = Object.assign(root.KebunGizi || {}, {
    SpriteCache,
    SPRITE_SIZE,
    HUD_ICON_SIZE,
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
