// Rain, windscreen droplets, prop blur, spray and wake. Rain slants with the gust;
// spray comes off the floats when the boat is low over the sea.

import { PALETTE, clamp } from './config.js';
import { createRandom } from './seededRandom.js';

export function drawRain(ctx, state, rect, opts = {}) {
  const { intensity = 0.8, slant = 0.35, color = 'rgba(214,238,240,0.42)', count = 90, speed = 1 } = opts;
  const t = state.animTime ?? 0;
  const random = createRandom(`rain-${state.seed ?? 9}-${Math.floor(intensity * 100)}`);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const baseX = random();
    const baseY = random();
    const len = 8 + random() * 16;
    const speedFactor = 0.65 + random() * 0.7;
    const y = rect.y + ((baseY + t * (0.55 + intensity * 0.55) * speedFactor * speed) % 1) * rect.h;
    const x = rect.x + ((baseX + t * 0.05 * slant * speedFactor) % 1) * rect.w;
    const dx = -len * slant * (0.8 + intensity * 0.5);
    const dy = len;
    ctx.strokeStyle = color;
    ctx.globalAlpha = (0.35 + random() * 0.55) * (0.45 + intensity * 0.55);
    ctx.lineWidth = 0.7 + random() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWindscreenRain(ctx, state, rect, opts = {}) {
  const t = state.animTime ?? 0;
  const random = createRandom(`glass-${state.seed ?? 9}`);
  ctx.save();
  // droplets on the glass
  for (let i = 0; i < 34; i += 1) {
    const x = rect.x + random() * rect.w;
    const baseY = random();
    const drift = ((t * (0.006 + random() * 0.012)) % 1);
    const y = rect.y + ((baseY + drift) % 1) * rect.h;
    const r = 0.8 + random() * 2.1;
    ctx.fillStyle = `rgba(210,240,240,${0.12 + random() * 0.18})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 1.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    if (random() > 0.7) {
      ctx.strokeStyle = 'rgba(210,240,240,0.16)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 1.5, y + 8 + random() * 10);
      ctx.stroke();
    }
  }
  // wiper arcs
  ctx.strokeStyle = 'rgba(230,245,245,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const a = -0.55 + i * 0.55 + Math.sin(t * 0.9) * 0.04;
    ctx.beginPath();
    ctx.arc(rect.x + rect.w * 0.5, rect.y + rect.h * 1.05, rect.h * 0.85, a - 0.12, a + 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPropBlur(ctx, x, y, r, angle = 0, color = 'rgba(230,240,238,0.22)') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,33,41,0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,232,0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, 0);
  ctx.lineTo(r * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawSpray(ctx, state, x, y, scale = 1, opts = {}) {
  const t = state.animTime ?? 0;
  const speed = clamp((state.speedKt ?? 80) / 100, 0.5, 1.3);
  const random = createRandom(`spray-${state.seed ?? 9}`);
  ctx.save();
  // wake lines trailing behind the hull
  ctx.strokeStyle = `rgba(226,247,240,${0.18 + speed * 0.14})`;
  ctx.lineWidth = 2 * scale;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const off = (i - 1.5) * 20 * scale;
    ctx.beginPath();
    ctx.moveTo(x + off * 0.5, y + 8 * scale);
    ctx.quadraticCurveTo(x + off * 1.1, y + 42 * scale, x + off * 1.8 + Math.sin(t * 2 + i) * 8 * scale, y + 96 * scale);
    ctx.stroke();
  }
  // spray fan off the floats
  for (let i = 0; i < 26; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const ph = (t * (1.1 + random() * 0.7) + random()) % 1;
    const px = x + side * (44 + ph * 46) * scale + (random() - 0.5) * 10 * scale;
    const py = y + (8 + Math.sin(ph * Math.PI) * (18 + random() * 22)) * scale - ph * 6 * scale;
    const r = (1.2 + random() * 2.2) * (1 - ph * 0.5) * scale;
    ctx.fillStyle = `rgba(235,250,244,${(0.45 - ph * 0.3) * (0.6 + speed * 0.4)})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // prop wash mist
  for (let i = 0; i < 10; i += 1) {
    const ph = (t * 1.4 + random()) % 1;
    ctx.fillStyle = `rgba(235,250,244,${0.12 * (1 - ph)})`;
    ctx.beginPath();
    ctx.ellipse(x + (random() - 0.5) * 150 * scale, y + (30 + ph * 30) * scale, 18 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawRainSplash(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48, count = 26 } = opts;
  const t = state.animTime ?? 0;
  const random = createRandom(`splash-${state.seed ?? 9}`);
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const f = random();
    const x = rect.x + random() * rect.w;
    const y = horizonY + 12 + f * (rect.y + rect.h - horizonY - 20);
    const phase = (t * (0.8 + random()) + random()) % 1;
    ctx.strokeStyle = `rgba(225,245,238,${0.22 * (1 - phase)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + phase * 5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLightningGlow(ctx, state, rect) {
  const t = state.animTime ?? 0;
  const flash = Math.max(0, Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1.2));
  if (flash > 0.78) {
    ctx.save();
    ctx.fillStyle = `rgba(255,240,200,${((flash - 0.78) / 0.22) * 0.16})`;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }
}
