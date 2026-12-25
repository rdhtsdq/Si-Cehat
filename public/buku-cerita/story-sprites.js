// Procedural HD Pixel Art Item & UI Sprites for Buku Cerita Si Cehat
// Zero external assets: 64x64 volumetric collectible sprites & 32x32 HUD icons
// with colored outlines, multi-tone shading (specular, highlight, mid, shadow), and cached canvases.

(function (root) {
  'use strict';

  const ITEM_SPRITE_SIZE = 64;
  const HUD_ICON_SIZE = 32;

  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  }

  function makeGrid(w = ITEM_SPRITE_SIZE, h = ITEM_SPRITE_SIZE) {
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

  function fillRectGrid(grid, x0, y0, w, h, colorFn) {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        const c = typeof colorFn === 'function' ? colorFn(x, y) : colorFn;
        if (c) setPx(grid, x, y, c);
      }
    }
  }

  function applyColoredOutline(grid, resolver) {
    const h = grid.length;
    const w = grid[0].length;
    const edges = [];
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
            edges.push([x, y, resolver(grid[ny][nx], nx, ny)]);
            break;
          }
        }
      }
    }
    for (const [x, y, col] of edges) {
      grid[y][x] = col;
    }
  }

  function renderGrid(grid, dropShadow = true) {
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
    if (dropShadow) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
      const cy = h - 4;
      for (let y = cy - 2; y <= cy + 2; y++) {
        const t = Math.abs(y - cy) / 2.4;
        const half = Math.max(8, Math.round(18 * (1 - t * t * 0.55)));
        ctx.fillRect(Math.floor(w / 2) - half, y, half * 2, 1);
      }
      ctx.restore();
    }
    return canvas;
  }

  function smartOutline(hex) {
    const h = hex.toLowerCase();
    if (['#ffffff', '#e8f9ff', '#b8f0ff', '#7ad6ff', '#5cc8ff', '#2fa4e7', '#268bd2', '#17669e'].includes(h)) {
      return '#0e3c5c';
    }
    if (['#b8f09c', '#8ce878', '#6be062', '#47b849', '#2b8a3e', '#205c30'].includes(h)) {
      return '#13421e';
    }
    if (['#fff8cc', '#fff099', '#ffe052', '#ffc947', '#f2b824', '#d99212', '#c98812'].includes(h)) {
      return '#6b3e06';
    }
    if (['#ff9999', '#ff5c5c', '#e62e2e', '#ad1a24', '#ff9838', '#f26d1d'].includes(h)) {
      return '#69121a';
    }
    if (['#f0d9ff', '#d7a6f7', '#c78ef0', '#a864d4', '#7e36ab', '#571e7d'].includes(h)) {
      return '#381054';
    }
    if (['#f0c28b', '#d9a066', '#b87a42', '#8f5526', '#6b3b16'].includes(h)) {
      return '#47250c';
    }
    if (['#80ded6', '#33aba2', '#087b77', '#06524f', '#eef5ea', '#c8d6c0'].includes(h)) {
      return '#093b39';
    }
    return '#2b1b12';
  }

  // ==========================================
  // 8 STORY COLLECTIBLE SPRITES (64x64)
  // ==========================================

  // 1. Botol Air Wangi (Crystal tritan bottle + segmented lemon wheel + mint leaves + ribbed honey cap)
  function buildBotolAir() {
    const g = makeGrid();
    const B_S = '#ffffff', B_H = '#e8f9ff', B_L = '#7ad6ff', B_M = '#2fa4e7', B_D = '#17669e';
    const C_H = '#fff099', C_M = '#ffc947', C_D = '#c98812';

    // Golden ribbed screw cap (y: 6..13)
    fillRectGrid(g, 24, 6, 16, 8, (x, y) => {
      if (y === 6 || x < 28) return C_H;
      if (y === 13 || x > 36) return C_D;
      return x % 3 === 0 ? C_D : C_M;
    });
    // Translucent bottle neck collar
    fillRectGrid(g, 26, 14, 12, 4, (x, y) => (y === 14 ? B_S : x < 31 ? B_H : B_L));

    // Rounded bottle shoulders & sculpted cylinder (y: 18..56)
    for (let y = 18; y <= 56; y++) {
      const shoulder = y < 25 ? (25 - y) * 1.05 : 0;
      const bottom = y > 52 ? (y - 52) * 1.15 : 0;
      const halfW = 13.0 - shoulder - bottom;
      const x0 = Math.round(32 - halfW);
      const x1 = Math.round(32 + halfW);
      for (let x = x0; x <= x1; x++) {
        const rel = (x - 32) / Math.max(1, halfW);
        let col = B_M;
        if (y <= 24) col = rel < 0 ? B_H : B_L; // crystal air gap at top
        else if (y === 25) col = B_S; // water surface meniscus
        else if (rel < -0.38) col = B_L;
        else if (rel > 0.45 || y > 52) col = B_D;
        g[y][x] = col;
      }
    }

    // Floating sunlit lemon wheel inside bottle with visible citrus wedges
    fillEllipse(g, 29, 39, 7.2, 7.2, (x, y, dx, dy, d) => {
      if (d > 0.72) return C_M; // golden rind
      if (d > 0.56) return '#fff8cc'; // white pith
      if (d < 0.08) return '#fff8cc'; // center core
      const angle = Math.atan2(dy, dx);
      const spoke = Math.abs(Math.sin(angle * 3));
      if (spoke < 0.14) return '#fff8cc';
      return dy < 0 ? '#fff099' : '#ffe052';
    });

    // Twin fresh mint leaves beside lemon
    fillRotatedEllipse(g, 38, 32, 4.6, 2.8, -0.55, (_, __, dx, dy) => {
      if (Math.abs(dy) < 0.16) return '#b8f09c';
      return dy < 0 ? '#8ce878' : dx > 0 ? '#2b8a3e' : '#47b849';
    });
    fillRotatedEllipse(g, 39, 38, 3.8, 2.2, 0.45, (_, __, ___, dy) => (dy < 0 ? '#6be062' : '#2b8a3e'));

    // Tiny rising air bubbles
    setPx(g, 34, 48, B_S); setPx(g, 35, 48, B_H);
    setPx(g, 25, 30, B_S); setPx(g, 38, 45, B_H);

    // Crisp double glass specular reflections on left edge
    for (let y = 24; y <= 50; y++) {
      setPx(g, 22, y, y < 40 ? B_S : B_H);
      setPx(g, 23, y, y < 34 ? B_S : B_H);
    }

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 2. Kaca Pembesar Label (Glossy aqua lens + carved wooden handle + brass rim + micro nutrition bars)
  function buildKacaLabel() {
    const g = makeGrid();
    const G_S = '#ffffff', G_H = '#e8f9ff', G_L = '#b8f0ff', G_M = '#5cc8ff';
    const R_H = '#fff099', R_L = '#ffe052', R_M = '#d99212', R_D = '#8f5526';
    const W_L = '#f0c28b', W_M = '#b87a42', W_D = '#6b3b16';

    // Diagonal carved wooden handle (bottom-right) with brass ferrule
    for (let i = 0; i <= 18; i++) {
      const hx = 37 + i;
      const hy = 37 + i;
      const isFerrule = i < 4;
      for (let off = -3; off <= 3; off++) {
        const px = hx + off;
        const py = hy - off;
        let col;
        if (isFerrule) {
          col = off < 0 ? R_H : off > 1 ? R_D : R_M;
        } else {
          col = off < -1 ? W_L : off > 1 ? W_D : W_M;
        }
        setPx(g, px, py, col);
        setPx(g, px + 1, py, col);
      }
    }
    // Rounded handle pommel cap
    fillEllipse(g, 55, 55, 3.6, 3.6, (_, __, dx, dy) => (dx + dy < 0 ? R_L : R_D));

    // Thick gleaming brass bezel ring (cx=26, cy=26, r=17.6)
    fillEllipse(g, 26, 26, 17.6, 17.6, (_, __, dx, dy, d) => {
      if (d > 0.62) {
        if (d > 0.90) return dx + dy < 0 ? R_H : R_D;
        if (dx < -0.2 && dy < -0.2) return R_H;
        if (dx > 0.35 || dy > 0.35) return R_D;
        return dx + dy < 0.15 ? R_L : R_M;
      }
      // Translucent curved glass lens
      if (dx + dy < -0.45) return G_S;
      if (dx + dy < -0.1) return G_H;
      if (dx + dy < 0.35) return G_L;
      return G_M;
    });

    // Nutrition label inspection graphic inside lens
    fillRectGrid(g, 18, 20, 16, 13, (x, y) => (y === 20 || y === 32 || x === 18 || x === 33 ? '#268bd2' : '#ffffff'));
    // Label text & highlighted sugar warning bar
    fillRectGrid(g, 20, 22, 9, 2, '#0e3c5c');
    fillRectGrid(g, 20, 26, 12, 2, '#e62e2e');
    fillRectGrid(g, 20, 29, 7, 2, '#47b849');

    // Sharp curved specular window glint on top-left of glass
    fillRotatedEllipse(g, 18, 17, 4.2, 2.0, -0.75, () => '#ffffff');

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 3. Piring Pelangi Gizi (Porcelain plate with 4 rich Isi Piringku food quadrants)
  function buildPiringPelangi() {
    const g = makeGrid();
    const P_H = '#ffffff', P_M = '#eef5ea', P_D = '#c8d6c0';

    // Porcelain plate base + wide beveled rim
    fillEllipse(g, 32, 32, 25.0, 23.2, (_, __, dx, dy, d) => {
      if (d > 0.76) {
        if (dy < -0.25 && dx < 0.2) return P_H;
        if (dy > 0.35) return P_D;
        return P_M;
      }
      if (d > 0.70) return P_D; // subtle inner well bevel
      return P_H;
    });

    // 4 Colorful Isi Piringku Quadrants inside well
    fillEllipse(g, 32, 32, 19.2, 17.8, (x, y, dx, dy, d) => {
      if (Math.abs(x - 32) < 1.2 || Math.abs(y - 32) < 1.2) return P_M;
      if (x < 32 && y < 32) {
        // Vegetables: leafy greens + broccoli florets
        const cluster = ((x * 3 + y * 5) % 7 === 0);
        if (cluster) return '#8ce878';
        return d > 0.65 ? '#2b8a3e' : (x + y) % 4 === 0 ? '#6be062' : '#47b849';
      }
      if (x > 32 && y < 32) {
        // Fruits: mango orange & coral berry segments
        return dx + dy < 0.15 ? '#ff9838' : (x + y) % 5 === 0 ? '#ff9999' : '#ff5c5c';
      }
      if (x < 32 && y > 32) {
        // Carbs: golden rice & corn grains
        return (x + y) % 3 === 0 ? '#fff099' : (x * 2 + y) % 5 === 0 ? '#f2b824' : '#ffe052';
      }
      // Protein: golden fish/tempeh/egg
      return dy > 0.45 ? '#b87a42' : dx < 0.35 ? '#f0c28b' : '#d9a066';
    });

    // Extra cute food details in each quadrant
    // Cherry tomato & broccoli highlight in Veggies
    fillEllipse(g, 21, 23, 2.4, 2.4, (_, __, dx, dy) => (dx < 0 && dy < 0 ? '#ff9999' : '#ff5c5c'));
    // Leaf garnish on Fruit
    setPx(g, 41, 20, '#6be062'); setPx(g, 42, 20, '#47b849'); setPx(g, 43, 21, '#2b8a3e');
    // Sunny egg yolk detail in Protein quadrant
    fillEllipse(g, 41, 40, 3.6, 3.2, (_, __, dx, dy) => (dx < -0.2 && dy < -0.2 ? '#fff099' : '#ffc947'));
    // Green herb sprig on Rice quadrant
    fillRectGrid(g, 22, 40, 3, 2, '#47b849');
    setPx(g, 21, 39, '#8ce878');

    // Porcelain rim gloss
    fillRotatedEllipse(g, 16, 17, 4.5, 1.8, -0.75, () => '#ffffff');

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 4. Tameng Serat Buah (Heraldic beveled emerald shield with glowing leaf crest & rivets)
  function buildTamengSerat() {
    const g = makeGrid();
    const M_S = '#b8f09c', M_H = '#8ce878', M_L = '#6be062', M_M = '#2b8a3e', M_D = '#205c30';
    const R_S = '#ffffff', R_H = '#fff099', R_M = '#ffc947', R_D = '#c98812';

    // Heraldic shield silhouette (y: 7..57)
    for (let y = 7; y <= 57; y++) {
      let halfW;
      if (y <= 30) {
        // Subtle inward heraldic curve at top corners
        halfW = y < 11 ? 18.5 + (y - 7) * 0.35 : 19.5;
      } else {
        const t = (y - 30) / 27;
        halfW = Math.max(0.8, 19.5 * (1 - t * t));
      }
      const x0 = Math.round(32 - halfW);
      const x1 = Math.round(32 + halfW);
      for (let x = x0; x <= x1; x++) {
        const isBorder = x <= x0 + 3 || x >= x1 - 3 || y <= 10 || y >= 54;
        if (isBorder) {
          if (x <= x0 + 1 && y < 28) g[y][x] = R_H;
          else if (x >= x1 - 2 || y > 42) g[y][x] = R_D;
          else g[y][x] = y < 14 ? R_H : R_M;
        } else {
          // Split heraldic emerald field (brighter left facet, deeper right facet)
          const relX = (x - 32) / Math.max(1, halfW);
          if (relX < 0) {
            g[y][x] = y < 22 ? M_L : M_M;
          } else {
            g[y][x] = y > 38 ? M_D : '#247535';
          }
        }
      }
    }

    // Golden corner rivets
    const rivets = [[16, 12], [48, 12], [32, 52]];
    for (const [rx, ry] of rivets) {
      setPx(g, rx, ry, R_S);
      setPx(g, rx + 1, ry, R_H);
      setPx(g, rx, ry + 1, R_D);
      setPx(g, rx + 1, ry + 1, R_D);
    }

    // Embossed glowing botanical leaf crest in center
    fillEllipse(g, 32, 30, 8.6, 11.4, (x, y, dx, dy) => {
      if (Math.abs(x - 32) < 0.8 && y > 20 && y < 41) return '#ffffff';
      // Diagonal leaf veins
      const distFromCenter = Math.abs(x - 32);
      if (
        (Math.abs(y - (26 + distFromCenter * 0.7)) < 0.8 ||
          Math.abs(y - (32 + distFromCenter * 0.7)) < 0.8) &&
        distFromCenter < 6
      ) {
        return '#ffffff';
      }
      return dx < 0 ? (dy < 0 ? M_S : M_H) : M_H;
    });
    // Leaf stem base
    fillRectGrid(g, 31, 41, 2, 4, '#ffffff');

    // Specular metallic shine on upper-left rim
    fillRectGrid(g, 16, 14, 3, 2, R_S);
    setPx(g, 16, 16, R_H);

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 5. Kunci Emas Insulin (Gleaming ornate golden key with specular glints)
  function buildKunciInsulin() {
    const g = makeGrid();
    const Y_S = '#ffffff', Y_H = '#fff099', Y_L = '#ffe052', Y_M = '#f2b824', Y_D = '#c98812';

    // Ornate bow ring on left (cx=19, cy=32)
    fillEllipse(g, 19, 32, 11.8, 11.8, (_, __, dx, dy, d) => {
      if (d < 0.24) return null; // inner cutout
      if (d > 0.84) return dy < 0 ? Y_H : Y_D;
      if (dy < -0.35 && dx < 0.25) return Y_H;
      if (dy > 0.35 || dx > 0.4) return Y_D;
      return Y_L;
    });
    // Decorative crown nubs on top & bottom of bow
    fillEllipse(g, 19, 19, 3.0, 2.4, (_, __, ___, dy) => (dy < 0 ? Y_H : Y_M));
    fillEllipse(g, 19, 45, 3.0, 2.4, (_, __, ___, dy) => (dy < 0 ? Y_L : Y_D));

    // Ribbed shaft extending right (x: 30..56, y: 28..35)
    fillRectGrid(g, 30, 28, 27, 8, (x, y) => {
      if (y === 28) return Y_H;
      if (y === 29) return x < 44 ? Y_H : Y_L;
      if (y >= 34) return Y_D;
      return Y_M;
    });

    // Ornate sculpted collar between bow & shaft
    fillRectGrid(g, 31, 26, 4, 12, (x, y) => {
      if (y < 29 || x === 31) return Y_S;
      if (y > 35 || x === 34) return Y_D;
      return Y_M;
    });

    // Stepped key bit teeth (downward)
    fillRectGrid(g, 43, 36, 4, 8, (x, y) => (y === 43 ? Y_D : x === 43 ? Y_L : Y_M));
    fillRectGrid(g, 47, 36, 3, 4, (x) => (x === 49 ? Y_D : Y_M));
    fillRectGrid(g, 50, 36, 6, 11, (x, y) => {
      if (y >= 45 || x >= 54) return Y_D;
      if (x === 50) return Y_L;
      return Y_M;
    });

    // Crisp specular star glints
    fillRectGrid(g, 13, 24, 3, 2, Y_S);
    fillRectGrid(g, 39, 28, 4, 2, Y_S);
    setPx(g, 53, 28, Y_S);

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 6. Lencana Sahabat Nisa (Sparkling 5-point lavender star medal + plump glossy heart)
  function buildLencanaSahabat() {
    const g = makeGrid();
    const P_S = '#ffffff', P_H = '#f0d9ff', P_L = '#d7a6f7', P_M = '#a864d4', P_D = '#7e36ab';
    const R_H = '#ffffff', R_L = '#ff9999', R_M = '#ff5c5c', R_D = '#ad1a24';

    // Golden ribbon loop & clasp at top (y: 4..10)
    fillRectGrid(g, 28, 4, 8, 7, (x, y) => {
      if (x >= 30 && x <= 33 && y >= 6 && y <= 8) return null; // loop hole
      if (x < 31 || y === 4) return '#fff099';
      if (x > 33 || y === 10) return '#c98812';
      return '#ffe052';
    });

    // 5-pointed faceted star medal via polar radius modulation
    const cx = 32;
    const cy = 34;
    for (let y = 10; y <= 58; y++) {
      for (let x = 6; x <= 58; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) + Math.PI / 2;
        const outerR = 23.6;
        const innerR = 12.4;
        const sector = (((angle * 5) / (Math.PI * 2)) % 1 + 1) % 1;
        const tri = sector < 0.5 ? sector * 2 : (1 - sector) * 2;
        const edgeR = innerR + (outerR - innerR) * (1 - tri);
        if (dist <= edgeR) {
          let col = P_M;
          if (dist > edgeR - 2.2) {
            col = dx + dy < 0 ? P_H : P_D;
          } else if (dx + dy < -6) {
            col = P_H;
          } else if (dx < 0 && dy < 4) {
            col = P_L;
          } else if (dx > 6 || dy > 10) {
            col = P_D;
          }
          g[y][x] = col;
        }
      }
    }

    // Plump glossy heart emblem in center using smooth implicit heart curve
    for (let y = 24; y <= 44; y++) {
      for (let x = 21; x <= 43; x++) {
        const nx = (x - 32) / 8.8;
        const ny = (33.5 - y) / 8.2;
        const f = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny;
        if (f <= 0) {
          let col = R_M;
          if (nx < -0.15 && ny > 0.1) col = R_L;
          else if (nx > 0.35 || ny < -0.35) col = R_D;
          g[y][x] = col;
        }
      }
    }
    // Heart specular reflection
    fillRectGrid(g, 26, 29, 3, 2, R_H);
    setPx(g, 26, 31, R_L);

    // Star tip sparkle
    setPx(g, 32, 13, P_S);
    setPx(g, 31, 14, P_S);

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 7. Sepatu Aktif Bergerak (Sporty coral sneaker with golden speed wing + laces + cushioned sole)
  function buildSepatuAktif() {
    const g = makeGrid();
    const R_H = '#ff9999', R_L = '#ff5c5c', R_M = '#e62e2e', R_D = '#ad1a24';
    const W_H = '#ffffff', W_M = '#eef5ea', W_D = '#c8d6c0';

    // Padded ankle collar & heel upper (x: 10..28, y: 21..42)
    fillRectGrid(g, 10, 22, 18, 20, (x, y) => {
      if (y <= 24) return x < 20 ? W_H : W_M; // white padded collar
      if (x < 16 && y < 31) return R_L;
      if (y > 37) return R_D;
      return R_M;
    });

    // Curved vamp down to sporty rubber toe cap (x: 28..53)
    for (let x = 28; x <= 53; x++) {
      const t = (x - 28) / 25;
      const topY = Math.round(24 + t * 11.5);
      for (let y = topY; y <= 41; y++) {
        let col = R_M;
        if (y <= topY + 2 || x < 34) col = R_L;
        if (y >= 38) col = R_D;
        if (x >= 46) col = y < 37 ? W_H : W_M; // white rubber toe cap
        g[y][x] = col;
      }
    }

    // Crisp pixel laces with metallic eyelets
    const laces = [[30, 26], [33, 28], [36, 30], [39, 32]];
    for (const [lx, ly] of laces) {
      fillRectGrid(g, lx, ly, 4, 2, '#ffffff');
      setPx(g, lx, ly + 2, '#c8d6c0');
    }

    // Dynamic golden speed stripe on side
    for (let i = 0; i < 10; i++) {
      setPx(g, 18 + i, 33 + Math.floor(i * 0.45), '#ffe052');
      setPx(g, 18 + i, 34 + Math.floor(i * 0.45), '#fff099');
    }

    // Golden speed wing emblem at heel top-left
    fillRotatedEllipse(g, 10, 17, 6.2, 2.2, 0.32, (_, __, ___, dy) => (dy < 0 ? '#fff099' : '#ffe052'));
    fillRotatedEllipse(g, 9, 21, 5.0, 1.8, 0.25, (_, __, ___, dy) => (dy < 0 ? '#ffe052' : '#f2b824'));

    // Thick cushioned midsole & teal traction tread (y: 42..49)
    fillRectGrid(g, 8, 42, 47, 8, (x, y) => {
      if (y === 42 || y === 43) return W_H;
      if (y >= 48) return x % 4 === 0 ? '#06524f' : '#087b77'; // teal grip tread
      if (y === 47) return '#33aba2';
      return x > 42 ? W_D : W_M;
    });

    // Gloss highlight on toe cap
    fillRectGrid(g, 48, 34, 3, 2, '#ffffff');

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 8. Piala Festival Si Cehat (Grand golden chalice trophy + star crest + teal pedestal)
  function buildPialaFestival() {
    const g = makeGrid();
    const Y_S = '#ffffff', Y_H = '#fff099', Y_L = '#ffe052', Y_M = '#f2b824', Y_D = '#c98812';
    const T_H = '#80ded6', T_L = '#33aba2', T_M = '#087b77', T_D = '#06524f';

    // Left & right sculpted handles
    for (let y = 16; y <= 31; y++) {
      fillRectGrid(g, 11, y, 4, 1, (x) => (x < 13 && y < 24 ? Y_L : x === 14 ? Y_D : Y_M));
      fillRectGrid(g, 49, y, 4, 1, (x) => (x < 51 ? Y_M : Y_D));
    }
    fillRectGrid(g, 14, 15, 5, 3, (_, y) => (y === 15 ? Y_H : Y_M));
    fillRectGrid(g, 14, 30, 6, 3, (_, y) => (y === 32 ? Y_D : Y_M));
    fillRectGrid(g, 45, 15, 5, 3, (_, y) => (y === 15 ? Y_L : Y_M));
    fillRectGrid(g, 44, 30, 6, 3, (_, y) => (y === 32 ? Y_D : Y_M));

    // Tapered golden trophy cup body (y: 12..37)
    for (let y = 12; y <= 37; y++) {
      const t = (y - 12) / 25;
      const halfW = 15.2 - Math.pow(t, 1.45) * 8.6;
      const x0 = Math.round(32 - halfW);
      const x1 = Math.round(32 + halfW);
      for (let x = x0; x <= x1; x++) {
        const rel = (x - 32) / Math.max(1, halfW);
        let col = Y_M;
        if (y <= 14) col = rel < 0.2 ? Y_H : Y_L;
        else if (rel < -0.35) col = Y_L;
        else if (rel > 0.35 || y > 33) col = Y_D;
        g[y][x] = col;
      }
    }

    // Bright vertical specular highlight on chalice left curve
    for (let y = 16; y <= 29; y++) {
      setPx(g, 22, y, y < 24 ? Y_S : Y_H);
      setPx(g, 23, y, Y_H);
    }

    // Embossed star emblem in center of cup
    for (let y = 19; y <= 29; y++) {
      for (let x = 27; x <= 37; x++) {
        const dx = x - 32;
        const dy = y - 24;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) + Math.PI / 2;
        const sector = (((angle * 5) / (Math.PI * 2)) % 1 + 1) % 1;
        const tri = sector < 0.5 ? sector * 2 : (1 - sector) * 2;
        const edgeR = 2.4 + 2.8 * (1 - tri);
        if (dist <= edgeR) {
          g[y][x] = dx + dy < 0 ? Y_S : Y_H;
        }
      }
    }

    // Sculpted golden stem + collar ring
    fillRectGrid(g, 28, 38, 8, 8, (x) => (x < 31 ? Y_L : x > 33 ? Y_D : Y_M));
    fillRectGrid(g, 26, 42, 12, 3, (x, y) => (y === 42 ? Y_H : x > 34 ? Y_D : Y_M));

    // Stepped teal pedestal base with golden nameplate
    fillRectGrid(g, 22, 46, 20, 4, (x, y) => (y === 46 ? T_H : x < 30 ? T_L : x > 36 ? T_D : T_M));
    fillRectGrid(g, 18, 50, 28, 7, (x, y) => (y === 50 ? T_H : x > 38 || y === 56 ? T_D : T_M));
    fillRectGrid(g, 25, 52, 14, 3, (x, y) => (y === 52 ? Y_H : x > 35 ? Y_D : Y_L));

    // Sparkling 4-point rim glint
    fillRectGrid(g, 43, 8, 2, 7, Y_S);
    fillRectGrid(g, 40, 11, 8, 2, Y_S);
    setPx(g, 43, 10, Y_H);

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // ==========================================
  // HUD 32x32 ICONS: OPEN STORYBOOK & BACKPACK
  // ==========================================
  function buildHudBook() {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);

    // Warm orange hardcover base (y: 8..26)
    fillRectGrid(g, 3, 8, 26, 18, (x, y) => (y > 23 || x > 26 ? '#c44d12' : '#ff8a2b'));

    // Left & right open cream pages with subtle page-edge depth
    fillRectGrid(g, 5, 7, 10, 16, (x, y) => {
      if (y === 22) return '#e0c69b';
      return x < 9 ? '#ffffff' : '#fff0d1';
    });
    fillRectGrid(g, 17, 7, 10, 16, (x, y) => {
      if (y === 22) return '#d4b37f';
      return x < 22 ? '#fff7e8' : '#e0c69b';
    });

    // Tiny text lines printed on open pages
    for (const ly of [10, 13, 16, 19]) {
      fillRectGrid(g, 7, ly, 6, 1, '#c9ab7b');
      fillRectGrid(g, 19, ly, 6, 1, '#c9ab7b');
    }

    // Center spine groove
    fillRectGrid(g, 15, 9, 2, 17, (x) => (x === 15 ? '#a83c0c' : '#c44d12'));

    // Cute teal bookmark ribbon with notched tip
    fillRectGrid(g, 20, 8, 3, 9, (x) => (x === 20 ? '#33aba2' : '#087b77'));
    setPx(g, 20, 17, '#087b77');
    setPx(g, 22, 17, '#06524f');

    applyColoredOutline(g, () => '#522e12');
    return renderGrid(g, false);
  }

  function buildHudBackpack() {
    const g = makeGrid(HUD_ICON_SIZE, HUD_ICON_SIZE);

    // Teal top carry loop (y: 3..7)
    fillRectGrid(g, 13, 3, 6, 2, '#33aba2');
    fillRectGrid(g, 12, 5, 2, 3, '#087b77');
    fillRectGrid(g, 18, 5, 2, 3, '#06524f');

    // Side straps peeking out
    fillRectGrid(g, 6, 14, 2, 11, '#c44d12');
    fillRectGrid(g, 24, 14, 2, 11, '#9c370b');

    // Main rounded backpack body (x: 8..23, y: 7..27)
    fillRectGrid(g, 8, 8, 16, 19, (x, y) => {
      if (x < 14 && y < 17) return '#ffb866';
      if (x > 20 || y > 23) return '#c44d12';
      return '#ff8a2b';
    });

    // Top curved flap with highlight bevel (y: 7..14)
    fillRectGrid(g, 8, 7, 16, 7, (x, y) => {
      if (y === 7) return '#ffe0a3';
      if (y === 13) return '#c44d12';
      return x < 14 ? '#ffd080' : '#ff9838';
    });

    // Cream front pocket with stitching & zipper accent
    fillRectGrid(g, 10, 17, 12, 8, (x, y) => {
      if (y === 17) return '#e0c69b';
      if (y === 24) return '#e0c69b';
      return x < 15 ? '#ffffff' : '#fff7e8';
    });
    fillRectGrid(g, 12, 19, 8, 1, '#c9ab7b');

    // Gleaming golden buckle clasp centered on flap
    fillRectGrid(g, 14, 12, 4, 5, (x, y) => {
      if (y === 12 || x === 14) return '#fff099';
      if (y === 16 || x === 17) return '#c98812';
      return '#ffe052';
    });
    setPx(g, 15, 14, '#8f5526');
    setPx(g, 16, 14, '#8f5526');

    applyColoredOutline(g, () => '#522e12');
    return renderGrid(g, false);
  }

  class StorySpriteCache {
    constructor() {
      this.itemSpriteSize = ITEM_SPRITE_SIZE;
      this.hudIconSize = HUD_ICON_SIZE;
      this.items = {
        'ov-botol-air': buildBotolAir(),
        'ov-kaca-label': buildKacaLabel(),
        'ov-piring-pelangi': buildPiringPelangi(),
        'ov-tameng-serat': buildTamengSerat(),
        'ov-kunci-insulin': buildKunciInsulin(),
        'ov-lencana-sahabat': buildLencanaSahabat(),
        'ov-sepatu-aktif': buildSepatuAktif(),
        'ov-piala-festival': buildPialaFestival(),
      };
      this.hudBook = buildHudBook();
      this.hudBackpack = buildHudBackpack();
    }
  }

  root.SiCehatStoryPack = Object.assign(root.SiCehatStoryPack || {}, {
    StorySpriteCache,
    ITEM_SPRITE_SIZE,
    HUD_ICON_SIZE,
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
