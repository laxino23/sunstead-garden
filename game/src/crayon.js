export function createPaperPatternTile(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  let seed = 4242;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 112, 86, 0.055)' : 'rgba(255, 255, 252, 0.075)';
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 0.6 + rand() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(155, 138, 108, 0.04)';
  ctx.lineWidth = 1;
  for (let y = 4; y < size; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  return canvas;
}

export function createPaperGrainCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(0, 0, width, height);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Soft watercolor paper fibers & pastel tooth
  for (let i = 0; i < 4200; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 0.6 + rand() * 1.8;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 112, 86, 0.045)' : 'rgba(255, 255, 252, 0.07)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(160, 142, 112, 0.035)';
  ctx.lineWidth = 1;
  for (let y = 6; y < height; y += 9) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y + (rand() - 0.5) * 2);
    ctx.stroke();
  }
  return canvas;
}

function jitter(seed, idx, amp = 1.6) {
  const n = Math.sin(seed * 12.9898 + idx * 78.233) * 43758.5453;
  return ((n - Math.floor(n)) - 0.5) * 2 * amp;
}

export function crayonPolygon(ctx, points, fill, stroke = '#3b3128', seed = 1, lineWidth = 1.8) {
  ctx.save();
  ctx.beginPath();
  points.forEach(([px, py], i) => {
    const x = px + jitter(seed, i * 2, 1.5);
    const y = py + jitter(seed, i * 2 + 1, 1.5);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Second faint wax pass for hand-drawn storybook feel
    ctx.globalAlpha *= 0.38;
    ctx.translate(0.9, 0.7);
    ctx.lineWidth = lineWidth * 0.75;
    ctx.stroke();
  }
  ctx.restore();
}

export function crayonEllipse(ctx, cx, cy, rx, ry, fill, stroke = '#3b3128', seed = 1, lineWidth = 1.7) {
  ctx.save();
  ctx.beginPath();
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const jx = jitter(seed, i * 2, rx * 0.06);
    const jy = jitter(seed, i * 2 + 1, ry * 0.06);
    const x = cx + Math.cos(a) * rx + jx;
    const y = cy + Math.sin(a) * ry + jy;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.globalAlpha *= 0.35;
    ctx.translate(0.8, 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

export function crayonRoundRect(ctx, x, y, w, h, r, fill, stroke = '#3b3128', seed = 1, lineWidth = 2) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.globalAlpha *= 0.34;
    ctx.beginPath();
    ctx.roundRect(x + jitter(seed, 1, 1.1), y + jitter(seed, 2, 1.1), w, h, r);
    ctx.lineWidth = lineWidth * 0.8;
    ctx.stroke();
  }
  ctx.restore();
}
