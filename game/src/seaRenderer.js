// Moving sea, swell lanes, whitecaps, sun glitter and the sea-lane / runway perspective strip.
// The sea is drawn from the seaState module and the animation clock, never a static fill.

import { PALETTE, clamp } from './config.js';
import { seaColor, waveOffset, whitecapAmount } from './seaState.js';

export function drawSea(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48, sunX = rect.x + rect.w * 0.62, view = 'chase' } = opts;
  const t = state.animTime ?? 0;
  const colors = seaColor(state);
  const seaH = rect.y + rect.h - horizonY + 8;
  const grad = ctx.createLinearGradient(0, horizonY, 0, horizonY + seaH);
  grad.addColorStop(0, '#2c7a84');
  grad.addColorStop(0.12, colors.light);
  grad.addColorStop(0.42, colors.mid);
  grad.addColorStop(1, colors.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(rect.x, horizonY, rect.w, seaH);

  // sun path on the water
  ctx.save();
  const pathW = rect.w * 0.16;
  for (let i = 0; i < 26; i += 1) {
    const f = i / 25;
    const y = horizonY + 4 + f * seaH * 0.9;
    const w = pathW * (0.25 + f * 1.2) * (0.7 + 0.3 * Math.sin(t * 2.2 + i * 1.7));
    const x = sunX + Math.sin(t * 1.1 + i * 1.3) * (5 + f * 14);
    ctx.fillStyle = `rgba(255,206,128,${0.22 * (1 - f * 0.65)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, 1.3 + f * 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // perspective swell lines
  const white = whitecapAmount(state);
  for (let i = 0; i < 15; i += 1) {
    const f = i / 14;
    const y = horizonY + 6 + Math.pow(f, 1.55) * (seaH - 10);
    const amp = 1.2 + f * 4.8;
    const phase = t * (0.7 + f * 0.9) + i * 0.8;
    ctx.strokeStyle = `rgba(190,235,225,${0.08 + f * 0.16 + white * 0.06})`;
    ctx.lineWidth = 1 + f * 1.6;
    ctx.beginPath();
    for (let x = rect.x - 20; x <= rect.x + rect.w + 20; x += 26) {
      const yy = y + Math.sin(x * 0.018 + phase) * amp + Math.sin(x * 0.041 - phase * 0.7) * amp * 0.4;
      if (x === rect.x - 20) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // whitecaps
  const caps = Math.round(5 + white * 16);
  for (let i = 0; i < caps; i += 1) {
    const fx = ((i * 0.618 + 0.13) % 1);
    const fy = ((i * 0.377 + 0.11) % 1);
    const x = rect.x + fx * rect.w + Math.sin(t * 1.3 + i * 2.2) * 8;
    const y = horizonY + 16 + fy * (seaH - 28);
    const w = 4 + fy * 10;
    ctx.fillStyle = `rgba(232,248,240,${0.25 + white * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 1.2 + fy * 1.2, -0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // near wave crests
  for (let i = 0; i < 4; i += 1) {
    const y = horizonY + seaH * (0.62 + i * 0.1);
    ctx.strokeStyle = `rgba(220,245,238,${0.13 + white * 0.1})`;
    ctx.lineWidth = 2 + i * 0.5;
    ctx.beginPath();
    for (let x = rect.x; x <= rect.x + rect.w; x += 18) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + i * 1.9) * (4 + i * 2);
      if (x === rect.x) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

export function drawSeaLane(ctx, state, rect, opts = {}) {
  const {
    horizonY = rect.y + rect.h * 0.48,
    runway = state.runway ?? '27',
    vx = rect.x + rect.w * 0.68,
    vy = horizonY + 2,
    nearX = rect.x + rect.w * 0.6,
    nearY = rect.y + rect.h - 8,
    farHalf = 10,
    nearHalf = 74,
    label = true,
    view = 'chase',
    papi = true,
  } = opts;
  const t = state.animTime ?? 0;
  ctx.save();
  // runway / sea lane surface
  const grad = ctx.createLinearGradient(0, vy, 0, nearY);
  grad.addColorStop(0, '#1b4a54');
  grad.addColorStop(0.4, '#173b45');
  grad.addColorStop(1, '#0c2731');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(vx - farHalf, vy);
  ctx.lineTo(vx + farHalf, vy);
  ctx.lineTo(nearX + nearHalf, nearY);
  ctx.lineTo(nearX - nearHalf, nearY);
  ctx.closePath();
  ctx.fill();

  // water shimmer inside the lane so it reads as a lit sea lane, not asphalt
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(vx - farHalf, vy);
  ctx.lineTo(vx + farHalf, vy);
  ctx.lineTo(nearX + nearHalf, nearY);
  ctx.lineTo(nearX - nearHalf, nearY);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 12; i += 1) {
    const f = (i + 0.5) / 12;
    const y = vy + (nearY - vy) * f;
    const half = farHalf + (nearHalf - farHalf) * f;
    const cx = vx + (nearX - vx) * f;
    const w = half * (0.45 + 0.35 * Math.sin(i * 1.7 + t * 0.8));
    ctx.strokeStyle = `rgba(126,214,208,${0.10 + 0.07 * Math.sin(i * 2.1 + t)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - w, y);
    ctx.lineTo(cx + w, y);
    ctx.stroke();
  }
  ctx.restore();

  // edge lines
  ctx.strokeStyle = 'rgba(244,232,207,0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(vx - farHalf, vy);
  ctx.lineTo(nearX - nearHalf, nearY);
  ctx.moveTo(vx + farHalf, vy);
  ctx.lineTo(nearX + nearHalf, nearY);
  ctx.stroke();

  // centreline dashes
  ctx.strokeStyle = 'rgba(244,232,207,0.72)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i += 1) {
    const f0 = i / 8;
    const f1 = f0 + 0.055;
    const x0 = vx + (nearX - vx) * f0;
    const y0 = vy + (nearY - vy) * f0;
    const x1 = vx + (nearX - vx) * f1;
    const y1 = vy + (nearY - vy) * f1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  // threshold bars
  ctx.strokeStyle = 'rgba(244,232,207,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(vx - farHalf * 0.8, vy + 3);
  ctx.lineTo(vx + farHalf * 0.8, vy + 3);
  ctx.stroke();

  // runway number
  if (label) {
    ctx.save();
    ctx.translate(vx, vy + 15);
    ctx.scale(1, 0.7);
    ctx.font = '800 15px "Bahnschrift", "Arial Narrow", sans-serif';
    ctx.fillStyle = 'rgba(244,232,207,0.92)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(runway), 0, 0);
    ctx.restore();
  }

  // edge lights
  for (let i = 0; i < 7; i += 1) {
    const f = 0.12 + i * 0.13;
    const y = vy + (nearY - vy) * f;
    const half = farHalf + (nearHalf - farHalf) * f;
    const cx = vx + (nearX - vx) * f;
    const blink = 0.65 + 0.35 * Math.sin(t * 3.2 + i * 1.4);
    for (const side of [-1, 1]) {
      ctx.fillStyle = `rgba(255,196,90,${blink})`;
      ctx.beginPath();
      ctx.arc(cx + side * half, y, 1.5 + f * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // PAPI-style glideslope lights to the left of the lane
  if (papi) {
    const px = vx - farHalf - (view === 'cockpit' ? 42 : 26);
    const py = vy + 10;
    for (let i = 0; i < 4; i += 1) {
      const red = i < 2;
      ctx.fillStyle = red ? '#e14a35' : '#fff4dd';
      ctx.shadowColor = red ? '#e14a35' : '#fff4dd';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(px + i * 9, py, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

export function drawSeaReflection(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48, sunX = rect.x + rect.w * 0.62 } = opts;
  const t = state.animTime ?? 0;
  ctx.save();
  for (let i = 0; i < 9; i += 1) {
    const y = horizonY + 10 + i * 9;
    const w = 18 + i * 5 + Math.sin(t * 2 + i) * 5;
    ctx.fillStyle = `rgba(255,210,122,${0.16 - i * 0.012})`;
    ctx.beginPath();
    ctx.ellipse(sunX + Math.sin(t * 1.4 + i * 1.2) * 8, y, w, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function seaRectFor(view, rect) {
  return { x: rect.x, y: rect.y + rect.h * 0.48, w: rect.w, h: rect.h * 0.52 };
}
