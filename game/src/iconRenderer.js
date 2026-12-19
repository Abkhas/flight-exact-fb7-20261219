// Small vector icons for fronts, refit families, feats, sorties and the anchor.
// All icons are drawn with paths so they stay crisp at 1024 and at 192.

function line(ctx, x1, y1, x2, y2, color, width = 1.5) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, fill, stroke = null, width = 1.5) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function drawStormIcon(ctx, x, y, size, color = '#f6a623') {
  const s = size;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.4, s * 0.1);
  ctx.lineCap = 'round';
  // cloud cap
  ctx.beginPath();
  ctx.arc(x - s * 0.2, y - s * 0.05, s * 0.2, Math.PI * 0.8, Math.PI * 2.05);
  ctx.arc(x + s * 0.02, y - s * 0.16, s * 0.24, Math.PI * 1.05, Math.PI * 2.1);
  ctx.arc(x + s * 0.24, y - s * 0.04, s * 0.18, Math.PI * 1.3, Math.PI * 2.35);
  ctx.stroke();
  // rain
  for (let i = 0; i < 3; i += 1) {
    line(ctx, x - s * 0.25 + i * s * 0.22, y + s * 0.12, x - s * 0.36 + i * s * 0.22, y + s * 0.4, color, Math.max(1.1, s * 0.08));
  }
  // lightning
  ctx.beginPath();
  ctx.moveTo(x + s * 0.08, y + s * 0.04);
  ctx.lineTo(x - s * 0.04, y + s * 0.22);
  ctx.lineTo(x + s * 0.08, y + s * 0.22);
  ctx.lineTo(x - s * 0.02, y + s * 0.44);
  ctx.stroke();
  ctx.restore();
}

export function drawAnchor(ctx, x, y, size, color = '#f4e8cf') {
  const s = size;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.3, s * 0.11);
  ctx.lineCap = 'round';
  circle(ctx, x, y - s * 0.26, s * 0.11, null, color, ctx.lineWidth);
  line(ctx, x, y - s * 0.15, x, y + s * 0.36, color, ctx.lineWidth);
  line(ctx, x - s * 0.22, y - s * 0.02, x + s * 0.22, y - s * 0.02, color, ctx.lineWidth);
  ctx.beginPath();
  ctx.arc(x, y + s * 0.08, s * 0.34, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  ctx.restore();
}

export function drawFrontIcon(ctx, icon, x, y, size, color = '#f6a623') {
  const s = size;
  ctx.save();
  if (icon === 'band') {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.4, s * 0.1);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - s * 0.36, y - s * 0.2 + i * s * 0.2);
      ctx.bezierCurveTo(x - s * 0.12, y - s * 0.36 + i * s * 0.2, x + s * 0.12, y - s * 0.04 + i * s * 0.2, x + s * 0.36, y - s * 0.2 + i * s * 0.2);
      ctx.stroke();
    }
  } else if (icon === 'gust') {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.4, s * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x - s * 0.12, y, s * 0.24, Math.PI * 0.3, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + s * 0.1, y - s * 0.14, s * 0.16, Math.PI * 0.6, Math.PI * 2.1);
    ctx.stroke();
    line(ctx, x - s * 0.36, y + s * 0.18, x + s * 0.34, y + s * 0.18, color, Math.max(1.2, s * 0.09));
  } else if (icon === 'wall') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.38, y + s * 0.28);
    ctx.lineTo(x - s * 0.34, y - s * 0.12);
    ctx.quadraticCurveTo(x - s * 0.28, y - s * 0.38, x - s * 0.06, y - s * 0.34);
    ctx.quadraticCurveTo(x + s * 0.06, y - s * 0.48, x + s * 0.18, y - s * 0.26);
    ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.24, x + s * 0.36, y + s * 0.04);
    ctx.lineTo(x + s * 0.38, y + s * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#071724';
    ctx.lineWidth = Math.max(1.2, s * 0.08);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.06, y - s * 0.16);
    ctx.lineTo(x - s * 0.06, y + s * 0.04);
    ctx.lineTo(x + s * 0.08, y + s * 0.04);
    ctx.lineTo(x - s * 0.02, y + s * 0.24);
    ctx.stroke();
  } else {
    drawStormIcon(ctx, x, y, s, color);
  }
  ctx.restore();
}

