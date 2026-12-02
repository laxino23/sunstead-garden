export function drawCropInBed(ctx, cropId, stage, x, y, sway = 0) {
  if (!cropId || stage <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.18, 1.18);

  if (stage === 1) {
    drawSeedMounds(ctx);
    ctx.restore();
    return;
  }

  if (stage === 2) {
    drawSproutPair(ctx, sway);
    ctx.restore();
    return;
  }

  if (cropId === 'radish') drawRadish(ctx, stage, sway);
  else if (cropId === 'lettuce') drawLettuce(ctx, stage, sway);
  else if (cropId === 'marigold') drawMarigold(ctx, stage, sway);
  else if (cropId === 'strawberry') drawStrawberry(ctx, stage, sway);
  else if (cropId === 'tomato') drawTomato(ctx, stage, sway);
  else if (cropId === 'pumpkin') drawPumpkin(ctx, stage, sway);

  ctx.restore();
}

function drawSeedMounds(ctx) {
  for (const ox of [-18, 0, 18]) {
    ctx.fillStyle = '#3b2618';
    ctx.beginPath();
    ctx.ellipse(ox, 2, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7b57c';
    ctx.beginPath();
    ctx.ellipse(ox, 0, 2.4, 1.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSproutPair(ctx, sway) {
  for (const ox of [-15, 14]) {
    ctx.save();
    ctx.translate(ox, 2);
    ctx.rotate(sway * 0.6);
    ctx.strokeStyle = '#5a8f49';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -10, 0, -16);
    ctx.stroke();

    ctx.fillStyle = '#89c45f';
    ctx.beginPath();
    ctx.ellipse(-5, -16, 6, 3.2, -0.45, 0, Math.PI * 2);
    ctx.ellipse(5, -16, 6, 3.2, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawLeafBlade(ctx, ox, oy, len, wid, angle, color, veinColor) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-wid, -len * 0.55, 0, -len);
  ctx.quadraticCurveTo(wid, -len * 0.55, 0, 0);
  ctx.fill();
  if (veinColor) {
    ctx.strokeStyle = veinColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -len * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRadish(ctx, stage, sway) {
  const scale = stage === 3 ? 0.72 : stage === 4 ? 0.9 : 1.08;
  for (const ox of [-16, 16]) {
    ctx.save();
    ctx.translate(ox, 4);
    ctx.scale(scale, scale);
    if (stage >= 4) {
      ctx.fillStyle = stage === 5 ? '#d93d4a' : '#df6c72';
      ctx.beginPath();
      ctx.ellipse(0, -2, 10, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8e6dc';
      ctx.beginPath();
      ctx.ellipse(-2, 3, 4, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const baseY = stage >= 4 ? -9 : -2;
    drawLeafBlade(ctx, 0, baseY, 22, 6, -0.45 + sway, '#4f8c44', '#85be6c');
    drawLeafBlade(ctx, 0, baseY, 26, 7, sway * 0.8, '#5da34d', '#98ce7b');
    drawLeafBlade(ctx, 0, baseY, 21, 6, 0.48 + sway, '#49823f', '#85be6c');
    ctx.restore();
  }
}

function drawLettuce(ctx, stage, sway) {
  const layers = stage === 3 ? 4 : stage === 4 ? 7 : 10;
  const radius = stage === 3 ? 13 : stage === 4 ? 19 : 24;
  ctx.save();
  ctx.translate(0, 2);
  ctx.rotate(sway * 0.25);
  for (let i = 0; i < layers; i++) {
    const a = (i / layers) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#6fb34c' : '#85c75d';
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * radius * 0.48,
      Math.sin(a) * radius * 0.34 - 6,
      radius * 0.56,
      radius * 0.42,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  if (stage >= 4) {
    ctx.fillStyle = stage === 5 ? '#bce686' : '#9ed46b';
    ctx.beginPath();
    ctx.ellipse(0, -8, radius * 0.48, radius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMarigold(ctx, stage, sway) {
  for (const ox of [-15, 14]) {
    ctx.save();
    ctx.translate(ox, 3);
    ctx.rotate(sway * 0.7);
    ctx.strokeStyle = '#487d3c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -16, 0, -28);
    ctx.stroke();
    drawLeafBlade(ctx, 0, -10, 14, 4, -0.8, '#538e43');
    drawLeafBlade(ctx, 0, -14, 14, 4, 0.8, '#538e43');

    if (stage >= 4) {
      const petals = stage === 5 ? 10 : 6;
      const r = stage === 5 ? 11 : 7;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? '#f3b029' : '#e0801e';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * (r * 0.52), -29 + Math.sin(a) * (r * 0.45), r * 0.55, r * 0.36, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#c45214';
      ctx.beginPath();
      ctx.arc(0, -29, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawStrawberry(ctx, stage, sway) {
  ctx.save();
  ctx.translate(0, 3);
  for (const [ox, oy, ang] of [[-14, -4, -0.5], [0, -6, 0], [14, -4, 0.5]]) {
    drawLeafBlade(ctx, ox, oy, 22, 7.5, ang + sway * 0.6, '#488842', '#7cc068');
  }
  if (stage === 4) {
    for (const [fx, fy] of [[-14, -15], [12, -17]]) {
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0b83a';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 5) {
    for (const [bx, by] of [[-16, -6], [2, -8], [16, -5]]) {
      ctx.fillStyle = '#df3448';
      ctx.beginPath();
      ctx.moveTo(bx - 5.5, by - 2);
      ctx.quadraticCurveTo(bx, by - 7, bx + 5.5, by - 2);
      ctx.quadraticCurveTo(bx + 4, by + 7, bx, by + 9);
      ctx.quadraticCurveTo(bx - 4, by + 7, bx - 5.5, by - 2);
      ctx.fill();
      ctx.fillStyle = '#62a44a';
      ctx.beginPath();
      ctx.ellipse(bx, by - 4, 4.5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTomato(ctx, stage, sway) {
  ctx.save();
  ctx.translate(0, 4);
  // Bamboo A-frame trellis
  ctx.strokeStyle = '#b9935a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-4, -56);
  ctx.moveTo(22, 0);
  ctx.lineTo(4, -56);
  ctx.moveTo(-16, -24);
  ctx.lineTo(16, -24);
  ctx.moveTo(-11, -40);
  ctx.lineTo(11, -40);
  ctx.stroke();

  const height = stage === 3 ? 28 : stage === 4 ? 44 : 52;
  ctx.strokeStyle = '#3f7c37';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 10 - 6, -height * 0.5, sway * 14, -height);
  ctx.stroke();

  const leafSpots = stage === 3 ? [[-8, -14], [9, -20]] : [[-12, -16], [11, -24], [-10, -34], [9, -42]];
  for (const [lx, ly] of leafSpots) {
    drawLeafBlade(ctx, lx, ly, 14, 5.5, (lx < 0 ? -0.9 : 0.9) + sway, '#4a8f41', '#82c56b');
  }

  if (stage === 4) {
    for (const [fx, fy] of [[-8, -28], [10, -36]]) {
      ctx.fillStyle = '#f2cc3f';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 5) {
    for (const [tx, ty] of [[-11, -18], [9, -26], [-6, -38], [8, -44]]) {
      ctx.fillStyle = '#d93829';
      ctx.beginPath();
      ctx.arc(tx, ty, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5846e';
      ctx.beginPath();
      ctx.arc(tx - 2, ty - 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPumpkin(ctx, stage, sway) {
  ctx.save();
  ctx.translate(0, 3);
  ctx.strokeStyle = '#477e3d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -2);
  ctx.quadraticCurveTo(0, -14, 24, -3);
  ctx.stroke();

  drawLeafBlade(ctx, -20, -4, 18, 8, -0.7 + sway * 0.5, '#4b8a42', '#7ec168');
  drawLeafBlade(ctx, 20, -4, 18, 8, 0.7 + sway * 0.5, '#4b8a42', '#7ec168');

  if (stage === 4) {
    ctx.fillStyle = '#87aa44';
    ctx.beginPath();
    ctx.ellipse(0, -9, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 5) {
    // Ribbed golden-orange crown pumpkin
    for (const [ox, w, col] of [[-7, 9, '#d6681c'], [7, 9, '#d6681c'], [0, 10, '#ea7d24']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(ox, -11, w, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f5a147';
    ctx.beginPath();
    ctx.ellipse(-2, -14, 3.5, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#53732c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.quadraticCurveTo(3, -30, 7, -28);
    ctx.stroke();
  }
  ctx.restore();
}
