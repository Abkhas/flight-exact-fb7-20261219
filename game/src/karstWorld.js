// Ha Long Bay backdrop: sunset sky, sun disc, karst tower layers, storm wall and lightning.
// The world is drawn from the state's front and animation clock so every frame moves.

import { PALETTE, clamp } from './config.js';
import { createRandom, range } from './seededRandom.js';

function drawSun(ctx, x, y, r, alpha = 1) {
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 4.6);
  glow.addColorStop(0, `rgba(255,210,122,${0.55 * alpha})`);
  glow.addColorStop(0.35, `rgba(245,150,70,${0.22 * alpha})`);
  glow.addColorStop(1, 'rgba(245,150,70,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 4.6, 0, Math.PI * 2);
  ctx.fill();
  const disc = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
  disc.addColorStop(0, '#fff2c4');
  disc.addColorStop(0.55, '#ffd27a');
  disc.addColorStop(1, '#f08a3c');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCloudMass(ctx, x, y, w, h, seed, dark = '#0a1c2b', mid = '#173447', alpha = 1) {
  const random = createRandom(seed);
  ctx.save();
  ctx.globalAlpha *= alpha;
  // body
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, dark);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, '#0b1d2c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.34);
  const puffs = 13;
  for (let i = 0; i < puffs; i += 1) {
    const px = x + (i / (puffs - 1)) * w;
    const top = y + h * (0.08 + 0.28 * random()) + Math.sin(i * 1.7) * h * 0.07;
    const r = w * (0.07 + random() * 0.06);
    ctx.quadraticCurveTo(px - r * 0.6, top + r * 0.2, px, top);
    ctx.quadraticCurveTo(px + r * 0.6, top - r * 0.1, px + r * 0.9, top + r * 0.5);
  }
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  // lower shelf
  ctx.fillStyle = 'rgba(6,17,27,0.72)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.52, y + h * 0.68, w * 0.56, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStormWall(ctx, state, rect, opts = {}) {
  const { side = 'left', strength = 1, horizonY = rect.y + rect.h * 0.48 } = opts;
  const t = state.animTime ?? 0;
  const flicker = Math.max(0, Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1.2));
  const flash = flicker > 0.72 ? (flicker - 0.72) / 0.28 : 0;
  const wallW = rect.w * (side === 'left' ? 0.34 : 0.38) * clamp(strength, 0.5, 1.25);
  const x = side === 'left' ? rect.x - 8 : rect.x + rect.w - wallW + 8;
  ctx.save();
  // rain curtain under the wall
  const curtain = ctx.createLinearGradient(x, horizonY - 30, x + wallW, horizonY + 120);
  curtain.addColorStop(0, 'rgba(9,25,38,0.78)');
  curtain.addColorStop(1, 'rgba(18,60,76,0.08)');
  ctx.fillStyle = curtain;
  ctx.beginPath();
  ctx.moveTo(x, horizonY - 40);
  ctx.lineTo(x + wallW, horizonY - 40);
  ctx.lineTo(x + wallW * 0.9, horizonY + 150);
  ctx.lineTo(x - 10, horizonY + 150);
  ctx.closePath();
  ctx.fill();
  drawCloudMass(ctx, x, rect.y - 12, wallW, horizonY - rect.y + 65, 91, '#071724', '#17364a', 0.98);
  drawCloudMass(ctx, x + wallW * 0.12, rect.y + 24, wallW * 0.8, horizonY - rect.y + 20, 117, '#0a2031', '#22485c', 0.9);
  // lightning
  if (flash > 0.05) {
    ctx.strokeStyle = `rgba(255,240,190,${0.55 + flash * 0.45})`;
    ctx.lineWidth = 1.8;
    ctx.shadowColor = '#ffe7a8';
    ctx.shadowBlur = 12;
    const lx = x + wallW * (0.38 + 0.22 * Math.sin(t * 3.1));
    let px = lx;
    let py = rect.y + 20;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let i = 0; i < 6; i += 1) {
      px += (Math.sin(i * 2.7 + t * 11) * 16);
      py += (horizonY - rect.y) * 0.11;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  return { flash, x, wallW };
}

