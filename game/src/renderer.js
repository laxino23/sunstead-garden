import { CROP_CATALOG, SEASONS } from './crops.js';
import { getCropGrowthStage } from './state.js';
import { createPaperPatternTile, crayonEllipse, crayonPolygon, crayonRoundRect } from './crayon.js';
import { drawBedWeeds, drawCropInBed } from './art-crops.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const BED_LAYOUT = [
  { id: 0, x: 266, y: 312, w: 222, h: 104 },
  { id: 1, x: 504, y: 312, w: 222, h: 104 },
  { id: 2, x: 742, y: 312, w: 222, h: 104 },
  { id: 3, x: 266, y: 456, w: 222, h: 104 },
  { id: 4, x: 504, y: 456, w: 222, h: 104 },
  { id: 5, x: 742, y: 456, w: 222, h: 104 },
  { id: 6, x: 34, y: 374, w: 176, h: 90 },
  { id: 7, x: 34, y: 482, w: 176, h: 90 },
];

export const WELL_BOX = { x: 48, y: 230, w: 92, h: 106 };
export const STALL_BOX = { x: 462, y: 158, w: 156, h: 100 };

export class GardenRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    this.backdropCache = null;
    this.backdropKey = '';
    this.paperPattern = null;
    if (typeof document !== 'undefined') {
      const tile = createPaperPatternTile(128);
      this.paperPattern = this.ctx.createPattern(tile, 'repeat');
    }
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = CANVAS_W * dpr;
    this.canvas.height = CANVAS_H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  ensureBackdropCache(season, weatherId, isTwilight) {
    const key = `${season.id}|${weatherId}|${isTwilight ? 1 : 0}`;
    if (this.backdropCache && this.backdropKey === key) return;
    if (!this.backdropCache && typeof document !== 'undefined') {
      this.backdropCache = document.createElement('canvas');
      this.backdropCache.width = CANVAS_W;
      this.backdropCache.height = CANVAS_H;
    }
    if (!this.backdropCache) return;

    this.backdropKey = key;
    const bctx = this.backdropCache.getContext('2d');
    bctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.bakeSkyAndHills(bctx, season, weatherId, isTwilight);
    this.bakeEnvironmentAndPondRim(bctx, season, isTwilight);
    if (this.paperPattern) {
      bctx.save();
      bctx.fillStyle = this.paperPattern;
      bctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      bctx.restore();
    }
  }

  render(state, dt = 0.016, hoverTarget = null) {
    this.time += dt;
    const ctx = this.ctx;
    const season = SEASONS[state.seasonId] ?? SEASONS.spring;
    const isTwilight = state.phase === 'finished' || state.phase === 'bankrupt';

    this.ensureBackdropCache(season, state.weatherId, isTwilight);
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    if (this.backdropCache) {
      ctx.drawImage(this.backdropCache, 0, 0);
    }

    this.drawDriftingClouds(ctx, state.weatherId);
    this.drawMarketStall(ctx, state, isTwilight, hoverTarget === 'stall');
    this.drawRainWell(ctx, state, hoverTarget === 'well');
    this.drawPondWaterAndKoi(ctx, state);

    for (const layout of BED_LAYOUT) {
      const plot = state.beds[layout.id];
      if (plot.habitat === 'pond') {
        this.drawPondSlot(ctx, plot, layout, state.selectedBed === plot.id, hoverTarget === `bed:${plot.id}`);
      } else {
        this.drawRaisedBed(ctx, plot, layout, state.selectedBed === plot.id, hoverTarget === `bed:${plot.id}`);
      }
    }

    this.drawGardener(ctx, state);
    if (state.farmhandHired) this.drawFarmhand(ctx, state);
    this.drawBeesAndWeather(ctx, state, season, isTwilight);
    this.drawParticlesAndPopups(ctx, state);
    if (hoverTarget && !state.showMode) this.drawHoverHint(ctx, hoverTarget);
  }

  bakeSkyAndHills(ctx, season, weatherId, isTwilight) {
    const sky = ctx.createLinearGradient(0, 0, 0, 265);
    if (isTwilight) {
      sky.addColorStop(0, '#39455c');
      sky.addColorStop(1, '#dc9165');
    } else if (weatherId === 'shower') {
      sky.addColorStop(0, '#8ba3b5');
      sky.addColorStop(1, '#cad6db');
    } else {
      sky.addColorStop(0, season.skyTop);
      sky.addColorStop(1, season.skyBottom);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, 265);

    crayonEllipse(ctx, isTwilight ? 816 : 828, 120, 34, 34, isTwilight ? '#ffe3a8' : '#fff3c4', '#e5c977', 7, 1.4);

    ctx.fillStyle = isTwilight ? '#4c5749' : season.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 222);
    ctx.quadraticCurveTo(260, 174, 530, 212);
    ctx.quadraticCurveTo(790, 240, 1280, 195);
    ctx.lineTo(1280, 300);
    ctx.lineTo(0, 300);
    ctx.fill();

    ctx.fillStyle = isTwilight ? '#3d4c3b' : season.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 248);
    ctx.quadraticCurveTo(280, 226, 610, 246);
    ctx.quadraticCurveTo(920, 264, 1280, 232);
    ctx.lineTo(1280, 320);
    ctx.lineTo(0, 320);
    ctx.fill();

    const lawn = ctx.createLinearGradient(0, 262, 0, CANVAS_H);
    lawn.addColorStop(0, isTwilight ? '#334230' : season.meadow);
    lawn.addColorStop(1, isTwilight ? '#253224' : '#547445');
    ctx.fillStyle = lawn;
    ctx.fillRect(0, 262, CANVAS_W, CANVAS_H - 262);

    // Subtle meadow grass tufts & wildflowers
    for (let i = 0; i < 24; i++) {
      const gx = 32 + ((i * 113) % 940);
      const gy = 278 + ((i * 79) % 365);
      if (gx > 235 && gx < 980 && gy > 280 && gy < 600) continue;
      if (gx < 230 && gy > 345 && gy < 605) continue;
      ctx.strokeStyle = isTwilight ? '#465e41' : '#7ba664';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 7);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 3, gy - 6);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = season.id === 'autumn' ? '#e89b44' : '#fff7d6';
        ctx.beginPath();
        ctx.arc(gx + 5, gy - 4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cobblestone courtyard behind 6 cedar beds
    crayonRoundRect(ctx, 246, 286, 738, 306, 22, isTwilight ? '#574e42' : '#ddd1b9', isTwilight ? '#3d352c' : '#8c7d65', 11, 2.2);
  }

  bakeEnvironmentAndPondRim(ctx, season, isTwilight) {
    // Hand-drawn wooden fence
    ctx.fillStyle = isTwilight ? '#6d5846' : '#c6ae8b';
    ctx.fillRect(0, 246, 1000, 7);
    for (let x = 18; x < 995; x += 26) {
      crayonPolygon(
        ctx,
        [[x, 264], [x, 234], [x + 6, 226], [x + 12, 234], [x + 12, 264]],
        isTwilight ? '#7c6652' : '#e4d6bb',
        '#5a4734',
        x,
        1.1
      );
    }

    // Seasonal crayon trees
    for (const [tx, ty, sc, s] of [[212, 236, 0.96, 1], [868, 232, 1.04, 2]]) {
      crayonRoundRect(ctx, tx - 7 * sc, ty - 40 * sc, 14 * sc, 52 * sc, 3, '#6e4c34', '#3b2618', s, 1.4);
      const cMain = isTwilight ? '#5c4438' : season.foliage;
      const cHi = isTwilight ? '#76543d' : season.foliageHighlight;
      crayonEllipse(ctx, tx, ty - 60 * sc, 34 * sc, 30 * sc, cMain, '#4a3a2c', s + 10, 1.6);
      crayonEllipse(ctx, tx - 22 * sc, ty - 46 * sc, 24 * sc, 22 * sc, cMain, '#4a3a2c', s + 11, 1.5);
      crayonEllipse(ctx, tx + 22 * sc, ty - 46 * sc, 24 * sc, 22 * sc, cMain, '#4a3a2c', s + 12, 1.5);
      crayonEllipse(ctx, tx - 6 * sc, ty - 66 * sc, 18 * sc, 15 * sc, cHi, null, s + 13, 1);
    }

    // Potting cottage with chimney & window box
    const cx = 682;
    const cy = 168;
    crayonRoundRect(ctx, cx + 82, cy - 2, 14, 26, 2, '#8e5742', '#42281e', 21, 1.4);
    crayonRoundRect(ctx, cx, cy + 28, 108, 62, 4, isTwilight ? '#877865' : '#f3ead5', '#46382b', 22, 1.8);
    crayonPolygon(ctx, [[cx - 12, cy + 32], [cx + 54, cy - 8], [cx + 120, cy + 32]], isTwilight ? '#623a29' : '#a45334', '#462417', 23, 1.8);
    crayonRoundRect(ctx, cx + 18, cy + 50, 24, 40, 2, '#5e3d28', '#332014', 24, 1.4);
    crayonRoundRect(ctx, cx + 58, cy + 46, 30, 24, 2, isTwilight ? '#ffd478' : '#b7d4dc', '#4a3322', 25, 1.5);

    // Mossy stone pond shell + bamboo spillway from well
    crayonRoundRect(ctx, 20, 358, 204, 232, 28, '#7b786c', '#3c3a34', 61, 2.2);
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const sx = 122 + Math.cos(ang) * 96;
      const sy = 474 + Math.sin(ang) * 112;
      crayonEllipse(ctx, sx, sy, 12, 8.5, i % 3 === 0 ? '#788f64' : '#9c9689', '#3f3d36', i + 90, 1.2);
    }
    // Cattail reeds on pond corner
    for (const [rx, ry] of [[24, 576], [33, 582]]) {
      ctx.strokeStyle = '#476e37';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry - 26);
      ctx.stroke();
      crayonEllipse(ctx, rx - 2, ry - 22, 3, 6.5, '#6b4428', '#331e10', rx, 1);
    }
    // Bamboo trickle chute from stone well to pond
    crayonRoundRect(ctx, 88, 326, 10, 38, 3, '#a89352', '#4a3d1f', 66, 1.2);
  }

  drawDriftingClouds(ctx, weatherId) {
    const col = weatherId === 'shower' ? 'rgba(218,226,232,0.75)' : 'rgba(255,252,244,0.76)';
    for (const [cx, cy, r, s] of [[200, 108, 26, 1], [370, 96, 20, 2], [610, 112, 22, 3]]) {
      const dx = ((cx + this.time * 5) % 940) - 40;
      crayonEllipse(ctx, dx, cy, r * 1.35, r * 0.72, col, 'rgba(130,122,110,0.2)', s, 1);
    }
  }

  drawMarketStall(ctx, state, isTwilight, hovered) {
    const { x, y, w, h } = STALL_BOX;
    ctx.save();
    if (hovered) {
      ctx.strokeStyle = '#f2b838';
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
    }
    crayonRoundRect(ctx, x + 8, y + 26, 8, 66, 2, '#734b2e', '#3b2515', 31, 1.3);
    crayonRoundRect(ctx, x + w - 16, y + 26, 8, 66, 2, '#734b2e', '#3b2515', 32, 1.3);
    crayonRoundRect(ctx, x + 4, y + 58, w - 8, 34, 4, isTwilight ? '#6e523a' : '#ba8856', '#462f1d', 33, 1.6);

    const display = state.stallDisplay.slice(-10);
    display.forEach((item, idx) => {
      const px = x + 18 + (idx % 5) * 26;
      const py = y + 52 - Math.floor(idx / 5) * 10;
      crayonEllipse(ctx, px, py, 6.5, 5.5, item.accent, '#3b2b1e', idx + 90, 1.1);
    });

    const stripes = 6;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      crayonPolygon(
        ctx,
        [[x + i * sw, y + 26], [x + (i + 1) * sw, y + 26], [x + (i + 1) * sw - 4, y + 4], [x + i * sw + 4, y + 4]],
        i % 2 === 0 ? '#c94c38' : '#f7eedc',
        '#4c2c22',
        40 + i,
        1.2
      );
    }

    state.wonRibbons.slice(0, 4).forEach((rib, idx) => {
      const rx = x + 22 + idx * 32;
      const ry = y + 26;
      ctx.fillStyle = rib.color;
      ctx.strokeStyle = '#3b2b1e';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(rx - 5, ry);
      ctx.lineTo(rx + 5, ry);
      ctx.lineTo(rx + 5, ry + 15);
      ctx.lineTo(rx, ry + 11);
      ctx.lineTo(rx - 5, ry + 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ry + 2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = '#233329';
    ctx.font = '700 10.5px "Chalkboard SE", ui-rounded, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    const pending = state.basketLots.length;
    ctx.fillText(pending > 0 ? `Market (${pending} ready)` : 'Market Stall', x + w / 2, y + 80);
    ctx.restore();
  }

  drawRainWell(ctx, state, hovered) {
    const { x, y, w, h } = WELL_BOX;
    ctx.save();
    if (hovered) {
      ctx.strokeStyle = '#ffd670';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - 5, y - 5, w + 10, h + 10, 12);
      ctx.stroke();
    }
    crayonRoundRect(ctx, x + 10, y + 46, w - 20, 48, 8, '#8d8c83', '#42423d', 51, 1.6);
    crayonEllipse(ctx, x + w / 2, y + 48, 30, 9, '#2e6f92', '#21485e', 52, 1.3);
    ctx.fillStyle = '#6c492e';
    ctx.fillRect(x + 16, y + 14, 6, 34);
    ctx.fillRect(x + w - 22, y + 14, 6, 34);
    crayonPolygon(ctx, [[x + 4, y + 18], [x + w / 2, y - 2], [x + w - 4, y + 18]], '#945235', '#422417', 53, 1.5);

    ctx.fillStyle = 'rgba(34, 51, 40, 0.92)';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 96, w - 4, 21, 10);
    ctx.fill();
    ctx.fillStyle = '#f8f3e8';
    ctx.font = '700 11px "Chalkboard SE", ui-rounded, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Well ${state.wellWater}/${state.wellMax} [F]`, x + w / 2, y + 110);
    ctx.restore();
  }

  drawPondWaterAndKoi(ctx, state) {
    const grad = ctx.createLinearGradient(0, 366, 0, 582);
    grad.addColorStop(0, '#449ba9');
    grad.addColorStop(1, '#296c79');
    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(28, 366, 188, 216, 20);
    ctx.fill();

    // Animated koi fish swimming gently beneath water
    for (const [phase, col, spot] of [[0, '#f26a3d', '#fff7eb'], [3.1, '#f4b838', '#e3572c']]) {
      const kx = 122 + Math.sin(this.time * 0.7 + phase) * 52;
      const ky = 472 + Math.sin(this.time * 1.4 + phase) * 34;
      const ang = Math.atan2(Math.cos(this.time * 1.4 + phase) * 34, Math.cos(this.time * 0.7 + phase) * 52);
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(ang);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(2, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-14, -4);
      ctx.lineTo(-14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Water pond label pill above rim
    ctx.fillStyle = 'rgba(26, 60, 68, 0.94)';
    ctx.beginPath();
    ctx.roundRect(54, 349, 136, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#eafafc';
    ctx.font = '700 11px "Chalkboard SE", ui-rounded, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Lotus Pond · ${state.pondLevel}%`, 122, 363);
    ctx.restore();
  }

  drawPondSlot(ctx, plot, layout, isSelected, isHovered) {
    const { x, y, w, h } = layout;
    ctx.save();
    if (isSelected || isHovered) {
      ctx.strokeStyle = isSelected ? '#f4b42c' : 'rgba(255,255,255,0.82)';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 12);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(195, 244, 250, 0.36)';
    ctx.lineWidth = 1.4;
    const pulse = (this.time * 9 + plot.id * 6) % 14;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, 42 + pulse, 18 + pulse * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();

    const stage = getCropGrowthStage(plot);
    const sway = Math.sin(this.time * 2 + plot.id) * 0.04;
    drawCropInBed(ctx, plot, stage, x + w / 2, y + h / 2 + 4, sway);
    this.drawPlotBadgesAndPill(ctx, plot, layout, stage, true);
    ctx.restore();
  }

  drawRaisedBed(ctx, plot, layout, isSelected, isHovered) {
    const { x, y, w, h } = layout;
    ctx.save();
    if (isSelected || isHovered) {
      ctx.strokeStyle = isSelected ? '#e8a229' : 'rgba(255,255,255,0.8)';
      ctx.lineWidth = isSelected ? 3.5 : 2;
      ctx.beginPath();
      ctx.roundRect(x - 5, y - 5, w + 10, h + 10, 14);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(24, 34, 22, 0.22)';
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 7, w, h, 10);
    ctx.fill();

    crayonRoundRect(ctx, x, y, w, h, 10, '#94643f', '#4a2e1a', plot.id + 70, 2.2);
    // Corner timber pegs
    ctx.fillStyle = '#5c3921';
    for (const [px, py] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) {
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    const m = Math.max(0, Math.min(1, plot.moisture / 100));
    const r = Math.round(162 - m * 86);
    const g = Math.round(125 - m * 70);
    const b = Math.round(85 - m * 48);
    crayonRoundRect(ctx, x + 10, y + 10, w - 20, h - 24, 6, `rgb(${r},${g},${b})`, '#4d3523', plot.id + 80, 1.3);

    ctx.strokeStyle = 'rgba(46, 28, 16, 0.25)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 3; row++) {
      const fy = y + 25 + row * 18;
      ctx.beginPath();
      ctx.moveTo(x + 18, fy);
      ctx.lineTo(x + w - 18, fy);
      ctx.stroke();
    }

    if (plot.companionBoost) {
      ctx.strokeStyle = 'rgba(245, 195, 68, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 11, y + 11, w - 22, h - 26);
    }

    drawBedWeeds(ctx, x, y, w, h, plot.weeds);
    const stage = getCropGrowthStage(plot);
    const sway = Math.sin(this.time * 2.1 + plot.id * 1.4) * 0.04;
    drawCropInBed(ctx, plot, stage, x + w / 2, y + h / 2 + 5, sway);
    this.drawPlotBadgesAndPill(ctx, plot, layout, stage, false);
    ctx.restore();
  }

  drawPlotBadgesAndPill(ctx, plot, layout, stage, isPond) {
    const { x, y, w, h } = layout;
    const crop = plot.cropId ? CROP_CATALOG[plot.cropId] : null;

    if (stage === 5 && !plot.rotten) {
      ctx.fillStyle = '#f3b029';
      ctx.beginPath();
      ctx.arc(x + w - 20, y + 18, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#233329';
      ctx.font = '700 11px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', x + w - 20, y + 22);
    }
    if (crop && crop.isHybrid) {
      ctx.fillStyle = '#8b3e82';
      ctx.beginPath();
      ctx.roundRect(x + 14, y + 13, 52, 15, 7);
      ctx.fill();
      ctx.fillStyle = '#fff5fe';
      ctx.font = '700 9px "Chalkboard SE", ui-rounded, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HYBRID', x + 40, y + 23.5);
    } else if (plot.pollinated && stage >= 2 && !plot.rotten) {
      ctx.fillStyle = '#f4b42c';
      ctx.beginPath();
      ctx.arc(x + 22, y + 19, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(250, 245, 234, 0.95)';
    ctx.beginPath();
    ctx.roundRect(x + 6, y + h - 15, w - 12, 24, 8);
    ctx.fill();
    ctx.strokeStyle = '#9c8c72';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#233329';
    ctx.font = '700 11px "Chalkboard SE", ui-rounded, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    const baseName = crop
      ? `${crop.shortName} ${plot.rotten ? 'Rotten' : stage === 5 ? 'Ripe' : `${Math.floor(plot.growth)}/${crop.nights}`}`
      : isPond
        ? `Pond P${plot.id - 5}`
        : `Bed ${plot.id + 1}`;
    ctx.fillText(baseName, x + 13, y + h + 1);

    if (plot.rotten || plot.pest || plot.disease) {
      ctx.fillStyle = plot.rotten ? '#6b4f26' : '#c43e2d';
      ctx.font = '700 10px "Chalkboard SE", ui-rounded, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(plot.rotten ? 'Rotten' : plot.pest ? 'Pest!' : 'Mildew!', x + w - 12, y + h + 1);
    } else if (!isPond) {
      const m = Math.max(0, Math.min(1, plot.moisture / 100));
      const bx = x + w - 52;
      const by = y + h - 5;
      ctx.fillStyle = '#ddd3be';
      ctx.beginPath();
      ctx.roundRect(bx, by, 38, 5.5, 3);
      ctx.fill();
      ctx.fillStyle = plot.moisture >= 35 ? '#2f82b5' : '#c96f3b';
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(3, 38 * m), 5.5, 3);
      ctx.fill();
    }
  }

  drawGardener(ctx, state) {
    const layout = BED_LAYOUT[state.gardener.bedId] ?? BED_LAYOUT[0];
    const gx = layout.id >= 6 ? layout.x + layout.w + 18 : layout.x - 24;
    const gy = layout.y + 46;
    const bob = Math.sin(this.time * 3) * 1.4;

    ctx.save();
    ctx.translate(gx, gy + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 31, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5c402b';
    ctx.fillRect(-8, 17, 6.5, 13);
    ctx.fillRect(2, 17, 6.5, 13);
    crayonRoundRect(ctx, -12, -6, 24, 26, 6, '#466a51', '#25382a', 101, 1.4);
    ctx.fillStyle = '#f2e8d2';
    ctx.fillRect(-8, -6, 16, 9);
    ctx.fillStyle = '#c46a32';
    ctx.fillRect(-9, -8, 18, 4.5);

    crayonEllipse(ctx, 0, -16, 10.5, 10.5, '#f3cca8', '#4f3723', 102, 1.3);
    ctx.fillStyle = '#2c2b29';
    ctx.beginPath();
    ctx.arc(-3, -16, 1.4, 0, Math.PI * 2);
    ctx.arc(4, -16, 1.4, 0, Math.PI * 2);
    ctx.fill();
    crayonEllipse(ctx, 0, -24, 19, 5, '#e4c36d', '#6e521b', 103, 1.3);
    crayonRoundRect(ctx, -10, -34, 20, 10, 4, '#d3af54', '#6e521b', 104, 1.3);

    if (state.activeTool === 'water' || state.gardener.action === 'water') {
      ctx.save();
      ctx.translate(16, 4);
      ctx.rotate(state.gardener.action === 'water' ? 0.32 : 0.1);
      crayonRoundRect(ctx, -7, -6, 15, 12, 3, '#cf7338', '#663112', 105, 1.4);
      ctx.strokeStyle = '#cf7338';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(7, 1);
      ctx.lineTo(18, -8);
      ctx.stroke();
      if (state.gardener.action === 'water') {
        ctx.strokeStyle = 'rgba(116, 206, 246, 0.92)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(19, -7 + i * 1.5);
          ctx.quadraticCurveTo(32 + i * 3, -1 + i * 2, 38 + i * 4, 15 + i * 3);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (state.activeTool === 'pollinate') {
      ctx.strokeStyle = '#734b2e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(10, 6);
      ctx.lineTo(24, -6);
      ctx.stroke();
      ctx.fillStyle = state.pollenBrush ? '#f5b82e' : '#f2e8d2';
      ctx.beginPath();
      ctx.arc(25, -7, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.activeTool === 'harvest') {
      crayonRoundRect(ctx, 10, 2, 15, 11, 3, '#b98749', '#63431c', 106, 1.3);
    }
    ctx.restore();
  }

  drawFarmhand(ctx, state) {
    const fx = 176;
    const fy = 286 + Math.sin(this.time * 2.5 + 1) * 1.4;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 28, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e3927';
    ctx.fillRect(-7, 15, 5.5, 11);
    ctx.fillRect(2, 15, 5.5, 11);
    crayonRoundRect(ctx, -10, -5, 20, 23, 5, '#4c6d8a', '#243647', 111, 1.3);
    crayonEllipse(ctx, 0, -14, 9, 9, '#f0c49e', '#4f3723', 112, 1.2);
    crayonEllipse(ctx, 0, -21, 15, 4.5, '#d6c298', '#6e521b', 113, 1.2);
    crayonRoundRect(ctx, -8, -29, 16, 8, 3, '#c4ae82', '#6e521b', 114, 1.2);
    ctx.restore();
  }

  drawBeesAndWeather(ctx, state, season, isTwilight) {
    const beeTargets = state.beds.filter((b) => b.cropId && getCropGrowthStage(b) >= 3 && ['marigold', 'lotus', 'strawberry'].includes(b.cropId));
    for (let i = 0; i < Math.min(state.beeCount, beeTargets.length + 1); i++) {
      const plot = beeTargets[i % Math.max(1, beeTargets.length)] ?? state.beds[1];
      const layout = BED_LAYOUT[plot.id];
      const bx = layout.x + layout.w / 2 + Math.sin(this.time * 2.5 + i * 2) * 34;
      const by = layout.y + 18 + Math.cos(this.time * 3.1 + i * 1.7) * 11;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 240, 175, 0.65)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(bx - 16, by + 6);
      ctx.quadraticCurveTo(bx - 8, by + 10, bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f5be36';
      ctx.strokeStyle = '#2d2416';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(bx, by, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(bx - 1, by - 3.5, 2.8, 2, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (state.weatherId === 'shower') {
      ctx.strokeStyle = 'rgba(214, 238, 250, 0.56)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 64; i++) {
        const rx = (i * 73 + this.time * 140) % 980;
        const ry = (i * 97 + this.time * 390) % 620;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 18);
        ctx.stroke();
      }
    }

    if (isTwilight) {
      for (let i = 0; i < 18; i++) {
        const fx = 100 + ((i * 93) % 790) + Math.sin(this.time + i) * 12;
        const fy = 240 + ((i * 61) % 300) + Math.cos(this.time * 1.3 + i) * 10;
        ctx.fillStyle = 'rgba(255, 224, 128, 0.76)';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawParticlesAndPopups(ctx, state) {
    for (const p of state.particles) {
      const b = BED_LAYOUT[p.bedId] ?? BED_LAYOUT[0];
      const px = b.x + b.w / 2 + p.dx;
      const py = b.y + b.h / 2 + p.dy;
      ctx.fillStyle = p.kind === 'water' ? 'rgba(110, 200, 245, 0.85)' : p.kind === 'gold' ? 'rgba(244, 185, 58, 0.9)' : 'rgba(112, 74, 42, 0.85)';
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const pop of state.popups) {
      const b = BED_LAYOUT[pop.bedId] ?? BED_LAYOUT[0];
      const px = b.x + b.w / 2;
      const py = b.y - 6 - (1 - pop.life / pop.maxLife) * 20;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 251, 242, 0.95)';
      ctx.beginPath();
      ctx.roundRect(px - 68, py - 14, 136, 23, 11);
      ctx.fill();
      ctx.strokeStyle = pop.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pop.color;
      ctx.font = '700 11.5px "Chalkboard SE", ui-rounded, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, px, py + 2);
      ctx.restore();
    }
  }

  drawHoverHint(ctx, hoverTarget) {
    let label = '';
    let hx = 0;
    let hy = 0;
    if (hoverTarget === 'well') { label = 'Refill Can [F]'; hx = WELL_BOX.x + 46; hy = WELL_BOX.y - 10; }
    else if (hoverTarget === 'stall') { label = 'Sell Basket [M]'; hx = STALL_BOX.x + 78; hy = STALL_BOX.y - 10; }
    else if (hoverTarget.startsWith('bed:')) {
      const b = BED_LAYOUT[Number(hoverTarget.slice(4))];
      if (!b) return;
      label = b.id >= 6 ? `Pond P${b.id - 5}` : `Bed ${b.id + 1}`;
      hx = b.x + b.w / 2;
      hy = b.y - 10;
    }
    if (!label) return;
    ctx.save();
    ctx.fillStyle = 'rgba(34, 51, 40, 0.9)';
    ctx.beginPath();
    ctx.roundRect(hx - 48, hy - 14, 96, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#fff9eb';
    ctx.font = '700 10.5px "Chalkboard SE", ui-rounded, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, hx, hy);
    ctx.restore();
  }
}
