// Debrief screens: the final EVERYONE HOME board with the flight-recorder graph,
// touchdown plan, score bars, fronts outrun and feats, plus the between-sortie debrief.

import { PALETTE, clamp, formatClock } from './config.js';
import {
  txt, panel, fillRR, drawWrapped, pill, keyCap, drawRule, measure, drawCheckbox,
} from './drawKit.js';
import { drawFeatIcon, drawFrontIcon, drawCheckMark, drawSortieIcon } from './iconRenderer.js';
import { recorderSeries, recorderEvents } from './touchdownRecorder.js';
import { featList, FEATS } from './featLedger.js';
import { frontOutrunList } from './stormFronts.js';
import { scoreBySortie, finalScoreSummary } from './scoreLedger.js';
import { landingSummary } from './landingGrader.js';
import { getSortie } from './sortieBoard.js';
import { ladderForStreak } from './disciplineLadder.js';

export const DEBRIEF_RECTS = Object.freeze({
  again: { x: 20, y: 600, w: 132, h: 26, action: 'again' },
  same: { x: 160, y: 600, w: 132, h: 26, action: 'same' },
  hangar: { x: 300, y: 600, w: 132, h: 26, action: 'hangar' },
});

export function debriefHit(x, y) {
  for (const rect of Object.values(DEBRIEF_RECTS)) {
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return rect.action;
  }
  return null;
}

