(function (root) {
  'use strict';

  const { VEGETABLE_MAP, ArtEngine } = root.KebunGizi;

  // Mobile-first Portrait Garden (360 x 420) with 3x4 generous squircle plots
  const LOGICAL_W = 360;
  const LOGICAL_H = 420;

  const GRID_COLS = 3;
  const GRID_ROWS = 4;
  const PLOT_W = 86;
  const PLOT_H = 56;
  const PLOT_GAP_X = 12;
  const PLOT_GAP_Y = 12;

  const GRID_TOTAL_W = GRID_COLS * PLOT_W + (GRID_COLS - 1) * PLOT_GAP_X; // 282
  const GRID_TOTAL_H = GRID_ROWS * PLOT_H + (GRID_ROWS - 1) * PLOT_GAP_Y; // 260
  const GRID_X0 = Math.floor((LOGICAL_W - GRID_TOTAL_W) / 2); // 39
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
    ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
    ctx.fillRect(x - 8, y, 16, 3);

    ctx.fillStyle = '#7c4824';
    ctx.fillRect(x - 2, y - 10, 4, 11);
    ctx.fillStyle = '#4d2b13';
    ctx.fillRect(x + 1, y - 10, 1, 11);

    if (type === 'pine') {
      const tiers = [
        [x - 10, y - 12, 20, 4, '#205c30'],
        [x - 8, y - 16, 16, 4, '#2c783e'],
        [x - 6, y - 20, 12, 4, '#3d994a'],
        [x - 4, y - 24, 8, 4, '#59bf59'],
        [x - 1, y - 27, 2, 3, '#8ce878'],
      ];
      for (const [tx, ty, tw, th, col] of tiers) {
        ctx.fillStyle = col;
        ctx.fillRect(tx, ty, tw, th);
      }
    } else {
      ctx.fillStyle = '#205c30';
      ctx.fillRect(x - 10, y - 21, 20, 12);
      ctx.fillStyle = '#338c44';
      ctx.fillRect(x - 9, y - 23, 18, 11);
      ctx.fillStyle = '#57c255';
      ctx.fillRect(x - 7, y - 24, 12, 6);
      ctx.fillStyle = '#8ce878';
      ctx.fillRect(x - 4, y - 23, 5, 2);
    }
  }

  function drawBush(ctx, x, y, berryColor) {
    ctx.fillStyle = 'rgba(43, 27, 18, 0.2)';
    ctx.fillRect(x - 8, y + 2, 16, 2);
    ctx.fillStyle = '#246635';
    ctx.fillRect(x - 8, y - 4, 16, 7);
    ctx.fillStyle = '#389649';
    ctx.fillRect(x - 7, y - 6, 14, 6);
    ctx.fillStyle = '#5ec45c';
    ctx.fillRect(x - 4, y - 7, 8, 3);
    if (berryColor) {
      ctx.fillStyle = berryColor;
      ctx.fillRect(x - 4, y - 3, 2, 2);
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

    // 1. Morning sky bands
    const skyBands = [
      [0, 18, '#53b2e8'],
      [18, 18, '#6ec5f2'],
      [36, 18, '#8dd8fa'],
      [54, 16, '#b4eafc'],
      [70, 14, '#dbf5ff'],
    ];
    for (const [y, h, col] of skyBands) {
      ctx.fillStyle = col;
      ctx.fillRect(0, y, LOGICAL_W, h);
    }

    // Warm sun
    ctx.fillStyle = 'rgba(255, 243, 184, 0.38)';
    ctx.fillRect(284, 10, 26, 26);
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(287, 13, 20, 20);
    ctx.fillStyle = '#ffd147';
    ctx.fillRect(289, 15, 16, 16);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(291, 17, 6, 6);

    // 2. Layered rolling hills
    ctx.fillStyle = '#97d6a7';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(58 + Math.sin(x * 0.02 + 0.6) * 7 + Math.cos(x * 0.04) * 3);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }
    ctx.fillStyle = '#7ac268';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(68 + Math.sin(x * 0.025) * 6 + Math.cos(x * 0.05) * 3);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }
    ctx.fillStyle = '#5fae53';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      const h = Math.round(77 + Math.sin(x * 0.032 + 1.4) * 4);
      ctx.fillRect(x, h, 2, LOGICAL_H - h);
    }

    // Lush meadow base
    ctx.fillStyle = '#73bf56';
    ctx.fillRect(0, 82, LOGICAL_W, LOGICAL_H - 82);
    ctx.fillStyle = '#64b049';
    for (let y = 90; y < LOGICAL_H; y += 14) {
      for (let x = y % 28 === 0 ? 8 : 20; x < LOGICAL_W; x += 26) {
        ctx.fillRect(x, y, 3, 2);
        ctx.fillRect(x + 2, y - 1, 1, 1);
      }
    }

    // Horizon trees
    drawPixelTree(ctx, 22, 80, 'pine');
    drawPixelTree(ctx, 54, 83, 'oak');
    drawPixelTree(ctx, 114, 78, 'pine');
    drawPixelTree(ctx, 246, 78, 'oak');
    drawPixelTree(ctx, 304, 83, 'pine');
    drawPixelTree(ctx, 338, 80, 'oak');

    // Perimeter shrubs & flowers
    drawBush(ctx, 20, 128, '#ff6b7a');
    drawBush(ctx, 340, 128, '#ffd147');
    drawBush(ctx, 18, 354, '#ff8ad4');
    drawBush(ctx, 342, 354, '#ff6b7a');

    const flowers = [
      [14, 174, '#ffffff'], [16, 232, '#ffe052'], [13, 294, '#ff7d9d'],
      [346, 180, '#ff7d9d'], [344, 246, '#ffffff'], [347, 302, '#c78ef0'],
      [76, 394, '#ffffff'], [120, 404, '#ff7d9d'], [242, 402, '#ffe052'],
      [284, 392, '#c78ef0'],
    ];
    for (const [fx, fy, col] of flowers) {
      drawWildflower(ctx, fx, fy, col);
    }

    // Watering barrel tucked on top-left edge
    ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
    ctx.fillRect(8, 102, 18, 3);
    ctx.fillStyle = '#8f5226';
    ctx.fillRect(9, 85, 16, 18);
    ctx.fillStyle = '#c47c41';
    ctx.fillRect(11, 86, 10, 16);
    ctx.fillStyle = '#4e5963';
    ctx.fillRect(9, 90, 16, 2);
    ctx.fillRect(9, 97, 16, 2);
    ctx.fillStyle = '#4cb5f5';
    ctx.fillRect(11, 86, 12, 3);

    // Cobblestone walkway leading to gate at bottom
    const stones = [
      [162, 382, 15, 6], [182, 384, 15, 6],
      [158, 392, 16, 7], [179, 394, 16, 7],
      [162, 404, 15, 7], [182, 406, 15, 7],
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

    // Squircle garden clearing & wooden perimeter fence
    const fx = GRID_X0 - 15;
    const fy = GRID_Y0 - 12;
    const fw = GRID_TOTAL_W + 30; // 312
    const fh = GRID_TOTAL_H + 24; // 284
    const fcx = fx + fw / 2;
    const fcy = fy + fh / 2;
    const frx = fw / 2;
    const fry = fh / 2;
    const gateLeft = Math.floor(LOGICAL_W / 2) - 22;
    const gateRight = Math.floor(LOGICAL_W / 2) + 22;

    for (let y = fy - 2; y <= fy + fh + 4; y++) {
      for (let x = fx - 2; x <= fx + fw + 2; x++) {
        const d = squircleDist(x, y, fcx, fcy, frx, fry, 4.8);
        const isGateGap = y > fcy + fry * 0.78 && x > gateLeft && x < gateRight;

        if (d <= 1.0) {
          if (d >= 0.89 && !isGateGap) {
            const isTop = y < fcy && d < 0.94;
            ctx.fillStyle = isTop ? '#e0a263' : d > 0.96 ? '#6e3d19' : '#9e5d2a';
            ctx.fillRect(x, y, 1, 1);
          } else {
            const speck = x % 14 === 4 && y % 12 === 4;
            ctx.fillStyle = speck ? '#7bbf56' : '#88cf63';
            ctx.fillRect(x, y, 1, 1);
          }
        } else if (d <= 1.04 && y > fcy) {
          ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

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

    const rTarget = Math.pow(0.94, 4.8);
    const yOnCurve = (xPos) => {
      const rem = rTarget - Math.pow(Math.abs(xPos - fcx) / frx, 4.8);
      return rem > 0 ? fry * Math.pow(rem, 1 / 4.8) : 0;
    };
    const xOnCurve = (yPos) => {
      const rem = rTarget - Math.pow(Math.abs(yPos - fcy) / fry, 4.8);
      return rem > 0 ? frx * Math.pow(rem, 1 / 4.8) : 0;
    };
    for (let px = fx + 26; px <= fx + fw - 26; px += 34) {
      const dy = yOnCurve(px);
      drawPost(px, fcy - dy);
      if (px < gateLeft - 6 || px > gateRight + 6) {
        drawPost(px, fcy + dy);
      }
    }
    for (let py = fy + 38; py <= fy + fh - 38; py += 44) {
      const dx = xOnCurve(py);
      drawPost(fcx - dx, py);
      drawPost(fcx + dx, py);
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
    const maxYByX = new Array(PLOT_W).fill(-1);

    for (let y = 0; y < PLOT_H - 1; y++) {
      for (let x = 0; x < PLOT_W; x++) {
        const d = squircleDist(x, y, cx, cy, rx, ry, 3.2);
        if (d > 1.0) continue;
        if (y > maxYByX[x]) maxYByX[x] = y;

        let col;
        if (d > 0.88) {
          col = watered ? '#361c0b' : '#5e3416';
        } else if (d > 0.76) {
          const topLight = y < cy;
          col = watered
            ? topLight ? '#693d1f' : '#4a2811'
            : topLight ? '#b87a42' : '#7c4c24';
        } else if (d > 0.65 && y < cy) {
          col = watered ? '#522c12' : '#9e6533';
        } else {
          col = watered ? '#693c1c' : '#bd824b';
          const onFurrow = (y === 14 || y === 26 || y === 38) && d < 0.6;
          const onRidge = (y === 13 || y === 25 || y === 37) && d < 0.58;
          if (onFurrow) col = watered ? '#4d2911' : '#9c6232';
          else if (onRidge) col = watered ? '#7d4a26' : '#cf955e';
        }
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
    for (let x = 3; x < PLOT_W - 3; x++) {
      if (maxYByX[x] >= 0) {
        ctx.fillRect(x, Math.min(PLOT_H - 1, maxYByX[x] + 1), 1, 1);
      }
    }

    const specks = [
      [18, 12], [36, 18], [56, 13], [68, 22],
      [20, 32], [44, 42], [62, 34], [70, 40],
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
        } else if (d > 0.85 && d <= 1.03) {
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
        { x: 30, y: 14, w: 42, speed: 2.0 },
        { x: 165, y: 10, w: 48, speed: 1.5 },
        { x: 255, y: 24, w: 34, speed: 2.3 },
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
      const cy = p.y + p.h / 2 + 4;
      const colors = ['#7c4c24', '#9c6232', '#d69c65', '#522e12'];
      for (let i = 0; i < 14; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = 22 + Math.random() * 34;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          g: 80,
          life: 0.45 + Math.random() * 0.25,
          size: 2.5,
          color: colors[i % colors.length],
        });
      }
    }

    spawnWaterParticles(plotIndex) {
      const p = this.getPlotRect(plotIndex);
      const cx = p.x + p.w / 2;
      const cy = p.y + 8;
      const colors = ['#4cb5f5', '#8ce0ff', '#ffffff', '#268bd2'];
      for (let i = 0; i < 16; i++) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 38,
          y: cy - Math.random() * 12,
          vx: (Math.random() - 0.5) * 26,
          vy: 18 + Math.random() * 32,
          g: 64,
          life: 0.45 + Math.random() * 0.2,
          size: 2.5,
          color: colors[i % colors.length],
        });
      }
    }

    spawnHarvestParticles(plotIndex, points, cropLabel) {
      const p = this.getPlotRect(plotIndex);
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2 - 4;
      const colors = ['#ffe052', '#ffffff', '#ffcf40', '#ff8a2b'];
      for (let i = 0; i < 20; i++) {
        const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.2;
        const speed = 26 + Math.random() * 38;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 14,
          g: 46,
          life: 0.65 + Math.random() * 0.25,
          size: i % 3 === 0 ? 3.5 : 2.5,
          color: colors[i % colors.length],
        });
      }
      this.floatingTexts.push({
        x: cx,
        y: cy - 8,
        text: `+${points} Poin`,
        life: 1.25,
      });
      if (cropLabel) {
        this.floatingTexts.push({
          x: cx,
          y: cy + 5,
          text: `+1 ${cropLabel}`,
          life: 1.4,
        });
      }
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
        ft.y -= 18 * step;
        if (ft.life <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }
    }

    render(plots, reducedMotion = false) {
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;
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

      // Animated water shimmer in left barrel
      if (reducedMotion || Math.floor(this.time * 2) % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(15, 87, 3, 1);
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
                ? Math.round(Math.sin(this.time * 2.5 + i * 0.9) * 1.4)
                : 0;

            if (plot.stage === 3 && ArtEngine) {
              // Mature harvestable crop: unified Dapur Nusantara illustration!
              const bobY = !reducedMotion
                ? Math.sin(this.time * 3.2 + i) * 1.6
                : 0;
              const cx = rect.x + rect.w / 2 + swayX;
              const cy = rect.y + rect.h / 2 - 4 + bobY;

              // Ground contact shadow
              ctx.save();
              ctx.fillStyle = 'rgba(43, 27, 18, 0.28)';
              ctx.beginPath();
              ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h - 11, 20, 6, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.imageSmoothingEnabled = true;
              ArtEngine.drawIngredient(ctx, veg.id, cx, cy, 0.44, 0);
              ctx.restore();
              ctx.imageSmoothingEnabled = false;

              // Twinkling harvest-ready stars
              const blink = reducedMotion || Math.floor((this.time * 3 + i) % 2) === 0;
              if (blink) {
                this._drawSparkle(ctx, rect.x + 14, rect.y + 10, '#fff8c9');
                this._drawSparkle(ctx, rect.x + rect.w - 14, rect.y + 14, '#ffe052');
              }
            } else {
              // Stages 0-2: crisp pixel seed mound -> sprout -> young shoot scaled neatly for larger plot
              const sprite = this.sprites.getGrowthSprite(veg, plot.stage);
              const drawSize = 44;
              const sx = Math.round(rect.x + (rect.w - drawSize) / 2 + swayX);
              const sy = Math.round(rect.y + rect.h - drawSize - 4);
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
        ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#4a2416';
        ctx.fillText(ft.text, x + 1, y + 1);
        ctx.fillStyle = '#ffe58f';
        ctx.fillText(ft.text, x, y);
      }
    }

    _drawSparkle(ctx, cx, cy, col) {
      ctx.fillStyle = col;
      ctx.fillRect(cx, cy - 3, 2, 7);
      ctx.fillRect(cx - 3, cy, 7, 2);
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
