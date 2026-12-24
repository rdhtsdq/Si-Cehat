(function (root) {
  'use strict';

  const { VEGETABLE_MAP } = root.KebunGizi;

  const LOGICAL_W = 480;
  const LOGICAL_H = 270;

  const GRID_COLS = 4;
  const GRID_ROWS = 3;
const PLOT_W = 44;
const PLOT_H = 30;
const PLOT_GAP_X = 8;
const PLOT_GAP_Y = 7;

const GRID_TOTAL_W = GRID_COLS * PLOT_W + (GRID_COLS - 1) * PLOT_GAP_X; // 200
const GRID_TOTAL_H = GRID_ROWS * PLOT_H + (GRID_ROWS - 1) * PLOT_GAP_Y; // 104
const GRID_X0 = Math.floor((LOGICAL_W - GRID_TOTAL_W) / 2); // 140
const GRID_Y0 = 104;

function makeOffscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

function drawPixelTree(ctx, x, y, type) {
  // Trunk
  ctx.fillStyle = '#6e4121';
  ctx.fillRect(x - 2, y - 8, 4, 9);
  ctx.fillStyle = '#4d2b13';
  ctx.fillRect(x + 1, y - 8, 1, 9);

  if (type === 'pine') {
    const tiers = [
      [x - 8, y - 10, 16, 4, '#246635'],
      [x - 6, y - 14, 12, 4, '#2f7f41'],
      [x - 4, y - 18, 8, 4, '#419c4d'],
      [x - 2, y - 21, 4, 3, '#5bc25b'],
    ];
    for (const [tx, ty, tw, th, col] of tiers) {
      ctx.fillStyle = col;
      ctx.fillRect(tx, ty, tw, th);
    }
  } else {
    // Oak canopy
    ctx.fillStyle = '#246635';
    ctx.fillRect(x - 8, y - 17, 16, 10);
    ctx.fillStyle = '#369447';
    ctx.fillRect(x - 7, y - 19, 14, 9);
    ctx.fillStyle = '#5ac458';
    ctx.fillRect(x - 5, y - 20, 9, 5);
  }
}

function drawStaticBackground() {
  const { canvas, ctx } = makeOffscreen(LOGICAL_W, LOGICAL_H);

  // 1. Banded pixel sky
  const skyBands = [
    [0, 24, '#56b4e9'],
    [24, 24, '#6fc5f0'],
    [48, 22, '#8ed8f8'],
    [70, 20, '#b5e8fc'],
    [90, 14, '#d9f4ff'],
  ];
  for (const [y, h, col] of skyBands) {
    ctx.fillStyle = col;
    ctx.fillRect(0, y, LOGICAL_W, h);
  }

  // Pixel Sun in top-left/mid sky area
  ctx.fillStyle = '#ffe58f';
  ctx.fillRect(86, 18, 18, 18);
  ctx.fillStyle = '#ffd147';
  ctx.fillRect(88, 20, 14, 14);
  ctx.fillStyle = '#fff8c9';
  ctx.fillRect(90, 22, 6, 6);

  // 2. Layered rolling hills
  ctx.fillStyle = '#7ec46c';
  for (let x = 0; x < LOGICAL_W; x += 2) {
    const h = Math.round(76 + Math.sin(x * 0.022) * 8 + Math.cos(x * 0.045) * 4);
    ctx.fillRect(x, h, 2, LOGICAL_H - h);
  }
  ctx.fillStyle = '#5fae53';
  for (let x = 0; x < LOGICAL_W; x += 2) {
    const h = Math.round(86 + Math.sin(x * 0.03 + 1.4) * 6);
    ctx.fillRect(x, h, 2, LOGICAL_H - h);
  }

  // Meadow ground + subtle pixel grass tufts
  ctx.fillStyle = '#73bf56';
  ctx.fillRect(0, 94, LOGICAL_W, LOGICAL_H - 94);
  ctx.fillStyle = '#62ad48';
  for (let y = 100; y < LOGICAL_H; y += 10) {
    for (let x = (y % 20 === 0 ? 6 : 14); x < LOGICAL_W; x += 26) {
      ctx.fillRect(x, y, 3, 2);
      ctx.fillRect(x + 2, y - 1, 1, 1);
    }
  }

  // Horizon trees (pine & oak)
  drawPixelTree(ctx, 22, 88, 'pine');
  drawPixelTree(ctx, 44, 92, 'oak');
  drawPixelTree(ctx, 118, 88, 'pine');
  drawPixelTree(ctx, 354, 88, 'oak');
  drawPixelTree(ctx, 448, 92, 'pine');
  drawPixelTree(ctx, 466, 94, 'oak');

  // 3. Red-roofed wooden barn (left background)
  const bx = 54;
  const by = 60;
  // Roof
  ctx.fillStyle = '#ad2a24';
  ctx.fillRect(bx - 3, by + 6, 46, 8);
  ctx.fillStyle = '#d94136';
  ctx.fillRect(bx + 2, by + 2, 36, 6);
  ctx.fillRect(bx + 8, by, 24, 3);
  // Walls
  ctx.fillStyle = '#c47c41';
  ctx.fillRect(bx, by + 14, 40, 24);
  ctx.fillStyle = '#9e5d2a';
  ctx.fillRect(bx + 34, by + 14, 6, 24);
  // Barn door with white cross
  ctx.fillStyle = '#733f1b';
  ctx.fillRect(bx + 12, by + 21, 16, 17);
  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(bx + 12, by + 21, 16, 1);
  ctx.fillRect(bx + 12, by + 21, 1, 17);
  ctx.fillRect(bx + 27, by + 21, 1, 17);
  ctx.fillRect(bx + 19, by + 21, 2, 17);

  // Windmill tower base (right background; blades animated dynamically)
  const wx = 398;
  const wy = 56;
  ctx.fillStyle = '#b5723c';
  ctx.fillRect(wx - 8, wy + 10, 16, 30);
  ctx.fillStyle = '#8f5226';
  ctx.fillRect(wx + 3, wy + 10, 5, 30);
  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(wx - 4, wy + 18, 8, 6);
  ctx.fillStyle = '#d94136';
  ctx.fillRect(wx - 9, wy + 6, 18, 5);
  ctx.fillRect(wx - 6, wy + 3, 12, 3);

  // Cobblestone path leading to garden
  const stones = [
    [224, 218, 12, 6], [240, 220, 14, 7], [228, 228, 15, 7],
    [244, 232, 12, 6], [230, 240, 14, 7], [246, 244, 13, 6],
    [232, 252, 15, 7], [245, 258, 14, 6],
  ];
  for (const [sx, sy, sw, sh] of stones) {
    ctx.fillStyle = '#9ca8a0';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = '#c8d1c9';
    ctx.fillRect(sx + 1, sy + 1, sw - 3, sh - 3);
  }

  // Wooden water barrel next to garden (left)
  ctx.fillStyle = '#9e5d2a';
  ctx.fillRect(108, 144, 16, 20);
  ctx.fillStyle = '#c47c41';
  ctx.fillRect(110, 145, 10, 18);
  ctx.fillStyle = '#4e5963';
  ctx.fillRect(108, 149, 16, 2);
  ctx.fillRect(108, 158, 16, 2);
  ctx.fillStyle = '#4cb5f5';
  ctx.fillRect(110, 145, 12, 3);

    // Wooden garden sign on right
    ctx.fillStyle = '#733f1b';
    ctx.fillRect(356, 146, 4, 22);
    ctx.fillStyle = '#d99e62';
    ctx.fillRect(344, 134, 28, 14);
    ctx.fillStyle = '#8f5526';
    ctx.fillRect(344, 134, 28, 1);
    ctx.fillRect(344, 147, 28, 1);
    // Pixel sprout emblem + pixel text bars on sign
    ctx.fillStyle = '#2f7f41';
    ctx.fillRect(348, 141, 2, 3);
    ctx.fillRect(347, 139, 2, 2);
    ctx.fillRect(349, 138, 2, 2);
    ctx.fillStyle = '#6e3d19';
    ctx.fillRect(353, 138, 15, 2);
    ctx.fillRect(353, 142, 11, 2);
  // Tiny pixel flower beside sign
  ctx.fillStyle = '#ffcf40';
  ctx.fillRect(342, 162, 3, 3);
  ctx.fillStyle = '#ff7d9d';
  ctx.fillRect(365, 161, 3, 3);

  // Perimeter wooden fence around the 4x3 garden bed
  const fx = GRID_X0 - 8;
  const fy = GRID_Y0 - 8;
  const fw = GRID_TOTAL_W + 16;
  const fh = GRID_TOTAL_H + 16;
  // Soft garden bed grass border
  ctx.fillStyle = '#8fd46c';
  ctx.fillRect(fx, fy, fw, fh);
  // Top & bottom fence rails
  ctx.fillStyle = '#b5723c';
  ctx.fillRect(fx, fy, fw, 3);
  ctx.fillRect(fx, fy + fh - 3, fw, 3);
  ctx.fillRect(fx, fy, 3, fh);
  ctx.fillRect(fx + fw - 3, fy, 3, fh);
  // Fence posts
  ctx.fillStyle = '#d99e62';
  for (let px = fx; px <= fx + fw - 4; px += 22) {
    ctx.fillRect(px, fy - 3, 4, 7);
    ctx.fillRect(px, fy + fh - 4, 4, 7);
  }

  return canvas;
}

function buildSoilTile(watered) {
  const { canvas, ctx } = makeOffscreen(PLOT_W, PLOT_H);
  // Frame rim
  ctx.fillStyle = watered ? '#4c2b14' : '#7c4c24';
  ctx.fillRect(0, 0, PLOT_W, PLOT_H);

  // Base soil
  ctx.fillStyle = watered ? '#693d1f' : '#ba7f49';
  ctx.fillRect(2, 2, PLOT_W - 4, PLOT_H - 4);

  // Horizontal tilled furrows
  ctx.fillStyle = watered ? '#542f16' : '#9c6232';
  for (let y = 7; y < PLOT_H - 4; y += 6) {
    ctx.fillRect(4, y, PLOT_W - 8, 2);
  }

  // Texture pebbles / moisture highlights
  const specks = [
    [6, 5], [14, 10], [27, 5], [35, 11],
    [9, 17], [21, 22], [32, 18], [38, 24],
  ];
  ctx.fillStyle = watered ? '#804f2c' : '#d69c65';
  for (const [sx, sy] of specks) {
    ctx.fillRect(sx, sy, 2, 1);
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

    this.clouds = [
      { x: 30, y: 16, w: 36, speed: 5.5 },
      { x: 185, y: 10, w: 44, speed: 4.0 },
      { x: 330, y: 22, w: 32, speed: 6.2 },
    ];

    this.butterflies = [
      { x: 120, y: 120, vx: 18, vy: 8, variant: 0, phase: 0 },
      { x: 320, y: 145, vx: -16, vy: 10, variant: 1, phase: 1.5 },
      { x: 240, y: 95, vx: 14, vy: -9, variant: 2, phase: 3.1 },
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
    const cy = p.y + p.h / 2 + 2;
    const colors = ['#7c4c24', '#9c6232', '#d69c65', '#522e12'];
    for (let i = 0; i < 14; i++) {
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const speed = 18 + Math.random() * 30;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 14,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        g: 75,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2,
        color: colors[i % colors.length],
        kind: 'dirt',
      });
    }
  }

  spawnWaterParticles(plotIndex) {
    const p = this.getPlotRect(plotIndex);
    const cx = p.x + p.w / 2;
    const cy = p.y + 4;
    const colors = ['#4cb5f5', '#8ce0ff', '#ffffff', '#268bd2'];
    for (let i = 0; i < 16; i++) {
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy - Math.random() * 10,
        vx: (Math.random() - 0.5) * 24,
        vy: 15 + Math.random() * 28,
        g: 60,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
        size: 2,
        color: colors[i % colors.length],
        kind: 'water',
      });
    }
  }

  spawnHarvestParticles(plotIndex, points) {
    const p = this.getPlotRect(plotIndex);
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2 - 4;
    const colors = ['#ffe052', '#ffffff', '#ffcf40', '#ff8a2b'];
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.2;
      const speed = 22 + Math.random() * 34;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 12,
        g: 42,
        life: 0.65 + Math.random() * 0.25,
        maxLife: 0.9,
        size: i % 3 === 0 ? 3 : 2,
        color: colors[i % colors.length],
        kind: 'star',
      });
    }
    this.floatingTexts.push({
      x: cx,
      y: cy - 6,
      text: `+${points} Poin Gizi`,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  update(dt, reducedMotion = false) {
    const step = Math.max(0, Math.min(dt, 0.05));
    this.time += step;

    if (!reducedMotion) {
      for (const c of this.clouds) {
        c.x += c.speed * step;
        if (c.x > LOGICAL_W + 20) c.x = -c.w - 10;
      }

      for (const b of this.butterflies) {
        b.phase += step * 8;
        b.x += b.vx * step;
        b.y += (b.vy + Math.sin(this.time * 2.5 + b.phase) * 10) * step;
        if (b.x < 70) {
          b.x = 70;
          b.vx = Math.abs(b.vx);
        } else if (b.x > LOGICAL_W - 70) {
          b.x = LOGICAL_W - 70;
          b.vx = -Math.abs(b.vx);
        }
        if (b.y < 76) {
          b.y = 76;
          b.vy = Math.abs(b.vy);
        } else if (b.y > 210) {
          b.y = 210;
          b.vy = -Math.abs(b.vy);
        }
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
      ft.y -= 16 * step;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  render(plots, reducedMotion = false) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // Static layered scene
    ctx.drawImage(this.bgCanvas, 0, 0);

    // Drifting pixel clouds
    for (const c of this.clouds) {
      const cx = Math.round(c.x);
      const cy = Math.round(c.y);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx, cy + 4, c.w, 6);
      ctx.fillRect(cx + 6, cy, c.w - 14, 6);
      ctx.fillStyle = '#dceff7';
      ctx.fillRect(cx + 2, cy + 9, c.w - 4, 2);
    }

    // Rotating Windmill Blades (at x=398, y=66)
    this._drawWindmillBlades(ctx, 398, 66, reducedMotion ? 0 : this.time * 1.1);

    // 12 Garden Plots (4x3 grid)
    for (let i = 0; i < plots.length; i++) {
      const plot = plots[i];
      const rect = this.getPlotRect(i);
      const soil = plot.watered ? this.wetSoil : this.drySoil;
      ctx.drawImage(soil, rect.x, rect.y);

      // Hover highlight
      if (i === this.hoveredPlot) {
        ctx.fillStyle = 'rgba(255, 240, 175, 0.22)';
        ctx.fillRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
        ctx.fillStyle = '#ffe58f';
        // Crisp 4-corner pixel markers
        ctx.fillRect(rect.x, rect.y, 5, 2);
        ctx.fillRect(rect.x, rect.y, 2, 5);
        ctx.fillRect(rect.x + rect.w - 5, rect.y, 5, 2);
        ctx.fillRect(rect.x + rect.w - 2, rect.y, 2, 5);
        ctx.fillRect(rect.x, rect.y + rect.h - 2, 5, 2);
        ctx.fillRect(rect.x, rect.y + rect.h - 5, 2, 5);
        ctx.fillRect(rect.x + rect.w - 5, rect.y + rect.h - 2, 5, 2);
        ctx.fillRect(rect.x + rect.w - 2, rect.y + rect.h - 5, 2, 5);
      }

      if (plot.vegId) {
        const veg = VEGETABLE_MAP[plot.vegId];
        if (veg) {
          const sprite = this.sprites.getCropSprite(veg, plot.stage);
          // Subtle wind sway for stage >= 1
          const swayX =
            !reducedMotion && plot.stage >= 1
              ? Math.round(Math.sin(this.time * 2.6 + i * 0.9) * 1)
              : 0;
          const sx = rect.x + Math.floor((rect.w - sprite.width) / 2) + swayX;
          const sy = rect.y + rect.h - sprite.height - 2;
          ctx.drawImage(sprite, sx, sy);

          // Twinkling harvest ready stars on stage 3
          if (plot.stage === 3) {
            const blink = reducedMotion || Math.floor((this.time * 3 + i) % 2) === 0;
            if (blink) {
              this._drawSparkle(ctx, rect.x + 8, rect.y + 5, '#fff8c9');
              this._drawSparkle(ctx, rect.x + rect.w - 9, rect.y + 8, '#ffe052');
            }
          }
        }
      }
    }

    // Butterflies
    for (const b of this.butterflies) {
      const frame = Math.abs(Math.floor(b.phase)) % 2;
      const spr = this.sprites.butterflies[b.variant][frame];
      ctx.drawImage(spr, Math.round(b.x), Math.round(b.y));
    }

    // Particles
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // Floating "+Poin Gizi" text
    for (const ft of this.floatingTexts) {
      const x = Math.round(ft.x);
      const y = Math.round(ft.y);
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#522e12';
      ctx.fillText(ft.text, x + 1, y + 1);
      ctx.fillStyle = '#ffe58f';
      ctx.fillText(ft.text, x, y);
    }
  }

  _drawSparkle(ctx, cx, cy, col) {
    ctx.fillStyle = col;
    ctx.fillRect(cx, cy - 2, 1, 5);
    ctx.fillRect(cx - 2, cy, 5, 1);
  }

  _drawWindmillBlades(ctx, cx, cy, angle) {
    for (let b = 0; b < 4; b++) {
      const a = angle + (b * Math.PI) / 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      // Draw pixelated blade segments along arm
      for (let r = 2; r <= 19; r++) {
        const px = Math.round(cx + dx * r);
        const py = Math.round(cy + dy * r);
        ctx.fillStyle = '#7c4c24';
        ctx.fillRect(px, py, 2, 2);
        if (r >= 6) {
          const sx = Math.round(px - dy * 2.5);
          const sy = Math.round(py + dx * 2.5);
          ctx.fillStyle = '#fff9ec';
          ctx.fillRect(sx, sy, 3, 3);
        }
      }
    }
    ctx.fillStyle = '#522e12';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    ctx.fillStyle = '#ffe052';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
  }
}

  root.KebunGizi = Object.assign(root.KebunGizi || {}, {
    GardenRenderer,
    LOGICAL_W,
    LOGICAL_H,
    GRID_COLS,
    GRID_ROWS,
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
