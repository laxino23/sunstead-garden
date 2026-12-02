import { crayonEllipse } from './crayon.js';

export function drawCropInBed(ctx, plot, stage, x, y, sway = 0) {
  if (!plot.cropId || stage <= 0) return;
  ctx.save();
  ctx.translate(x, y - 4);
  const scale = plot.habitat === 'pond' ? 1.32 : plot.cropId.includes('tomato') ? 1.26 : 1.4;
  ctx.scale(scale, scale);

  const isHybrid = plot.cropId === 'sunburst_tomato' || plot.cropId === 'frostmoon_pumpkin' || plot.cropId === 'ruby_dewberry';
  if ((stage === 5 || isHybrid) && !plot.rotten) {
    ctx.fillStyle = isHybrid ? 'rgba(218, 152, 245, 0.24)' : 'rgba(255, 224, 120, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, -10, 27, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft botanical ground shadow
  ctx.fillStyle = plot.habitat === 'pond' ? 'rgba(18, 56, 62, 0.24)' : 'rgba(34, 21, 10, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (plot.rotten) {
    drawRottenCrop(ctx);
    if (plot.pest) drawPestOverlay(ctx, plot.pest);
    ctx.restore();
    return;
  }

  if (stage === 1) {
    drawSeedMounds(ctx, plot.habitat === 'pond');
    ctx.restore();
    return;
  }
  if (stage === 2) {
    drawSproutPair(ctx, sway, plot.cropId === 'lotus' ? '#6fb378' : '#8fd164');
    ctx.restore();
    return;
  }

  const id = plot.cropId;
  if (id === 'radish') drawRadish(ctx, stage, sway);
  else if (id === 'marigold') drawMarigold(ctx, stage, sway);
  else if (id === 'ruby_dewberry') drawBerry(ctx, stage, sway, true);
  else if (id === 'tomato' || id === 'sunburst_tomato') drawTomato(ctx, stage, sway, id === 'sunburst_tomato');
  else if (id === 'pumpkin' || id === 'frostmoon_pumpkin') drawPumpkin(ctx, stage, sway, id === 'frostmoon_pumpkin');
  else if (id === 'watercress') drawWatercress(ctx, stage, sway);
  else if (id === 'lotus') drawLotus(ctx, stage, sway);

  if (plot.disease === 'mildew') drawMildewSpeckles(ctx);
  if (plot.pest) drawPestOverlay(ctx, plot.pest);
  if (plot.chemicalResidue) {
    ctx.fillStyle = '#d13628';
    ctx.strokeStyle = '#fff5f2';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-20, -15, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBedWeeds(ctx, x, y, w, h, count) {
  if (!count) return;
  const corners = [[x + 22, y + h - 22], [x + w - 24, y + 22]];
  for (let i = 0; i < Math.min(count, 2); i++) {
    const [wx, wy] = corners[i];
    ctx.save();
    ctx.translate(wx, wy);
    for (const ang of [-0.55, 0, 0.55]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = '#73a142';
      ctx.strokeStyle = '#3a4a24';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-4, -9, 0, -16);
      ctx.quadraticCurveTo(4, -9, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

function drawRottenCrop(ctx) {
  ctx.save();
  for (const ang of [-0.95, -0.25, 0.75]) {
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#74613b';
    ctx.strokeStyle = '#3a2e18';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(-7, -8, -4, -15);
    ctx.quadraticCurveTo(4, -7, 0, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  crayonEllipse(ctx, 0, -2, 10, 6.5, '#645232', '#332815', 77, 1.2);
  ctx.fillStyle = '#2d2417';
  for (const [fx, fy] of [[-11, -18], [9, -20], [2, -23]]) {
    ctx.beginPath();
    ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSeedMounds(ctx, isPond) {
  for (const ox of [-16, 0, 16]) {
    crayonEllipse(ctx, ox, 2, 6.5, 3, isPond ? '#28646e' : '#3b2618', '#2a1d13', ox + 3, 1.2);
    crayonEllipse(ctx, ox, -0.5, 2.5, 1.6, '#e2c282', '#6a5430', ox + 7, 1);
  }
}

function drawSproutPair(ctx, sway, leafColor) {
  for (const ox of [-14, 14]) {
    ctx.save();
    ctx.translate(ox, 2);
    ctx.rotate(sway * 0.6);
    ctx.strokeStyle = '#477639';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -9, 0, -15);
    ctx.stroke();
    crayonEllipse(ctx, -5, -15, 5.5, 3, leafColor, '#38572c', ox + 1, 1.2);
    crayonEllipse(ctx, 5, -15, 5.5, 3, leafColor, '#38572c', ox + 2, 1.2);
    ctx.restore();
  }
}

function drawLeaf(ctx, ox, oy, len, wid, angle, color, vein = 'rgba(235, 250, 210, 0.45)') {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#314728';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-wid, -len * 0.55, 0, -len);
  ctx.quadraticCurveTo(wid, -len * 0.55, 0, 0);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = vein;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(0, -len * 0.75);
  ctx.stroke();
  ctx.restore();
}

function drawRadish(ctx, stage, sway) {
  const sc = stage === 3 ? 0.78 : stage === 4 ? 0.95 : 1.08;
  for (const ox of [-17, 0, 17]) {
    if (stage < 5 && ox === 0) continue;
    ctx.save();
    ctx.translate(ox, ox === 0 ? 5 : 3);
    ctx.scale(sc, sc);
    if (stage >= 4) {
      crayonEllipse(ctx, 0, -2, 8.8, 8, stage === 5 ? '#dc3a4c' : '#e46c74', '#471d22', ox + 5, 1.4);
      ctx.fillStyle = '#fff0ea';
      ctx.beginPath();
      ctx.ellipse(-2.5, -5, 2.2, 1.3, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8e6dc';
      ctx.beginPath();
      ctx.ellipse(-1, 3.2, 3.6, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const by = stage >= 4 ? -9 : -2;
    drawLeaf(ctx, 0, by, 20, 5.5, -0.48 + sway, '#4f8e44');
    drawLeaf(ctx, 0, by, 24, 6.2, sway * 0.8, '#65ae53');
    drawLeaf(ctx, 0, by, 19, 5.5, 0.48 + sway, '#48823e');
    ctx.restore();
  }
}

function drawLettuce(ctx, stage, sway) {
  const layers = stage === 3 ? 5 : stage === 4 ? 8 : 10;
  const r = stage === 3 ? 13 : stage === 4 ? 19 : 23;
  ctx.save();
  ctx.translate(0, 2);
  ctx.rotate(sway * 0.25);
  for (let i = 0; i < layers; i++) {
    const a = (i / layers) * Math.PI * 2;
    crayonEllipse(ctx, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.31 - 6, r * 0.54, r * 0.4, i % 2 === 0 ? '#6bb249' : '#87ca5f', '#325426', i + 11, 1.2);
  }
  if (stage >= 4) {
    crayonEllipse(ctx, 0, -8, r * 0.45, r * 0.34, '#c4ea8d', '#3e662e', 33, 1.2);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(-4, -10, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMarigold(ctx, stage, sway) {
  for (const ox of [-16, 0, 16]) {
    if (stage < 5 && ox === 0) continue;
    ctx.save();
    ctx.translate(ox, ox === 0 ? 5 : 3);
    ctx.rotate(sway * 0.7);
    ctx.strokeStyle = '#3b6430';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -16, 0, -27);
    ctx.stroke();
    drawLeaf(ctx, 0, -9, 13, 4, -0.8, '#538e43');
    drawLeaf(ctx, 0, -13, 13, 4, 0.8, '#538e43');
    if (stage >= 4) {
      const petals = stage === 5 ? 9 : 6;
      const r = stage === 5 ? 10 : 7;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        crayonEllipse(ctx, Math.cos(a) * r * 0.5, -28 + Math.sin(a) * r * 0.44, r * 0.52, r * 0.34, i % 2 === 0 ? '#f7bc2e' : '#e4831e', '#6e3b10', i + ox, 1);
      }
      crayonEllipse(ctx, 0, -28, r * 0.34, r * 0.34, '#c45214', '#5c260a', ox + 9, 1);
    }
    ctx.restore();
  }
}

function drawBerry(ctx, stage, sway, isHybrid) {
  ctx.save();
  ctx.translate(0, 3);
  for (const [ox, oy, ang] of [[-16, -4, -0.55], [-5, -6, -0.15], [6, -6, 0.15], [16, -4, 0.55]]) {
    drawLeaf(ctx, ox, oy, 20, 6.8, ang + sway * 0.6, isHybrid ? '#4c8f68' : '#488842');
  }
  if (stage === 4) {
    for (const [fx, fy] of [[-14, -15], [0, -18], [13, -15]]) {
      crayonEllipse(ctx, fx, fy, 4.4, 4.4, isHybrid ? '#f4c8f2' : '#fff9ee', '#473d34', fx, 1);
      ctx.fillStyle = '#f0b83a';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 5) {
    for (const [bx, by] of [[-18, -5], [-6, -9], [7, -8], [18, -5]]) {
      crayonEllipse(ctx, bx, by + 1, 5, 6.5, isHybrid ? '#9b3090' : '#df3448', '#461825', bx + 20, 1.3);
      ctx.fillStyle = isHybrid ? '#ffd6fa' : '#ffe2e5';
      ctx.beginPath();
      ctx.arc(bx - 1.5, by - 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTomato(ctx, stage, sway, isSunburst) {
  ctx.save();
  ctx.translate(0, 4);
  if (isSunburst && stage >= 4) {
    ctx.fillStyle = 'rgba(255, 208, 74, 0.22)';
    ctx.beginPath();
    ctx.arc(0, -28, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#997344';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-4, -54);
  ctx.moveTo(22, 0);
  ctx.lineTo(4, -54);
  ctx.moveTo(-16, -23);
  ctx.lineTo(16, -23);
  ctx.moveTo(-11, -39);
  ctx.lineTo(11, -39);
  ctx.stroke();

  const h = stage === 3 ? 28 : stage === 4 ? 43 : 50;
  ctx.strokeStyle = '#3b6f32';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 10 - 6, -h * 0.5, sway * 14, -h);
  ctx.stroke();

  const spots = stage === 3 ? [[-8, -14], [9, -20]] : [[-12, -16], [11, -24], [-10, -34], [9, -41]];
  for (const [lx, ly] of spots) drawLeaf(ctx, lx, ly, 13, 5, (lx < 0 ? -0.9 : 0.9) + sway, '#4a8f41');

  if (stage === 4) {
    for (const [fx, fy] of [[-8, -28], [10, -36]]) crayonEllipse(ctx, fx, fy, 3.8, 3.8, '#f2cc3f', '#6b5314', fx, 1);
  } else if (stage === 5) {
    for (const [tx, ty] of [[-11, -18], [9, -25], [-6, -37], [8, -43]]) {
      crayonEllipse(ctx, tx, ty, 6.2, 6, isSunburst ? '#f7a224' : '#d93829', '#4f1e15', tx + 5, 1.3);
      ctx.fillStyle = 'rgba(255,255,245,0.65)';
      ctx.beginPath();
      ctx.arc(tx - 2, ty - 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (isSunburst) {
        ctx.strokeStyle = '#d62e22';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx - 2, ty - 4);
        ctx.lineTo(tx + 1, ty + 4);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawPumpkin(ctx, stage, sway, isFrostmoon) {
  ctx.save();
  ctx.translate(0, 3);
  if (isFrostmoon && stage >= 4) {
    ctx.fillStyle = 'rgba(148, 224, 212, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, -14, 28, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#427238';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-26, -2);
  ctx.quadraticCurveTo(0, -14, 26, -3);
  ctx.stroke();
  drawLeaf(ctx, -20, -4, 17, 7.5, -0.7 + sway * 0.5, isFrostmoon ? '#4e8f84' : '#4b8a42');
  drawLeaf(ctx, 20, -4, 17, 7.5, 0.7 + sway * 0.5, isFrostmoon ? '#4e8f84' : '#4b8a42');

  if (stage === 4) {
    crayonEllipse(ctx, 0, -9, 12.5, 9.8, isFrostmoon ? '#87bfb8' : '#87aa44', '#394f26', 8, 1.4);
  } else if (stage === 5) {
    const c1 = isFrostmoon ? '#75b8ae' : '#d6681c';
    const c2 = isFrostmoon ? '#aee5dc' : '#f0862b';
    const stroke = isFrostmoon ? '#2d5c57' : '#572a10';
    for (const [ox, w, col] of [[-7.5, 8.8, c1], [7.5, 8.8, c1], [0, 9.8, c2]]) {
      crayonEllipse(ctx, ox, -11, w, 12.8, col, stroke, ox + 19, 1.4);
    }
    ctx.fillStyle = isFrostmoon ? '#fff3b8' : 'rgba(255, 232, 185, 0.65)';
    for (const [sx, sy] of [[-4, -15], [3, -10], [0, -18]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#4d6a29';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.quadraticCurveTo(3, -29, 7, -27);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWatercress(ctx, stage, sway) {
  const tufts = stage <= 3 ? [-12, 12] : [-18, 0, 18];
  for (const ox of tufts) {
    for (let i = 0; i < 4; i++) {
      const a = -0.8 + i * 0.52 + sway * 0.6;
      drawLeaf(ctx, ox, 3, stage >= 5 ? 18 : 13, 5.2, a, i % 2 === 0 ? '#4cb888' : '#68d4a0');
    }
    if (stage === 5) {
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath();
      ctx.arc(ox, -13, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLotus(ctx, stage, sway) {
  ctx.save();
  ctx.translate(0, 4);
  for (const [px, py, r] of [[-18, 1, 15.5], [17, 2, 13.5]]) {
    ctx.fillStyle = '#499d6a';
    ctx.strokeStyle = '#24523a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, r, 0.35, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(225, 255, 250, 0.72)';
    ctx.beginPath();
    ctx.arc(px - 3, py - 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3) {
    ctx.strokeStyle = '#3b7d54';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway * 8, -14, 0, -24);
    ctx.stroke();
    if (stage === 3) {
      crayonEllipse(ctx, 0, -26, 6, 9, '#f29cbb', '#6e2c4a', 41, 1.3);
    } else {
      const petals = stage === 5 ? 7 : 5;
      for (let i = 0; i < petals; i++) {
        const a = -1.1 + (i / (petals - 1)) * 2.2;
        ctx.save();
        ctx.translate(0, -22);
        ctx.rotate(a);
        crayonEllipse(ctx, 0, -9, 5.2, 10, i % 2 === 0 ? '#f9bdd4' : '#f287b1', '#6e2c4a', i + 50, 1.2);
        ctx.restore();
      }
      if (stage === 5) crayonEllipse(ctx, 0, -25, 5.2, 3.8, '#f5c547', '#6b4d12', 62, 1.1);
    }
  }
  ctx.restore();
}

function drawPaperBagOverlay(ctx, cropId) {
  ctx.save();
  const spots = cropId.includes('tomato') ? [[-11, -18], [8, -26]] : [[0, -14]];
  for (const [bx, by] of spots) {
    ctx.fillStyle = '#dfc092';
    ctx.strokeStyle = '#694927';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx - 8, by - 9, 16, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#99302c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - 7, by - 4);
    ctx.lineTo(bx + 7, by - 4);
    ctx.stroke();
    ctx.fillStyle = '#f2b838';
    ctx.beginPath();
    ctx.arc(bx, by + 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPestOverlay(ctx, pestId) {
  ctx.save();
  if (pestId === 'looper') {
    for (const [cx, cy] of [[-12, -16], [-6, -19], [0, -16]]) {
      crayonEllipse(ctx, cx, cy, 4.1, 3.6, '#7bc449', '#2b4719', cx + 80, 1.1);
    }
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(1.5, -17, 1, 0, Math.PI * 2);
    ctx.fill();
  } else if (pestId === 'aphid') {
    for (const [ax, ay] of [[-14, -22], [-9, -19], [-12, -16], [10, -24], [14, -20]]) {
      ctx.fillStyle = '#b9d143';
      ctx.strokeStyle = '#3c4a16';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ax, ay, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (pestId === 'beetle') {
    crayonEllipse(ctx, 14, -15, 6, 4.5, '#e0a024', '#33240f', 91, 1.2);
    ctx.fillStyle = '#2a1d11';
    ctx.fillRect(10, -17, 7, 1.8);
    ctx.fillRect(10, -13, 7, 1.8);
  }
  ctx.restore();
}

function drawMildewSpeckles(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(248, 248, 252, 0.88)';
  for (const [mx, my] of [[-12, -10], [-4, -15], [7, -12], [14, -8], [2, -6]]) {
    ctx.beginPath();
    ctx.arc(mx, my, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
