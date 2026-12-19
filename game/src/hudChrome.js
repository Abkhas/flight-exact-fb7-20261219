// Shared HUD chrome: top bar, storm-front bar, heading tape, radio strip, callout cards,
// floating verdicts, ladder banner and the bottom key strip. The same grammar is used on
// the cover, the cockpit shot and live flight.

import { PALETTE, KEY_STRIP, formatClock, clamp } from './config.js';
import {
  txt, fillRR, roundRectPath, pill, keyCap, drawKeyStrip, measure, drawShadowText,
} from './drawKit.js';
import { drawFrontIcon, drawStormIcon, drawAnchor } from './iconRenderer.js';
import { frontForState, frontPhaseForState, frontTrack, landfallText } from './stormFronts.js';
import { ladderCells } from './disciplineLadder.js';
import { radioLine } from './radioScript.js';
import { getSortie } from './sortieBoard.js';

function formatScore(value) {
  return String(Math.max(0, Math.round(value ?? 0))).padStart(6, '0');
}

function locationFor(state) {
  if (state.locationOverride) return state.locationOverride;
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  if (sortie.id === 9) return 'HA LONG BAY - THE NARROWS';
  if (sortie.id === 4) return 'HA LONG BAY - CUA VAN';
  if (sortie.id === 7) return 'HA LONG BAY - LIGHTHOUSE';
  if (sortie.id === 8) return 'HA LONG BAY - HEAVEN\'S GATE';
  return `HA LONG BAY - ${sortie.name}`;
}