export function drawRefitIcon(ctx, icon, x, y, size, color = '#f4e8cf') {
  const s = size;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.2, s * 0.1);
  ctx.lineCap = 'round';
  if (icon === 'legs') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.34, y + s * 0.12);
    ctx.lineTo(x + s * 0.24, y - s * 0.22);
    ctx.lineTo(x + s * 0.36, y - s * 0.02);
    ctx.lineTo(x - s * 0.1, y + s * 0.26);
    ctx.closePath();
    ctx.stroke();
    line(ctx, x - s * 0.3, y - s * 0.16, x + s * 0.12, y - s * 0.16, color, ctx.lineWidth);
  } else if (icon === 'eye') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.38, y);
    ctx.quadraticCurveTo(x, y - s * 0.34, x + s * 0.38, y);
    ctx.quadraticCurveTo(x, y + s * 0.34, x - s * 0.38, y);
    ctx.stroke();
    circle(ctx, x, y, s * 0.11, color);
  } else if (icon === 'hull') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.38, y - s * 0.1);
    ctx.lineTo(x + s * 0.38, y - s * 0.1);
    ctx.lineTo(x + s * 0.22, y + s * 0.22);
    ctx.lineTo(x - s * 0.24, y + s * 0.22);
    ctx.closePath();
    ctx.stroke();
    line(ctx, x, y - s * 0.28, x, y - s * 0.1, color, ctx.lineWidth);
  } else if (icon === 'engine') {
    circle(ctx, x, y, s * 0.14, null, color, ctx.lineWidth);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      line(ctx, x + Math.cos(a) * s * 0.14, y + Math.sin(a) * s * 0.14, x + Math.cos(a) * s * 0.38, y + Math.sin(a) * s * 0.38, color, ctx.lineWidth);
    }
  } else if (icon === 'feather') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.3, y + s * 0.28);
    ctx.quadraticCurveTo(x - s * 0.1, y - s * 0.34, x + s * 0.34, y - s * 0.3);
    ctx.quadraticCurveTo(x + s * 0.26, y + s * 0.14, x - s * 0.3, y + s * 0.28);
    ctx.stroke();
    line(ctx, x - s * 0.26, y + s * 0.24, x + s * 0.16, y - s * 0.16, color, ctx.lineWidth * 0.8);
  } else {
    ctx.beginPath();
    ctx.arc(x, y - s * 0.12, s * 0.16, Math.PI * 0.1, Math.PI * 1.1);
    ctx.stroke();
    line(ctx, x, y - s * 0.28, x, y + s * 0.12, color, ctx.lineWidth);
    ctx.beginPath();
    ctx.arc(x - s * 0.08, y + s * 0.18, s * 0.14, Math.PI * 0.1, Math.PI * 0.95);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFeatIcon(ctx, icon, x, y, size, color = '#f6a623') {
  const s = size;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.1, s * 0.12);
  ctx.lineCap = 'round';
  const l = (x1, y1, x2, y2) => line(ctx, x1, y1, x2, y2, color, ctx.lineWidth);
  if (icon === 'sun') {
    circle(ctx, x, y, s * 0.18, color);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      l(x + Math.cos(a) * s * 0.28, y + Math.sin(a) * s * 0.28, x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.4);
    }
  } else if (icon === 'check') {
    l(x - s * 0.28, y, x - s * 0.06, y + s * 0.24);
    l(x - s * 0.06, y + s * 0.24, x + s * 0.32, y - s * 0.26);
  } else if (icon === 'ring') {
    circle(ctx, x, y, s * 0.28, null, color, ctx.lineWidth);
    circle(ctx, x, y, s * 0.11, color);
  } else if (icon === 'flare') {
    circle(ctx, x, y - s * 0.18, s * 0.14, color);
    l(x, y - s * 0.02, x, y + s * 0.34);
    l(x - s * 0.16, y + s * 0.12, x + s * 0.16, y + s * 0.12);
  } else if (icon === 'cross') {
    l(x - s * 0.28, y, x + s * 0.28, y);
    l(x, y - s * 0.28, x, y + s * 0.28);
  } else if (icon === 'fog') {
    for (let i = 0; i < 3; i += 1) l(x - s * 0.32 + i * s * 0.08, y - s * 0.18 + i * s * 0.18, x + s * 0.32 - i * s * 0.04, y - s * 0.18 + i * s * 0.18);
  } else if (icon === 'crate') {
    ctx.strokeRect(x - s * 0.26, y - s * 0.22, s * 0.52, s * 0.44);
    l(x - s * 0.26, y - s * 0.22, x + s * 0.26, y + s * 0.22);
    l(x + s * 0.26, y - s * 0.22, x - s * 0.26, y + s * 0.22);
  } else if (icon === 'light') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.16, y + s * 0.28);
    ctx.lineTo(x - s * 0.1, y - s * 0.1);
    ctx.lineTo(x + s * 0.1, y - s * 0.1);
    ctx.lineTo(x + s * 0.16, y + s * 0.28);
    ctx.closePath();
    ctx.stroke();
    l(x - s * 0.3, y - s * 0.2, x - s * 0.42, y - s * 0.3);
    l(x + s * 0.3, y - s * 0.2, x + s * 0.42, y - s * 0.3);
  } else if (icon === 'arch') {
    ctx.beginPath();
    ctx.arc(x, y + s * 0.18, s * 0.3, Math.PI, 0);
    ctx.stroke();
    l(x - s * 0.3, y + s * 0.18, x - s * 0.3, y + s * 0.34);
    l(x + s * 0.3, y + s * 0.18, x + s * 0.3, y + s * 0.34);
  } else if (icon === 'moon') {
    ctx.beginPath();
    ctx.arc(x, y, s * 0.28, 0.5, Math.PI * 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + s * 0.12, y - s * 0.08, s * 0.22, 0.6, Math.PI * 1.75);
    ctx.stroke();
  } else if (icon === 'rails') {
    l(x - s * 0.26, y - s * 0.24, x - s * 0.26, y + s * 0.24);
    l(x + s * 0.26, y - s * 0.24, x + s * 0.26, y + s * 0.24);
    for (let i = 0; i < 3; i += 1) l(x - s * 0.26, y - s * 0.16 + i * s * 0.16, x + s * 0.26, y - s * 0.16 + i * s * 0.16);
  } else if (icon === 'feather') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.26, y + s * 0.28);
    ctx.quadraticCurveTo(x, y - s * 0.34, x + s * 0.32, y - s * 0.26);
    ctx.quadraticCurveTo(x + s * 0.16, y + s * 0.2, x - s * 0.26, y + s * 0.28);
    ctx.stroke();
  } else if (icon === 'drop') {
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.34);
    ctx.quadraticCurveTo(x + s * 0.3, y, x, y + s * 0.3);
    ctx.quadraticCurveTo(x - s * 0.3, y, x, y - s * 0.34);
    ctx.stroke();
  } else if (icon === 'eye') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.34, y);
    ctx.quadraticCurveTo(x, y - s * 0.32, x + s * 0.34, y);
    ctx.quadraticCurveTo(x, y + s * 0.32, x - s * 0.34, y);
    ctx.stroke();
    circle(ctx, x, y, s * 0.1, color);
  } else if (icon === 'flame') {
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.34);
    ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.02, x + s * 0.12, y + s * 0.28);
    ctx.quadraticCurveTo(x - s * 0.28, y + s * 0.16, x, y - s * 0.34);
    ctx.stroke();
  } else if (icon === 'clock') {
    circle(ctx, x, y, s * 0.28, null, color, ctx.lineWidth);
    l(x, y, x, y - s * 0.18);
    l(x, y, x + s * 0.14, y + s * 0.08);
  } else if (icon === 'crew') {
    circle(ctx, x, y - s * 0.16, s * 0.12, null, color, ctx.lineWidth);
    ctx.beginPath();
    ctx.arc(x, y + s * 0.26, s * 0.24, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (icon === 'band' || icon === 'gust' || icon === 'wall') {
    drawFrontIcon(ctx, icon, x, y, s * 0.95, color);
  } else {
    circle(ctx, x, y, s * 0.22, null, color, ctx.lineWidth);
  }
  ctx.restore();
}

export function drawSortieIcon(ctx, index, x, y, size, color = '#142129') {
  const s = size;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.2, s * 0.11);
  ctx.lineCap = 'round';
  const l = (x1, y1, x2, y2) => line(ctx, x1, y1, x2, y2, color, ctx.lineWidth);
  if (index === 0) {
    ctx.beginPath();
    ctx.arc(x, y, s * 0.26, 0.2, Math.PI * 1.8);
    ctx.stroke();
    l(x + s * 0.2, y - s * 0.2, x + s * 0.32, y - s * 0.1);
  } else if (index === 1) {
    l(x - s * 0.3, y + s * 0.26, x - s * 0.08, y - s * 0.26);
    l(x - s * 0.08, y - s * 0.26, x + s * 0.1, y + s * 0.1);
    l(x + s * 0.1, y + s * 0.1, x + s * 0.3, y - s * 0.2);
  } else if (index === 2) {
    circle(ctx, x, y - s * 0.16, s * 0.12, color);
    l(x, y - s * 0.02, x, y + s * 0.3);
    l(x - s * 0.16, y + s * 0.12, x + s * 0.16, y + s * 0.12);
  } else if (index === 3) {
    l(x - s * 0.26, y, x + s * 0.26, y);
    l(x, y - s * 0.26, x, y + s * 0.26);
  } else if (index === 4) {
    for (let i = 0; i < 3; i += 1) l(x - s * 0.3 + i * s * 0.08, y - s * 0.16 + i * s * 0.16, x + s * 0.3 - i * s * 0.04, y - s * 0.16 + i * s * 0.16);
  } else if (index === 5) {
    ctx.strokeRect(x - s * 0.24, y - s * 0.22, s * 0.48, s * 0.44);
    l(x - s * 0.24, y - s * 0.22, x + s * 0.24, y + s * 0.22);
  } else if (index === 6) {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.14, y + s * 0.28);
    ctx.lineTo(x - s * 0.08, y - s * 0.12);
    ctx.lineTo(x + s * 0.08, y - s * 0.12);
    ctx.lineTo(x + s * 0.14, y + s * 0.28);
    ctx.closePath();
    ctx.stroke();
    l(x - s * 0.28, y - s * 0.2, x - s * 0.4, y - s * 0.3);
    l(x + s * 0.28, y - s * 0.2, x + s * 0.4, y - s * 0.3);
  } else if (index === 7) {
    ctx.beginPath();
    ctx.arc(x, y + s * 0.16, s * 0.28, Math.PI, 0);
    ctx.stroke();
    l(x - s * 0.28, y + s * 0.16, x - s * 0.28, y + s * 0.32);
    l(x + s * 0.28, y + s * 0.16, x + s * 0.28, y + s * 0.32);
  } else {
    ctx.beginPath();
    ctx.arc(x, y, s * 0.28, 0.5, Math.PI * 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + s * 0.12, y - s * 0.08, s * 0.22, 0.6, Math.PI * 1.75);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCheckMark(ctx, x, y, size, color = '#3fae6a', width = 2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.4, y);
  ctx.lineTo(x - size * 0.1, y + size * 0.3);
  ctx.lineTo(x + size * 0.45, y - size * 0.32);
  ctx.stroke();
  ctx.restore();
}
