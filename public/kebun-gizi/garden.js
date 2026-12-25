(function (root) {
  'use strict';

  const { VEGETABLE_MAP, ArtEngine } = root.KebunGizi;

  // Mobile-first HD Portrait Garden (720 x 840, 2x detail) with 3x4 generous squircle plots
  const LOGICAL_W = 720;
  const LOGICAL_H = 840;

  const GRID_COLS = 3;
  const GRID_ROWS = 4;
  const PLOT_W = 172;
  const PLOT_H = 112;
  const PLOT_GAP_X = 24;
  const PLOT_GAP_Y = 24;

  const GRID_TOTAL_W = GRID_COLS * PLOT_W + (GRID_COLS - 1) * PLOT_GAP_X; // 564
  const GRID_TOTAL_H = GRID_ROWS * PLOT_H + (GRID_ROWS - 1) * PLOT_GAP_Y; // 520
  const GRID_X0 = Math.floor((LOGICAL_W - GRID_TOTAL_W) / 2); // 78
  const GRID_Y0 = 208;

  function makeOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  }

  function drawPixelTree(ctx, x, y, type) {
    // Ground contact shadow
    ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
    ctx.fillRect(x - 16, y, 32, 5);
    ctx.fillRect(x - 12, y + 5, 24, 2);

    // Textured bark trunk with root flare
    ctx.fillStyle = '#4d2b13';
    ctx.fillRect(x - 5, y - 20, 10, 22);
    ctx.fillStyle = '#7c4824';
    ctx.fillRect(x - 4, y - 20, 7, 21);
    ctx.fillStyle = '#a36437';
    ctx.fillRect(x - 3, y - 19, 2, 18);
    ctx.fillStyle = '#63371a';
    ctx.fillRect(x - 6, y - 2, 12, 3);

    if (type === 'pine') {
      const tiers = [
        [x - 21, y - 24, 42, 8, '#1b5029', '#256b37', '#328744'],
        [x - 17, y - 32, 34, 8, '#236333', '#2f7f41', '#45a34f'],
        [x - 13, y - 40, 26, 8, '#2f7f41', '#43a34e', '#65ca62'],
        [x - 9, y - 48, 18, 8, '#3f994b', '#5cc25c', '#8ce878'],
        [x - 5, y - 55, 10, 7, '#58bf58', '#7be072', '#a8f296'],
        [x - 2, y - 60, 4, 5, '#8ce878', '#b8f5a6', '#b8f5a6'],
      ];
      for (const [tx, ty, tw, th, dark, mid, light] of tiers) {
        ctx.fillStyle = dark;
        ctx.fillRect(tx, ty + 2, tw, th - 2);
        ctx.fillStyle = mid;
        ctx.fillRect(tx + 1, ty, tw - 3, th - 2);
        ctx.fillStyle = light;
        ctx.fillRect(tx + 2, ty, Math.max(2, Math.floor(tw * 0.45)), 3);
        // Subtle serrated branch fringe
        ctx.fillStyle = dark;
        for (let bx = tx + 2; bx < tx + tw - 2; bx += 6) {
          ctx.fillRect(bx, ty + th, 3, 2);
        }
      }
    } else {
      // Rounded layered oak canopy
      ctx.fillStyle = '#194d27';
      ctx.fillRect(x - 21, y - 40, 42, 22);
      ctx.fillRect(x - 17, y - 46, 34, 30);

      ctx.fillStyle = '#29753a';
      ctx.fillRect(x - 20, y - 42, 39, 21);
      ctx.fillRect(x - 16, y - 48, 31, 26);

      ctx.fillStyle = '#42a34c';
      ctx.fillRect(x - 17, y - 45, 31, 16);
      ctx.fillRect(x - 12, y - 50, 22, 12);

      ctx.fillStyle = '#6bd165';
      ctx.fillRect(x - 14, y - 47, 20, 9);
      ctx.fillRect(x - 8, y - 50, 12, 5);

      ctx.fillStyle = '#a3f092';
      ctx.fillRect(x - 11, y - 47, 9, 4);
      ctx.fillRect(x - 5, y - 49, 5, 2);

      // Leaf cluster texture accents
      ctx.fillStyle = '#1d592d';
      ctx.fillRect(x + 8, y - 34, 6, 4);
      ctx.fillRect(x - 14, y - 28, 5, 3);
      ctx.fillStyle = '#8ce878';
      ctx.fillRect(x + 2, y - 42, 4, 3);
      ctx.fillRect(x - 16, y - 38, 4, 3);
    }
  }

  function drawBush(ctx, x, y, berryColor) {
    ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
    ctx.fillRect(x - 16, y + 4, 32, 4);

    ctx.fillStyle = '#1b5029';
    ctx.fillRect(x - 17, y - 8, 34, 14);
    ctx.fillRect(x - 13, y - 13, 26, 17);

    ctx.fillStyle = '#308541';
    ctx.fillRect(x - 15, y - 10, 29, 13);
    ctx.fillRect(x - 11, y - 15, 22, 13);

    ctx.fillStyle = '#57bf58';
    ctx.fillRect(x - 11, y - 14, 18, 7);
    ctx.fillRect(x - 6, y - 16, 10, 4);

    ctx.fillStyle = '#8ce878';
    ctx.fillRect(x - 8, y - 14, 8, 3);

    if (berryColor) {
      const berries = [
        [x - 9, y - 6],
        [x + 4, y - 8],
        [x + 2, y - 1],
        [x - 3, y - 3],
      ];
      for (const [bx, by] of berries) {
        ctx.fillStyle = '#2d241c';
        ctx.fillRect(bx, by, 4, 4);
        ctx.fillStyle = berryColor;
        ctx.fillRect(bx, by, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, by, 1, 1);
      }
    }
  }

  function drawWildflower(ctx, x, y, petalCol, centerCol = '#ffe052') {
    // Stem + tiny side leaves
    ctx.fillStyle = '#267335';
    ctx.fillRect(x, y, 2, 7);
    ctx.fillStyle = '#47b849';
    ctx.fillRect(x - 3, y + 3, 3, 2);
    ctx.fillRect(x + 2, y + 4, 3, 2);

    // 4-petal pixel flower
    ctx.fillStyle = petalCol;
    ctx.fillRect(x - 3, y - 2, 8, 2);
    ctx.fillRect(x, y - 5, 2, 8);
    ctx.fillStyle = centerCol;
    ctx.fillRect(x, y - 2, 2, 2);
  }

  function squircleDist(x, y, cx, cy, rx, ry, power = 3.6) {
    const dx = Math.abs(x - cx) / rx;
    const dy = Math.abs(y - cy) / ry;
    return Math.pow(dx, power) + Math.pow(dy, power);
  }

  function drawStaticBackground() {
    const { canvas, ctx } = makeOffscreen(LOGICAL_W, LOGICAL_H);

    // 1. Morning sky smooth pixel bands
    const skyBands = [
      [0, 20, '#4ca9e3'],
      [20, 20, '#5bb7eb'],
      [40, 20, '#6ec5f2'],
      [60, 20, '#7fd0f7'],
      [80, 20, '#94dcfa'],
      [100, 18, '#aae5fc'],
      [118, 18, '#c2eefc'],
      [136, 18, '#d8f5ff'],
      [154, 16, '#eafaff'],
    ];
    for (const [y, h, col] of skyBands) {
      ctx.fillStyle = col;
      ctx.fillRect(0, y, LOGICAL_W, h);
    }

    // Warm pixel sun with layered halo & rays
    ctx.fillStyle = 'rgba(255, 243, 184, 0.25)';
    ctx.fillRect(560, 12, 68, 68);
    ctx.fillStyle = 'rgba(255, 243, 184, 0.42)';
    ctx.fillRect(568, 20, 52, 52);
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(574, 26, 40, 40);
    ctx.fillStyle = '#ffd147';
    ctx.fillRect(578, 30, 32, 32);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(582, 34, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(584, 36, 6, 6);

    // 2. Layered rolling hills (2px crisp steps)
    ctx.fillStyle = '#97d6a7';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(116 + Math.sin(x * 0.01 + 0.6) * 14 + Math.cos(x * 0.02) * 6);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }
    ctx.fillStyle = '#7ac268';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(136 + Math.sin(x * 0.0125) * 12 + Math.cos(x * 0.025) * 6);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }
    ctx.fillStyle = '#5fae53';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(154 + Math.sin(x * 0.016 + 1.4) * 8);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }

    // Lush meadow base with detailed grass tufts
    ctx.fillStyle = '#73bf56';
    ctx.fillRect(0, 164, LOGICAL_W, LOGICAL_H - 164);
    for (let y = 180; y < LOGICAL_H; y += 26) {
      for (let x = y % 52 === 0 ? 16 : 40; x < LOGICAL_W; x += 50) {
        ctx.fillStyle = '#5da844';
        ctx.fillRect(x, y, 6, 3);
        ctx.fillRect(x + 2, y - 3, 2, 3);
        ctx.fillStyle = '#8ad669';
        ctx.fillRect(x + 4, y - 2, 2, 2);
      }
    }

    // Horizon trees (2x coordinates)
    drawPixelTree(ctx, 44, 160, 'pine');
    drawPixelTree(ctx, 108, 166, 'oak');
    drawPixelTree(ctx, 228, 156, 'pine');
    drawPixelTree(ctx, 492, 156, 'oak');
    drawPixelTree(ctx, 608, 166, 'pine');
    drawPixelTree(ctx, 676, 160, 'oak');

    // Perimeter shrubs & flowers
    drawBush(ctx, 40, 256, '#ff6b7a');
    drawBush(ctx, 680, 256, '#ffd147');
    drawBush(ctx, 36, 708, '#ff8ad4');
    drawBush(ctx, 684, 708, '#ff6b7a');

    const flowers = [
      [28, 348, '#ffffff'], [32, 464, '#ffe052'], [26, 588, '#ff7d9d'],
      [692, 360, '#ff7d9d'], [688, 492, '#ffffff'], [694, 604, '#c78ef0'],
      [152, 788, '#ffffff'], [240, 808, '#ff7d9d'], [484, 804, '#ffe052'],
      [568, 784, '#c78ef0'],
    ];
    for (const [fx, fy, col] of flowers) {
      drawWildflower(ctx, fx, fy, col);
    }

    // Detailed wooden watering barrel tucked on top-left edge
    ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
    ctx.fillRect(14, 204, 38, 6);
    ctx.fillStyle = '#522e12';
    ctx.fillRect(16, 168, 34, 38);
    ctx.fillStyle = '#8f5226';
    ctx.fillRect(18, 170, 30, 34);
    ctx.fillStyle = '#c47c41';
    ctx.fillRect(21, 171, 20, 32);
    ctx.fillStyle = '#dea066';
    ctx.fillRect(24, 171, 6, 32);
    // Vertical barrel stave lines
    ctx.fillStyle = '#6b3b16';
    ctx.fillRect(28, 172, 2, 31);
    ctx.fillRect(38, 172, 2, 31);
    // Metallic iron hoops + rivets
    ctx.fillStyle = '#3c464f';
    ctx.fillRect(18, 180, 30, 4);
    ctx.fillRect(18, 194, 30, 4);
    ctx.fillStyle = '#8293a1';
    ctx.fillRect(22, 180, 12, 2);
    ctx.fillRect(22, 194, 12, 2);
    // Water surface inside barrel
    ctx.fillStyle = '#268bd2';
    ctx.fillRect(21, 171, 24, 7);
    ctx.fillStyle = '#4cb5f5';
    ctx.fillRect(22, 172, 22, 5);
    ctx.fillStyle = '#9ee2ff';
    ctx.fillRect(24, 173, 10, 2);

    // Cobblestone walkway leading to gate at bottom
    const stones = [
      [324, 764, 30, 12], [364, 768, 30, 12],
      [316, 784, 32, 14], [358, 788, 32, 14],
      [324, 808, 30, 14], [364, 812, 30, 14],
    ];
    for (const [sx, sy, sw, sh] of stones) {
      ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
      ctx.fillRect(sx + 2, sy + sh - 1, sw, 4);
      ctx.fillStyle = '#6b7870';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = '#9aa8a0';
      ctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);
      ctx.fillStyle = '#cad6cd';
      ctx.fillRect(sx + 3, sy + 2, sw - 8, sh - 6);
      ctx.fillStyle = '#eaf2ec';
      ctx.fillRect(sx + 4, sy + 2, sw - 12, 2);
    }

    // Squircle garden clearing & wooden perimeter fence
    const fx = GRID_X0 - 30;
    const fy = GRID_Y0 - 24;
    const fw = GRID_TOTAL_W + 60; // 624
    const fh = GRID_TOTAL_H + 48; // 568
    const fcx = fx + fw / 2;
    const fcy = fy + fh / 2;
    const frx = fw / 2;
    const fry = fh / 2;
    const gateLeft = Math.floor(LOGICAL_W / 2) - 44;
    const gateRight = Math.floor(LOGICAL_W / 2) + 44;

    for (let y = fy - 4; y <= fy + fh + 8; y++) {
      for (let x = fx - 4; x <= fx + fw + 4; x++) {
        const d = squircleDist(x, y, fcx, fcy, frx, fry, 4.8);
        const isGateGap = y > fcy + fry * 0.78 && x > gateLeft && x < gateRight;

        if (d <= 1.0) {
          if (d >= 0.89 && !isGateGap) {
            let col;
            if (d > 0.975 || d < 0.902) {
              col = '#522c10';
            } else if (y < fcy && d < 0.94) {
              col = (x + y) % 16 === 0 ? '#f0c28b' : '#e0a263';
            } else if (d > 0.955) {
              col = '#78441c';
            } else {
              col = (x % 18 === 0) ? '#b57038' : '#9e5d2a';
            }
            ctx.fillStyle = col;
            ctx.fillRect(x, y, 1, 1);
          } else {
            const speckA = x % 28 === 8 && y % 24 === 8;
            const speckB = x % 28 === 10 && y % 24 === 7;
            const lightSpeck = x % 44 === 16 && y % 36 === 14;
            ctx.fillStyle = speckA || speckB ? '#76ba52' : lightSpeck ? '#99db74' : '#88cf63';
            ctx.fillRect(x, y, 1, 1);
          }
        } else if (d <= 1.04 && y > fcy) {
          ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    const drawPost = (cxp, cyp) => {
      const px = Math.round(cxp) - 6;
      const py = Math.round(cyp) - 10;
      ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
      ctx.fillRect(px + 2, py + 17, 12, 3);
      ctx.fillStyle = '#522c10';
      ctx.fillRect(px, py, 12, 18);
      ctx.fillStyle = '#9e5d2a';
      ctx.fillRect(px + 2, py + 2, 8, 14);
      ctx.fillStyle = '#c47c41';
      ctx.fillRect(px + 2, py + 2, 6, 12);
      ctx.fillStyle = '#f0c28b';
      ctx.fillRect(px + 2, py + 2, 8, 4);
      ctx.fillStyle = '#fff0cc';
      ctx.fillRect(px + 3, py + 2, 4, 2);
    };

    const rTarget = 0.945;
    const yOnCurve = (xPos) => {
      const rem = rTarget - Math.pow(Math.abs(xPos - fcx) / frx, 4.8);
      return rem > 0 ? fry * Math.pow(rem, 1 / 4.8) : 0;
    };
    const xOnCurve = (yPos) => {
      const rem = rTarget - Math.pow(Math.abs(yPos - fcy) / fry, 4.8);
      return rem > 0 ? frx * Math.pow(rem, 1 / 4.8) : 0;
    };
    for (let px = fx + 52; px <= fx + fw - 52; px += 68) {
      const dy = yOnCurve(px);
      drawPost(px, fcy - dy);
      if (px < gateLeft - 12 || px > gateRight + 12) {
        drawPost(px, fcy + dy);
      }
    }
    for (let py = fy + 76; py <= fy + fh - 76; py += 88) {
      const dx = xOnCurve(py);
      drawPost(fcx - dx, py);
      drawPost(fcx + dx, py);
    }
    drawPost(gateLeft - 4, fcy + yOnCurve(gateLeft - 4));
    drawPost(gateRight + 4, fcy + yOnCurve(gateRight + 4));

    return canvas;
  }

  function buildSoilTile(watered) {
    const { canvas, ctx } = makeOffscreen(PLOT_W, PLOT_H);
    const cx = (PLOT_W - 1) / 2;
    const cy = (PLOT_H - 4) / 2;
    const rx = (PLOT_W - 4) / 2;
    const ry = (PLOT_H - 6) / 2;
    const maxYByX = new Array(PLOT_W).fill(-1);

    for (let y = 0; y < PLOT_H - 2; y++) {
      for (let x = 0; x < PLOT_W; x++) {
        const d = squircleDist(x, y, cx, cy, rx, ry, 3.2);
        if (d > 1.0) continue;
        if (y > maxYByX[x]) maxYByX[x] = y;

        let col;
        if (d > 0.90) {
          col = watered ? '#301809' : '#522c12';
        } else if (d > 0.78) {
          const topLight = y < cy;
          col = watered
            ? topLight ? '#693d1f' : '#42220d'
            : topLight ? '#c28249' : '#784821';
        } else if (d > 0.67 && y < cy) {
          col = watered ? '#4f2910' : '#9c6230';
        } else {
          col = watered ? '#633719' : '#b87d47';
          // 4 sculpted horizontal soil furrows
          const onFurrow =
            (y === 24 || y === 25 || y === 46 || y === 47 || y === 68 || y === 69 || y === 88 || y === 89) &&
            d < 0.62;
          const onRidge =
            (y === 22 || y === 23 || y === 44 || y === 45 || y === 66 || y === 67 || y === 86 || y === 87) &&
            d < 0.6;
          if (onFurrow) {
            col = watered ? '#45240e' : '#945b2c';
          } else if (onRidge) {
            col = watered ? '#7a4825' : '#d19760';
          } else if ((x * 7 + y * 13) % 29 === 0) {
            col = watered ? '#542e14' : '#a86f3c';
          }
        }
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Crisp ground shadow beneath plot lip
    ctx.fillStyle = 'rgba(43, 27, 18, 0.25)';
    for (let x = 6; x < PLOT_W - 6; x++) {
      if (maxYByX[x] >= 0) {
        ctx.fillRect(x, Math.min(PLOT_H - 2, maxYByX[x] + 1), 1, 2);
      }
    }

    // Pebble / moisture sheen flecks
    const specks = [
      [34, 24], [72, 34], [112, 26], [136, 42],
      [40, 62], [88, 82], [124, 68], [140, 80],
      [56, 52], [104, 54],
    ];
    for (const [sx, sy] of specks) {
      ctx.fillStyle = watered ? '#7fbde8' : '#e3ae76';
      ctx.fillRect(sx, sy, 3, 2);
      if (watered) {
        ctx.fillStyle = '#d4f1ff';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }
    return canvas;
  }

  function buildHoverSquircle() {
    const { canvas, ctx } = makeOffscreen(PLOT_W, PLOT_H);
    const cx = (PLOT_W - 1) / 2;
    const cy = (PLOT_H - 4) / 2;
    const rx = (PLOT_W - 4) / 2;
    const ry = (PLOT_H - 6) / 2;

    for (let y = 0; y < PLOT_H - 2; y++) {
      for (let x = 0; x < PLOT_W; x++) {
        const d = squircleDist(x, y, cx, cy, rx, ry, 3.2);
        if (d <= 0.78) {
          ctx.fillStyle = 'rgba(255, 240, 175, 0.22)';
          ctx.fillRect(x, y, 1, 1);
        } else if (d > 0.85 && d <= 1.03) {
          const inCornerZone =
            Math.abs(x - cx) > rx * 0.45 && Math.abs(y - cy) > ry * 0.35;
          if (inCornerZone) {
            ctx.fillStyle = d > 0.96 ? '#fff6c2' : '#ffe58f';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
    return canvas;
  }

  class GardenRenderer {
    constructor(canvas, sprites) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = LOGICAL_W;
      this.canvas.height = LOGICAL_H;
      this.ctx.imageSmoothingEnabled = false;
      this.sprites = sprites;

      this.bgCanvas = drawStaticBackground();
      this.drySoil = buildSoilTile(false);
      this.wetSoil = buildSoilTile(true);
      this.hoverOverlay = buildHoverSquircle();

      this.clouds = [
        { x: 60, y: 28, w: 84, speed: 4.0 },
        { x: 330, y: 20, w: 96, speed: 3.0 },
        { x: 510, y: 48, w: 68, speed: 4.6 },
      ];

      this.particles = [];
      this.floatingTexts = [];
      this.hoveredPlot = -1;
      this.time = 0;
    }

    getPlotRect(index) {
      const col = index % GRID_COLS;
      const row = Math.floor(index / GRID_COLS);
      return {
        x: GRID_X0 + col * (PLOT_W + PLOT_GAP_X),
        y: GRID_Y0 + row * (PLOT_H + PLOT_GAP_Y),
        w: PLOT_W,
        h: PLOT_H,
      };
    }

    hitTestPlot(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return -1;
      const lx = ((clientX - rect.left) / rect.width) * LOGICAL_W;
      const ly = ((clientY - rect.top) / rect.height) * LOGICAL_H;

      for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
        const p = this.getPlotRect(i);
        if (lx >= p.x && lx <= p.x + p.w && ly >= p.y && ly <= p.y + p.h) {
          return i;
        }
      }
      return -1;
    }

    spawnPlantParticles(plotIndex) {
      const p = this.getPlotRect(plotIndex);
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2 + 8;
      const colors = ['#7c4c24', '#9c6232', '#d69c65', '#522e12'];
      for (let i = 0; i < 16; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = 44 + Math.random() * 68;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 48,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          g: 160,
          life: 0.45 + Math.random() * 0.25,
          size: 5,
          color: colors[i % colors.length],
        });
      }
    }

    spawnWaterParticles(plotIndex) {
      const p = this.getPlotRect(plotIndex);
      const cx = p.x + p.w / 2;
      const cy = p.y + 16;
      const colors = ['#4cb5f5', '#8ce0ff', '#ffffff', '#268bd2'];
      for (let i = 0; i < 18; i++) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 76,
          y: cy - Math.random() * 24,
          vx: (Math.random() - 0.5) * 52,
          vy: 36 + Math.random() * 64,
          g: 128,
          life: 0.45 + Math.random() * 0.2,
          size: 5,
          color: colors[i % colors.length],
        });
      }
    }

    spawnHarvestParticles(plotIndex, points, cropLabel) {
      const p = this.getPlotRect(plotIndex);
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2 - 8;
      const colors = ['#ffe052', '#ffffff', '#ffcf40', '#ff8a2b'];
      for (let i = 0; i < 22; i++) {
        const angle = (Math.PI * 2 * i) / 22 + Math.random() * 0.2;
        const speed = 52 + Math.random() * 76;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 28,
          g: 92,
          life: 0.65 + Math.random() * 0.25,
          size: i % 3 === 0 ? 7 : 5,
          color: colors[i % colors.length],
        });
      }
      this.floatingTexts.push({
        x: cx,
        y: cy - 14,
        text: `+${points} ★`,
        life: 1.15,
      });
    }

    update(dt, reducedMotion = false) {
      const step = Math.max(0, Math.min(dt, 0.05));
      this.time += step;

      if (!reducedMotion) {
        for (const c of this.clouds) {
          c.x += c.speed * step;
          if (c.x > LOGICAL_W + 40) c.x = -c.w - 20;
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= step;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy += pt.g * step;
        pt.x += pt.vx * step;
        pt.y += pt.vy * step;
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= step;
        ft.y -= 36 * step;
        if (ft.life <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }
    }

    render(plots, reducedMotion = false) {
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.bgCanvas, 0, 0);

      // Soft multi-puff pixel clouds
      for (const c of this.clouds) {
        const cx = Math.round(c.x);
        const cy = Math.round(c.y);
        ctx.fillStyle = '#dceff7';
        ctx.fillRect(cx + 4, cy + 18, c.w - 8, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, cy + 8, c.w, 12);
        ctx.fillRect(cx + 10, cy + 2, c.w - 24, 12);
        ctx.fillRect(cx + 22, cy - 2, Math.floor(c.w * 0.36), 8);
        ctx.fillStyle = '#f2faff';
        ctx.fillRect(cx + 6, cy + 16, c.w - 12, 3);
      }

      // Animated water shimmer in left barrel
      if (reducedMotion || Math.floor(this.time * 2) % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(30, 174, 6, 2);
      } else {
        ctx.fillStyle = '#d4f1ff';
        ctx.fillRect(34, 175, 5, 2);
      }

      // 12 Garden Plots (3x4 portrait grid)
      for (let i = 0; i < plots.length; i++) {
        const plot = plots[i];
        const rect = this.getPlotRect(i);
        const soil = plot.watered ? this.wetSoil : this.drySoil;
        ctx.drawImage(soil, rect.x, rect.y);

        if (i === this.hoveredPlot) {
          ctx.drawImage(this.hoverOverlay, rect.x, rect.y);
        }

        if (plot.vegId) {
          const veg = VEGETABLE_MAP[plot.vegId];
          if (veg) {
            const swayX =
              !reducedMotion && plot.stage >= 1
                ? Math.round(Math.sin(this.time * 2.5 + i * 0.9) * 2.8)
                : 0;

            if (plot.stage === 3 && ArtEngine) {
              // Mature harvestable crop: unified Dapur Nusantara illustration!
              const bobY = !reducedMotion
                ? Math.sin(this.time * 3.2 + i) * 3.2
                : 0;
              const cx = rect.x + rect.w / 2 + swayX;
              const cy = rect.y + rect.h / 2 - 8 + bobY;

              // Ground contact shadow
              ctx.save();
              ctx.fillStyle = 'rgba(43, 27, 18, 0.28)';
              ctx.beginPath();
              ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h - 22, 40, 12, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.imageSmoothingEnabled = true;
              ArtEngine.drawIngredient(ctx, veg.id, cx, cy, 0.88, 0);
              ctx.restore();
              ctx.imageSmoothingEnabled = false;

              // Twinkling harvest-ready stars
              const blink = reducedMotion || Math.floor((this.time * 3 + i) % 2) === 0;
              if (blink) {
                this._drawSparkle(ctx, rect.x + 28, rect.y + 20, '#fff8c9');
                this._drawSparkle(ctx, rect.x + rect.w - 28, rect.y + 28, '#ffe052');
              }
            } else {
              // Stages 0-2: crisp 64x64 HD pixel seed mound -> sprout -> young shoot
              const sprite = this.sprites.getGrowthSprite(veg, plot.stage);
              const drawSize = 88;
              const sx = Math.round(rect.x + (rect.w - drawSize) / 2 + swayX);
              const sy = Math.round(rect.y + rect.h - drawSize - 8);
              ctx.drawImage(sprite, sx, sy, drawSize, drawSize);
            }
          }
        }
      }

      // Particles
      for (const pt of this.particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(pt.size), Math.round(pt.size));
      }

      // Floating harvest feedback text
      for (const ft of this.floatingTexts) {
        const x = Math.round(ft.x);
        const y = Math.round(ft.y);
        ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#4a2416';
        ctx.fillText(ft.text, x + 2, y + 2);
        ctx.fillStyle = '#ffe58f';
        ctx.fillText(ft.text, x, y);
      }
    }

    _drawSparkle(ctx, cx, cy, col) {
      ctx.fillStyle = col;
      ctx.fillRect(cx - 1, cy - 6, 3, 13);
      ctx.fillRect(cx - 6, cy - 1, 13, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 1, cy - 1, 3, 3);
    }
  }

  root.KebunGizi = Object.assign(root.KebunGizi || {}, {
    GardenRenderer,
    LOGICAL_W,
    LOGICAL_H,
    GRID_COLS,
    GRID_ROWS,
    GRID_X0,
    GRID_Y0,
    PLOT_W,
    PLOT_H,
    PLOT_GAP_X,
    PLOT_GAP_Y,
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