export function drawTopBar(ctx, state, opts = {}) {
  const h = opts.h ?? 64;
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  const front = frontForState(state);
  const phase = frontPhaseForState(state);
  const clock = landfallText(state);
  const score = formatScore(state.score);
  const best = formatScore(Math.max(state.best ?? 0, state.score ?? 0));
  const rescued = state.rescued ?? 0;
  const isCockpit = (state.view ?? 'chase') === 'cockpit';
  const stormText = (state.landfallSec ?? 0) < 600 ? 'STORM IMMINENT' : 'STORM BUILDING';

  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#081826');
  grad.addColorStop(0.65, '#0b2233');
  grad.addColorStop(1, '#0e2b3c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, h);
  ctx.fillStyle = 'rgba(246,166,35,0.85)';
  ctx.fillRect(0, h - 2, 1024, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 0, 1024, 1);

  // title block
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  txt(ctx, 'GLASS HARBOR', 12, 38, { size: 26, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  txt(ctx, 'TYPHOON No. 9 - HA LONG BAY', 14, 52, { size: 7.2, weight: 800, color: 'rgba(244,232,207,0.82)', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // sortie block
  txt(ctx, `SORTIE ${(state.sortieIndex ?? 0) + 1}/9`, 204, 20, { size: 9.5, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, sortie.name, 204, 36, { size: sortie.name.length > 14 ? 10.5 : 12.5, weight: 900, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, sortie.job, 204, 50, { size: 6.8, weight: 700, color: 'rgba(244,232,207,0.62)', family: '"Bahnschrift", sans-serif' });

  // centre landfall block
  txt(ctx, 'LANDFALL IN', 306, 15, { size: 7.5, weight: 900, color: 'rgba(244,232,207,0.78)', family: '"Bahnschrift", sans-serif' });
  txt(ctx, stormText, 306, 27, { size: 7.5, weight: 900, color: stormText === 'STORM IMMINENT' ? '#f06a52' : PALETTE.amber, family: '"Bahnschrift", sans-serif' });
  // front track
  const track = frontTrack(state);
  const ty = 40;
  let tx = 310;
  track.forEach((item, i) => {
    const current = item.current;
    const color = current ? (item.id === 2 ? '#f06a52' : PALETTE.amber) : item.passed ? PALETTE.amber : 'rgba(244,232,207,0.32)';
    drawFrontIcon(ctx, item.icon, tx, ty, 15, color);
    if (i < track.length - 1) {
      ctx.strokeStyle = item.passed ? 'rgba(246,166,35,0.75)' : 'rgba(244,232,207,0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tx + 10, ty);
      ctx.lineTo(tx + 24, ty);
      ctx.stroke();
    }
    tx += 30;
  });
  drawAnchor(ctx, tx + 2, ty, 14, 'rgba(244,232,207,0.86)');
  txt(ctx, 'WIN every sortie flown before landfall / LOSE airframe 0% - dry tanks - caught by the wall', 306, 58, { size: 5.5, weight: 700, color: 'rgba(244,232,207,0.6)', family: '"Bahnschrift", sans-serif' });

  // giant landfall clock
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  txt(ctx, clock, 598, 46, { size: 31, weight: 900, color: PALETTE.amber, align: 'right', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  txt(ctx, 'MIN : SEC', 598, 58, { size: 5.5, weight: 800, color: 'rgba(244,232,207,0.55)', align: 'right', family: '"Bahnschrift", sans-serif' });

  // stats block
  const statX = 612;
  const rows = [
    ['RESCUED', `${rescued}/9`],
    ['SCORE', score],
    ['BEST', best],
  ];
  rows.forEach(([label, value], i) => {
    const yy = 17 + i * 16;
    txt(ctx, label, statX, yy, { size: 6.5, weight: 800, color: 'rgba(244,232,207,0.62)', family: '"Bahnschrift", sans-serif' });
    txt(ctx, value, statX + 152, yy + 1, { size: 11.5, weight: 900, color: i === 1 ? PALETTE.amber : PALETTE.cream, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  });

  // far right view pill and location
  const pillW = 132;
  pill(ctx, 872, 8, pillW, 19, { fill: PALETTE.amber, color: PALETTE.ink, text: `${isCockpit ? 'COCKPIT VIEW' : 'CHASE VIEW'}  C`, size: 8.2, weight: 900 });
  txt(ctx, locationFor(state), 1008, 41, { size: 8.2, weight: 900, color: PALETTE.cream, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `FRONT ${front.id + 1}/3 - PHASE ${phase}/3`, 1008, 54, { size: 6.5, weight: 800, color: 'rgba(244,232,207,0.62)', align: 'right', family: '"Bahnschrift", sans-serif' });
  ctx.restore();
}

export function drawFrontBar(ctx, state, opts = {}) {
  const x = opts.x ?? 140;
  const y = opts.y ?? 66;
  const w = opts.w ?? 744;
  const h = opts.h ?? 28;
  const front = frontForState(state);
  const phase = frontPhaseForState(state);
  const gust = Math.round((state.gustKtOverride ?? state.gustKt ?? 17) + (state.rampDebtMin ?? 0) * 0.8);
  const wall = state.wallNmOverride ?? clamp((state.landfallSec ?? 0) / 100, 0, 48);
  const line = front.id === 2
    ? `${front.name} / PHASE ${phase}/3 ${front.phaseText} - GUST ${gust} KT - WALL ${wall.toFixed(1)} NM BEHIND`
    : `${front.name} / PHASE ${phase}/3 ${front.phaseText} - GUST ${gust} KT`;
  ctx.save();
  fillRR(ctx, x, y, w, h, 5, 'rgba(7,22,34,0.94)', 'rgba(246,166,35,0.42)', 1.2);
  drawStormIcon(ctx, x + 16, y + h / 2, 18, front.id === 2 ? '#f06a52' : PALETTE.amber);
  txt(ctx, line, x + 32, y + h / 2 + 0.5, { size: 7.4, weight: 900, color: PALETTE.cream, baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  // ladder cells
  const cells = ladderCells(state);
  const cw = 78;
  const gap = 3;
  const startX = x + w - (cw * 4 + gap * 3) - 8;
  cells.forEach((cell, i) => {
    const cx = startX + i * (cw + gap);
    const active = cell.active;
    const lit = cell.lit;
    const fill = active ? PALETTE.amber : lit ? 'rgba(246,166,35,0.34)' : 'rgba(244,232,207,0.07)';
    const stroke = active ? '#ffe0a0' : lit ? 'rgba(246,166,35,0.65)' : 'rgba(244,232,207,0.22)';
    ctx.save();
    if (active) {
      ctx.shadowColor = '#f6a623';
      ctx.shadowBlur = 10;
    }
    fillRR(ctx, cx, y + 5, cw, h - 10, 3, fill, stroke, 1);
    ctx.restore();
    txt(ctx, `${cell.name} x${cell.target}`, cx + cw / 2, y + h / 2 + 0.5, {
      size: cell.name.length > 10 ? 5.6 : 6.4, weight: 900,
      color: active ? PALETTE.ink : lit ? '#ffe0a0' : 'rgba(244,232,207,0.42)',
      align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif',
    });
  });
  ctx.restore();
}

export function drawHeadingTape(ctx, state, opts = {}) {
  const x = opts.x ?? 190;
  const y = opts.y ?? 96;
  const w = opts.w ?? 520;
  const heading = Math.round(state.headingDeg ?? 0);
  ctx.save();
  fillRR(ctx, x, y, w, 20, 3, 'rgba(7,22,34,0.82)', 'rgba(244,232,207,0.18)', 1);
  // ticks every 5 degrees, labels every 10
  const startDeg = Math.floor((heading - 42) / 5) * 5;
  for (let d = startDeg; d <= heading + 42; d += 5) {
    const px = x + w / 2 + (d - heading) * (w / 84);
    if (px < x + 6 || px > x + w - 6) continue;
    const major = d % 10 === 0;
    ctx.strokeStyle = major ? 'rgba(244,232,207,0.72)' : 'rgba(244,232,207,0.3)';
    ctx.lineWidth = major ? 1.3 : 0.8;
    ctx.beginPath();
    ctx.moveTo(px, y + 2);
    ctx.lineTo(px, y + (major ? 8 : 5));
    ctx.stroke();
    if (d % 30 === 0) {
      const norm = ((d % 360) + 360) % 360;
      const label = norm === 0 ? 'N' : norm === 90 ? 'E' : norm === 180 ? 'S' : norm === 270 ? 'W' : String(Math.round(norm / 10));
      txt(ctx, label, px, y + 15, { size: 6, weight: 800, color: norm === 270 ? PALETTE.amber : 'rgba(244,232,207,0.62)', align: 'center', baseline: 'middle', family: '"Bahnschrift", sans-serif' });
    }
  }
  // centre box
  fillRR(ctx, x + w / 2 - 54, y + 2, 108, 16, 3, PALETTE.cream, 'rgba(20,33,41,0.65)', 1);
  txt(ctx, `HEADING ${String(heading).padStart(3, '0')}\u00b0`, x + w / 2, y + 10.5, { size: 8.2, weight: 900, color: PALETTE.ink, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  // pointer
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 18);
  ctx.lineTo(x + w / 2 - 4, y + 24);
  ctx.lineTo(x + w / 2 + 4, y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawRadioStrip(ctx, state, opts = {}) {
  const x = opts.x ?? 184;
  const y = opts.y ?? 484;
  const w = opts.w ?? 392;
  const h = opts.h ?? 30;
  const line = state.radio ?? radioLine(state);
  ctx.save();
  fillRR(ctx, x, y, w, h, 4, PALETTE.cream, 'rgba(20,33,41,0.5)', 1);
  // avatar
  ctx.fillStyle = '#173f4d';
  ctx.beginPath();
  ctx.arc(x + 17, y + h / 2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  txt(ctx, (line.speaker ?? 'H').slice(0, 1), x + 17, y + h / 2 + 0.5, { size: 11, weight: 900, color: PALETTE.amber, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `${line.speaker} - ${line.role}`, x + 34, y + 10, { size: 6.4, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, line.text, x + 34, y + 22, { size: 7.1, weight: 700, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  ctx.restore();
}

export function drawCalloutCard(ctx, x, y, w, h, opts = {}) {
  const { title = '', sub = '', third = '', tone = PALETTE.amber, dark = true } = opts;
  ctx.save();
  fillRR(ctx, x, y, w, h, 4, dark ? 'rgba(7,22,34,0.88)' : PALETTE.cream, 'rgba(246,166,35,0.55)', 1.2);
  ctx.fillStyle = tone;
  ctx.fillRect(x, y + 4, 3, h - 8);
  txt(ctx, title, x + 9, y + 13, { size: 8.2, weight: 900, color: tone, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, sub, x + 9, y + 25, { size: 6.8, weight: 800, color: PALETTE.cream, family: '"Bahnschrift", sans-serif' });
  if (third) txt(ctx, third, x + 9, y + 36, { size: 6.4, weight: 700, color: 'rgba(244,232,207,0.72)', family: '"Bahnschrift", sans-serif' });
  ctx.restore();
}

export function drawVerdict(ctx, text, sub, x, y, opts = {}) {
  const { size = 15, color = PALETTE.amber, align = 'left', subColor = PALETTE.cream } = opts;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  txt(ctx, text, x, y, { size, weight: 900, color, align, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  txt(ctx, sub, x, y + 11, { size: 6.8, weight: 800, color: subColor, align, family: '"Bahnschrift", sans-serif' });
}

export function drawLadderBanner(ctx, state, x, y, opts = {}) {
  const streak = state.streak ?? 0;
  if (streak < 1) return;
  const tier = state.ladderTier ?? 0;
  const names = ['STEADY', 'SMOOTH', 'IN THE GROOVE', 'ON RAILS'];
  const targets = [1, 2, 4, 8];
  const idx = clamp(tier, 0, 3);
  const name = names[idx];
  const target = targets[idx];
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  txt(ctx, `${name}!`, x, y, { size: opts.size ?? 32, weight: 900, color: PALETTE.amber, align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  txt(ctx, `x${target}`, x + (opts.offsetX ?? 104), y - 2, { size: opts.size ? opts.size * 0.72 : 24, weight: 900, color: '#ffe0a0', align: 'left', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  if (opts.sub) txt(ctx, opts.sub, x, y + 13, { size: 7.2, weight: 800, color: 'rgba(244,232,207,0.88)', align: 'center', family: '"Bahnschrift", sans-serif' });
}

export function drawKeyStripFor(ctx, state, opts = {}) {
  drawKeyStrip(ctx, KEY_STRIP, 0, opts.y ?? 622, 1024, { height: opts.h ?? 18, bg: PALETTE.black, label: 'GLASS HARBOR', labelColor: PALETTE.amber });
}

export function topBarSummary(state) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  return {
    sortie: `${(state.sortieIndex ?? 0) + 1}/9`,
    name: sortie.name,
    clock: landfallText(state),
    score: formatScore(state.score),
    rescued: `${state.rescued ?? 0}/9`,
    view: state.view ?? 'chase',
  };
}