function drawBackground(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, '#071724');
  grad.addColorStop(0.55, '#0c2638');
  grad.addColorStop(1, '#0a1a26');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);
  // faint horizon glow and karst silhouette
  const glow = ctx.createLinearGradient(0, 560, 0, 640);
  glow.addColorStop(0, 'rgba(246,166,35,0)');
  glow.addColorStop(1, 'rgba(246,166,35,0.12)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 560, 1024, 80);
  ctx.fillStyle = 'rgba(4,14,22,0.55)';
  for (let i = 0; i < 8; i += 1) {
    const x = 40 + i * 140;
    const h = 26 + (i % 3) * 18;
    ctx.beginPath();
    ctx.moveTo(x - 34, 640);
    ctx.quadraticCurveTo(x - 20, 640 - h, x, 640 - h - 12);
    ctx.quadraticCurveTo(x + 24, 640 - h, x + 38, 640);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRecorderGraph(ctx, recorder, x, y, w, h) {
  fillRR(ctx, x, y, w, h, 4, '#fbf1dc', 'rgba(20,33,41,0.25)', 1);
  const padL = 30;
  const padR = 12;
  const padT = 22;
  const padB = 20;
  const gx = x + padL;
  const gy = y + padT;
  const gw = w - padL - padR;
  const gh = h - padT - padB;
  const samples = recorderSeries(recorder, 72);
  const events = recorderEvents(recorder);
  const maxAlt = Math.max(720, Math.ceil((recorder.maxAlt || 0) / 100) * 100);
  const maxSpeed = Math.max(116, Math.ceil((recorder.maxSpeed || 0) / 10) * 10);
  const t0 = samples[0]?.t ?? 0;
  const t1 = samples[samples.length - 1]?.t ?? 1;
  const span = Math.max(0.001, t1 - t0);
  const mapX = (t) => gx + ((t - t0) / span) * gw;
  const altY = (v) => gy + gh - clamp(v / maxAlt, 0, 1) * gh;
  const speedY = (v) => gy + gh - clamp(v / maxSpeed, 0, 1) * gh;
  // grid
  ctx.save();
  ctx.strokeStyle = 'rgba(20,33,41,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const yy = gy + (i / 4) * gh;
    ctx.beginPath();
    ctx.moveTo(gx, yy);
    ctx.lineTo(gx + gw, yy);
    ctx.stroke();
  }
  for (let i = 0; i <= 6; i += 1) {
    const xx = gx + (i / 6) * gw;
    ctx.beginPath();
    ctx.moveTo(xx, gy);
    ctx.lineTo(xx, gy + gh);
    ctx.stroke();
  }
  // axes
  ctx.strokeStyle = 'rgba(20,33,41,0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();
  ctx.restore();
  // labels
  txt(ctx, `ALT FT (MAX ${maxAlt})`, x + 8, y + 12, { size: 6.4, weight: 900, color: '#1f7f86', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `SPEED KT (MAX ${maxSpeed})`, x + w - 8, y + 12, { size: 6.4, weight: 900, color: PALETTE.redDark, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, String(maxAlt), gx - 4, gy + 4, { size: 5.5, weight: 800, color: 'rgba(20,33,41,0.55)', align: 'right', family: '"Bahnschrift", sans-serif' });
  txt(ctx, '0', gx - 4, gy + gh, { size: 5.5, weight: 800, color: 'rgba(20,33,41,0.55)', align: 'right', family: '"Bahnschrift", sans-serif' });
  txt(ctx, String(maxSpeed), gx + gw + 2, gy + 4, { size: 5.5, weight: 800, color: 'rgba(20,33,41,0.55)', family: '"Bahnschrift", sans-serif' });
  // event markers
  for (const event of events) {
    if (event.index < 0 || event.index >= recorder.samples.length) continue;
    const t = recorder.samples[event.index]?.t ?? t0;
    const xx = mapX(t);
    ctx.save();
    ctx.strokeStyle = event.type === 'touchdown' ? 'rgba(143,36,29,0.7)' : 'rgba(20,33,41,0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xx, gy);
    ctx.lineTo(xx, gy + gh);
    ctx.stroke();
    ctx.restore();
    const label = event.type === 'touchdown' ? 'TD' : event.type === 'ring' ? 'RING' : event.type === 'gust' ? 'GUST' : event.type === 'flare' ? 'FLARE' : event.type.toUpperCase();
    txt(ctx, label, xx, gy - 4, { size: 5.2, weight: 900, color: event.type === 'touchdown' ? PALETTE.redDark : PALETTE.inkSoft, align: 'center', family: '"Bahnschrift", sans-serif' });
  }
  // altitude line
  if (samples.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#1f7f86';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    samples.forEach((s, i) => {
      const xx = mapX(s.t);
      const yy = altY(s.alt);
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    });
    ctx.stroke();
    // speed line
    ctx.strokeStyle = '#c94736';
    ctx.lineWidth = 2;
    ctx.beginPath();
    samples.forEach((s, i) => {
      const xx = mapX(s.t);
      const yy = speedY(s.speed);
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    });
    ctx.stroke();
    // touchdown dot
    const last = samples[samples.length - 1];
    ctx.fillStyle = PALETTE.redDark;
    ctx.beginPath();
    ctx.arc(mapX(last.t), gy + gh, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // legend
  ctx.fillStyle = '#1f7f86';
  ctx.fillRect(x + w - 112, y + 8, 8, 3);
  txt(ctx, 'ALT', x + w - 101, y + 12, { size: 5.6, weight: 800, color: PALETTE.inkSoft, family: '"Bahnschrift", sans-serif' });
  ctx.fillStyle = '#c94736';
  ctx.fillRect(x + w - 78, y + 8, 8, 3);
  txt(ctx, 'SPEED', x + w - 67, y + 12, { size: 5.6, weight: 800, color: PALETTE.inkSoft, family: '"Bahnschrift", sans-serif' });
}

function drawTouchdownPlan(ctx, state, x, y, w, h) {
  const landing = state.lastLanding ?? { sinkFpm: 176, speedKt: 52, offsetM: 1.7, crabDeg: 3, greaser: true, grade: 'S', plan: { offsetPct: 0.14, crabPct: 0.2, label: 'GREASER' } };
  fillRR(ctx, x, y, w, h, 4, '#102a38', 'rgba(20,33,41,0.4)', 1);
  txt(ctx, 'TOUCHDOWN PLAN', x + 10, y + 13, { size: 7.2, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const landingTag = landing.greaser ? 'GREASER' : `${landing.grade ?? 'C'} LANDING`;
  txt(ctx, `LANE ${state.runway ?? '27'} - ${landingTag}`, x + w - 10, y + 13, { size: 6.8, weight: 900, color: landing.greaser ? '#7fe0a4' : PALETTE.redDark, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  // lane
  const lx = x + 12;
  const ly = y + 22;
  const lw = w - 24;
  const lh = h - 32;
  fillRR(ctx, lx, ly, lw, lh, 3, '#1b4b5b', 'rgba(244,232,207,0.45)', 1);
  // dashed centreline
  ctx.save();
  ctx.strokeStyle = 'rgba(244,232,207,0.72)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(lx + 8, ly + lh / 2);
  ctx.lineTo(lx + lw - 8, ly + lh / 2);
  ctx.stroke();
  ctx.restore();
  // threshold bars
  ctx.strokeStyle = 'rgba(244,232,207,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(lx + 12, ly + 8 + i * (lh - 16) / 3);
    ctx.lineTo(lx + 28, ly + 8 + i * (lh - 16) / 3);
    ctx.stroke();
  }
  // touchdown diamond
  const offsetPct = landing.plan?.offsetPct ?? clamp((landing.offsetM ?? 0) / 12, -1, 1);
  const tx = lx + lw * 0.62;
  const ty = ly + lh / 2 + offsetPct * (lh / 2 - 8);
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = PALETTE.amber;
  ctx.strokeStyle = '#fff8e8';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-5, -5, 10, 10);
  ctx.strokeRect(-5, -5, 10, 10);
  ctx.restore();
  // GREASER stamp
  ctx.save();
  ctx.translate(x + w - 86, y + h - 20);
  ctx.rotate(-0.08);
  ctx.strokeStyle = '#e87862';
  ctx.lineWidth = 2;
  ctx.strokeRect(-48, -12, 96, 24);
  txt(ctx, landing.greaser ? 'GREASER' : `${landing.grade ?? 'C'} LANDING`, 0, 1, { size: 13, weight: 900, color: '#ffb09e', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  txt(ctx, `${landing.offsetM?.toFixed(1) ?? '1.7'} M OFF CL - ${landing.crabDeg ?? 3}\u00b0 CRAB`, lx + 10, ly + lh - 6, { size: 6.2, weight: 800, color: 'rgba(244,232,207,0.72)', family: '"Bahnschrift", sans-serif' });
}

function drawStatBox(ctx, x, y, w, h, label, value, opts = {}) {
  const { fill = '#fbf1dc', color = PALETTE.ink, accent = PALETTE.redDark, valueSize = 13 } = opts;
  fillRR(ctx, x, y, w, h, 3, fill, 'rgba(20,33,41,0.22)', 1);
  txt(ctx, label, x + 6, y + 10, { size: 5.7, weight: 900, color: accent, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, value, x + 6, y + h - 7, { size: valueSize, weight: 900, color, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
}

function drawScoreBars(ctx, state, x, y, w, h) {
  txt(ctx, 'SCORE BY SORTIE', x, y + 12, { size: 8, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const bars = scoreBySortie(state);
  const max = Math.max(1, ...bars.map((b) => b.score));
  const baseY = y + h - 14;
  const maxH = h - 28;
  const bw = 30;
  const gap = (w - bars.length * bw) / Math.max(1, bars.length - 1);
  bars.forEach((bar, i) => {
    const bx = x + i * (bw + gap);
    const bh = Math.max(6, (bar.score / max) * maxH);
    const last = i === bars.length - 1;
    const fill = last ? '#c94736' : i % 2 === 0 ? '#e0a33a' : '#2b8c8c';
    fillRR(ctx, bx, baseY - bh, bw, bh, 2, fill, 'rgba(20,33,41,0.35)', 1);
    txt(ctx, `${bar.grade}`, bx + bw / 2, baseY - bh - 4, { size: 6.5, weight: 900, color: last ? PALETTE.redDark : PALETTE.inkSoft, align: 'center', family: '"Bahnschrift", sans-serif' });
    txt(ctx, `${bar.sortie}${bar.grade}`, bx + bw / 2, baseY + 10, { size: 6.6, weight: 900, color: last ? PALETTE.redDark : PALETTE.ink, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  });
}

function drawFrontsOutrun(ctx, state, x, y, w, h) {
  txt(ctx, 'FRONTS OUTRUN', x, y + 12, { size: 8, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const fronts = frontOutrunList(state);
  fronts.forEach((front, i) => {
    const ry = y + 30 + i * 17;
    const outrun = (state.sortiesFlown ?? 0) >= 9 || front.outrun;
    drawFrontIcon(ctx, front.icon, x + 9, ry - 3, 14, outrun ? '#2f7d6a' : 'rgba(20,33,41,0.3)');
    txt(ctx, front.name, x + 22, ry + 1, { size: 7.2, weight: 900, color: outrun ? PALETTE.ink : 'rgba(20,33,41,0.4)', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    if (outrun) drawCheckMark(ctx, x + w - 10, ry - 2, 9, '#2f8d58', 2);
  });
}

function drawFeats(ctx, state, x, y, w, h) {
  const list = featList(state);
  const earned = list.filter((feat) => feat.earned).length;
  txt(ctx, `FEATS ${earned}/20`, x, y + 12, { size: 8, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const cell = 20;
  const gap = 2.6;
  list.forEach((feat, i) => {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const fx = x + col * (cell + gap);
    const fy = y + 20 + row * (cell + 2);
    fillRR(ctx, fx, fy, cell, cell, 3, feat.earned ? 'rgba(246,166,35,0.95)' : 'rgba(20,33,41,0.10)', feat.earned ? '#b97a18' : 'rgba(20,33,41,0.2)', 1);
    drawFeatIcon(ctx, feat.icon, fx + cell / 2, fy + cell / 2, 13, feat.earned ? '#142129' : 'rgba(20,33,41,0.3)');
  });
}

export function drawFinalDebrief(ctx, state) {
  drawBackground(ctx);
  // header
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  txt(ctx, 'EVERYONE HOME', 24, 54, { size: 46, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  ctx.fillStyle = 'rgba(5,11,17,0.95)';
  ctx.fillRect(0, 64, 1024, 26);
  const landfall = state.landfallSec ?? 224;
  txt(ctx, `TYPHOON No. 9 MADE LANDFALL ${formatClock(landfall)} AFTER HAI AU 07 TOUCHED DOWN - ${state.rescued ?? 9}/9 RESCUED`, 512, 81, { size: 10.2, weight: 900, color: PALETTE.cream, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // left card
  const lx = 16;
  const ly = 98;
  const lw = 492;
  const lh = 496;
  panel(ctx, lx, ly, lw, lh, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.4)', radius: 5 });
  txt(ctx, 'FLIGHT RECORDER - LAST LIGHT', lx + 18, ly + 17, { size: 7.6, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, 'WHAT HAPPENED', lx + 18, ly + 34, { size: 19, weight: 900, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  drawRecorderGraph(ctx, state.recorder, lx + 18, ly + 42, lw - 36, 168);
  drawTouchdownPlan(ctx, state, lx + 18, ly + 218, lw - 36, 92);
  const landing = state.lastLanding ?? { sinkFpm: 176, speedKt: 52, offsetM: 1.7, crabDeg: 3 };
  const stats = [
    ['SINK', `${landing.sinkFpm ?? 176} FPM`],
    ['SPEED', `${landing.speedKt ?? 52} KT`],
    ['OFF CL', `${(landing.offsetM ?? 1.7).toFixed(1)} M`],
    ['CRAB', `${landing.crabDeg ?? 3}\u00b0`],
  ];
  stats.forEach(([label, value], i) => {
    drawStatBox(ctx, lx + 18 + i * 116, ly + 320, 108, 46, label, value, { valueSize: 14 });
  });
  // incident log
  fillRR(ctx, lx + 18, ly + 378, lw - 36, 100, 4, '#fbf1dc', 'rgba(20,33,41,0.22)', 1);
  txt(ctx, 'INCIDENT LOG', lx + 28, ly + 393, { size: 7.2, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const incidents = state.incidents?.length ? state.incidents : ['No incidents logged. All nine sorties home.'];
  let iy = ly + 408;
  incidents.slice(0, 4).forEach((line) => {
    const lines = drawWrapped(ctx, line, lx + 28, iy, lw - 56, 9, { size: 7.2, weight: 800, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    iy += lines * 9 + 4;
  });
  txt(ctx, 'HAI AU 07 - No. 7 - ALL SOULS ACCOUNTED FOR', lx + lw - 18, ly + lh - 10, { size: 6.4, weight: 900, color: PALETTE.inkSoft, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // right card
  const rx = 516;
  const ry = 98;
  const rw = 492;
  const rh = 496;
  panel(ctx, rx, ry, rw, rh, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.4)', radius: 5 });
  // overall grade stamp derived from the sortie grades
  const gradeValues = { S: 4, A: 3, B: 2, C: 1 };
  const gradeList = state.grades ?? [];
  const gradeAvg = gradeList.length ? gradeList.reduce((sum, g) => sum + (gradeValues[g] ?? 1), 0) / gradeList.length : 1;
  const overallGrade = gradeAvg >= 3.6 ? 'S' : gradeAvg >= 2.6 ? 'A' : gradeAvg >= 1.6 ? 'B' : 'C';
  ctx.save();
  ctx.translate(rx + 58, ry + 54);
  ctx.rotate(-0.08);
  ctx.strokeStyle = '#b73529';
  ctx.lineWidth = 4;
  ctx.strokeRect(-34, -36, 68, 72);
  txt(ctx, overallGrade, 0, 4, { size: 56, weight: 900, color: '#b73529', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  txt(ctx, 'GRADE', 0, 30, { size: 6.4, weight: 900, color: '#b73529', align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  ctx.restore();
  // final score
  const finalScore = finalScoreSummary(state);
  txt(ctx, 'FINAL SCORE', rx + 122, ry + 28, { size: 8.2, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, String(finalScore.total), rx + 122, ry + 66, { size: 36, weight: 900, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  // NEW BEST stamp only when the campaign beat the previous best
  if (finalScore.newBest) {
    ctx.save();
    ctx.translate(rx + rw - 82, ry + 34);
    ctx.rotate(0.06);
    ctx.strokeStyle = '#b73529';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-54, -14, 108, 28);
    txt(ctx, 'NEW BEST!', 0, 1, { size: 13, weight: 900, color: '#b73529', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    ctx.restore();
  }
  txt(ctx, `BEST ${Math.max(finalScore.best, finalScore.total)}`, rx + rw - 18, ry + 68, { size: 8, weight: 900, color: PALETTE.inkSoft, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // eight stat boxes, all derived from campaign state
  const fuelLeftPct = state.fuelLeftPct ?? Math.round(((state.fuelKg ?? 0) / (state.fuelCapacityKg ?? 900)) * 100);
  const statRows = [
    ['SORTIES', `${state.sortiesFlown ?? 0}/9`],
    ['RESCUED', `${state.rescued ?? 0}/9`],
    ['RINGS', `${state.ringsTotal ?? 0}`],
    ['BEST LADDER', ladderForStreak(state.bestLadder ?? 0).name],
    ['CLEAN TURNS', `${state.cleanTurnsTotal ?? 0}`],
    ['FUEL LEFT', `${fuelLeftPct}%`],
    ['DAMAGE TAKEN', `${Math.round(state.damageTakenPct ?? 0)}%`],
    ['TIME', formatClock(state.flightTimeSec ?? 0)],
  ];
  statRows.forEach(([label, value], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    drawStatBox(ctx, rx + 14 + col * 118, ry + 98 + row * 38, 112, 33, label, value, { valueSize: label === 'BEST LADDER' ? 8.6 : 11.5 });
  });

  // score bars
  drawScoreBars(ctx, state, rx + 14, ry + 180, rw - 28, 106);
  // fronts outrun
  drawFrontsOutrun(ctx, state, rx + 14, ry + 296, 220, 84);
  // feats
  drawFeats(ctx, state, rx + 250, ry + 296, rw - 264, 84);
  // footer line
  txt(ctx, 'TYPHOON No. 9 - HA LONG BAY - 9/9 RESCUED', rx + rw - 14, ry + rh - 10, { size: 6.4, weight: 900, color: PALETTE.inkSoft, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // bottom buttons
  const btn = (rect, label, fill, color) => {
    fillRR(ctx, rect.x, rect.y, rect.w, rect.h, 4, fill, 'rgba(244,232,207,0.35)', 1.2);
    txt(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5, { size: 9.2, weight: 900, color, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  };
  btn(DEBRIEF_RECTS.again, 'FLY AGAIN  R', PALETTE.amber, PALETTE.ink);
  btn(DEBRIEF_RECTS.same, 'SAME SEED  S', 'rgba(244,232,207,0.12)', PALETTE.cream);
  btn(DEBRIEF_RECTS.hangar, 'HANGAR  ESC', 'rgba(244,232,207,0.12)', PALETTE.cream);
  txt(ctx, `SEED ${state.seed ?? 9} - 9 SORTIES`, 1004, 616, { size: 8.2, weight: 900, color: 'rgba(244,232,207,0.72)', align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
}

export function drawSortieDebrief(ctx, state) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  const grade = state.grades?.[state.grades.length - 1] ?? state.lastLanding?.grade ?? 'C';
  drawBackground(ctx);
  txt(ctx, `SORTIE ${sortie.id}/9 COMPLETE`, 512, 86, { size: 34, weight: 900, color: PALETTE.amber, align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  txt(ctx, sortie.name, 512, 112, { size: 16, weight: 900, color: PALETTE.cream, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  panel(ctx, 232, 134, 560, 410, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.4)', radius: 6 });
  ctx.save();
  ctx.translate(322, 210);
  ctx.rotate(-0.08);
  ctx.strokeStyle = '#b73529';
  ctx.lineWidth = 4;
  ctx.strokeRect(-46, -48, 92, 96);
  txt(ctx, grade, 0, 6, { size: 74, weight: 900, color: '#b73529', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  txt(ctx, 'SORTIE GRADE', 322, 284, { size: 7.5, weight: 900, color: PALETTE.redDark, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const landing = state.lastLanding;
  const rows = [
    ['RINGS THREADED', `${state.ringsThisSortie ?? 0}`],
    ['GATES ON SPEED', `${state.gatesThisSortie ?? 0}`],
    ['CLEAN TURNS', `${state.cleanTurns ?? 0}`],
    ['LANDING', landing ? `${landing.grade} - ${landing.sinkFpm} FPM` : 'N/A'],
    ['SORTIE SCORE', `${state.sortieScores?.[state.sortieScores.length - 1] ?? 0}`],
    ['SCORE TOTAL', `${state.score ?? 0}`],
  ];
  rows.forEach(([label, value], i) => {
    const yy = 162 + i * 34;
    txt(ctx, label, 420, yy, { size: 7.6, weight: 900, color: PALETTE.inkSoft, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    txt(ctx, value, 758, yy, { size: 13, weight: 900, color: PALETTE.ink, align: 'right', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    drawRule(ctx, 420, yy + 7, 338, 'rgba(20,33,41,0.18)');
  });
  const incident = state.incidents?.[state.incidents.length - 1];
  if (incident) drawWrapped(ctx, incident, 260, 392, 500, 10, { size: 8, weight: 800, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, 'ENTER TURNAROUND  -  R RETRY  -  ESC HANGAR', 512, 524, { size: 9, weight: 900, color: PALETTE.ink, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `LANDFALL IN ${formatClock(state.landfallSec ?? 0)} - EVERY MINUTE ON THE RAMP IS PRICED`, 512, 574, { size: 9.2, weight: 900, color: PALETTE.cream, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
}

export function drawDebrief(ctx, state) {
  if (state.screen === 'debrief-sortie') drawSortieDebrief(ctx, state);
  else drawFinalDebrief(ctx, state);
}

export function debriefSummary(state) {
  return {
    score: state.score ?? 0,
    rescued: state.rescued ?? 0,
    feats: state.featsEarned?.size ?? 0,
    sorties: state.sortiesFlown ?? 0,
  };
}
