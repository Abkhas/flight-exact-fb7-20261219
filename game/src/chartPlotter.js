// Chart plotter: the round chart card on the cover and the full chart overlay on M.
// The route, rings, runway and plane marker are plotted from the live state.

import { PALETTE, clamp } from './config.js';
import { txt, fillRR, roundRectPath } from './drawKit.js';
import { createRandom } from './seededRandom.js';

function plotPoint(cx, cy, r, routeDist, lateralNm, routeLength) {
  const f = clamp(routeDist / Math.max(0.5, routeLength), 0, 1);
  const x = cx + lateralNm * r * 4.2;
  const y = cy + r * 0.86 - f * r * 1.72;
  return { x, y };
}

export function drawMiniChart(ctx, cx, cy, r, state, opts = {}) {
  const sortieLength = state.routeLengthNm ?? 3;
  const routeDist = state.routeDistNm ?? 0;
  const t = state.animTime ?? 0;
  ctx.save();
  // circular chart face
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.3, r * 0.1, cx, cy, r);
  grad.addColorStop(0, '#1b4b5b');
  grad.addColorStop(1, '#0a2734');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#b98a45';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
  ctx.clip();
  // grid
  ctx.strokeStyle = 'rgba(244,232,207,0.10)';
  ctx.lineWidth = 0.8;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + i * r * 0.32);
    ctx.lineTo(cx + r, cy + i * r * 0.32);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + i * r * 0.32, cy - r);
    ctx.lineTo(cx + i * r * 0.32, cy + r);
    ctx.stroke();
  }
  // coast / karst blobs
  const random = createRandom(`chart-${state.seed ?? 9}`);
  ctx.fillStyle = 'rgba(244,232,207,0.16)';
  for (let i = 0; i < 6; i += 1) {
    const bx = cx + (random() - 0.5) * r * 1.6;
    const by = cy + (random() - 0.5) * r * 1.6;
    ctx.beginPath();
    ctx.ellipse(bx, by, r * (0.14 + random() * 0.12), r * (0.1 + random() * 0.1), random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // route line
  const start = plotPoint(cx, cy, r, 0, 0, sortieLength);
  const end = plotPoint(cx, cy, r, sortieLength, 0, sortieLength);
  ctx.strokeStyle = 'rgba(246,166,35,0.75)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // runway marker
  ctx.strokeStyle = '#f4e8cf';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(end.x - 7, end.y);
  ctx.lineTo(end.x + 7, end.y);
  ctx.stroke();
  txt(ctx, state.runway ?? '27', end.x + 10, end.y + 2, { size: 7, weight: 900, color: '#f4e8cf', family: '"Bahnschrift", sans-serif' });
  // rings / gates
  for (const target of state.targets ?? []) {
    const p = plotPoint(cx, cy, r, target.distNm, target.latNm, sortieLength);
    const done = target.threaded || target.gatePassed;
    ctx.strokeStyle = target.dropped ? '#e87862' : done ? '#f6a623' : 'rgba(244,232,207,0.65)';
    ctx.lineWidth = done ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, target.isRing ? 2.6 : 1.8, 0, Math.PI * 2);
    ctx.stroke();
    if (done) {
      ctx.fillStyle = '#f6a623';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // plane marker
  const plane = plotPoint(cx, cy, r, routeDist, state.lateralNm ?? 0, sortieLength);
  ctx.save();
  ctx.translate(plane.x, plane.y);
  ctx.rotate(((state.headingDeg ?? 0) - (state.routeHeading ?? 0)) * Math.PI / 180);
  ctx.fillStyle = '#f6a623';
  ctx.strokeStyle = '#071724';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 5);
  ctx.lineTo(0, 2.5);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // sweep
  ctx.strokeStyle = 'rgba(255,210,122,0.22)';
  ctx.lineWidth = 1;
  const sweep = t * 0.8;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * r, cy + Math.sin(sweep) * r);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function drawChartCard(ctx, state, x, y, w, h) {
  ctx.save();
  fillRR(ctx, x, y, w, h, 5, 'rgba(7,23,36,0.92)', 'rgba(185,138,69,0.55)', 1);
  const r = Math.min(h * 0.44, 32);
  drawMiniChart(ctx, x + r + 8, y + h / 2, r, state);
  const tx = x + r * 2 + 16;
  const chartDist = state.routeDistNm ?? 0;
  const toRunway = Math.max(0, (state.routeLengthNm ?? 0) - chartDist);
  txt(ctx, `CHART ${chartDist.toFixed(1)} NM`, tx, y + 17, { size: 7.8, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `LANE ${state.runway ?? '27'} - ${toRunway.toFixed(1)} NM TO GO`, tx, y + 31, { size: 7.6, weight: 900, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const next = (state.targets ?? []).find((target) => !target.threaded && !target.dropped && !target.missed && target.distNm >= (state.routeDistNm ?? 0));
  txt(ctx, next ? `RING ${next.index + 1}/${state.sortie?.ringCount ?? state.targets.length}` : 'LANE CLEAR', tx, y + 45, { size: 8.2, weight: 900, color: next ? PALETTE.amber : '#7fe0a4', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `WALL ${(state.wallNmOverride ?? clamp((state.landfallSec ?? 0) / 100, 0, 48)).toFixed(1)} NM BEHIND`, tx, y + 59, { size: 6.8, weight: 800, color: '#ffb09e', family: '"Bahnschrift", sans-serif' });
  ctx.restore();
}

export function drawChartOverlay(ctx, state) {
  const x = 200;
  const y = 130;
  const w = 620;
  const h = 370;
  ctx.save();
  fillRR(ctx, x, y, w, h, 8, 'rgba(6,19,29,0.94)', 'rgba(185,138,69,0.8)', 2);
  txt(ctx, 'HA LONG BAY - CHART', x + 20, y + 28, { size: 18, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, 'M CLOSE CHART', x + w - 20, y + 28, { size: 9, weight: 800, color: 'rgba(244,232,207,0.65)', align: 'right', family: '"Bahnschrift", sans-serif' });
  drawMiniChart(ctx, x + 170, y + 200, 145, state);
  // right column route summary
  const rx = x + 350;
  txt(ctx, 'ROUTE', rx, y + 76, { size: 10, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", sans-serif' });
  txt(ctx, `${state.sortie?.name ?? 'SORTIE'}`, rx, y + 96, { size: 16, weight: 900, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `RUNWAY ${state.runway ?? '27'} - ${(state.routeLengthNm - (state.routeDistNm ?? 0)).toFixed(1)} NM AHEAD`, rx, y + 116, { size: 9, weight: 800, color: 'rgba(244,232,207,0.78)', family: '"Bahnschrift", sans-serif' });
  txt(ctx, `WALL ${(state.wallNmOverride ?? clamp((state.landfallSec ?? 0) / 100, 0, 48)).toFixed(1)} NM BEHIND`, rx, y + 132, { size: 9, weight: 800, color: '#e87862', family: '"Bahnschrift", sans-serif' });
  const rows = (state.targets ?? []).slice(0, 8);
  rows.forEach((target, i) => {
    const ry = y + 160 + i * 18;
    const done = target.threaded || target.gatePassed;
    txt(ctx, `${String(target.index + 1).padStart(2, '0')}  ${target.isRing ? 'RING' : 'GATE'}  ${target.distNm.toFixed(1)} NM`, rx, ry, { size: 8, weight: 800, color: done ? PALETTE.amber : 'rgba(244,232,207,0.7)', family: '"Bahnschrift", sans-serif' });
    txt(ctx, done ? 'THREADED' : target.dropped ? 'DROPPED' : target.missed ? 'MISSED' : 'OPEN', rx + 210, ry, { size: 8, weight: 900, color: done ? '#7fe0a4' : target.dropped || target.missed ? '#e87862' : 'rgba(244,232,207,0.5)', family: '"Bahnschrift", sans-serif' });
  });
  ctx.restore();
}

export function chartSummary(state) {
  const next = (state.targets ?? []).find((target) => !target.threaded && !target.dropped && !target.missed && target.distNm >= (state.routeDistNm ?? 0));
  return {
    toRunwayNm: Math.max(0, (state.routeLengthNm ?? 0) - (state.routeDistNm ?? 0)),
    nextRing: next ? next.index + 1 : null,
    targets: state.targets?.length ?? 0,
  };
}