function drawKarstTower(ctx, x, baseY, w, h, seed, palette) {
  const random = createRandom(seed);
  ctx.save();
  // main limestone pillar
  const grad = ctx.createLinearGradient(x - w * 0.5, baseY - h, x + w * 0.5, baseY);
  grad.addColorStop(0, palette.light);
  grad.addColorStop(0.45, palette.mid);
  grad.addColorStop(1, palette.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.52, baseY);
  ctx.quadraticCurveTo(x - w * 0.46, baseY - h * 0.35, x - w * 0.38, baseY - h * 0.7);
  ctx.quadraticCurveTo(x - w * 0.3, baseY - h * 0.98, x - w * 0.05, baseY - h);
  ctx.quadraticCurveTo(x + w * 0.3, baseY - h * 0.97, x + w * 0.36, baseY - h * 0.68);
  ctx.quadraticCurveTo(x + w * 0.46, baseY - h * 0.32, x + w * 0.52, baseY);
  ctx.closePath();
  ctx.fill();
  // cliff striations
  ctx.strokeStyle = palette.striation;
  ctx.lineWidth = Math.max(1, w * 0.018);
  for (let i = 0; i < 5; i += 1) {
    const sx = x - w * 0.32 + random() * w * 0.62;
    const sy = baseY - h * (0.15 + random() * 0.6);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + w * 0.05, sy + h * 0.08, sx - w * 0.02, sy + h * 0.2);
    ctx.stroke();
  }
  // vegetation cap
  ctx.fillStyle = palette.veg;
  for (let i = 0; i < 9; i += 1) {
    const vx = x - w * 0.34 + (i / 8) * w * 0.68;
    const vy = baseY - h * (0.93 + 0.05 * Math.sin(i * 2.1)) - random() * h * 0.02;
    ctx.beginPath();
    ctx.ellipse(vx, vy, w * (0.07 + random() * 0.05), h * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // sunlit edge
  ctx.strokeStyle = palette.rim;
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.34, baseY - h * 0.66);
  ctx.quadraticCurveTo(x + w * 0.42, baseY - h * 0.32, x + w * 0.48, baseY - h * 0.04);
  ctx.stroke();
  ctx.restore();
}

export function drawKarsts(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48, mode = 'chase' } = opts;
  const far = { light: '#2f5f6e', mid: '#244c5b', dark: '#183845', striation: 'rgba(8,24,34,0.35)', veg: '#1d4a4c', rim: 'rgba(246,166,35,0.28)' };
  const near = { light: '#25505a', mid: '#173b45', dark: '#0b242e', striation: 'rgba(4,14,20,0.55)', veg: '#123b37', rim: 'rgba(246,166,35,0.42)' };
  const random = createRandom(`karst-${state.seed ?? 9}-${mode}`);
  // far layer
  for (let i = 0; i < 6; i += 1) {
    const x = rect.x + rect.w * (0.08 + i * 0.17 + range(random, -0.03, 0.03));
    if (mode === 'chase' && x < rect.x + rect.w * 0.3) continue;
    const w = rect.w * range(random, 0.08, 0.14);
    const h = rect.h * range(random, 0.16, 0.28);
    drawKarstTower(ctx, x, horizonY + 4, w, h, `far-${i}-${state.seed}`, far);
  }
  // near layer
  if (mode === 'cockpit') {
    drawKarstTower(ctx, rect.x + rect.w * 0.86, horizonY + 28, rect.w * 0.18, rect.h * 0.42, `near-r-${state.seed}`, near);
    drawKarstTower(ctx, rect.x + rect.w * 0.7, horizonY + 18, rect.w * 0.1, rect.h * 0.25, `near-r2-${state.seed}`, near);
  } else if (mode === 'dusk') {
    drawKarstTower(ctx, rect.x + rect.w * 0.1, horizonY + 20, rect.w * 0.16, rect.h * 0.34, `dusk-l-${state.seed}`, near);
    drawKarstTower(ctx, rect.x + rect.w * 0.83, horizonY + 18, rect.w * 0.17, rect.h * 0.36, `dusk-r-${state.seed}`, near);
    drawKarstTower(ctx, rect.x + rect.w * 0.62, horizonY + 12, rect.w * 0.11, rect.h * 0.24, `dusk-m-${state.seed}`, far);
  } else {
    drawKarstTower(ctx, rect.x + rect.w * 0.2, horizonY + 28, rect.w * 0.16, rect.h * 0.38, `near-l-${state.seed}`, near);
    drawKarstTower(ctx, rect.x + rect.w * 0.82, horizonY + 26, rect.w * 0.17, rect.h * 0.4, `near-r-${state.seed}`, near);
    drawKarstTower(ctx, rect.x + rect.w * 0.67, horizonY + 14, rect.w * 0.1, rect.h * 0.24, `near-m-${state.seed}`, far);
  }
}

