// Procedural 16-bit Pixel Art Sprite Engine (Zero External Assets)
// Every sprite uses colored outlines (never pure #000000), 4+ shading/volume
// levels (highlight, mid, shadow, rim), soft ground contact shadow, and crisp
// specular reflections at 32x32 resolution, cached on offscreen canvases.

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

  // Adds a 1px colored outline around opaque pixels based on neighbor color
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

  // Outline color mapper: rich dark hue matching fill color
  function smartOutline(hex) {
    const h = hex.toLowerCase();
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
    if (
      ['#ffd080', '#ffb866', '#ff9838', '#f26d1d', '#c94c10', '#fff0d1'].includes(h)
    ) {
      return '#7d2a08';
    }
    if (['#ff9999', '#ff5c5c', '#e62e2e', '#ad1a24', '#ffc7c7'].includes(h)) {
      return '#6e1018';
    }
    if (['#fff099', '#ffe052', '#f2b824', '#c98812'].includes(h)) {
      return '#784808';
    }
    if (['#d7a6f7', '#c78ef0', '#a864d4', '#7e36ab', '#571e7d'].includes(h)) {
      return '#381054';
    }
    if (['#ffffff', '#eef5ea', '#dce8d5', '#bcccb2'].includes(h)) {
      return '#3c5739';
    }
    if (['#f0c28b', '#d9a066', '#b87a42', '#8f5526', '#6b3b16'].includes(h)) {
      return '#4d290f';
    }
    return '#2d241c';
  }

  // ==========================================
  // 10 VOLUMETRIC 32x32 VEGETABLE SPRITES
  // ==========================================

  function buildWortel() {
    const g = makeGrid();
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
    const O_S = '#fff0d1', O_H = '#ffb866', O_L = '#ff9838', O_M = '#f26d1d', O_D = '#c94c10';

    // Feathery 3-plume foliage crown (y: 2..12)
    const fronds = [
      [15, 11, G_D], [16, 11, G_D],
      [13, 10, G_M], [14, 10, G_L], [15, 10, G_M], [16, 10, G_L], [17, 10, G_D], [18, 10, G_D],
      [11, 9, G_M], [12, 9, G_L], [14, 9, G_M], [15, 9, G_L], [16, 9, G_M], [18, 9, G_M], [19, 9, G_D],
      [9, 8, G_H], [10, 8, G_L], [12, 8, G_L], [13, 8, G_M], [15, 8, G_H], [16, 8, G_L], [18, 8, G_L], [20, 8, G_M], [21, 8, G_D],
      [9, 7, G_M], [11, 7, G_H], [13, 7, G_L], [15, 7, G_L], [17, 7, G_M], [19, 7, G_L], [21, 7, G_M],
      [10, 6, G_H], [12, 6, G_L], [14, 6, G_M], [16, 6, G_H], [18, 6, G_M], [20, 6, G_L],
      [11, 5, G_L], [13, 5, G_H], [15, 5, G_L], [17, 5, G_M], [19, 5, G_L],
      [13, 4, G_H], [15, 4, G_H], [17, 4, G_L],
      [14, 3, G_L], [16, 3, G_M],
    ];
    for (const [x, y, c] of fronds) setPx(g, x, y, c);

    // Volumetric tapered orange root (y: 11..28) with subtle shoulder collar
    for (let y = 11; y <= 28; y++) {
      const t = (y - 11) / 17;
      const halfW = Math.max(0.6, 5.8 * (1 - t * 0.87));
      const xStart = Math.round(16 - halfW);
      const xEnd = Math.round(16 + halfW);
      for (let x = xStart; x <= xEnd; x++) {
        const rel = (x - 16) / Math.max(1, halfW);
        let col = O_M;
        if (rel < -0.25 && y < 25) col = O_L;
        if (rel > 0.35 || y === 11) col = O_D;
        if (rel > 0.68 && y > 13 && y < 24) col = O_L; // subtle warm bounce rim
        g[y][x] = col;
      }
    }

    // Specular streak + texture creases
    setPx(g, 12, 13, O_H); setPx(g, 12, 14, O_S);
    setPx(g, 12, 15, O_S); setPx(g, 13, 16, O_H);
    setPx(g, 13, 17, O_H);
    setPx(g, 13, 19, O_D); setPx(g, 14, 19, O_D);
    setPx(g, 17, 15, O_D); setPx(g, 18, 15, O_D); setPx(g, 19, 15, O_D);
    setPx(g, 15, 22, O_D); setPx(g, 16, 22, O_D);
    setPx(g, 16, 28, O_D);

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 7);
  }

  function buildBayam() {
    const g = makeGrid();
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e', G_DD = '#226b32', G_V = '#b8f09c';

    // Lower outer leaves
    fillEllipse(g, 9, 17, 5.5, 5.8, (_, __, dx, dy) => (dx < -0.2 && dy < 0.2 ? G_L : dy > 0.35 ? G_DD : G_D));
    fillEllipse(g, 23, 17, 5.5, 5.8, (_, __, dx, dy) => (dx < 0 && dy < 0.2 ? G_M : dy > 0.35 ? G_DD : G_D));
    // Upper back leaves
    fillEllipse(g, 10, 12, 5.2, 5.6, (_, __, dx, dy) => (dx < -0.25 && dy < 0 ? G_H : dy > 0.3 ? G_D : G_L));
    fillEllipse(g, 22, 12, 5.2, 5.6, (_, __, dx, dy) => (dx < -0.1 && dy < 0 ? G_L : dy > 0.35 ? G_D : G_M));
    // Crisp central hero leaf
    fillEllipse(g, 16, 12, 6.2, 7.6, (_, __, dx, dy) => {
      if (dx < -0.35 && dy < 0.05) return G_H;
      if (dx > 0.42 || dy > 0.5) return G_D;
      if (dx < 0.12) return G_L;
      return G_M;
    });

    // Midribs & branching veins
    for (let y = 7; y <= 25; y++) setPx(g, 16, y, G_V);
    setPx(g, 13, 10, G_V); setPx(g, 14, 11, G_V); setPx(g, 15, 12, G_V);
    setPx(g, 19, 10, G_V); setPx(g, 18, 11, G_V); setPx(g, 17, 12, G_V);
    setPx(g, 13, 14, G_V); setPx(g, 14, 15, G_V);
    setPx(g, 19, 14, G_V); setPx(g, 18, 15, G_V);
    for (let y = 12; y <= 21; y++) {
      setPx(g, 10, y, G_V);
      setPx(g, 22, y, G_V);
    }

    // Thick succulent stems gathered at bottom (y: 22..28)
    for (let y = 22; y <= 28; y++) {
      setPx(g, 14, y, G_M); setPx(g, 15, y, G_L); setPx(g, 16, y, G_V); setPx(g, 17, y, G_D);
    }

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 10);
  }

  function buildTomat() {
    const g = makeGrid();
    const W_L = '#d9a066', W_M = '#b87a42', W_D = '#8f5526';
    const G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
    const R_H = '#ff9999', R_L = '#ff5c5c', R_M = '#e62e2e', R_D = '#ad1a24';

    // Textured wooden trellis stake on the right
    for (let y = 3; y <= 28; y++) {
      setPx(g, 22, y, W_L);
      setPx(g, 23, y, W_M);
      setPx(g, 24, y, W_D);
    }
    setPx(g, 21, 10, W_D); setPx(g, 20, 10, G_M); setPx(g, 19, 10, G_L);
    setPx(g, 21, 20, W_D);

    // Secondary smaller plump tomato behind/right
    fillEllipse(g, 20.5, 22, 4.8, 4.6, (_, __, dx, dy) => {
      if (dx > 0.3 || dy > 0.4) return R_D;
      if (dx < -0.25 && dy < -0.2) return R_L;
      return R_M;
    });
    setPx(g, 18, 20, '#ffffff');

    // Hero glossy front tomato (rounded 3D form)
    fillEllipse(g, 13.5, 18, 8.2, 7.6, (_, __, dx, dy, d) => {
      if (d > 0.82 && dy > 0.35) return R_D;
      if (dx > 0.38 || dy > 0.42) return R_D;
      if (dx < -0.2 && dy < -0.1) return R_L;
      return R_M;
    });
    // Specular double shine + bounce edge
    setPx(g, 9, 14, '#ffffff'); setPx(g, 10, 14, R_H);
    setPx(g, 9, 15, '#ffffff'); setPx(g, 10, 15, R_H);
    setPx(g, 11, 13, R_H); setPx(g, 12, 13, R_H);
    setPx(g, 17, 23, R_L); // warm rim

    // 5-pointed leafy green calyx + stem
    const calyx = [
      [13, 9, G_M], [14, 8, G_L], [14, 7, G_M], [15, 6, G_L],
      [10, 10, G_L], [11, 10, G_M], [12, 10, G_L], [13, 10, G_L], [14, 10, G_M], [15, 10, G_M], [16, 10, G_D],
      [9, 11, G_L], [11, 11, G_D], [13, 11, G_M], [15, 11, G_D], [17, 11, G_D],
      [13, 12, G_M], [14, 12, G_D],
    ];
    for (const [x, y, c] of calyx) setPx(g, x, y, c);

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 11);
  }

  function buildBrokoli() {
    const g = makeGrid();
    const S_H = '#eef5ea', S_L = '#b8f09c', S_M = '#74c663', S_D = '#47b849';
    const F_H = '#8ce878', F_L = '#6be062', F_M = '#2b8a3e', F_D = '#226b32';

    // Thick sculpted stem + V-branches
    for (let y = 15; y <= 28; y++) {
      setPx(g, 14, y, S_H);
      setPx(g, 15, y, S_L);
      setPx(g, 16, y, S_M);
      setPx(g, 17, y, S_M);
      setPx(g, 18, y, S_D);
    }
    setPx(g, 11, 15, S_L); setPx(g, 12, 16, S_L); setPx(g, 13, 17, S_M);
    setPx(g, 21, 15, S_D); setPx(g, 20, 16, S_D); setPx(g, 19, 17, S_D);

    // Dense 3D dome florets
    const puffs = [
      [10, 13, 4.8, 4.2],
      [22, 13, 4.8, 4.2],
      [16, 8, 6.2, 5.0],
      [12, 10, 4.6, 4.2],
      [20, 10, 4.6, 4.2],
      [16, 12, 5.4, 4.0],
    ];
    for (const [cx, cy, rx, ry] of puffs) {
      fillEllipse(g, cx, cy, rx, ry, (x, y, dx, dy) => {
        if (dy < -0.35 && dx < 0.25) return (x + y) % 2 === 0 ? F_H : F_L;
        if ((x * 3 + y) % 4 === 0 && dy < 0.25) return F_L;
        if (dy > 0.35 || dx > 0.42) return F_D;
        return F_M;
      });
    }
    setPx(g, 14, 4, F_H); setPx(g, 15, 4, F_H);
    setPx(g, 9, 10, F_H); setPx(g, 19, 7, F_L);

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 9);
  }

  function buildJagung() {
    const g = makeGrid();
    const Y_H = '#fff099', Y_L = '#ffe052', Y_M = '#f2b824', Y_D = '#c98812';
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

    // Brown/gold silk tassels at top
    setPx(g, 15, 3, Y_D); setPx(g, 16, 2, Y_M); setPx(g, 17, 3, Y_D);

    // Tall plump golden cob with checkerboard 3D kernel shading
    fillEllipse(g, 16, 13, 4.8, 9.6, (x, y, dx, dy) => {
      const checker = (x + y) % 2 === 0;
      if (dx < -0.3 && dy < 0.15) return checker ? Y_H : Y_L;
      if (dx > 0.35) return Y_D;
      return checker ? Y_L : Y_M;
    });

    // Peeling leafy green husks wrapping both sides with folds
    for (let y = 12; y <= 27; y++) {
      const t = (y - 12) / 15;
      const spread = Math.round(Math.sin(t * 2.2) * 3.2);
      for (let x = 10 - spread; x <= 14; x++) {
        if (y > 16 || x < 12) {
          setPx(g, x, y, x <= 10 - spread + 1 ? G_H : x < 13 ? G_L : G_M);
        }
      }
      for (let x = 18; x <= 22 + spread; x++) {
        if (y > 16 || x > 20) {
          setPx(g, x, y, x >= 21 + spread ? G_D : G_M);
        }
      }
    }
    for (let y = 20; y <= 28; y++) {
      setPx(g, 14, y, G_L); setPx(g, 15, y, G_L); setPx(g, 16, y, G_M); setPx(g, 17, y, G_D);
    }

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 8);
  }

  function buildLabu() {
    const g = makeGrid();
    const O_S = '#fff0d1', O_H = '#ffd080', O_L = '#ff9838', O_M = '#f26d1d', O_D = '#c94c10';
    const W_L = '#b87a42', W_D = '#8f5526';
    const G_L = '#6be062', G_M = '#47b849';

    // Thick woody stem + curling green tendril
    for (let y = 6; y <= 10; y++) {
      setPx(g, 15, y, W_L);
      setPx(g, 16, y, W_D);
    }
    setPx(g, 17, 7, G_M); setPx(g, 18, 6, G_L); setPx(g, 19, 6, G_L);
    setPx(g, 20, 7, G_M); setPx(g, 19, 8, G_M);

    // Wide ribbed 3D pumpkin body
    fillEllipse(g, 16, 19.5, 10.6, 8.2, (x, y, dx, dy) => {
      const rib =
        Math.abs(x - 10) <= 0.45 ||
        Math.abs(x - 15.5) <= 0.45 ||
        Math.abs(x - 21) <= 0.45;
      if (rib && y > 12 && y < 27) return O_D;
      if (dx < -0.2 && dy < -0.05) return O_L;
      if (dx > 0.45 || dy > 0.48) return O_D;
      return O_M;
    });

    // Warm glossy highlights along each sun-facing lobe
    setPx(g, 8, 16, O_H); setPx(g, 8, 17, O_H);
    setPx(g, 12, 14, O_S); setPx(g, 12, 15, O_H); setPx(g, 13, 15, O_H);
    setPx(g, 18, 15, O_H);

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 12);
  }

  function buildTerong() {
    const g = makeGrid();
    const P_S = '#ffffff', P_H = '#d7a6f7', P_L = '#a864d4', P_M = '#7e36ab', P_D = '#571e7d';
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

    // Plump curved glossy eggplant body (y: 9..28)
    for (let y = 9; y <= 28; y++) {
      const t = (y - 9) / 19;
      const cx = 15 + Math.sin(t * 2.2) * 2.3;
      const rx = 3.0 + t * 4.2 - Math.pow(Math.max(0, t - 0.76) * 3.8, 2);
      for (let x = Math.round(cx - rx); x <= Math.round(cx + rx); x++) {
        const dx = (x - cx) / Math.max(1, rx);
        let col = P_M;
        if (dx < -0.28) col = P_L;
        if (dx > 0.36 || y > 26) col = P_D;
        if (dx > 0.65 && y < 25) col = P_L; // bounce rim
        g[y][x] = col;
      }
    }
    // Crisp specular glossy highlight streak
    setPx(g, 13, 14, P_S);
    setPx(g, 13, 15, P_S);
    setPx(g, 13, 16, P_H);
    setPx(g, 14, 17, P_H);
    setPx(g, 14, 18, P_H);
    setPx(g, 14, 19, P_L);

    // Layered green calyx cap & curved stem
    const cap = [
      [15, 4, G_H], [16, 4, G_L], [14, 5, G_L], [15, 5, G_H], [16, 5, G_M],
      [13, 6, G_L], [14, 6, G_L], [15, 6, G_M], [16, 6, G_D],
      [11, 7, G_L], [12, 7, G_L], [13, 7, G_M], [14, 7, G_L], [15, 7, G_M], [16, 7, G_M], [17, 7, G_D],
      [10, 8, G_M], [11, 8, G_L], [13, 8, G_D], [15, 8, G_M], [17, 8, G_D], [18, 8, G_D],
      [11, 9, G_D], [14, 9, G_M], [17, 9, G_D],
    ];
    for (const [x, y, c] of cap) setPx(g, x, y, c);

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 8);
  }

  function buildSawi() {
    const g = makeGrid();
    const W_H = '#ffffff', W_M = '#eef5ea', W_D = '#bcccb2';
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

    // Ruffled green leaves fanning outward
    fillEllipse(g, 10, 11, 5.2, 5.8, (_, __, dx, dy) => (dx < -0.2 ? G_H : dy > 0.35 ? G_D : G_L));
    fillEllipse(g, 22, 11, 5.2, 5.8, (_, __, dx, dy) => (dx < -0.1 ? G_L : dy > 0.35 ? G_D : G_M));
    fillEllipse(g, 16, 9, 6.2, 5.8, (_, __, dx, dy) => (dx < -0.25 ? G_H : dy > 0.42 ? G_D : G_L));

    // Ribbed porcelain-white bok-choy base petioles
    fillEllipse(g, 16, 21.5, 5.6, 6.5, (x, _, dx, dy) => {
      if (Math.abs(x - 13) <= 0.4 || Math.abs(x - 19) <= 0.4) return W_D;
      if (dx < -0.22) return W_H;
      if (dx > 0.35 || dy > 0.45) return W_D;
      return W_M;
    });

    // Veins up into the leaves
    setPx(g, 16, 13, W_H); setPx(g, 16, 12, W_M); setPx(g, 16, 11, G_H);
    setPx(g, 12, 14, W_M); setPx(g, 20, 14, W_D);

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 9);
  }

  function buildKentang() {
    const g = makeGrid();
    const K_H = '#f0c28b', K_L = '#d9a066', K_M = '#b87a42', K_D = '#8f5526';
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

    // Upright green sprout stem + leaves + tiny blossom at top
    for (let y = 7; y <= 16; y++) {
      setPx(g, 16, y, G_M);
    }
    fillEllipse(g, 11.5, 11, 3.4, 2.0, (_, __, dx) => (dx < 0 ? G_H : G_M));
    fillEllipse(g, 20.5, 12, 3.4, 2.0, (_, __, dx) => (dx < 0 ? G_M : G_D));
    setPx(g, 16, 3, '#ffffff'); setPx(g, 15, 4, '#ffffff'); setPx(g, 17, 4, '#ffffff');
    setPx(g, 16, 5, '#ffffff'); setPx(g, 16, 4, '#ffe052');

    // Baby potato tucked behind right
    fillEllipse(g, 21.5, 23, 4.4, 3.6, (_, __, dx, dy) => (dx < -0.2 ? K_L : dy > 0.35 ? K_D : K_M));

    // Hero speckled potato tuber in foreground
    fillEllipse(g, 14, 22, 8.4, 5.8, (_, __, dx, dy) => {
      if (dx < -0.3 && dy < -0.1) return K_L;
      if (dx > 0.35 || dy > 0.42) return K_D;
      return K_M;
    });
    // Specular highlight & potato "eyes"
    setPx(g, 10, 18, K_H); setPx(g, 11, 18, K_H); setPx(g, 10, 19, K_H);
    setPx(g, 12, 22, K_D); setPx(g, 16, 20, K_D); setPx(g, 18, 24, K_D); setPx(g, 9, 23, K_D);

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 12);
  }

  function buildPaprika() {
    const g = makeGrid();
    const R_H = '#ff9999', R_L = '#ff5c5c', R_M = '#e62e2e', R_D = '#ad1a24';
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';

    // Curved green stem
    setPx(g, 16, 4, G_H); setPx(g, 17, 4, G_L);
    setPx(g, 15, 5, G_L); setPx(g, 16, 5, G_M);
    setPx(g, 15, 6, G_M); setPx(g, 16, 6, G_D);
    setPx(g, 13, 7, G_L); setPx(g, 14, 7, G_L); setPx(g, 15, 7, G_M); setPx(g, 16, 7, G_M); setPx(g, 17, 7, G_D);

    // 3 plump lobed pepper shoulders
    fillEllipse(g, 11, 17.5, 4.8, 7.8, (_, __, dx, dy) => (dx < -0.25 && dy < 0.05 ? R_L : dy > 0.48 ? R_D : R_M));
    fillEllipse(g, 21, 17.5, 4.8, 7.8, (_, __, dx, dy) => (dx > 0.3 || dy > 0.48 ? R_D : R_M));
    fillEllipse(g, 16, 18, 4.8, 8.2, (_, __, dx, dy) => {
      if (dx < -0.25 && dy < 0.1) return R_L;
      if (dx > 0.42 || dy > 0.5) return R_D;
      return R_M;
    });

    // Deep lobe creases + sharp glossy white highlights
    for (let y = 11; y <= 24; y++) {
      setPx(g, 12, y, R_D);
      setPx(g, 19, y, R_D);
    }
    setPx(g, 9, 13, '#ffffff');
    setPx(g, 9, 14, '#ffffff');
    setPx(g, 10, 14, R_H);
    setPx(g, 15, 13, R_H);
    setPx(g, 15, 14, '#ffffff');

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 11);
  }

  // ==========================================
  // GROWTH STAGE SPRITES (0, 1 [3 types], 2) — 32x32
  // ==========================================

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
      setPx(g, 10, 17, '#b8f4ff'); // 1px dewdrop
    } else if (type === 'vine') {
      const pts = [
        [16, 25, G_D], [16, 24, G_M], [15, 23, G_M], [14, 22, G_L],
        [15, 20, G_L], [17, 20, G_M], [18, 19, G_H], [19, 18, G_L],
        [20, 19, G_D], [19, 20, G_D], [12, 21, G_H], [13, 20, G_L],
      ];
      for (const [x, y, c] of pts) setPx(g, x, y, c);
      setPx(g, 18, 18, '#b8f4ff'); // 1px dewdrop
    } else {
      for (let y = 14; y <= 25; y++) {
        setPx(g, 16, y, y < 19 ? G_M : G_D);
      }
      setPx(g, 13, 16, G_H); setPx(g, 14, 16, G_L); setPx(g, 15, 16, G_M);
      setPx(g, 17, 15, G_M); setPx(g, 18, 15, G_L); setPx(g, 19, 15, G_H);
      setPx(g, 15, 13, G_H); setPx(g, 16, 13, G_L);
      setPx(g, 19, 14, '#b8f4ff'); // 1px dewdrop
    }

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 7);
  }

  function buildYoungShoot(accentHex) {
    const g = makeGrid();
    const G_H = '#8ce878', G_L = '#6be062', G_M = '#47b849', G_D = '#2b8a3e';
    for (let y = 14; y <= 27; y++) {
      setPx(g, 15, y, G_M); setPx(g, 16, y, G_D);
    }
    fillEllipse(g, 11, 17, 4.2, 2.8, (_, __, dx) => (dx < 0 ? G_H : G_M));
    fillEllipse(g, 21, 17, 4.2, 2.8, (_, __, dx) => (dx < 0 ? G_M : G_D));
    fillEllipse(g, 16, 12, 4.0, 3.2, (_, __, ___, dy) => (dy < 0 ? G_L : G_M));
    // Bud color hint of the maturing vegetable
    setPx(g, 15, 12, accentHex);
    setPx(g, 16, 12, accentHex);
    setPx(g, 15, 13, accentHex);

    applyColoredOutline(g, smartOutline);
    return renderGridToCanvas(g, true, 8);
  }

  // ==========================================
  // UI TOOL & AVATAR SPRITES
  // ==========================================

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
        sawi: '#eef5ea',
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
