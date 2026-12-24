(function (root) {
  'use strict';

  const { VEGETABLE_MAP } = root.KebunGizi;

  const LOGICAL_W = 480;
  const LOGICAL_H = 270;

  const GRID_COLS = 4;
  const GRID_ROWS = 3;
  const PLOT_W = 54;
  const PLOT_H = 34;
  const PLOT_GAP_X = 10;
  const PLOT_GAP_Y = 8;

  const GRID_TOTAL_W = GRID_COLS * PLOT_W + (GRID_COLS - 1) * PLOT_GAP_X; // 246
  const GRID_TOTAL_H = GRID_ROWS * PLOT_H + (GRID_ROWS - 1) * PLOT_GAP_Y; // 118
  const GRID_X0 = Math.floor((LOGICAL_W - GRID_TOTAL_W) / 2); // 117
  const GRID_Y0 = 92;

  function makeOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  }

  function drawPixelTree(ctx, x, y, type) {
    // Soft ground shadow under tree
    ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
    ctx.fillRect(x - 7, y, 15, 3);

    // Sculpted trunk
    ctx.fillStyle = '#7c4824';
    ctx.fillRect(x - 2, y - 9, 4, 10);
    ctx.fillStyle = '#4d2b13';
    ctx.fillRect(x + 1, y - 9, 1, 10);

    if (type === 'pine') {
      const tiers = [
        [x - 9, y - 11, 18, 4, '#205c30'],
        [x - 7, y - 15, 14, 4, '#2c783e'],
        [x - 5, y - 19, 10, 4, '#3d994a'],
        [x - 3, y - 23, 6, 4, '#59bf59'],
        [x - 1, y - 25, 2, 2, '#8ce878'],
      ];
      for (const [tx, ty, tw, th, col] of tiers) {
        ctx.fillStyle = col;
        ctx.fillRect(tx, ty, tw, th);
      }
    } else {
      // Multi-shaded oak canopy
      ctx.fillStyle = '#205c30';
      ctx.fillRect(x - 9, y - 19, 18, 11);
      ctx.fillStyle = '#338c44';
      ctx.fillRect(x - 8, y - 21, 16, 10);
      ctx.fillStyle = '#57c255';
      ctx.fillRect(x - 6, y - 22, 11, 6);
      ctx.fillStyle = '#8ce878';
      ctx.fillRect(x - 4, y - 21, 5, 2);
    }
  }

  function drawBush(ctx, x, y, berryColor) {
    ctx.fillStyle = 'rgba(43, 27, 18, 0.2)';
    ctx.fillRect(x - 7, y + 2, 15, 2);
    ctx.fillStyle = '#246635';
    ctx.fillRect(x - 7, y - 4, 14, 7);
    ctx.fillStyle = '#389649';
    ctx.fillRect(x - 6, y - 6, 12, 6);
    ctx.fillStyle = '#5ec45c';
    ctx.fillRect(x - 4, y - 7, 7, 3);
    if (berryColor) {
      ctx.fillStyle = berryColor;
      ctx.fillRect(x - 3, y - 3, 2, 2);
      ctx.fillRect(x + 2, y - 4, 2, 2);
      ctx.fillRect(x + 1, y - 1, 2, 2);
    }
  }

  function drawWildflower(ctx, x, y, petalCol, centerCol = '#ffe052') {
    ctx.fillStyle = '#338c44';
    ctx.fillRect(x, y, 1, 3);
    ctx.fillStyle = petalCol;
    ctx.fillRect(x - 1, y - 1, 3, 1);
    ctx.fillRect(x, y - 2, 1, 3);
    ctx.fillStyle = centerCol;
    ctx.fillRect(x, y - 1, 1, 1);
  }

  function squircleDist(x, y, cx, cy, rx, ry, power = 3.6) {
    const dx = Math.abs(x - cx) / rx;
    const dy = Math.abs(y - cy) / ry;
    return Math.pow(dx, power) + Math.pow(dy, power);
  }

  function drawStaticBackground() {
    const { canvas, ctx } = makeOffscreen(LOGICAL_W, LOGICAL_H);

    // 1. Crisp banded morning sky
    const skyBands = [
      [0, 22, '#53b2e8'],
      [22, 22, '#6ec5f2'],
      [44, 20, '#8dd8fa'],
      [64, 18, '#b4eafc'],
      [82, 14, '#dbf5ff'],
    ];
    for (const [y, h, col] of skyBands) {
      ctx.fillStyle = col;
      ctx.fillRect(0, y, LOGICAL_W, h);
    }

    // Warm sun with soft halo tucked cleanly between HUD cards
    ctx.fillStyle = 'rgba(255, 243, 184, 0.38)';
    ctx.fillRect(118, 12, 24, 24);
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(121, 15, 18, 18);
    ctx.fillStyle = '#ffd147';
    ctx.fillRect(123, 17, 14, 14);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(125, 19, 6, 6);

    // 2. Distant hazy ridge + layered rolling hills
    ctx.fillStyle = '#97d6a7';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(64 + Math.sin(x * 0.017 + 0.8) * 7 + Math.cos(x * 0.033) * 3);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }
    ctx.fillStyle = '#7ac268';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(74 + Math.sin(x * 0.022) * 7 + Math.cos(x * 0.044) * 3);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }
    ctx.fillStyle = '#5fae53';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(83 + Math.sin(x * 0.029 + 1.5) * 5);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }

    // Lush meadow base
    ctx.fillStyle = '#73bf56';
    ctx.fillRect(0, 88, LOGICAL_W, LOGICAL_H - 88);
    ctx.fillStyle = '#64b049';
    for (let y = 94; y < LOGICAL_H; y += 11) {
      for (let x = y % 22 === 0 ? 8 : 18; x < LOGICAL_W; x += 24) {
        ctx.fillRect(x, y, 3, 2);
        ctx.fillRect(x + 2, y - 1, 1, 1);
      }
    }

    // Distant wooden pasture rail behind horizon bushes (left & right wings only)
    ctx.fillStyle = '#9e5d2a';
    ctx.fillRect(10, 77, 94, 2);
    ctx.fillRect(10, 81, 94, 2);
    ctx.fillRect(376, 77, 94, 2);
    ctx.fillRect(376, 81, 94, 2);
    ctx.fillStyle = '#c47c41';
    for (let px = 14; px <= 98; px += 18) ctx.fillRect(px, 74, 3, 12);
    for (let px = 382; px <= 466; px += 18) ctx.fillRect(px, 74, 3, 12);

    // Horizon trees framing the garden cleanly (no houses/buildings)
    drawPixelTree(ctx, 24, 83, 'pine');
    drawPixelTree(ctx, 48, 86, 'oak');
    drawPixelTree(ctx, 78, 82, 'pine');
    drawPixelTree(ctx, 134, 80, 'oak');
    drawPixelTree(ctx, 348, 80, 'pine');
    drawPixelTree(ctx, 398, 83, 'oak');
    drawPixelTree(ctx, 434, 86, 'pine');
    drawPixelTree(ctx, 458, 84, 'oak');

    // Cozy perimeter shrubs & blooming meadow flowers
    drawBush(ctx, 90, 96, '#ff6b7a');
    drawBush(ctx, 388, 96, '#ffd147');
    drawBush(ctx, 64, 178, null);
    drawBush(ctx, 416, 176, '#ff8ad4');

    const flowers = [
      [34, 126, '#ffffff'], [42, 134, '#ff7d9d'], [72, 168, '#ffe052'],
      [39, 206, '#c78ef0'], [88, 212, '#ffffff'], [404, 126, '#ff7d9d'],
      [438, 146, '#ffffff'], [428, 198, '#c78ef0'], [392, 208, '#ffe052'],
      [182, 232, '#ffffff'], [296, 230, '#ff7d9d'], [148, 246, '#ffe052'],
    ];
    for (const [fx, fy, col] of flowers) {
      drawWildflower(ctx, fx, fy, col);
    }

    // Wooden watering barrel & small tin bucket on the left
    ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
    ctx.fillRect(72, 157, 22, 4);
    ctx.fillStyle = '#8f5226';
    ctx.fillRect(74, 136, 18, 22);
    ctx.fillStyle = '#c47c41';
    ctx.fillRect(76, 137, 12, 20);
    ctx.fillStyle = '#e0a263';
    ctx.fillRect(78, 138, 4, 18);
    ctx.fillStyle = '#4e5963';
    ctx.fillRect(74, 142, 18, 2);
    ctx.fillRect(74, 151, 18, 2);
    ctx.fillStyle = '#4cb5f5';
    ctx.fillRect(76, 137, 14, 3);
    ctx.fillStyle = '#b8f0ff';
    ctx.fillRect(78, 138, 6, 1);
    // Tiny bucket beside barrel
    ctx.fillStyle = '#758594';
    ctx.fillRect(94, 150, 8, 7);
    ctx.fillStyle = '#a2b2bf';
    ctx.fillRect(95, 151, 4, 5);

    // Sculpted wooden "KEBUN GIZI" sign & flower planter on the right
    ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
    ctx.fillRect(386, 160, 26, 4);
    ctx.fillStyle = '#6e3d19';
    ctx.fillRect(397, 142, 4, 19);
    ctx.fillStyle = '#e0a263';
    ctx.fillRect(384, 127, 30, 16);
    ctx.fillStyle = '#c47c41';
    ctx.fillRect(385, 128, 28, 14);
    ctx.fillStyle = '#8f5226';
    ctx.fillRect(384, 127, 30, 1);
    ctx.fillRect(384, 142, 30, 1);
    // Pixel sprout emblem + crisp sign text stripes
    ctx.fillStyle = '#246635';
    ctx.fillRect(388, 135, 2, 4);
    ctx.fillRect(387, 132, 2, 3);
    ctx.fillRect(390, 132, 2, 2);
    ctx.fillStyle = '#5c3114';
    ctx.fillRect(394, 132, 16, 2);
    ctx.fillRect(394, 136, 12, 2);
    drawWildflower(ctx, 386, 159, '#ff7d9d');
    drawWildflower(ctx, 409, 158, '#ffffff');

    // Cobblestone walkway leading smoothly to garden gate
    const stones = [
      [226, 224, 14, 6], [244, 226, 14, 6],
      [222, 233, 15, 7], [241, 235, 15, 7],
      [225, 244, 14, 7], [243, 246, 15, 6],
      [223, 255, 16, 7], [243, 256, 16, 7],
    ];
    for (const [sx, sy, sw, sh] of stones) {
      ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
      ctx.fillRect(sx + 1, sy + sh - 1, sw, 2);
      ctx.fillStyle = '#8f9c94';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = '#c8d4cb';
      ctx.fillRect(sx + 1, sy + 1, sw - 3, sh - 3);
      ctx.fillStyle = '#e4ede6';
      ctx.fillRect(sx + 2, sy + 1, sw - 6, 1);
    }

    // Squircle-shaped fertile meadow garden clearing + curved perimeter wooden fence
    const fx = GRID_X0 - 12;
    const fy = GRID_Y0 - 10;
    const fw = GRID_TOTAL_W + 24; // 270
    const fh = GRID_TOTAL_H + 20; // 138
    const fcx = fx + fw / 2;
    const fcy = fy + fh / 2;
    const frx = fw / 2;
    const fry = fh / 2;
    const gateLeft = Math.floor(LOGICAL_W / 2) - 18;
    const gateRight = Math.floor(LOGICAL_W / 2) + 18;

    for (let y = fy - 2; y <= fy + fh + 4; y++) {
      for (let x = fx - 2; x <= fx + fw + 2; x++) {
        const d = squircleDist(x, y, fcx, fcy, frx, fry, 4.6);
        const isGateGap = y > fcy + fry * 0.72 && x > gateLeft && x < gateRight;

        if (d <= 1.0) {
          if (d >= 0.86 && !isGateGap) {
            // Wooden fence rail hugging the squircle perimeter
            const isTop = y < fcy && d < 0.93;
            ctx.fillStyle = isTop ? '#e0a263' : d > 0.95 ? '#6e3d19' : '#9e5d2a';
            ctx.fillRect(x, y, 1, 1);
          } else {
            // Fertile soft green lawn inside squircle garden
            const speck = x % 14 === 4 && y % 12 === 4;
            ctx.fillStyle = speck ? '#7bbf56' : '#88cf63';
            ctx.fillRect(x, y, 1, 1);
          }
        } else if (d <= 1.05 && y > fcy) {
          ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // Fence posts seated directly along the squircle rail contour & gate opening
    const drawPost = (cxp, cyp) => {
      const px = Math.round(cxp) - 3;
      const py = Math.round(cyp) - 5;
      ctx.fillStyle = '#6e3d19';
      ctx.fillRect(px, py, 6, 9);
      ctx.fillStyle = '#c47c41';
      ctx.fillRect(px + 1, py + 1, 4, 7);
      ctx.fillStyle = '#f0c28b';
      ctx.fillRect(px + 1, py + 1, 4, 2);
    };
    const rTarget = Math.pow(0.93, 4.6);
    const yOnCurve = (xPos) => {
      const rem = rTarget - Math.pow(Math.abs(xPos - fcx) / frx, 4.6);
      return rem > 0 ? fry * Math.pow(rem, 1 / 4.6) : 0;
    };
    const xOnCurve = (yPos) => {
      const rem = rTarget - Math.pow(Math.abs(yPos - fcy) / fry, 4.6);
      return rem > 0 ? frx * Math.pow(rem, 1 / 4.6) : 0;
    };
    for (let px = fx + 18; px <= fx + fw - 18; px += 28) {
      const dy = yOnCurve(px);
      drawPost(px, fcy - dy);
      if (px < gateLeft - 6 || px > gateRight + 6) {
        drawPost(px, fcy + dy);
      }
    }
    for (const sy of [fcy - 22, fcy + 16]) {
      const dx = xOnCurve(sy);
      drawPost(fcx - dx, sy);
      drawPost(fcx + dx, sy);
    }
    drawPost(gateLeft - 2, fcy + yOnCurve(gateLeft - 2));
    drawPost(gateRight + 2, fcy + yOnCurve(gateRight + 2));

    return canvas;
  }

  function buildSoilTile(watered) {
    const { canvas, ctx } = makeOffscreen(PLOT_W, PLOT_H);
    const cx = (PLOT_W - 1) / 2;
    const cy = (PLOT_H - 2) / 2;
    const rx = (PLOT_W - 2) / 2;
    const ry = (PLOT_H - 3) / 2;

    // Track bottom-most pixel per column to draw an organic shadow hugging the squircle
    const maxYByX = new Array(PLOT_W).fill(-1);

    for (let y = 0; y < PLOT_H - 1; y++) {
      for (let x = 0; x < PLOT_W; x++) {
        const d = squircleDist(x, y, cx, cy, rx, ry, 3.2);
        if (d > 1.0) continue;
        if (y > maxYByX[x]) maxYByX[x] = y;

        let col;
        if (d > 0.87) {
          // Crisp dark outer edge of squircle planter bed
          col = watered ? '#361c0b' : '#5e3416';
        } else if (d > 0.74) {
          // Sculpted curved wooden/earth rim with sunlit top arc
          const topLight = y < cy;
          if (watered) {
            col = topLight ? '#693d1f' : '#4a2811';
          } else {
            col = topLight ? '#b87a42' : '#7c4c24';
          }
        } else if (d > 0.62 && y < cy) {
          // Soft inner recessed soil bevel along upper curve
          col = watered ? '#522c12' : '#9e6533';
        } else {
          // Base fertile soil inside squircle
          col = watered ? '#693c1c' : '#bd824b';

          // Tilted organic furrows neatly inside inner zone
          const onFurrow = (y === 9 || y === 16 || y === 23) && d < 0.58;
          const onRidge = (y === 8 || y === 15 || y === 22) && d < 0.55;
          if (onFurrow) {
            col = watered ? '#4d2911' : '#9c6232';
          } else if (onRidge) {
            col = watered ? '#7d4a26' : '#cf955e';
          }
        }

        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Soft drop shadow hugging the squircle bottom edge
    ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
    for (let x = 2; x < PLOT_W - 2; x++) {
      if (maxYByX[x] >= 0) {
        ctx.fillRect(x, Math.min(PLOT_H - 1, maxYByX[x] + 1), 1, 1);
      }
    }

    // Soil crumbles / hydrated blue droplets safely inside inner curve
    const specks = [
      [11, 7], [21, 12], [35, 7], [42, 13],
      [13, 20], [26, 25], [38, 20], [43, 24],
    ];
    ctx.fillStyle = watered ? '#7fbde8' : '#e0aa72';
    for (const [sx, sy] of specks) {
      ctx.fillRect(sx, sy, 2, 1);
    }
    return canvas;
  }

  function buildHoverSquircle() {
    const { canvas, ctx } = makeOffscreen(PLOT_W, PLOT_H);
    const cx = (PLOT_W - 1) / 2;
    const cy = (PLOT_H - 2) / 2;
    const rx = (PLOT_W - 2) / 2;
    const ry = (PLOT_H - 3) / 2;

    for (let y = 0; y < PLOT_H - 1; y++) {
      for (let x = 0; x < PLOT_W; x++) {
        const d = squircleDist(x, y, cx, cy, rx, ry, 3.2);
        if (d <= 0.78) {
          ctx.fillStyle = 'rgba(255, 240, 175, 0.22)';
          ctx.fillRect(x, y, 1, 1);
        } else if (d > 0.84 && d <= 1.04) {
          const inCornerZone =
            Math.abs(x - cx) > rx * 0.45 && Math.abs(y - cy) > ry * 0.35;
          if (inCornerZone) {
            ctx.fillStyle = '#ffe58f';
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
        { x: 112, y: 14, w: 38, speed: 2.0 },
        { x: 256, y: 10, w: 46, speed: 1.5 },
        { x: 378, y: 20, w: 34, speed: 2.2 },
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
          x: cx + (Math.random() - 0.5) * 16,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          g: 75,
          life: 0.45 + Math.random() * 0.25,
          size: 2,
          color: colors[i % colors.length],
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
          x: cx + (Math.random() - 0.5) * 28,
          y: cy - Math.random() * 10,
          vx: (Math.random() - 0.5) * 24,
          vy: 15 + Math.random() * 28,
          g: 60,
          life: 0.45 + Math.random() * 0.2,
          size: 2,
          color: colors[i % colors.length],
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
          size: i % 3 === 0 ? 3 : 2,
          color: colors[i % colors.length],
        });
      }
      this.floatingTexts.push({
        x: cx,
        y: cy - 6,
        text: `+${points} Poin Gizi`,
        life: 1.25,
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

      // Static layered meadow & farm bed scene
      ctx.drawImage(this.bgCanvas, 0, 0);

      // Soft pixel clouds
      for (const c of this.clouds) {
        const cx = Math.round(c.x);
        const cy = Math.round(c.y);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, cy + 4, c.w, 6);
        ctx.fillRect(cx + 6, cy, c.w - 14, 6);
        ctx.fillStyle = '#dceff7';
        ctx.fillRect(cx + 2, cy + 9, c.w - 4, 2);
      }

      // Subtle animated water shimmer in left oak barrel
      if (reducedMotion || Math.floor(this.time * 2) % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(83, 138, 3, 1);
      }

      // 12 Garden Plots (4x3 raised beds)
      for (let i = 0; i < plots.length; i++) {
        const plot = plots[i];
        const rect = this.getPlotRect(i);
        const soil = plot.watered ? this.wetSoil : this.drySoil;
        ctx.drawImage(soil, rect.x, rect.y);

        // Hover highlight following squircle curve
        if (i === this.hoveredPlot) {
          ctx.drawImage(this.hoverOverlay, rect.x, rect.y);
        }

        if (plot.vegId) {
          const veg = VEGETABLE_MAP[plot.vegId];
          if (veg) {
            const sprite = this.sprites.getCropSprite(veg, plot.stage);
            const swayX =
              !reducedMotion && plot.stage >= 1
                ? Math.round(Math.sin(this.time * 2.5 + i * 0.9) * 1)
                : 0;
            const sx = rect.x + Math.floor((rect.w - sprite.width) / 2) + swayX;
            const sy = rect.y + rect.h - sprite.height - 2;
            ctx.drawImage(sprite, sx, sy);

            // Twinkling harvest ready stars on stage 3
            if (plot.stage === 3) {
              const blink = reducedMotion || Math.floor((this.time * 3 + i) % 2) === 0;
              if (blink) {
                this._drawSparkle(ctx, rect.x + 9, rect.y + 5, '#fff8c9');
                this._drawSparkle(ctx, rect.x + rect.w - 10, rect.y + 8, '#ffe052');
              }
            }
          }
        }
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
