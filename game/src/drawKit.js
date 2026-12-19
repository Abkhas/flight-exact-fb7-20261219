// Canvas drawing helpers: fonts, rounded panels, text wrapping, pills, checkboxes and key caps.
// Every view uses these so the poster style stays one coherent system.

import { FONTS, PALETTE } from './config.js';

export function setFont(ctx, size, weight = 700, family = FONTS.display, style = 'normal') {
  ctx.font = `${style} ${weight} ${size}px ${family}`;
}

export function txt(ctx, value, x, y, opts = {}) {
  const {
    size = 12, weight = 700, family = FONTS.body, color = PALETTE.cream,
    align = 'left', baseline = 'alphabetic', style = 'normal', alpha = 1,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  setFont(ctx, size, weight, family, style);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(String(value), x, y);
  ctx.restore();
}

export function measure(ctx, value, opts = {}) {
  const { size = 12, weight = 700, family = FONTS.body, style = 'normal' } = opts;
  ctx.save();
  setFont(ctx, size, weight, family, style);
  const width = ctx.measureText(String(value)).width;
  ctx.restore();
  return width;
}

export function roundRectPath(ctx, x, y, w, h, r = 4) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill, stroke = null, lineWidth = 1) {
  roundRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function panel(ctx, x, y, w, h, opts = {}) {
  const {
    fill = PALETTE.cream, stroke = 'rgba(7,23,36,0.22)', radius = 5, shadow = true, lineWidth = 1,
  } = opts;
  ctx.save();
  if (shadow) {
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
  }
  fillRR(ctx, x, y, w, h, radius, fill, stroke, lineWidth);
  ctx.restore();
}

export function pill(ctx, x, y, w, h, opts = {}) {
  const { fill = PALETTE.amber, color = PALETTE.ink, text = '', size = 9, weight = 800, stroke = null, align = 'center' } = opts;
  fillRR(ctx, x, y, w, h, h / 2, fill, stroke, 1);
  if (text) {
    const tx = align === 'center' ? x + w / 2 : x + 6;
    txt(ctx, text, tx, y + h / 2 + 0.5, { size, weight, color, align, baseline: 'middle', family: FONTS.display });
  }
}

export function wrapLines(ctx, value, maxWidth, opts = {}) {
  const words = String(value).split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (measure(ctx, trial, opts) <= maxWidth || !current) current = trial;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawWrapped(ctx, value, x, y, maxWidth, lineHeight, opts = {}) {
  const lines = wrapLines(ctx, value, maxWidth, opts);
  lines.forEach((line, i) => txt(ctx, line, x, y + i * lineHeight, opts));
  return lines.length;
}

export function drawCheckbox(ctx, x, y, size, checked, opts = {}) {
  const { color = PALETTE.ink, fill = PALETTE.amber, stroke = PALETTE.ink } = opts;
  fillRR(ctx, x, y, size, size, 2, checked ? fill : 'rgba(255,255,255,0.35)', stroke, 1.2);
  if (checked) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + size * 0.2, y + size * 0.52);
    ctx.lineTo(x + size * 0.43, y + size * 0.76);
    ctx.lineTo(x + size * 0.82, y + size * 0.24);
    ctx.stroke();
    ctx.restore();
  }
}

export function keyCap(ctx, label, x, y, opts = {}) {
  const { size = 7.5, padX = 4, height = 13, fill = 'rgba(244,232,207,0.12)', stroke = 'rgba(244,232,207,0.45)', color = PALETTE.cream, weight = 700 } = opts;
  const width = Math.max(height, measure(ctx, label, { size, weight, family: FONTS.mono }) + padX * 2);
  fillRR(ctx, x, y, width, height, 2.5, fill, stroke, 1);
  txt(ctx, label, x + width / 2, y + height / 2 + 0.5, { size, weight, family: FONTS.mono, color, align: 'center', baseline: 'middle' });
  return width;
}

export function drawKeyStrip(ctx, items, x, y, width, opts = {}) {
  const { height = 18, bg = PALETTE.black, label = 'GLASS HARBOR', labelColor = PALETTE.amber, color = PALETTE.cream } = opts;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, width, height);
  let cursor = x + 8;
  if (label) {
    txt(ctx, label, cursor, y + height / 2 + 0.5, { size: 8.5, weight: 900, color: labelColor, baseline: 'middle', family: FONTS.display });
    cursor += measure(ctx, label, { size: 8.5, weight: 900, family: FONTS.display }) + 10;
  }
  for (const [key, action] of items) {
    const kw = keyCap(ctx, key, cursor, y + 2.5, { size: 7, height: 13, color, fill: 'rgba(244,232,207,0.10)', stroke: 'rgba(244,232,207,0.38)' });
    cursor += kw + 3;
    txt(ctx, action, cursor, y + height / 2 + 0.5, { size: 7, weight: 700, color: 'rgba(244,232,207,0.82)', baseline: 'middle', family: FONTS.body });
    cursor += measure(ctx, action, { size: 7, weight: 700, family: FONTS.body }) + 9;
    if (cursor > x + width - 20) break;
  }
  ctx.restore();
}

export function drawSectionLabel(ctx, value, x, y, opts = {}) {
  const { color = PALETTE.inkSoft, size = 8, weight = 800 } = opts;
  txt(ctx, value, x, y, { size, weight, color, family: FONTS.display });
}

export function drawRule(ctx, x, y, w, color = 'rgba(20,33,41,0.22)', thickness = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.restore();
}

export function drawTapeTicks(ctx, x, y, w, h, opts = {}) {
  const { count = 9, color = 'rgba(244,232,207,0.55)', majorEvery = 2 } = opts;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = 0; i < count; i += 1) {
    const tx = x + (i / (count - 1)) * w;
    const major = i % majorEvery === 0;
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx, y + (major ? h : h * 0.55));
    ctx.stroke();
  }
  ctx.restore();
}

export function drawShadowText(ctx, value, x, y, opts = {}) {
  const { shadow = 'rgba(0,0,0,0.55)', offset = 1.5, ...rest } = opts;
  txt(ctx, value, x + offset, y + offset, { ...rest, color: shadow });
  txt(ctx, value, x, y, rest);
}
