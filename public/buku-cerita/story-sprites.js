// Procedural 16-bit Pixel Art Item & UI Sprites for Buku Cerita Si Cehat
// Zero external assets: 32x32 volumetric sprites with colored outlines,
// 4-tone shading (specular, highlight, mid, shadow, bounce rim), and cached canvases.

(function (root) {
  'use strict';

  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  }

  function makeGrid(w = 32, h = 32) {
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
      const cy = h - 2;
      for (let y = cy - 1; y <= cy + 1; y++) {
        const half = y === cy ? 9 : 6;
        ctx.fillRect(Math.floor(w / 2) - half, y, half * 2, 1);
      }
      ctx.restore();
    }
    return canvas;
  }

  function smartOutline(hex) {
    const h = hex.toLowerCase();
    if (['#ffffff', '#e8f9ff', '#b8f0ff', '#5cc8ff', '#268bd2', '#17669e'].includes(h)) {
      return '#0e3c5c';
    }
    if (['#8ce878', '#6be062', '#47b849', '#2b8a3e', '#205c30'].includes(h)) {
      return '#13421e';
    }
    if (['#fff099', '#ffe052', '#f2b824', '#c98812'].includes(h)) {
      return '#6b3e06';
    }
    if (['#ff9999', '#ff5c5c', '#e62e2e', '#ad1a24', '#ff9838', '#f26d1d'].includes(h)) {
      return '#69121a';
    }
    if (['#d7a6f7', '#c78ef0', '#a864d4', '#7e36ab', '#571e7d'].includes(h)) {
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
  // 8 STORY COLLECTIBLE SPRITES (32x32)
  // ==========================================

  // 1. Botol Air Wangi (Crystal tritan bottle + lemon slice + mint leaf + honey cap)
  function buildBotolAir() {
    const g = makeGrid();
    const B_H = '#e8f9ff', B_L = '#7ad6ff', B_M = '#2fa4e7', B_D = '#17669e';
    const C_H = '#fff099', C_M = '#ffc947', C_D = '#c98812';

    // Golden screw cap (y: 3..7)
    fillRectGrid(g, 12, 3, 8, 4, (x, y) => {
      if (y === 3 || x < 14) return C_H;
      if (x > 18 || y === 6) return C_D;
      return C_M;
    });
    // Bottle neck collar
    fillRectGrid(g, 13, 7, 6, 2, (x) => (x < 16 ? '#ffffff' : B_L));

    // Rounded bottle shoulders & sculpted cylinder (y: 9..28)
    for (let y = 9; y <= 28; y++) {
      const shoulder = y < 12 ? (12 - y) * 1.1 : 0;
      const bottom = y > 26 ? (y - 26) * 1.0 : 0;
      const halfW = 6.2 - shoulder - bottom;
      const x0 = Math.round(16 - halfW);
      const x1 = Math.round(16 + halfW);
      for (let x = x0; x <= x1; x++) {
        const rel = (x - 16) / Math.max(1, halfW);
        let col = B_M;
        if (y <= 11) col = rel < 0 ? B_H : B_L; // air pocket at top
        else if (rel < -0.35) col = B_L;
        else if (rel > 0.45 || y > 26) col = B_D;
        g[y][x] = col;
      }
    }

    // Floating sunlit lemon slice inside bottle (center-left)
    fillEllipse(g, 15, 19, 3.2, 3.2, (_, __, ___, ____, d) =>
      d > 0.65 ? C_M : '#fff099',
    );
    setPx(g, 15, 19, C_D);

    // Mint leaf beside lemon
    setPx(g, 18, 16, '#8ce878'); setPx(g, 19, 15, '#6be062');
    setPx(g, 18, 17, '#47b849'); setPx(g, 19, 16, '#47b849'); setPx(g, 20, 15, '#2b8a3e');

    // Crisp vertical glass specular reflection
    for (let y = 12; y <= 25; y++) {
      setPx(g, 11, y, y < 20 ? '#ffffff' : B_H);
    }

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 2. Kaca Pembesar Label (Glossy aqua glass lens + wooden handle + brass rim)
  function buildKacaLabel() {
    const g = makeGrid();
    const G_H = '#ffffff', G_L = '#b8f0ff', G_M = '#5cc8ff';
    const R_H = '#fff099', R_M = '#d99212', R_D = '#8f5526';
    const W_L = '#f0c28b', W_M = '#b87a42', W_D = '#6b3b16';

    // Diagonal wooden handle (bottom-right)
    for (let i = 0; i <= 8; i++) {
      const hx = 19 + i;
      const hy = 19 + i;
      setPx(g, hx, hy, W_M);
      setPx(g, hx + 1, hy, W_D);
      setPx(g, hx, hy - 1, i < 2 ? R_M : W_L);
      setPx(g, hx - 1, hy, i < 2 ? R_D : W_M);
    }

    // Thick brass/gold frame ring (cx=13, cy=13, r=8.5)
    fillEllipse(g, 13, 13, 8.6, 8.6, (_, __, dx, dy, d) => {
      if (d > 0.56) {
        if (dx < -0.25 && dy < -0.2) return R_H;
        if (dx > 0.35 || dy > 0.35) return R_D;
        return R_M;
      }
      // Inside glass lens
      if (dx + dy < -0.35) return G_H;
      if (dx + dy < 0.15) return G_L;
      return G_M;
    });

    // Tiny crisp sugar/label check lines visible inside the lens
    setPx(g, 11, 13, '#0e3c5c'); setPx(g, 12, 13, '#0e3c5c'); setPx(g, 13, 13, '#0e3c5c');
    setPx(g, 11, 15, '#e62e2e'); setPx(g, 12, 15, '#e62e2e'); setPx(g, 13, 15, '#e62e2e'); setPx(g, 14, 15, '#e62e2e');
    // Sharp window glint
    setPx(g, 9, 9, '#ffffff'); setPx(g, 10, 9, '#ffffff'); setPx(g, 9, 10, '#ffffff');

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 3. Piring Pelangi Gizi (Porcelain plate with 4 balanced colorful food quadrants)
  function buildPiringPelangi() {
    const g = makeGrid();
    const P_H = '#ffffff', P_M = '#eef5ea', P_D = '#c8d6c0';

    // Porcelain plate base + beveled rim
    fillEllipse(g, 16, 16, 12.2, 11.4, (_, __, dx, dy, d) => {
      if (d > 0.72) {
        if (dy < -0.2 && dx < 0.2) return P_H;
        if (dy > 0.35) return P_D;
        return P_M;
      }
      // Subtle center plate well before food
      return P_H;
    });

    // 4 Colorful Isi Piringku Quadrants inside d <= 0.62
    fillEllipse(g, 16, 16, 9.2, 8.6, (x, y, dx, dy, d) => {
      // Crisp plate divider cross
      if (Math.abs(x - 16) < 0.6 || Math.abs(y - 16) < 0.6) return P_M;
      if (x < 16 && y < 16) {
        // Vegetables (layered emerald & lime)
        return (x + y) % 3 === 0 ? '#8ce878' : d > 0.65 ? '#2b8a3e' : '#47b849';
      }
      if (x > 16 && y < 16) {
        // Fruit / Vitamin (mango orange & berry coral)
        return dx + dy < 0.2 ? '#ff9838' : '#ff5c5c';
      }
      if (x < 16 && y > 16) {
        // Staple carbs (warm golden rice / corn)
        return (x + y) % 2 === 0 ? '#fff099' : '#ffe052';
      }
      // Protein (golden egg / fish filet)
      return dy > 0.45 ? '#b87a42' : '#f0c28b';
    });

    // Tiny green herb garnish on rice & shine on plate rim
    setPx(g, 11, 20, '#47b849');
    setPx(g, 8, 9, '#ffffff');
    setPx(g, 9, 8, '#ffffff');

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 4. Tameng Serat Buah (Heraldic beveled emerald shield with glowing leaf crest)
  function buildTamengSerat() {
    const g = makeGrid();
    const M_H = '#8ce878', M_L = '#6be062', M_M = '#2b8a3e', M_D = '#205c30';
    const R_H = '#fff099', R_M = '#ffc947', R_D = '#c98812';

    // Shield silhouette (y: 4..28)
    for (let y = 4; y <= 28; y++) {
      let halfW;
      if (y <= 15) {
        halfW = 9.5;
      } else {
        const t = (y - 15) / 13;
        halfW = Math.max(0.5, 9.5 * (1 - t * t));
      }
      const x0 = Math.round(16 - halfW);
      const x1 = Math.round(16 + halfW);
      for (let x = x0; x <= x1; x++) {
        const isEdge = x <= x0 + 1 || x >= x1 - 1 || y <= 5 || y >= 27;
        if (isEdge) {
          g[y][x] = x < 16 && y < 14 ? R_H : x > 18 || y > 20 ? R_D : R_M;
        } else {
          const relX = (x - 16) / Math.max(1, halfW);
          g[y][x] = relX < -0.25 && y < 18 ? M_L : relX > 0.35 || y > 22 ? M_D : M_M;
        }
      }
    }

    // Glowing botanical leaf emblem embossed in center
    fillEllipse(g, 16, 15, 4.2, 5.4, (x, y, dx) => {
      if (Math.abs(x - 16) < 0.4 && y > 11 && y < 20) return '#ffffff';
      return dx < 0 ? '#b8f09c' : M_H;
    });
    setPx(g, 16, 20, '#ffffff');
    setPx(g, 9, 7, '#ffffff');

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 5. Kunci Emas Insulin (Gleaming 16-bit golden key)
  function buildKunciInsulin() {
    const g = makeGrid();
    const Y_S = '#ffffff', Y_H = '#fff099', Y_L = '#ffe052', Y_M = '#f2b824', Y_D = '#c98812';

    // Ornate round key bow on left (cx=9.5, cy=16)
    fillEllipse(g, 9.5, 16, 5.6, 5.6, (_, __, dx, dy, d) => {
      if (d < 0.22) return null; // keyhole cutout
      if (dy < -0.35 && dx < 0.2) return Y_H;
      if (dy > 0.35 || dx > 0.4) return Y_D;
      return Y_L;
    });

    // Ribbed shaft extending right (x: 15..27, y: 14..17)
    fillRectGrid(g, 15, 14, 13, 4, (_, y) => {
      if (y === 14) return Y_H;
      if (y === 17) return Y_D;
      return Y_M;
    });

    // Decorative collar & two key bit teeth (downward)
    fillRectGrid(g, 16, 13, 2, 6, (_, y) => (y < 15 ? Y_S : Y_M));
    fillRectGrid(g, 22, 18, 2, 4, (x) => (x === 22 ? Y_L : Y_D));
    fillRectGrid(g, 25, 18, 3, 5, (x, y) => (y === 22 ? Y_D : x === 25 ? Y_L : Y_M));

    // Specular glints
    setPx(g, 7, 12, Y_S);
    setPx(g, 8, 12, Y_S);
    setPx(g, 20, 14, Y_S);

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 6. Lencana Sahabat Nisa (Sparkling star medal + glowing coral-red heart)
  function buildLencanaSahabat() {
    const g = makeGrid();
    const P_H = '#f0d9ff', P_L = '#d7a6f7', P_M = '#a864d4', P_D = '#7e36ab';
    const R_H = '#ffffff', R_L = '#ff9999', R_M = '#ff5c5c', R_D = '#ad1a24';

    // Golden ribbon loop at very top
    fillRectGrid(g, 14, 2, 4, 3, (x) => (x < 16 ? '#ffe052' : '#c98812'));

    // 5-pointed star medal geometry via polar radius modulation
    const cx = 16;
    const cy = 17;
    for (let y = 5; y <= 29; y++) {
      for (let x = 3; x <= 29; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) + Math.PI / 2;
        const outerR = 11.8;
        const innerR = 6.2;
        const sector = (((angle * 5) / (Math.PI * 2)) % 1 + 1) % 1;
        const tri = sector < 0.5 ? sector * 2 : (1 - sector) * 2;
        const edgeR = innerR + (outerR - innerR) * (1 - tri);
        if (dist <= edgeR) {
          let col = P_M;
          if (dx + dy < -3) col = P_H;
          else if (dx < 0 && dy < 2) col = P_L;
          else if (dx > 3 || dy > 5) col = P_D;
          g[y][x] = col;
        }
      }
    }

    // Plump heart emblem in medal center
    const heartPts = [
      [13, 14, R_L], [14, 14, R_L], [18, 14, R_M], [19, 14, R_M],
      [12, 15, R_H], [13, 15, R_L], [14, 15, R_M], [15, 15, R_M], [17, 15, R_M], [18, 15, R_M], [19, 15, R_D], [20, 15, R_D],
      [12, 16, R_L], [13, 16, R_M], [14, 16, R_M], [15, 16, R_M], [16, 16, R_M], [17, 16, R_M], [18, 16, R_D], [19, 16, R_D], [20, 16, R_D],
      [13, 17, R_M], [14, 17, R_M], [15, 17, R_M], [16, 17, R_D], [17, 17, R_D], [18, 17, R_D], [19, 17, R_D],
      [14, 18, R_M], [15, 18, R_D], [16, 18, R_D], [17, 18, R_D], [18, 18, R_D],
      [15, 19, R_D], [16, 19, R_D], [17, 19, R_D],
      [16, 20, R_D],
    ];
    for (const [x, y, c] of heartPts) setPx(g, x, y, c);

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 7. Sepatu Aktif Bergerak (Sporty coral sneaker with speed wing + cushioned white sole)
  function buildSepatuAktif() {
    const g = makeGrid();
    const R_H = '#ff9999', R_L = '#ff5c5c', R_M = '#e62e2e', R_D = '#ad1a24';
    const W_H = '#ffffff', W_M = '#eef5ea', W_D = '#c8d6c0';

    // Sneaker upper (heel x:5..14 y:10..21; vamp curving down to toe x:26)
    fillRectGrid(g, 5, 11, 9, 10, (x, y) => (x < 8 && y < 15 ? R_L : y > 18 ? R_D : R_M));
    for (let x = 14; x <= 26; x++) {
      const t = (x - 14) / 12;
      const topY = Math.round(12 + t * 5.5);
      for (let y = topY; y <= 20; y++) {
        let col = R_M;
        if (y === topY || x < 17) col = R_L;
        if (y >= 19) col = R_D;
        if (x >= 23) col = y < 18 ? W_H : W_M; // white rubber toe cap
        g[y][x] = col;
      }
    }

    // Crisp pixel laces + sporty stripe
    setPx(g, 15, 13, '#ffffff'); setPx(g, 16, 14, '#ffffff');
    setPx(g, 17, 14, '#ffffff'); setPx(g, 18, 15, '#ffffff');
    setPx(g, 9, 16, '#ffe052'); setPx(g, 10, 17, '#ffe052'); setPx(g, 11, 18, '#ffe052');

    // Winged speed emblem on heel top-left
    setPx(g, 4, 8, '#ffe052'); setPx(g, 5, 8, '#fff099'); setPx(g, 6, 9, '#ffe052');
    setPx(g, 4, 10, '#fff099'); setPx(g, 5, 10, '#ffe052');

    // Thick cushioned sole (y: 21..24)
    fillRectGrid(g, 4, 21, 23, 4, (x, y) => {
      if (y === 21) return W_H;
      if (y === 24) return '#087b77'; // teal traction tread
      return x > 20 ? W_D : W_M;
    });

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // 8. Piala Festival Si Cehat (Grand golden chalice trophy + teal pedestal + glint)
  function buildPialaFestival() {
    const g = makeGrid();
    const Y_S = '#ffffff', Y_H = '#fff099', Y_L = '#ffe052', Y_M = '#f2b824', Y_D = '#c98812';
    const T_H = '#80ded6', T_M = '#087b77', T_D = '#06524f';

    // Left & right ornate handles
    for (let y = 8; y <= 15; y++) {
      setPx(g, 6, y, y < 12 ? Y_L : Y_D);
      setPx(g, 7, y, Y_M);
      setPx(g, 24, y, Y_M);
      setPx(g, 25, y, Y_D);
    }
    setPx(g, 8, 8, Y_H); setPx(g, 8, 15, Y_D);
    setPx(g, 23, 8, Y_M); setPx(g, 23, 15, Y_D);

    // Tapered trophy cup body (y: 6..18)
    for (let y = 6; y <= 18; y++) {
      const t = (y - 6) / 12;
      const halfW = 7.4 - Math.pow(t, 1.5) * 4.2;
      const x0 = Math.round(16 - halfW);
      const x1 = Math.round(16 + halfW);
      for (let x = x0; x <= x1; x++) {
        const rel = (x - 16) / Math.max(1, halfW);
        let col = Y_M;
        if (y === 6) col = Y_H;
        else if (rel < -0.35) col = Y_L;
        else if (rel > 0.35 || y > 16) col = Y_D;
        g[y][x] = col;
      }
    }
    // Specular highlight bar on chalice
    for (let y = 8; y <= 14; y++) {
      setPx(g, 11, y, y < 12 ? Y_S : Y_H);
    }

    // Stem + stepped teal pedestal base
    fillRectGrid(g, 14, 19, 4, 4, (x) => (x < 16 ? Y_L : Y_D));
    fillRectGrid(g, 11, 23, 10, 2, (x) => (x < 15 ? T_H : T_M));
    fillRectGrid(g, 9, 25, 14, 3, (x, y) => (y === 25 ? T_H : x > 18 ? T_D : T_M));

    // Tiny rim glint
    setPx(g, 22, 5, '#ffffff');
    setPx(g, 21, 5, Y_H);
    setPx(g, 22, 4, Y_H);

    applyColoredOutline(g, smartOutline);
    return renderGrid(g);
  }

  // HUD 16x16 icons: Open Storybook & Adventure Backpack
  function buildHudBook() {
    const g = makeGrid(16, 16);
    // Warm orange cover
    fillRectGrid(g, 2, 4, 12, 9, '#ff8a2b');
    // Left & right cream pages
    fillRectGrid(g, 3, 4, 4, 7, (x) => (x < 5 ? '#ffffff' : '#fff0d1'));
    fillRectGrid(g, 9, 4, 4, 7, (x) => (x < 11 ? '#fff7e8' : '#e0c69b'));
    // Center spine
    fillRectGrid(g, 7, 5, 2, 8, '#c44d12');
    // Cute teal bookmark ribbon
    setPx(g, 10, 5, '#087b77'); setPx(g, 10, 6, '#087b77');
    setPx(g, 10, 7, '#087b77'); setPx(g, 10, 8, '#33aba2');
    applyColoredOutline(g, () => '#522e12');
    return renderGrid(g, false);
  }

  function buildHudBackpack() {
    const g = makeGrid(16, 16);
    // Teal top handle
    setPx(g, 7, 2, '#087b77'); setPx(g, 8, 2, '#087b77');
    // Main backpack body (warm orange/terracotta)
    fillRectGrid(g, 4, 4, 8, 9, (x, y) => (x < 7 && y < 8 ? '#ffb866' : y > 10 ? '#c44d12' : '#ff8a2b'));
    // Flap & front pocket
    fillRectGrid(g, 4, 4, 8, 3, (x) => (x < 7 ? '#ffd080' : '#ff9838'));
    fillRectGrid(g, 5, 9, 6, 3, '#fff7e8');
    // Golden buckle clasp
    setPx(g, 7, 6, '#ffe052'); setPx(g, 8, 6, '#ffe052');
    setPx(g, 7, 7, '#c98812'); setPx(g, 8, 7, '#c98812');
    applyColoredOutline(g, () => '#522e12');
    return renderGrid(g, false);
  }

  class StorySpriteCache {
    constructor() {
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
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
