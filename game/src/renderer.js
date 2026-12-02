import { CROP_CATALOG, SEASONS } from './crops.js';
import { getCropGrowthStage } from './state.js';
import { drawCropInBed } from './art-crops.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const BED_LAYOUT = [
  { id: 0, x: 250, y: 315, w: 190, h: 98 },
  { id: 1, x: 470, y: 315, w: 190, h: 98 },
  { id: 2, x: 690, y: 315, w: 190, h: 98 },
  { id: 3, x: 250, y: 455, w: 190, h: 98 },
  { id: 4, x: 470, y: 455, w: 190, h: 98 },
  { id: 5, x: 690, y: 455, w: 190, h: 98 },
];

export const WELL_BOX = { x: 88, y: 342, w: 96, h: 120 };

export class GardenRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = CANVAS_W * dpr;
    this.canvas.height = CANVAS_H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state, dt = 0.016, hoverTarget = null) {
    this.time += dt;
    const ctx = this.ctx;
    const season = SEASONS[state.seasonId] ?? SEASONS.spring;
    const isTwilight = state.phase === 'finished';

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.drawSkyAndHills(ctx, season, state.weatherId, isTwilight);
    this.drawBackdropBuildings(ctx, season, isTwilight);
    this.drawRainWell(ctx, state, hoverTarget === 'well');

    for (const layout of BED_LAYOUT) {
      const bed = state.beds[layout.id];
      this.drawRaisedBed(ctx, bed, layout, state.selectedBed === bed.id, hoverTarget === `bed:${bed.id}`);
    }

    this.drawGardener(ctx, state);
    this.drawWeatherAndAmbient(ctx, state, season, isTwilight);
    this.drawParticlesAndPopups(ctx, state);
  }

  drawSkyAndHills(ctx, season, weatherId, isTwilight) {
    const sky = ctx.createLinearGradient(0, 0, 0, 270);
    if (isTwilight) {
      sky.addColorStop(0, '#39465c');
      sky.addColorStop(1, '#d88e64');
    } else if (weatherId === 'shower') {
      sky.addColorStop(0, '#8ba3b5');
      sky.addColorStop(1, '#cad6db');
    } else {
      sky.addColorStop(0, season.skyTop);
      sky.addColorStop(1, season.skyBottom);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, 270);

    // Sun or harvest moon
    ctx.fillStyle = isTwilight ? '#ffe3a8' : weatherId === 'shower' ? 'rgba(255,255,240,0.38)' : '#fff4c8';
    ctx.beginPath();
    ctx.arc(isTwilight ? 810 : 770, isTwilight ? 118 : 122, isTwilight ? 34 : 40, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds
    ctx.fillStyle = weatherId === 'shower' ? 'rgba(220,228,234,0.68)' : 'rgba(255,252,245,0.65)';
    for (const [cx, cy, r] of [[190, 108, 28], [480, 96, 24], [650, 124, 20]]) {
      const drift = ((cx + this.time * 6) % 980) - 60;
      ctx.beginPath();
      ctx.arc(drift, cy, r, 0, Math.PI * 2);
      ctx.arc(drift + r * 0.9, cy + 4, r * 0.78, 0, Math.PI * 2);
      ctx.arc(drift - r * 0.85, cy + 5, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far & near rolling hills
    ctx.fillStyle = isTwilight ? '#4c5749' : season.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 225);
    ctx.quadraticCurveTo(260, 175, 520, 212);
    ctx.quadraticCurveTo(790, 242, 1280, 195);
    ctx.lineTo(1280, 300);
    ctx.lineTo(0, 300);
    ctx.fill();

    ctx.fillStyle = isTwilight ? '#3d4c3b' : season.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 248);
    ctx.quadraticCurveTo(280, 225, 610, 246);
    ctx.quadraticCurveTo(920, 265, 1280, 232);
    ctx.lineTo(1280, 320);
    ctx.lineTo(0, 320);
    ctx.fill();

    // Terraced garden lawn
    const lawn = ctx.createLinearGradient(0, 265, 0, CANVAS_H);
    lawn.addColorStop(0, isTwilight ? '#344432' : season.meadow);
    lawn.addColorStop(1, isTwilight ? '#253224' : '#587849');
    ctx.fillStyle = lawn;
    ctx.fillRect(0, 265, CANVAS_W, CANVAS_H - 265);

    // Warm stone garden border path
    ctx.fillStyle = isTwilight ? '#574e42' : '#d8ccb4';
    ctx.beginPath();
    ctx.roundRect(220, 290, 690, 302, 22);
    ctx.fill();
    ctx.strokeStyle = isTwilight ? '#41392f' : '#bfb197';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  drawBackdropBuildings(ctx, season, isTwilight) {
    // Wooden picket fence along upper edge
    ctx.fillStyle = isTwilight ? '#6d5846' : '#c6ae8b';
    ctx.fillRect(0, 250, 960, 8);
    for (let x = 24; x < 940; x += 26) {
      ctx.fillStyle = isTwilight ? '#7c6652' : '#dfd1b6';
      ctx.beginPath();
      ctx.moveTo(x, 268);
      ctx.lineTo(x, 238);
      ctx.lineTo(x + 6, 230);
      ctx.lineTo(x + 12, 238);
      ctx.lineTo(x + 12, 268);
      ctx.fill();
    }

    // Seasonal trees
    for (const [tx, ty, sc] of [[112, 240, 1], [860, 236, 1.06]]) {
      ctx.fillStyle = '#6f4e37';
      ctx.fillRect(tx - 8 * sc, ty - 42 * sc, 16 * sc, 54 * sc);
      ctx.fillStyle = isTwilight ? '#5e463a' : season.foliage;
      ctx.beginPath();
      ctx.arc(tx, ty - 62 * sc, 36 * sc, 0, Math.PI * 2);
      ctx.arc(tx - 24 * sc, ty - 48 * sc, 26 * sc, 0, Math.PI * 2);
      ctx.arc(tx + 24 * sc, ty - 48 * sc, 26 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isTwilight ? '#7a573f' : season.foliageHighlight;
      ctx.beginPath();
      ctx.arc(tx - 8 * sc, ty - 70 * sc, 20 * sc, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cozy potting cottage
    const cx = 678;
    const cy = 178;
    ctx.fillStyle = '#8b5742';
    ctx.fillRect(cx + 84, cy - 2, 14, 24);
    ctx.fillStyle = isTwilight ? '#877865' : '#f1e7d2';
    ctx.fillRect(cx, cy + 28, 108, 62);
    ctx.fillStyle = isTwilight ? '#623a29' : '#9c5234';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 32);
    ctx.lineTo(cx + 54, cy - 8);
    ctx.lineTo(cx + 120, cy + 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5e3d28';
    ctx.fillRect(cx + 18, cy + 50, 24, 40);
    ctx.fillStyle = isTwilight ? '#ffd478' : '#b7d4dc';
    ctx.fillRect(cx + 58, cy + 46, 30, 24);
    ctx.strokeStyle = '#5e3d28';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 58, cy + 46, 30, 24);
    ctx.beginPath();
    ctx.moveTo(cx + 73, cy + 46);
    ctx.lineTo(cx + 73, cy + 70);
    ctx.moveTo(cx + 58, cy + 58);
    ctx.lineTo(cx + 88, cy + 58);
    ctx.stroke();
  }

  drawRainWell(ctx, state, hovered) {
    const { x, y, w, h } = WELL_BOX;
    ctx.save();
    if (hovered) {
      ctx.strokeStyle = '#ffd670';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - 6, y - 6, w + 12, h + 12, 14);
      ctx.stroke();
    }
    // Stone base
    ctx.fillStyle = '#8b8a82';
    ctx.beginPath();
    ctx.roundRect(x + 8, y + 48, w - 16, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#2d688a';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 50, 32, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wooden roof posts
    ctx.fillStyle = '#6c492e';
    ctx.fillRect(x + 14, y + 14, 7, 36);
    ctx.fillRect(x + w - 21, y + 14, 7, 36);
    ctx.fillStyle = '#8d5336';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 18);
    ctx.lineTo(x + w / 2, y - 4);
    ctx.lineTo(x + w - 2, y + 18);
    ctx.closePath();
    ctx.fill();

    // Label pill
    ctx.fillStyle = 'rgba(35, 51, 41, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 106, w - 4, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#f8f3e8';
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Well ${state.wellWater}/${state.wellMax} [F]`, x + w / 2, y + 122);
    ctx.restore();
  }

  drawRaisedBed(ctx, bed, layout, isSelected, isHovered) {
    const { x, y, w, h } = layout;
    ctx.save();

    if (isSelected || isHovered) {
      ctx.strokeStyle = isSelected ? '#e8a229' : 'rgba(255,255,255,0.7)';
      ctx.lineWidth = isSelected ? 3.5 : 2;
      ctx.beginPath();
      ctx.roundRect(x - 5, y - 5, w + 10, h + 10, 14);
      ctx.stroke();
    }

    // Timber box shadow & planks
    ctx.fillStyle = 'rgba(24, 34, 22, 0.22)';
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 8, w, h, 10);
    ctx.fill();

    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = '#5c3b22';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Rich soil interpolated by moisture
    const m = Math.max(0, Math.min(1, bed.moisture / 100));
    const r = Math.round(158 - m * 86);
    const g = Math.round(122 - m * 70);
    const b = Math.round(82 - m * 48);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.roundRect(x + 10, y + 10, w - 20, h - 24, 6);
    ctx.fill();

    if (bed.companionBoost) {
      ctx.strokeStyle = 'rgba(245, 195, 68, 0.72)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 11, y + 11, w - 22, h - 26);
    }

    // Draw crop in bed center
    const stage = getCropGrowthStage(bed);
    const sway = Math.sin(this.time * 2.1 + bed.id * 1.4) * 0.04;
    drawCropInBed(ctx, bed.cropId, stage, x + w / 2, y + h / 2 + 6, sway);

    // Ripe golden star indicator
    if (stage === 5) {
      const pulse = 1 + Math.sin(this.time * 4 + bed.id) * 0.1;
      ctx.save();
      ctx.translate(x + w - 22, y + 20);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#f3b029';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#233329';
      ctx.font = '700 11px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', 0, 4);
      ctx.restore();
    }

    // Bottom info pill
    ctx.fillStyle = 'rgba(248, 243, 232, 0.94)';
    ctx.beginPath();
    ctx.roundRect(x + 8, y + h - 14, w - 16, 26, 8);
    ctx.fill();
    ctx.strokeStyle = '#c8bca2';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const crop = bed.cropId ? CROP_CATALOG[bed.cropId] : null;
    ctx.fillStyle = '#233329';
    ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    const label = crop
      ? `${crop.shortName} ${stage === 5 ? 'Ripe' : `${bed.growth}/${crop.nights}`}`
      : `Bed ${bed.id + 1} · Empty`;
    ctx.fillText(label, x + 16, y + h + 3);

    // Moisture bar on pill right
    const barX = x + w - 58;
    const barY = y + h - 4;
    ctx.fillStyle = '#ded5c2';
    ctx.beginPath();
    ctx.roundRect(barX, barY, 42, 6, 3);
    ctx.fill();
    ctx.fillStyle = bed.moisture >= 35 ? '#2f82b5' : '#c96f3b';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(3, 42 * m), 6, 3);
    ctx.fill();

    ctx.restore();
  }

  drawGardener(ctx, state) {
    const targetBed = BED_LAYOUT[state.gardener.bedId] ?? BED_LAYOUT[0];
    const gx = targetBed.x - 28;
    const gy = targetBed.y + 52;
    const bob = Math.sin(this.time * 3) * 1.5;

    ctx.save();
    ctx.translate(gx, gy + bob);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 32, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots & overalls
    ctx.fillStyle = '#5c402b';
    ctx.fillRect(-9, 18, 7, 13);
    ctx.fillRect(2, 18, 7, 13);
    ctx.fillStyle = '#476a52';
    ctx.beginPath();
    ctx.roundRect(-13, -6, 26, 28, 7);
    ctx.fill();

    // Cream shirt & scarf
    ctx.fillStyle = '#f2e8d2';
    ctx.fillRect(-9, -6, 18, 10);
    ctx.fillStyle = '#c46a32';
    ctx.fillRect(-10, -8, 20, 5);

    // Head & straw hat
    ctx.fillStyle = '#f3cca8';
    ctx.beginPath();
    ctx.arc(0, -17, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c2b29';
    ctx.beginPath();
    ctx.arc(-3, -17, 1.5, 0, Math.PI * 2);
    ctx.arc(4, -17, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e4c36d';
    ctx.beginPath();
    ctx.ellipse(0, -25, 20, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d3af54';
    ctx.beginPath();
    ctx.roundRect(-11, -35, 22, 11, 5);
    ctx.fill();
    ctx.fillStyle = '#476a52';
    ctx.fillRect(-11, -28, 22, 3);

    // Active tool in hand (hero Copper Watering Can when water tool or watering action)
    const isWatering = state.activeTool === 'water' || state.gardener.action === 'water';
    if (isWatering) {
      ctx.save();
      ctx.translate(18, 4);
      ctx.rotate(state.gardener.action === 'water' ? 0.35 : 0.12);
      ctx.fillStyle = '#cf7338';
      ctx.beginPath();
      ctx.roundRect(-8, -7, 16, 13, 3);
      ctx.fill();
      ctx.strokeStyle = '#994b1e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-7, -2, 6, Math.PI * 0.5, Math.PI * 1.6);
      ctx.stroke();
      // Spout
      ctx.strokeStyle = '#cf7338';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(7, 1);
      ctx.lineTo(19, -8);
      ctx.stroke();
      ctx.fillStyle = '#e59a54';
      ctx.beginPath();
      ctx.ellipse(20, -9, 3, 4.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      if (state.gardener.action === 'water') {
        ctx.strokeStyle = 'rgba(116, 206, 246, 0.88)';
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(22, -8 + i * 1.5);
          ctx.quadraticCurveTo(36 + i * 4, -2 + i * 2, 42 + i * 5, 16 + i * 3);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(165, 228, 255, 0.92)';
        for (const [dx, dy] of [[34, 6], [42, 14], [49, 21], [38, 18]]) {
          ctx.beginPath();
          ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (state.activeTool === 'harvest') {
      ctx.fillStyle = '#b98749';
      ctx.beginPath();
      ctx.roundRect(10, 2, 16, 12, 4);
      ctx.fill();
      ctx.strokeStyle = '#7d5627';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(18, 2, 7, Math.PI, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWeatherAndAmbient(ctx, state, season, isTwilight) {
    if (state.weatherId === 'shower') {
      ctx.strokeStyle = 'rgba(210, 236, 250, 0.58)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 65; i++) {
        const rx = ((i * 73 + this.time * 140) % 940);
        const ry = ((i * 97 + this.time * 390) % 620);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 18);
        ctx.stroke();
      }
    }

    // Butterflies near blooming marigolds
    for (const bed of state.beds) {
      if (bed.cropId === 'marigold' && getCropGrowthStage(bed) >= 4) {
        const b = BED_LAYOUT[bed.id];
        const bx = b.x + b.w / 2 + Math.sin(this.time * 2.4 + bed.id) * 26;
        const by = b.y + 18 + Math.cos(this.time * 3.1 + bed.id) * 10;
        ctx.fillStyle = '#ffe58f';
        ctx.beginPath();
        ctx.ellipse(bx - 3, by, 4, 2.5, -0.4, 0, Math.PI * 2);
        ctx.ellipse(bx + 3, by, 4, 2.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (isTwilight) {
      for (let i = 0; i < 18; i++) {
        const fx = 120 + ((i * 93) % 780) + Math.sin(this.time + i) * 14;
        const fy = 260 + ((i * 61) % 280) + Math.cos(this.time * 1.3 + i) * 10;
        ctx.fillStyle = 'rgba(255, 224, 128, 0.72)';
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
      ctx.fillStyle =
        p.kind === 'water'
          ? 'rgba(110, 200, 245, 0.88)'
          : p.kind === 'gold'
            ? 'rgba(244, 185, 58, 0.92)'
            : 'rgba(112, 74, 42, 0.85)';
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const pop of state.popups) {
      const b = BED_LAYOUT[pop.bedId] ?? BED_LAYOUT[0];
      const px = b.x + b.w / 2;
      const py = b.y - 6 - (1 - pop.life / pop.maxLife) * 24;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 251, 242, 0.94)';
      ctx.beginPath();
      ctx.roundRect(px - 62, py - 14, 124, 24, 12);
      ctx.fill();
      ctx.strokeStyle = pop.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pop.color;
      ctx.font = '700 12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, px, py + 2);
      ctx.restore();
    }
  }
}