export function drawSky(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48, dusk = false, warm = 0.85 } = opts;
  const grad = ctx.createLinearGradient(0, rect.y, 0, horizonY + 8);
  if (dusk) {
    grad.addColorStop(0, '#0b1b2e');
    grad.addColorStop(0.42, '#1c3b56');
    grad.addColorStop(0.72, '#6f5a66');
    grad.addColorStop(0.9, '#d97745');
    grad.addColorStop(1, '#f2a24f');
  } else {
    grad.addColorStop(0, '#0b2035');
    grad.addColorStop(0.36, '#1d425c');
    grad.addColorStop(0.62, '#4e6f80');
    grad.addColorStop(0.82, '#d98a55');
    grad.addColorStop(1, '#f3a24a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(rect.x, rect.y, rect.w, horizonY - rect.y + 10);
  // warm horizon glow
  const glow = ctx.createLinearGradient(0, horizonY - 70, 0, horizonY + 8);
  glow.addColorStop(0, 'rgba(246,166,35,0)');
  glow.addColorStop(1, `rgba(255,170,74,${0.34 * warm})`);
  ctx.fillStyle = glow;
  ctx.fillRect(rect.x, horizonY - 70, rect.w, 78);
}

export function drawWorldBackdrop(ctx, state, rect, opts = {}) {
  const { mode = 'chase', horizonY = rect.y + rect.h * 0.48, sunX = rect.x + rect.w * 0.62, sunY = horizonY - 46, wallSide = 'left', wallStrength = 1, dusk = false } = opts;
  drawSky(ctx, state, rect, { horizonY, dusk });
  if (sunX !== null) drawSun(ctx, sunX, sunY, opts.sunR ?? 28, dusk ? 0.9 : 1);
  if (wallSide) drawStormWall(ctx, state, rect, { side: wallSide, strength: wallStrength, horizonY });
  drawKarsts(ctx, state, rect, { horizonY, mode });
  // horizon haze
  const haze = ctx.createLinearGradient(0, horizonY - 24, 0, horizonY + 18);
  haze.addColorStop(0, 'rgba(255,190,110,0)');
  haze.addColorStop(0.55, 'rgba(255,190,110,0.18)');
  haze.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(rect.x, horizonY - 24, rect.w, 42);
}

export function drawLightningOverlay(ctx, state, rect, alpha = 0.18) {
  const t = state.animTime ?? 0;
  const flash = Math.max(0, Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1.2));
  if (flash > 0.78) {
    ctx.save();
    ctx.fillStyle = `rgba(255,240,200,${((flash - 0.78) / 0.22) * alpha})`;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }
}
