// Procedural 16-bit Pixel Art Sprite Engine (Zero External Assets)
// Every sprite uses colored outlines (never pure #000000), 3+ shading levels,
// and crisp specular highlights, cached on offscreen canvases.

(function (root) {
  'use strict';

  const SPRITE_SIZE = 28;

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

// Adds a 1px colored outline around opaque pixels based on group/hue.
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

function renderGridToCanvas(grid) {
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
  return canvas;
}

// Outline color mapper: picks a rich dark shade matching the adjacent fill hue
function smartOutline(hex) {
  const h = hex.toLowerCase();
  if (['#6be062', '#47b849', '#2b8a3e', '#8ce878', '#226b32', '#b8f09c', '#74c663'].includes(h)) {
    return '#174c24'; // dark forest green
  }
  if (['#ff9838', '#f26d1d', '#c94c10', '#ffb866', '#ffa33b', '#e66c1c', '#b8480d'].includes(h)) {
    return '#7d2a08'; // deep burnt orange
  }
  if (['#ff5c5c', '#e62e2e', '#ad1a24', '#ff9999', '#ff4747'].includes(h)) {
    return '#731018'; // deep crimson
  }
  if (['#ffe052', '#f2b824', '#c98812', '#fff099'].includes(h)) {
    return '#7d4f08'; // warm ochre brown
  }
  if (['#a864d4', '#7e36ab', '#571e7d', '#c78ef0'].includes(h)) {
    return '#3b1157'; // deep plum
  }
  if (['#ffffff', '#e8f0e4', '#c8d6c0', '#edf5e8'].includes(h)) {
    return '#3f593c'; // muted sage outline for white stalks
  }
  if (['#d9a066', '#b87a42', '#8f5526', '#f0c28b', '#a87240', '#7c4c24'].includes(h)) {
    return '#522e12'; // dark soil/wood brown
  }
  return '#2d241c';
}

// ==========================================
// 10 DETAILED 28x28 VEGETABLE SPRITES
// ==========================================

function buildWortel() {
  const g = makeGrid();
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
  const O_H = '#ffb866', O_L = '#ff9838', O_M = '#f26d1d', O_D = '#c94c10';

  // Feathery lush green top (y: 2..11)
  const fronds = [
    [13, 10, G_D], [14, 10, G_D], [12, 9, G_M], [13, 9, G_L], [14, 9, G_M], [15, 9, G_D],
    [10, 8, G_M], [11, 8, G_L], [13, 8, G_M], [14, 8, G_L], [16, 8, G_M], [17, 8, G_D],
    [9, 7, G_L], [10, 7, G_M], [12, 7, G_L], [13, 7, G_L], [15, 7, G_M], [17, 7, G_L], [18, 7, G_D],
    [8, 6, G_L], [9, 6, G_M], [11, 6, G_M], [13, 6, G_L], [15, 6, G_L], [16, 6, G_M], [18, 6, G_L], [19, 6, G_M],
    [8, 5, G_M], [10, 5, G_L], [12, 5, G_M], [14, 5, G_L], [16, 5, G_M], [18, 5, G_L],
    [9, 4, G_L], [11, 4, G_M], [13, 4, G_L], [15, 4, G_M], [17, 4, G_L],
    [11, 3, G_L], [13, 3, G_M], [15, 3, G_L],
  ];
  for (const [x, y, c] of fronds) setPx(g, x, y, c);

  // Tapered orange root (y: 10..25)
  for (let y = 10; y <= 25; y++) {
    const t = (y - 10) / 15;
    const halfW = Math.max(0.6, 4.8 * (1 - t * 0.85));
    const xStart = Math.round(14 - halfW);
    const xEnd = Math.round(14 + halfW);
    for (let x = xStart; x <= xEnd; x++) {
      let col = O_M;
      if (x <= xStart + 1 && y < 22) col = O_L;
      if (x >= xEnd - 1) col = O_D;
      if (y === 10) col = O_D;
      g[y][x] = col;
    }
  }
  // Specular highlights & horizontal root ridges
  setPx(g, 11, 12, O_H); setPx(g, 11, 13, O_H); setPx(g, 12, 14, O_H);
  setPx(g, 12, 15, '#fff0d1');
  setPx(g, 12, 17, O_D); setPx(g, 13, 17, O_D);
  setPx(g, 15, 14, O_D); setPx(g, 16, 14, O_D);
  setPx(g, 13, 20, O_D); setPx(g, 14, 20, O_D);
  setPx(g, 14, 25, O_D);

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildBayam() {
  const g = makeGrid();
  const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e', G_V = '#b8f09c';

  // Back leaves
  fillEllipse(g, 9, 13, 5.2, 6.2, (x, y, dx, dy) => (dx < -0.2 ? G_L : dy > 0.3 ? G_D : G_M));
  fillEllipse(g, 19, 13, 5.2, 6.2, (x, y, dx, dy) => (dx < 0 ? G_M : dy > 0.3 ? G_D : G_M));
  // Center main crisp leaf
  fillEllipse(g, 14, 10, 5.5, 6.8, (x, y, dx, dy) => {
    if (dx < -0.35 && dy < 0.1) return G_H;
    if (dx > 0.35 || dy > 0.45) return G_D;
    if (dx < 0.1) return G_L;
    return G_M;
  });

  // Leaf midribs (veins)
  for (let y = 7; y <= 21; y++) {
    setPx(g, 14, y, G_V);
  }
  setPx(g, 12, 10, G_V); setPx(g, 13, 11, G_V);
  setPx(g, 16, 10, G_V); setPx(g, 15, 11, G_V);
  setPx(g, 12, 13, G_V); setPx(g, 13, 14, G_V);
  setPx(g, 16, 13, G_V); setPx(g, 15, 14, G_V);

  // Side leaf stems & veins
  for (let y = 11; y <= 18; y++) {
    setPx(g, 9, y, G_V);
    setPx(g, 19, y, G_V);
  }

  // Stem bundle at bottom
  for (let y = 19; y <= 25; y++) {
    setPx(g, 12, y, G_M); setPx(g, 13, y, G_L); setPx(g, 14, y, G_V); setPx(g, 15, y, G_D);
  }

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildTomat() {
  const g = makeGrid();
  const W_L = '#b87a42', W_D = '#8f5526';
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
  const R_H = '#ff9999', R_L = '#ff5c5c', R_M = '#e62e2e', R_D = '#ad1a24';

  // Small wooden stake on the right
  for (let y = 4; y <= 25; y++) {
    setPx(g, 20, y, W_L);
    setPx(g, 21, y, W_D);
  }
  setPx(g, 19, 11, W_D); setPx(g, 18, 11, G_M);

  // Glossy red tomato globe
  fillEllipse(g, 12.5, 16, 7.2, 6.8, (x, y, dx, dy) => {
    if (dx > 0.35 || dy > 0.45) return R_D;
    if (dx < -0.25 && dy < -0.15) return R_L;
    return R_M;
  });

  // Specular white highlight
  setPx(g, 8, 12, '#ffffff');
  setPx(g, 9, 12, R_H);
  setPx(g, 8, 13, R_H);
  setPx(g, 10, 11, R_H);

  // Green calyx star & stem
  const calyx = [
    [12, 8, G_M], [13, 8, G_D], [12, 7, G_L], [13, 6, G_M],
    [10, 9, G_L], [11, 9, G_M], [12, 9, G_L], [13, 9, G_M], [14, 9, G_M], [15, 9, G_D],
    [9, 10, G_L], [11, 10, G_D], [12, 10, G_M], [14, 10, G_D], [16, 10, G_D],
    [12, 11, G_M],
  ];
  for (const [x, y, c] of calyx) setPx(g, x, y, c);

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildBrokoli() {
  const g = makeGrid();
  const S_L = '#b8f09c', S_M = '#74c663', S_D = '#47b849';
  const F_H = '#6be062', F_L = '#47b849', F_M = '#2b8a3e', F_D = '#226b32';

  // Thick pale green stem + branches
  for (let y = 14; y <= 24; y++) {
    setPx(g, 12, y, S_L);
    setPx(g, 13, y, S_M);
    setPx(g, 14, y, S_M);
    setPx(g, 15, y, S_D);
  }
  setPx(g, 10, 14, S_L); setPx(g, 11, 15, S_M);
  setPx(g, 17, 14, S_D); setPx(g, 16, 15, S_D);

  // Clustered dense florets
  const puffs = [
    [9, 11, 4.2, 3.8],
    [19, 11, 4.2, 3.8],
    [14, 8, 5.2, 4.4],
    [11, 10, 3.8, 3.5],
    [17, 10, 3.8, 3.5],
  ];
  for (const [cx, cy, rx, ry] of puffs) {
    fillEllipse(g, cx, cy, rx, ry, (x, y, dx, dy) => {
      if ((x + y) % 3 === 0 && dy < 0.2) return F_L;
      if (dy < -0.35 && dx < 0.2) return F_H;
      if (dy > 0.35 || dx > 0.4) return F_D;
      return F_M;
    });
  }
  // Extra texture speckles
  setPx(g, 12, 5, F_H); setPx(g, 13, 5, F_H);
  setPx(g, 8, 9, F_H); setPx(g, 17, 8, F_L);

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildJagung() {
  const g = makeGrid();
  const Y_H = '#fff099', Y_L = '#ffe052', Y_M = '#f2b824', Y_D = '#c98812';
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

  // Golden cob (y: 4..20)
  fillEllipse(g, 14, 12, 4.3, 8.2, (x, y, dx, dy) => {
    const checker = (x + y) % 2 === 0;
    if (dx < -0.3 && dy < 0.1) return checker ? Y_H : Y_L;
    if (dx > 0.35) return Y_D;
    return checker ? Y_L : Y_M;
  });

  // Silk tuft at top
  setPx(g, 13, 3, Y_D); setPx(g, 14, 3, Y_M);

  // Wrapping green husks (left & right)
  for (let y = 11; y <= 24; y++) {
    const spread = Math.max(0, Math.round((20 - y) * 0.45));
    // Left husk
    for (let x = 9 - Math.min(2, Math.floor(spread / 2)); x <= 13; x++) {
      if (y > 14 || x < 11) {
        setPx(g, x, y, x < 11 ? G_L : G_M);
      }
    }
    // Right husk
    for (let x = 15; x <= 19 + Math.min(2, Math.floor(spread / 2)); x++) {
      if (y > 14 || x > 17) {
        setPx(g, x, y, x > 17 ? G_D : G_M);
      }
    }
  }
  // Center bottom husk base
  for (let y = 18; y <= 25; y++) {
    setPx(g, 13, y, G_L); setPx(g, 14, y, G_M); setPx(g, 15, y, G_D);
  }

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildLabu() {
  const g = makeGrid();
  const O_H = '#ffd080', O_L = '#ff9838', O_M = '#f26d1d', O_D = '#c94c10';
  const W_L = '#b87a42', W_D = '#8f5526';
  const G_L = '#6be062', G_M = '#47b849';

  // Stem + curly green tendril
  setPx(g, 13, 6, W_L); setPx(g, 14, 6, W_D);
  setPx(g, 13, 7, W_L); setPx(g, 14, 7, W_D);
  setPx(g, 13, 8, W_L); setPx(g, 14, 8, W_D);
  setPx(g, 15, 7, G_M); setPx(g, 16, 6, G_L); setPx(g, 17, 6, G_L); setPx(g, 18, 7, G_M);

  // Round pumpkin body with vertical ribs
  fillEllipse(g, 14, 16.5, 9.0, 7.2, (x, y, dx, dy) => {
    const isRib = Math.abs(x - 10) <= 0.4 || Math.abs(x - 14) <= 0.4 || Math.abs(x - 18) <= 0.4;
    if (isRib && y > 10 && y < 23) return O_D;
    if (dx < -0.25 && dy < -0.1) return O_L;
    if (dx > 0.45 || dy > 0.45) return O_D;
    return O_M;
  });

  // Specular highlights on left ribs
  setPx(g, 9, 13, O_H); setPx(g, 9, 14, O_H);
  setPx(g, 12, 12, O_H); setPx(g, 12, 13, '#fff0d1');

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildTerong() {
  const g = makeGrid();
  const P_H = '#c78ef0', P_L = '#a864d4', P_M = '#7e36ab', P_D = '#571e7d';
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

  // Curved glossy eggplant body
  for (let y = 8; y <= 24; y++) {
    const t = (y - 8) / 16;
    const cx = 13 + Math.sin(t * 2.2) * 2.0;
    const rx = 2.6 + t * 3.4 - Math.pow(Math.max(0, t - 0.78) * 3.5, 2);
    for (let x = Math.round(cx - rx); x <= Math.round(cx + rx); x++) {
      const dx = (x - cx) / Math.max(1, rx);
      let col = P_M;
      if (dx < -0.3) col = P_L;
      if (dx > 0.35 || y > 22) col = P_D;
      g[y][x] = col;
    }
  }
  // Sharp glossy white/lilac highlight strip
  setPx(g, 11, 13, '#ffffff');
  setPx(g, 11, 14, P_H);
  setPx(g, 11, 15, P_H);
  setPx(g, 12, 16, P_H);
  setPx(g, 12, 17, P_L);

  // Green calyx cap & curved stem
  const cap = [
    [13, 4, G_L], [14, 4, G_M], [12, 5, G_M], [13, 5, G_L],
    [12, 6, G_L], [13, 6, G_M], [14, 6, G_D],
    [10, 7, G_L], [11, 7, G_M], [12, 7, G_L], [13, 7, G_M], [14, 7, G_M], [15, 7, G_D],
    [9, 8, G_M], [10, 8, G_L], [12, 8, G_D], [14, 8, G_D], [16, 8, G_D],
    [10, 9, G_D], [15, 9, G_D],
  ];
  for (const [x, y, c] of cap) setPx(g, x, y, c);

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildSawi() {
  const g = makeGrid();
  const W_H = '#ffffff', W_M = '#e8f0e4', W_D = '#c8d6c0';
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

  // Crisp fresh green leaf blades at top (y: 4..16)
  fillEllipse(g, 10, 10, 4.5, 5.2, (x, y, dx, dy) => (dx < -0.2 ? G_L : dy > 0.3 ? G_D : G_M));
  fillEllipse(g, 18, 10, 4.5, 5.2, (x, y, dx, dy) => (dx < 0 ? G_M : dy > 0.3 ? G_D : G_M));
  fillEllipse(g, 14, 8.5, 5.2, 5.4, (x, y, dx, dy) => (dx < -0.25 ? G_L : dy > 0.4 ? G_D : G_M));

  // Clean white-cream stalks (y: 13..25)
  fillEllipse(g, 14, 19.5, 4.6, 5.5, (x, y, dx, dy) => {
    if (Math.abs(x - 12) <= 0.3 || Math.abs(x - 16) <= 0.3) return W_D;
    if (dx < -0.25) return W_H;
    if (dx > 0.35 || dy > 0.45) return W_D;
    return W_M;
  });

  // Leaf veins extending from white stalks
  setPx(g, 14, 12, W_H); setPx(g, 14, 11, W_M); setPx(g, 14, 10, G_L);
  setPx(g, 11, 13, W_M); setPx(g, 17, 13, W_D);

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildKentang() {
  const g = makeGrid();
  const K_H = '#f0c28b', K_L = '#d9a066', K_M = '#b87a42', K_D = '#8f5526';
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

  // Sprout stem & leaves + tiny flower at top (y: 3..14)
  for (let y = 6; y <= 14; y++) {
    setPx(g, 14, y, G_M);
  }
  fillEllipse(g, 10.5, 10, 2.8, 1.8, (_, __, dx) => (dx < 0 ? G_L : G_M));
  fillEllipse(g, 17.5, 11, 2.8, 1.8, (_, __, dx) => (dx < 0 ? G_M : G_D));
  // Tiny white blossom with yellow center
  setPx(g, 14, 3, '#ffffff'); setPx(g, 13, 4, '#ffffff'); setPx(g, 15, 4, '#ffffff');
  setPx(g, 14, 5, '#ffffff'); setPx(g, 14, 4, '#ffe052');

  // Lumpy speckled brown potato tuber (y: 13..24)
  fillEllipse(g, 14, 19, 7.6, 5.2, (x, y, dx, dy) => {
    if (dx < -0.3 && dy < -0.1) return K_L;
    if (dx > 0.35 || dy > 0.4) return K_D;
    return K_M;
  });
  // Highlight & potato "eyes"/speckles
  setPx(g, 10, 16, K_H); setPx(g, 11, 16, K_H);
  setPx(g, 12, 19, K_D); setPx(g, 16, 17, K_D); setPx(g, 17, 21, K_D); setPx(g, 9, 20, K_D);

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildPaprika() {
  const g = makeGrid();
  const R_H = '#ff9999', R_L = '#ff5c5c', R_M = '#e62e2e', R_D = '#ad1a24';
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

  // Curved green stem
  setPx(g, 14, 5, G_L); setPx(g, 15, 5, G_M);
  setPx(g, 13, 6, G_L); setPx(g, 14, 6, G_M);
  setPx(g, 13, 7, G_M); setPx(g, 14, 7, G_D);
  setPx(g, 12, 8, G_L); setPx(g, 13, 8, G_M); setPx(g, 14, 8, G_M); setPx(g, 15, 8, G_D);

  // Lobed bell pepper (3 lobes: left, center, right)
  fillEllipse(g, 10, 16, 4.2, 6.8, (x, y, dx, dy) => (dx < -0.25 && dy < 0 ? R_L : dy > 0.45 ? R_D : R_M));
  fillEllipse(g, 18, 16, 4.2, 6.8, (x, y, dx, dy) => (dx > 0.3 || dy > 0.45 ? R_D : R_M));
  fillEllipse(g, 14, 16.5, 4.2, 7.2, (x, y, dx, dy) => {
    if (dx < -0.25 && dy < 0.1) return R_L;
    if (dx > 0.4 || dy > 0.5) return R_D;
    return R_M;
  });

  // Lobe creases & sharp specular shine
  for (let y = 11; y <= 21; y++) {
    setPx(g, 11, y, R_D);
    setPx(g, 17, y, R_D);
  }
  setPx(g, 8, 12, '#ffffff');
  setPx(g, 8, 13, '#ffffff');
  setPx(g, 9, 13, R_H);
  setPx(g, 13, 12, R_H);
  setPx(g, 13, 13, '#ffffff');

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

// ==========================================
// GROWTH STAGE SPRITES (0, 1 [3 types], 2)
// ==========================================

function buildSeedMound() {
  const g = makeGrid();
  const D_L = '#b87a42', D_M = '#8f5526', D_D = '#6b3b16';
  fillEllipse(g, 14, 21, 6.5, 3.0, (_, __, dx, dy) => (dy < -0.2 ? D_L : dy > 0.3 ? D_D : D_M));
  // Seed specks
  setPx(g, 11, 19, '#f0c28b');
  setPx(g, 14, 18, '#ffe052');
  setPx(g, 16, 20, '#f0c28b');
  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildSprout(type) {
  const g = makeGrid();
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
  const D_M = '#8f5526';

  // Tiny soil base
  fillEllipse(g, 14, 22, 4.5, 2.0, () => D_M);

  if (type === 'leafy') {
    // Broad spread leaves (Bayam, Sawi, Brokoli)
    for (let y = 17; y <= 21; y++) setPx(g, 14, y, G_D);
    fillEllipse(g, 10.5, 16, 3.2, 2.2, (_, __, dx) => (dx < 0 ? G_L : G_M));
    fillEllipse(g, 17.5, 16, 3.2, 2.2, (_, __, dx) => (dx < 0 ? G_M : G_D));
    setPx(g, 9, 15, '#b8f4ff'); // 1px glistening dewdrop
  } else if (type === 'vine') {
    // Low curling tendril vine (Tomat, Labu, Paprika)
    const pts = [
      [14, 21, G_D], [14, 20, G_M], [13, 19, G_M], [12, 18, G_L],
      [13, 17, G_L], [15, 17, G_M], [16, 16, G_L], [17, 15, G_M],
      [18, 16, G_D], [17, 17, G_D], [10, 18, G_L], [11, 17, G_L],
    ];
    for (const [x, y, c] of pts) setPx(g, x, y, c);
    setPx(g, 16, 15, '#b8f4ff'); // 1px dewdrop
  } else {
    // Upright stalk (Wortel, Jagung, Terong, Kentang)
    for (let y = 13; y <= 21; y++) {
      setPx(g, 14, y, y < 17 ? G_M : G_D);
    }
    setPx(g, 12, 14, G_L); setPx(g, 13, 14, G_L);
    setPx(g, 15, 13, G_M); setPx(g, 16, 13, G_L);
    setPx(g, 13, 12, G_L); setPx(g, 14, 12, G_M);
    setPx(g, 16, 12, '#b8f4ff'); // 1px dewdrop
  }

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

function buildYoungShoot(accentHex) {
  const g = makeGrid();
  const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
  for (let y = 13; y <= 23; y++) {
    setPx(g, 13, y, G_M); setPx(g, 14, y, G_D);
  }
  fillEllipse(g, 10, 14, 3.6, 2.4, (_, __, dx) => (dx < 0 ? G_L : G_M));
  fillEllipse(g, 18, 14, 3.6, 2.4, (_, __, dx) => (dx < 0 ? G_M : G_D));
  fillEllipse(g, 14, 10, 3.4, 2.8, (_, __, ___, dy) => (dy < 0 ? G_L : G_M));
  // Subtle hint of vegetable color bud
  setPx(g, 13, 11, accentHex);
  setPx(g, 14, 11, accentHex);

  applyColoredOutline(g, smartOutline);
  return renderGridToCanvas(g);
}

// ==========================================
// UI & LIVING ELEMENT SPRITES
// ==========================================

function buildFarmerAvatar() {
  const g = makeGrid(16, 16);
  // Straw hat
  for (let x = 4; x <= 11; x++) setPx(g, x, 2, '#f2b824');
  for (let x = 2; x <= 13; x++) setPx(g, x, 4, '#ffe052');
  for (let x = 4; x <= 11; x++) setPx(g, x, 3, '#ff7d26'); // ribbon
  // Face
  for (let y = 5; y <= 9; y++) {
    for (let x = 5; x <= 10; x++) setPx(g, x, y, '#ffd2a6');
  }
  setPx(g, 6, 7, '#2d241c'); setPx(g, 9, 7, '#2d241c'); // eyes
  setPx(g, 5, 8, '#ff9482'); setPx(g, 10, 8, '#ff9482'); // blush
  // Orange overall shirt
  for (let y = 10; y <= 14; y++) {
    for (let x = 4; x <= 11; x++) {
      setPx(g, x, y, y > 11 ? '#47b849' : '#ff8a2b');
    }
  }
  setPx(g, 6, 12, '#ffe052'); setPx(g, 9, 12, '#ffe052'); // buttons
  applyColoredOutline(g, () => '#522e12');
  return renderGridToCanvas(g);
}

function buildToolIcon(kind) {
  const g = makeGrid(16, 16);
  if (kind === 'water') {
    // Blue/teal watering can
    for (let y = 6; y <= 12; y++) {
      for (let x = 5; x <= 11; x++) setPx(g, x, y, x < 8 ? '#5cc8ff' : '#268bd2');
    }
    // Spout
    setPx(g, 4, 9, '#5cc8ff'); setPx(g, 3, 8, '#5cc8ff'); setPx(g, 2, 7, '#b8f0ff');
    // Handle
    for (let x = 7; x <= 11; x++) setPx(g, x, 4, '#268bd2');
    setPx(g, 12, 5, '#268bd2'); setPx(g, 12, 6, '#268bd2');
    applyColoredOutline(g, () => '#144973');
  } else {
    // Harvest basket
    for (let y = 7; y <= 12; y++) {
      for (let x = 3; x <= 12; x++) {
        setPx(g, x, y, (x + y) % 2 === 0 ? '#f0c28b' : '#b87a42');
      }
    }
    // Handle arch
    for (let x = 5; x <= 10; x++) setPx(g, x, 4, '#b87a42');
    setPx(g, 4, 5, '#b87a42'); setPx(g, 11, 5, '#b87a42');
    setPx(g, 4, 6, '#8f5526'); setPx(g, 11, 6, '#8f5526');
    applyColoredOutline(g, () => '#522e12');
  }
  return renderGridToCanvas(g);
}

function buildButterflyFrames(wingHex, tipHex) {
  const open = makeGrid(8, 8);
  setPx(open, 3, 3, '#3b2416'); setPx(open, 3, 4, '#3b2416');
  setPx(open, 1, 2, wingHex); setPx(open, 2, 2, wingHex); setPx(open, 1, 3, tipHex); setPx(open, 2, 3, wingHex);
  setPx(open, 1, 4, wingHex); setPx(open, 2, 4, tipHex);
  setPx(open, 4, 2, wingHex); setPx(open, 5, 2, wingHex); setPx(open, 4, 3, wingHex); setPx(open, 5, 3, tipHex);
  setPx(open, 4, 4, tipHex); setPx(open, 5, 4, wingHex);

  const closed = makeGrid(8, 8);
  setPx(closed, 3, 3, '#3b2416'); setPx(closed, 3, 4, '#3b2416');
  setPx(closed, 2, 2, wingHex); setPx(closed, 2, 3, tipHex); setPx(closed, 2, 4, wingHex);
  setPx(closed, 4, 2, wingHex); setPx(closed, 4, 3, tipHex); setPx(closed, 4, 4, wingHex);

  return [renderGridToCanvas(open), renderGridToCanvas(closed)];
}

class SpriteCache {
  constructor() {
    this.vegetables = {};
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
    this.butterflies = [
      buildButterflyFrames('#ffcf40', '#ff8526'),
      buildButterflyFrames('#ff82b2', '#ffe6f0'),
      buildButterflyFrames('#6ee0ff', '#ffffff'),
    ];

    const builders = {
      wortel: buildWortel,
      bayam: buildBayam,
      tomat: buildTomat,
      brokoli: buildBrokoli,
      jagung: buildJagung,
      labu: buildLabu,
      terong: buildTerong,
      sawi: buildSawi,
      kentang: buildKentang,
      paprika: buildPaprika,
    };

    const accents = {
      wortel: '#ff9838',
      bayam: '#2b8a3e',
      tomat: '#ff5c5c',
      brokoli: '#226b32',
      jagung: '#ffe052',
      labu: '#ff9838',
      terong: '#a864d4',
      sawi: '#e8f0e4',
      kentang: '#d9a066',
      paprika: '#ff5c5c',
    };

    for (const [id, fn] of Object.entries(builders)) {
      this.vegetables[id] = fn();
      this.youngShoots[id] = buildYoungShoot(accents[id]);
    }
  }

  getCropSprite(veg, stage) {
    if (stage === 0) return this.seedMound;
    if (stage === 1) return this.sprouts[veg.sproutType] || this.sprouts.stalk;
    if (stage === 2) return this.youngShoots[veg.id];
    return this.vegetables[veg.id];
  }
}

  root.KebunGizi = Object.assign(root.KebunGizi || {}, { SpriteCache });
})(typeof globalThis !== 'undefined' ? globalThis : window);
