// Cockpit view: windscreen frame, rain on the glass, sea lane 24 ahead, PAPI lights,
// target ring, karst on the right and the dark glare shield along the bottom.

import { PALETTE, clamp } from './config.js';
import { drawWorldBackdrop } from './karstWorld.js';
import { drawSea, drawSeaLane } from './seaRenderer.js';
import { drawRescueCast } from './rescueCast.js';
import { drawRain, drawWindscreenRain, drawLightningGlow } from './rainAndSpray.js';
import { txt } from './drawKit.js';

export function drawCockpitScene(ctx, state, rect) {
  const horizonY = rect.y + rect.h * 0.46;
  const bank = clamp((state.bankDeg ?? 0) * 0.35, -8, 8);
  ctx.save();
  // clip to the windscreen opening
  ctx.beginPath();
  ctx.moveTo(rect.x + 34, rect.y + 22);
  ctx.lineTo(rect.x + rect.w - 34, rect.y + 22);
  ctx.lineTo(rect.x + rect.w - 10, rect.y + rect.h - 22);
  ctx.lineTo(rect.x + 10, rect.y + rect.h - 22);
  ctx.closePath();
  ctx.clip();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.rotate((bank * Math.PI) / 180);
  ctx.translate(-(rect.x + rect.w / 2), -(rect.y + rect.h / 2));

  drawWorldBackdrop(ctx, state, { x: rect.x - 60, y: rect.y - 30, w: rect.w + 120, h: rect.h + 60 }, {
    mode: 'cockpit', horizonY, sunX: rect.x + rect.w * 0.24, sunY: horizonY - 42, sunR: 24,
    wallSide: 'left', wallStrength: 0.62, dusk: false,
  });
  drawSea(ctx, state, { x: rect.x - 60, y: rect.y - 20, w: rect.w + 120, h: rect.h + 60 }, {
    horizonY, sunX: rect.x + rect.w * 0.24, view: 'cockpit',
  });
  drawRescueCast(ctx, state, rect, { horizonY, mode: 'cockpit' });
  drawSeaLane(ctx, state, rect, {
    horizonY, runway: state.runway ?? '24', vx: rect.x + rect.w * 0.52, vy: horizonY + 12,
    nearX: rect.x + rect.w * 0.5, nearY: rect.y + rect.h - 8, farHalf: 16, nearHalf: 112, view: 'cockpit', papi: true,
  });
  // target ring ahead
  const ringX = rect.x + rect.w * 0.53;
  const ringY = horizonY + 28;
  const onSpeed = state.onSpeedOverride ?? ((state.speedKt ?? 0) >= (state.gateMin ?? 70) && (state.speedKt ?? 0) <= (state.gateMax ?? 84));
  ctx.save();
  ctx.strokeStyle = onSpeed ? '#f6a623' : '#e87862';
  ctx.lineWidth = 3.2;
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.ellipse(ringX, ringY, 44, 30, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(244,232,207,0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(ringX, ringY, 31, 21, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // rain inside the clipped windscreen
  drawRain(ctx, state, rect, { intensity: 0.72, slant: 0.42, count: 74, color: 'rgba(214,238,240,0.34)', speed: 1.15 });
  drawLightningGlow(ctx, state, rect);
  ctx.restore();

  // windscreen glass droplets and wipers
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(rect.x + 34, rect.y + 22);
  ctx.lineTo(rect.x + rect.w - 34, rect.y + 22);
  ctx.lineTo(rect.x + rect.w - 10, rect.y + rect.h - 22);
  ctx.lineTo(rect.x + 10, rect.y + rect.h - 22);
  ctx.closePath();
  ctx.clip();
  drawWindscreenRain(ctx, state, rect);
  ctx.restore();

  drawCockpitFrame(ctx, rect);
}

export function drawCockpitFrame(ctx, rect) {
  const x = rect.x;
  const y = rect.y;
  const w = rect.w;
  const h = rect.h;
  ctx.save();
  // outer frame: top band, bottom glare shield and two side pillars (never fill the glass)
  ctx.fillStyle = '#0a1a25';
  ctx.fillRect(x, y, w, 30);
  ctx.fillRect(x, y + h - 22, w, 22);
  for (const side of [-1, 1]) {
    const px = side === -1 ? x : x + w;
    ctx.fillStyle = '#0c1f2b';
    ctx.beginPath();
    ctx.moveTo(px, y + 24);
    ctx.lineTo(px + side * 38, y + 26);
    ctx.lineTo(px + side * 12, y + h - 18);
    ctx.lineTo(px, y + h - 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(185,138,69,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px + side * 34, y + 28);
    ctx.lineTo(px + side * 10, y + h - 22);
    ctx.stroke();
  }
  // top rail brass trim and rivets
  ctx.strokeStyle = 'rgba(185,138,69,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 36, y + 26);
  ctx.lineTo(x + w - 36, y + 26);
  ctx.stroke();
  ctx.fillStyle = 'rgba(224,181,107,0.7)';
  for (let i = 0; i < 17; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 44 + i * ((w - 88) / 16), y + 15, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // glare shield
  const shield = ctx.createLinearGradient(0, y + h - 38, 0, y + h);
  shield.addColorStop(0, '#102c3a');
  shield.addColorStop(1, '#07131d');
  ctx.fillStyle = shield;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h - 22);
  ctx.lineTo(x + w - 8, y + h - 22);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(185,138,69,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + h - 20);
  ctx.lineTo(x + w - 12, y + h - 20);
  ctx.stroke();
  // small compass repeater on the glare shield
  ctx.fillStyle = '#0a1a25';
  ctx.strokeStyle = 'rgba(185,138,69,0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - 10, 13, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  txt(ctx, 'No. 7', x + w / 2, y + h - 14, { size: 7, weight: 800, color: '#e0b56b', align: 'center', baseline: 'middle' });
  ctx.restore();
}

export function cockpitViewState(state) {
  return {
    view: 'cockpit',
    heading: Math.round(state.headingDeg ?? 0),
    alt: Math.round(state.altFt ?? 0),
    speed: Math.round(state.speedKt ?? 0),
  };
}
