// The acting cast of Ha Long Bay: bobbing junks with lanterns, piers with waving
// rescuees, the lighthouse beam, arcing flares, splashing crates and the ramp mechanic.

import { PALETTE, clamp } from './config.js';
import { createRandom } from './seededRandom.js';

export function drawJunk(ctx, x, y, scale = 1, phase = 0, opts = {}) {
  const bob = Math.sin(phase) * 2.2 * scale;
  const tilt = Math.sin(phase * 0.8 + 1) * 0.025;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(tilt);
  // hull
  ctx.fillStyle = '#3a2418';
  ctx.beginPath();
  ctx.moveTo(-34 * scale, 0);
  ctx.quadraticCurveTo(-28 * scale, 12 * scale, -16 * scale, 12 * scale);
  ctx.lineTo(22 * scale, 12 * scale);
  ctx.quadraticCurveTo(36 * scale, 8 * scale, 44 * scale, -3 * scale);
  ctx.lineTo(30 * scale, -1 * scale);
  ctx.lineTo(-24 * scale, -1 * scale);
  ctx.closePath();
  ctx.fill();
  // stern cabin
  ctx.fillStyle = '#5a3b27';
  ctx.fillRect(-26 * scale, -12 * scale, 16 * scale, 12 * scale);
  ctx.fillStyle = '#d9a24a';
  ctx.fillRect(-21 * scale, -8 * scale, 5 * scale, 4 * scale);
  // masts
  ctx.strokeStyle = '#2a1a12';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(-4 * scale, -2 * scale);
  ctx.lineTo(-4 * scale, -50 * scale);
  ctx.moveTo(18 * scale, -2 * scale);
  ctx.lineTo(18 * scale, -38 * scale);
  ctx.stroke();
  // battened sails
  const sail = (sx, sw, sh) => {
    ctx.fillStyle = 'rgba(190,72,48,0.92)';
    ctx.beginPath();
    ctx.moveTo(sx, -sh);
    ctx.quadraticCurveTo(sx + sw * 0.55, -sh * 0.82, sx + sw, -sh * 0.2);
    ctx.lineTo(sx + sw * 0.92, -sh * 0.08);
    ctx.quadraticCurveTo(sx + sw * 0.45, -sh * 0.24, sx, -sh * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,24,18,0.75)';
    ctx.lineWidth = 1 * scale;
    for (let i = 1; i < 4; i += 1) {
      const yy = -sh + (sh * 0.82 * i) / 4;
      ctx.beginPath();
      ctx.moveTo(sx + 1 * scale, yy);
      ctx.lineTo(sx + sw * (0.8 + i * 0.03), yy + sh * 0.06);
      ctx.stroke();
    }
  };
  sail(-4 * scale, 30 * scale, 44 * scale);
  sail(18 * scale, 20 * scale, 30 * scale);
  // lantern
  const glow = 0.7 + 0.3 * Math.sin(phase * 2.2);
  ctx.fillStyle = `rgba(255,190,80,${glow})`;
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 12 * scale;
  ctx.beginPath();
  ctx.arc(36 * scale, -12 * scale, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

export function drawPier(ctx, x, y, scale = 1, opts = {}) {
  const { people = 2, lantern = true, t = 0 } = opts;
  ctx.save();
  // deck
  ctx.fillStyle = '#4b3324';
  ctx.fillRect(x - 48 * scale, y - 6 * scale, 96 * scale, 7 * scale);
  ctx.fillStyle = '#2d1e15';
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(x - 44 * scale + i * 20 * scale, y + 1 * scale, 4 * scale, 18 * scale);
  }
  // lantern post
  if (lantern) {
    ctx.strokeStyle = '#2d1e15';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(x + 38 * scale, y - 6 * scale);
    ctx.lineTo(x + 38 * scale, y - 34 * scale);
    ctx.lineTo(x + 30 * scale, y - 34 * scale);
    ctx.stroke();
    const glow = 0.7 + 0.3 * Math.sin(t * 2.4);
    ctx.fillStyle = `rgba(255,196,90,${glow})`;
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 12 * scale;
    ctx.beginPath();
    ctx.arc(x + 30 * scale, y - 30 * scale, 3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // waving rescuees
  for (let i = 0; i < people; i += 1) {
    const px = x - 26 * scale + i * 22 * scale;
    const wave = Math.sin(t * 3.2 + i * 1.7);
    ctx.fillStyle = i % 2 === 0 ? '#e7d2a8' : '#c9583e';
    ctx.beginPath();
    ctx.arc(px, y - 17 * scale, 4.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(px - 3.5 * scale, y - 13 * scale, 7 * scale, 10 * scale);
    ctx.strokeStyle = i % 2 === 0 ? '#e7d2a8' : '#c9583e';
    ctx.lineWidth = 2.2 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px + 3 * scale, y - 10 * scale);
    ctx.lineTo(px + (8 + wave * 2) * scale, y - (20 + wave * 3) * scale);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLighthouse(ctx, x, y, scale = 1, opts = {}) {
  const { t = 0, beam = true } = opts;
  ctx.save();
  // rock base
  ctx.fillStyle = '#18333d';
  ctx.beginPath();
  ctx.ellipse(x, y + 6 * scale, 28 * scale, 9 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  // tower
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath();
  ctx.moveTo(x - 9 * scale, y);
  ctx.lineTo(x - 6 * scale, y - 54 * scale);
  ctx.lineTo(x + 6 * scale, y - 54 * scale);
  ctx.lineTo(x + 9 * scale, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94736';
  ctx.fillRect(x - 7.8 * scale, y - 24 * scale, 15.6 * scale, 8 * scale);
  ctx.fillRect(x - 6.5 * scale, y - 46 * scale, 13 * scale, 6 * scale);
  // lamp room
  ctx.fillStyle = '#173746';
  ctx.fillRect(x - 7 * scale, y - 64 * scale, 14 * scale, 10 * scale);
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(x - 4.5 * scale, y - 62 * scale, 9 * scale, 6 * scale);
  ctx.fillStyle = '#8f241d';
  ctx.beginPath();
  ctx.moveTo(x - 9 * scale, y - 64 * scale);
  ctx.lineTo(x, y - 74 * scale);
  ctx.lineTo(x + 9 * scale, y - 64 * scale);
  ctx.closePath();
  ctx.fill();
  if (beam) {
    const a = t * 0.9;
    const len = 170 * scale;
    const spread = 0.16;
    const dir = Math.sin(a) > 0 ? 1 : -1;
    const angle = dir > 0 ? 0.15 + Math.sin(a) * 0.12 : Math.PI - 0.15 - Math.sin(a) * 0.12;
    const g = ctx.createLinearGradient(x, y - 59 * scale, x + Math.cos(angle) * len, y - 59 * scale + Math.sin(angle) * len);
    g.addColorStop(0, 'rgba(255,225,150,0.38)');
    g.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - 59 * scale);
    ctx.lineTo(x + Math.cos(angle - spread) * len, y - 59 * scale + Math.sin(angle - spread) * len);
    ctx.lineTo(x + Math.cos(angle + spread) * len, y - 59 * scale + Math.sin(angle + spread) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawFlares(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48, count = 2 } = opts;
  const t = state.animTime ?? 0;
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const ph = ((t * 0.22 + i * 0.47) % 1);
    const x0 = rect.x + rect.w * (0.25 + i * 0.38);
    const y0 = horizonY + 12;
    const x = x0 + ph * 80 + Math.sin(ph * 5 + i) * 10;
    const y = y0 - Math.sin(ph * Math.PI) * 120 - ph * 40;
    ctx.strokeStyle = `rgba(255,196,110,${0.55 * (1 - ph)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + 30, y0 - 110, x, y);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 26);
    glow.addColorStop(0, 'rgba(255,240,190,0.95)');
    glow.addColorStop(0.3, 'rgba(255,170,70,0.65)');
    glow.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCrates(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48 } = opts;
  const drops = state.drops ?? [];
  ctx.save();
  for (const drop of drops) {
    const x = rect.x + rect.w * (0.3 + ((drop.id.charCodeAt(drop.id.length - 1) * 0.23) % 0.5));
    const y = horizonY + 40;
    const r = 6 + drop.splash * 22;
    ctx.strokeStyle = `rgba(230,248,240,${0.65 * (1 - drop.splash)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(230,248,240,0.55)';
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI * 0.8 + i * 0.4;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.8, y - Math.abs(Math.sin(a)) * r * 0.8 - drop.splash * 8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawMechanic(ctx, x, y, scale = 1, opts = {}) {
  const { t = 0, flip = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -scale : scale, scale);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // legs / overalls
  ctx.fillStyle = '#274b5a';
  ctx.fillRect(-11, -38, 9, 38);
  ctx.fillRect(3, -38, 9, 38);
  ctx.fillStyle = '#162a33';
  ctx.fillRect(-13, -3, 13, 5);
  ctx.fillRect(2, -3, 13, 5);
  // torso
  ctx.fillStyle = '#2f6272';
  ctx.beginPath();
  ctx.moveTo(-15, -38);
  ctx.lineTo(-13, -72);
  ctx.lineTo(13, -72);
  ctx.lineTo(15, -38);
  ctx.closePath();
  ctx.fill();
  // hi-vis vest
  ctx.fillStyle = '#e7a43c';
  ctx.fillRect(-11, -66, 22, 8);
  ctx.fillRect(-11, -52, 22, 6);
  // arms
  const wave = Math.sin(t * 2.1) * 0.08;
  ctx.strokeStyle = '#2f6272';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-13, -66);
  ctx.lineTo(-24, -48 + wave * 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(13, -66);
  ctx.lineTo(25, -56 - wave * 20);
  ctx.stroke();
  // wrench in right hand
  ctx.strokeStyle = '#b9c7c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(25, -56 - wave * 20);
  ctx.lineTo(36, -76 - wave * 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(38, -80 - wave * 20, 4.5, 0.4, Math.PI * 1.7);
  ctx.stroke();
  // head
  ctx.fillStyle = '#d9a878';
  ctx.beginPath();
  ctx.arc(0, -82, 11, 0, Math.PI * 2);
  ctx.fill();
  // cap
  ctx.fillStyle = '#163442';
  ctx.beginPath();
  ctx.arc(0, -86, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-13, -87, 27, 4);
  ctx.fillRect(4, -86, 15, 3.5);
  // face hint
  ctx.fillStyle = '#3b2518';
  ctx.beginPath();
  ctx.arc(-4, -81, 1.2, 0, Math.PI * 2);
  ctx.arc(4, -81, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawToolStand(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 28, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#503a2a';
  ctx.fillRect(-24, -36, 48, 5);
  ctx.fillRect(-24, -18, 48, 5);
  ctx.fillStyle = '#2d1e15';
  ctx.fillRect(-22, -36, 4, 38);
  ctx.fillRect(18, -36, 4, 38);
  // tools
  ctx.strokeStyle = '#b9c7c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, -36);
  ctx.lineTo(-12, -56);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-12, -59, 4, 0.4, Math.PI * 1.7);
  ctx.stroke();
  ctx.fillStyle = '#c94736';
  ctx.fillRect(2, -48, 10, 12);
  ctx.fillStyle = '#e0b56b';
  ctx.fillRect(15, -46, 6, 10);
  ctx.restore();
}

export function drawRescueCast(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48, mode = 'chase' } = opts;
  const t = state.animTime ?? 0;
  const seaY = horizonY + 14;
  if (mode === 'chase') {
    drawJunk(ctx, rect.x + rect.w * 0.78, seaY + 34, 0.62, t * 1.2);
    drawJunk(ctx, rect.x + rect.w * 0.52, seaY + 8, 0.34, t * 1.1 + 1.2);
    drawPier(ctx, rect.x + rect.w * 0.9, seaY + 26, 0.55, { people: 2, t });
    drawLighthouse(ctx, rect.x + rect.w * 0.72, seaY - 4, 0.55, { t });
    drawFlares(ctx, state, rect, { horizonY, count: 2 });
    drawCrates(ctx, state, rect, { horizonY });
  } else if (mode === 'cockpit') {
    drawJunk(ctx, rect.x + rect.w * 0.15, seaY + 46, 0.5, t * 1.1);
    drawFlares(ctx, state, rect, { horizonY, count: 1 });
  } else if (mode === 'dusk') {
    drawJunk(ctx, rect.x + rect.w * 0.86, seaY + 24, 0.55, t * 1.1);
    drawLighthouse(ctx, rect.x + rect.w * 0.93, seaY - 2, 0.62, { t });
  }
}

export function castSummary(state) {
  return {
    flares: (state.flares ?? []).length,
    drops: (state.drops ?? []).length,
    time: state.animTime ?? 0,
  };
}
