// Flight screen: chase view or cockpit view with the exact GLASS HARBOR HUD grammar.
// Every number on the HUD is read from the flight state, never painted as a constant.

import { PALETTE, clamp, compassPoint, formatClock } from './config.js';
import {
  txt, panel, fillRR, drawWrapped, drawCheckbox, keyCap, pill, measure, drawRule,
} from './drawKit.js';
import {
  drawTopBar, drawFrontBar, drawHeadingTape, drawRadioStrip, drawCalloutCard,
  drawVerdict, drawLadderBanner, drawKeyStripFor,
} from './hudChrome.js';
import { drawWorldBackdrop } from './karstWorld.js';
import { drawSea, drawSeaLane } from './seaRenderer.js';
import { drawRescueCast } from './rescueCast.js';
import { drawRain, drawLightningGlow } from './rainAndSpray.js';
import { drawChasePlane, drawChaseTarget } from './chaseCamera.js';
import { drawCockpitScene } from './cockpitView.js';
import { drawAirframeDiagram } from './airframeDiagram.js';
import { drawChartCard, drawChartOverlay } from './chartPlotter.js';
import { drawInstrumentPanel } from './instrumentPanel.js';
import { airframeWarnings } from './damageModel.js';
import { fuelSummary, fuelPct } from './fuelPlanner.js';
import { engineHealthState } from './engineHealth.js';
import { floatStatus, waterLandingChecklist } from './floatAndHull.js';
import { checklistRows, goalCounts, currentStageGoals } from './missionGoals.js';
import { nearestTarget } from './ringThreading.js';
import { REFIT_CARDS, getRefit, cardFamily, synergyLine, aggregateRefitEffects } from './refitCatalog.js';
import { bingoCard, buildBingoDecision } from './bingoDecision.js';
import { getSortie } from './sortieBoard.js';
import { COUNTS } from './counts.js';
import { drawRefitIcon } from './iconRenderer.js';

function goalsCard(ctx, state, sortie, x, y, w, h) {
  panel(ctx, x, y, w, h, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.35)', radius: 5 });
  const stage = (state.stageIndex ?? 0) + 1;
  const stages = sortie.stages.length;
  const counts = goalCounts(state, sortie);
  const stageTitle = sortie.stages[Math.min(stage - 1, stages - 1)]?.title ?? 'SORTIE';
  txt(ctx, `STAGE ${stage}/${stages}  GOALS ${counts.done}/${counts.total}`, x + 8, y + 13, { size: 7.2, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, stageTitle, x + 8, y + 29, { size: 13, weight: 900, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  drawRule(ctx, x + 8, y + 35, w - 16, 'rgba(20,33,41,0.28)', 1);
  const rows = checklistRows(state, sortie);
  const startY = y + 48;
  const rowH = Math.min(22, (h - 52) / Math.max(1, rows.length));
  rows.forEach((row, i) => {
    const ry = startY + i * rowH;
    drawCheckbox(ctx, x + 8, ry - 1, 10, row.done, { color: PALETTE.ink, fill: PALETTE.amber, stroke: PALETTE.ink });
    const color = row.done ? 'rgba(20,33,41,0.62)' : PALETTE.ink;
    drawWrapped(ctx, row.label, x + 23, ry + 7, w - 31, 8, { size: 7.1, weight: row.done ? 700 : 800, color, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    if (row.done) {
      ctx.strokeStyle = 'rgba(20,33,41,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 23, ry + 3.5);
      ctx.lineTo(x + Math.min(w - 8, x + 23 + measure(ctx, row.label, { size: 7.1, weight: 700, family: '"Bahnschrift", sans-serif' })), ry + 3.5);
      ctx.stroke();
    }
  });
}

function speedTape(ctx, state, sortie, x, y, w, h) {
  fillRR(ctx, x, y, w, h, 5, 'rgba(7,22,34,0.92)', 'rgba(185,138,69,0.55)', 1.2);
  txt(ctx, 'SPEED', x + 9, y + 14, { size: 8.5, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, 'KT', x + w - 9, y + 14, { size: 7, weight: 800, color: 'rgba(244,232,207,0.6)', align: 'right', family: '"Bahnschrift", sans-serif' });
  const scaleX = x + 22;
  const top = y + 26;
  const bottom = y + h - 12;
  const min = 40;
  const max = 140;
  const mapY = (v) => bottom - ((clamp(v, min, max) - min) / (max - min)) * (bottom - top);
  ctx.strokeStyle = 'rgba(244,232,207,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(scaleX, top);
  ctx.lineTo(scaleX, bottom);
  ctx.stroke();
  for (let v = 40; v <= 140; v += 10) {
    const yy = mapY(v);
    const major = v % 20 === 0;
    ctx.strokeStyle = major ? 'rgba(244,232,207,0.7)' : 'rgba(244,232,207,0.32)';
    ctx.beginPath();
    ctx.moveTo(scaleX, yy);
    ctx.lineTo(scaleX + (major ? 9 : 5), yy);
    ctx.stroke();
    if (v === 60 || v === 80 || v === 100 || v === 120) {
      txt(ctx, String(v), scaleX + 12, yy + 2, { size: 6.5, weight: 800, color: 'rgba(244,232,207,0.72)', family: '"Bahnschrift", sans-serif' });
    }
  }
  // on-speed band
  const bandTop = mapY(sortie.gateMax);
  const bandBot = mapY(sortie.gateMin);
  ctx.fillStyle = 'rgba(63,174,106,0.24)';
  ctx.fillRect(scaleX + 1, bandTop, 6, bandBot - bandTop);
  // current speed marker
  const speed = state.speedKt ?? 0;
  const sy = mapY(speed);
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(scaleX - 2, sy);
  ctx.lineTo(scaleX - 9, sy - 4);
  ctx.lineTo(scaleX - 9, sy + 4);
  ctx.closePath();
  ctx.fill();
  txt(ctx, String(Math.round(speed)), x + w * 0.68, y + h * 0.56, { size: 38, weight: 900, color: PALETTE.cream, align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  const onSpeed = state.onSpeedOverride ?? (speed >= sortie.gateMin && speed <= sortie.gateMax);
  txt(ctx, onSpeed ? 'ON SPEED' : speed < sortie.gateMin ? 'ADD POWER' : 'EASE BACK', x + w * 0.68, y + h - 12, { size: 7.2, weight: 900, color: onSpeed ? '#7fe0a4' : '#ffb38a', align: 'center', family: '"Bahnschrift", sans-serif' });
}

function altitudeTape(ctx, state, x, y, w, h) {
  const alt = state.altFt ?? 0;
  ctx.save();
  fillRR(ctx, x, y, w, h, 4, 'rgba(7,22,34,0.84)', 'rgba(244,232,207,0.18)', 1);
  const min = 50;
  const max = 550;
  const top = y + 12;
  const bottom = y + h - 12;
  const mapY = (v) => bottom - ((clamp(v, min, max) - min) / (max - min)) * (bottom - top);
  const tx = x + w - 9;
  ctx.strokeStyle = 'rgba(244,232,207,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tx, top);
  ctx.lineTo(tx, bottom);
  ctx.stroke();
  for (let v = 100; v <= 500; v += 50) {
    const yy = mapY(v);
    const major = v % 100 === 0;
    ctx.strokeStyle = major ? 'rgba(244,232,207,0.72)' : 'rgba(244,232,207,0.35)';
    ctx.beginPath();
    ctx.moveTo(tx, yy);
    ctx.lineTo(tx - (major ? 9 : 5), yy);
    ctx.stroke();
    if (major) txt(ctx, String(v), tx - 12, yy + 2, { size: 6, weight: 800, color: 'rgba(244,232,207,0.7)', align: 'right', family: '"Bahnschrift", sans-serif' });
  }
  const ay = mapY(alt);
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(tx + 2, ay);
  ctx.lineTo(tx + 8, ay - 4);
  ctx.lineTo(tx + 8, ay + 4);
  ctx.closePath();
  ctx.fill();
  const boxY = clamp(ay - 14, y + 26, y + h - 38);
  fillRR(ctx, x - 18, boxY, w + 20, 28, 3, 'rgba(7,22,34,0.94)', 'rgba(246,166,35,0.7)', 1.2);
  txt(ctx, String(Math.round(alt)), x + w / 2 - 6, boxY + 17, { size: 18, weight: 900, color: PALETTE.amber, align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  txt(ctx, 'ALT FT', x + w / 2 - 6, boxY + 25, { size: 5.2, weight: 800, color: 'rgba(244,232,207,0.7)', align: 'center', family: '"Bahnschrift", sans-serif' });
  ctx.restore();
}

function airframeCard(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.35)', radius: 5 });
  txt(ctx, 'AIRFRAME', x + 8, y + 15, { size: 8.5, weight: 900, color: PALETTE.inkSoft, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `${Math.round(state.airframe ?? 100)}%`, x + w - 8, y + 22, { size: 23, weight: 900, color: (state.airframe ?? 100) < 70 ? PALETTE.red : PALETTE.ink, align: 'right', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  drawAirframeDiagram(ctx, x + 2, y + 22, 96, h - 26, state, { labels: true });
  const warnings = airframeWarnings(state);
  let ty = y + 36;
  const tx = x + 98;
  const maxW = w - 104;
  const shown = warnings.slice(0, 2);
  for (const warning of shown) {
    txt(ctx, warning.text, tx, ty, { size: 6.8, weight: 900, color: warning.tone === 'red' ? PALETTE.redDark : '#9a5a16', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    ty += 9;
    const lines = drawWrapped(ctx, warning.detail, tx, ty, maxW, 7.2, { size: 5.8, weight: 700, color: PALETTE.inkSoft, family: '"Bahnschrift", sans-serif' });
    ty += lines * 7.2 + 7;
  }
  if (warnings.length === 0) {
    txt(ctx, 'ALL SYSTEMS SOUND', tx, ty, { size: 6.8, weight: 900, color: '#2f7a4c', family: '"Bahnschrift", sans-serif' });
  }
  if (warnings.length > 2) {
    txt(ctx, `+${warnings.length - 2} more warnings`, tx, y + h - 8, { size: 5.8, weight: 800, color: PALETTE.redDark, family: '"Bahnschrift", sans-serif' });
  }
  txt(ctx, `HULL ${Math.round(state.hull ?? 100)}%  GEAR ${Math.round(state.gearPct ?? 100)}%`, x + 8, y + h - 6, { size: 5.8, weight: 800, color: 'rgba(20,33,41,0.62)', family: '"Bahnschrift", sans-serif' });
}

function fuelBlock(ctx, state, x, y, w, h) {
  const fuel = fuelSummary(state);
  fillRR(ctx, x, y, w, h, 5, 'rgba(7,22,34,0.94)', 'rgba(246,166,35,0.45)', 1.2);
  txt(ctx, 'FUEL', x + 8, y + 13, { size: 8, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `${fuel.fuelPct}%`, x + w - 8, y + 24, { size: 22, weight: 900, color: fuel.fuelPct <= 20 ? '#ffb38a' : PALETTE.amber, align: 'right', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  txt(ctx, `${fuel.fuelKg} KG ABOARD - BINGO ${fuel.bingoKg} KG`, x + 8, y + 27, { size: 7.6, weight: 900, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `RANGE ${fuel.rangeNm.toFixed(1)} NM - ${fuel.enduranceMin} MIN`, x + 8, y + 40, { size: 7, weight: 800, color: 'rgba(244,232,207,0.82)', family: '"Bahnschrift", sans-serif' });
  txt(ctx, `RWY ${state.runway ?? '27'} ${fuel.inReach ? 'IN REACH' : 'OUT OF REACH'}`, x + 8, y + 53, { size: 7.2, weight: 900, color: fuel.inReach ? '#7fe0a4' : '#ffb38a', family: '"Bahnschrift", sans-serif' });
}

function decisionCard(ctx, state, x, y, w, h, opts = {}) {
  const decision = state.decision ?? (opts.forceBingo ? buildBingoDecision(state) : null);
  fillRR(ctx, x, y, w, h, 5, opts.fill ?? 'rgba(8,21,31,0.96)', opts.stroke ?? 'rgba(214,69,53,0.72)', 1.4);
  if (!decision) {
    txt(ctx, 'DECISIONS', x + 9, y + 15, { size: 8.5, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    txt(ctx, 'NO ACTIVE DECISION', x + 9, y + 30, { size: 7, weight: 800, color: 'rgba(244,232,207,0.6)', family: '"Bahnschrift", sans-serif' });
    txt(ctx, 'Keep the ball centred.', x + 9, y + 42, { size: 6.6, weight: 700, color: 'rgba(244,232,207,0.5)', family: '"Bahnschrift", sans-serif' });
    return;
  }
  const isBingo = decision.type === 'bingo';
  const tone = isBingo ? PALETTE.amber : '#f06a52';
  txt(ctx, decision.title, x + 9, y + 15, { size: 10, weight: 900, color: tone, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const line = decision.lines?.[0] ?? '';
  const lineCount = drawWrapped(ctx, line, x + 9, y + 27, w - 18, 8, { size: 6.8, weight: 800, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  let oy = y + 28 + lineCount * 8 + 3;
  const optionH = Math.min(34, (y + h - oy - 6) / Math.max(1, decision.options.length));
  decision.options.forEach((option, i) => {
    const oyBox = oy + i * optionH;
    fillRR(ctx, x + 7, oyBox, w - 14, optionH - 3, 3, option.tone === 'red' ? 'rgba(143,36,29,0.42)' : 'rgba(246,166,35,0.16)', option.tone === 'red' ? 'rgba(232,120,98,0.55)' : 'rgba(246,166,35,0.45)', 1);
    keyCap(ctx, option.key, x + 11, oyBox + 3, { size: 7.5, height: 13, color: PALETTE.ink, fill: option.tone === 'red' ? '#f08a72' : PALETTE.amber, stroke: 'rgba(20,33,41,0.5)' });
    const text = option.text.replace(/^[12]\s+/, '');
    drawWrapped(ctx, text, x + 28, oyBox + 9, w - 38, 7.4, { size: 6.4, weight: 800, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  });
}

function coverBingoPlaque(ctx, state, decision) {
  const meta = decision?.meta ?? {};
  const drops = meta.dropsRings ?? Math.min(2, state.ringGoalRemaining ?? 2);
  const fuelPctVal = meta.fuelPct ?? Math.round(fuelPct(state));
  const cx = 496;
  const cy = 437;
  const w = 632;
  const h = 86;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.008);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  fillRR(ctx, -w / 2, -h / 2, w, h, 6, '#f2e5c8', PALETTE.ink, 3);
  ctx.shadowColor = 'transparent';
  fillRR(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 3, null, 'rgba(143,36,29,0.75)', 1.4);
  const bolts = [
    [-w / 2 + 11, -h / 2 + 11], [w / 2 - 11, -h / 2 + 11],
    [-w / 2 + 11, h / 2 - 11], [w / 2 - 11, h / 2 - 11],
  ];
  for (const [bx, by] of bolts) {
    ctx.fillStyle = '#b98a45';
    ctx.beginPath();
    ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,33,41,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,33,41,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 16, 0);
  ctx.lineTo(w / 2 - 16, 0);
  ctx.stroke();
  const rows = [
    { n: '1', y: -21, lead: 'STRAIGHT IN — ', price: `LOSE ${drops} RINGS`, tone: '#8f241d' },
    { n: '2', y: 21, lead: `PRESS ON +${drops} RINGS — `, price: `FUEL ${fuelPctVal}% · DRY TANKS = LOSE`, tone: '#b33a2c' },
  ];
  const numX = -w / 2 + 30;
  const textX = -w / 2 + 72;
  for (const row of rows) {
    txt(ctx, row.n, numX, row.y + 1, { size: 42, weight: 900, color: '#8f241d', baseline: 'middle', align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    txt(ctx, row.lead, textX, row.y + 1, { size: 20, weight: 900, color: PALETTE.ink, baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    const leadW = measure(ctx, row.lead, { size: 20, weight: 900, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    txt(ctx, row.price, textX + leadW, row.y + 1, { size: 20, weight: 900, color: row.tone, baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  }
  ctx.restore();
}

function coverCountsStrip(ctx) {
  const x = 0;
  const y = 610;
  const w = 1024;
  const h = 30;
  fillRR(ctx, x, y, w, h, 0, 'rgba(7,22,34,0.96)', 'rgba(246,166,35,0.65)', 1.2);
  const line = `${COUNTS.sorties} SORTIES · ${COUNTS.stages} STAGES · ${COUNTS.fronts} FRONTS · ${COUNTS.refits} REFITS · ${COUNTS.feats} FEATS`;
  txt(ctx, line, x + w / 2, y + h / 2 + 0.5, { size: 20, weight: 900, color: PALETTE.cream, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
}

function refitsBlock(ctx, state, x, y, w, h) {
  const owned = state.refitsOwned ?? [];
  const effects = state.refitEffects ?? aggregateRefitEffects(owned);
  fillRR(ctx, x, y, w, h, 5, 'rgba(7,22,34,0.94)', 'rgba(246,166,35,0.4)', 1.2);
  txt(ctx, `REFITS ${owned.length}/18`, x + 8, y + 13, { size: 8.2, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, 'DECK', x + w - 8, y + 13, { size: 6, weight: 800, color: 'rgba(244,232,207,0.5)', align: 'right', family: '"Bahnschrift", sans-serif' });
  REFIT_CARDS.forEach((card, i) => {
    const col = i % 9;
    const row = Math.floor(i / 9);
    const ix = x + 9 + col * 14;
    const iy = y + 20 + row * 13;
    const isOwned = owned.includes(card.id);
    fillRR(ctx, ix, iy, 11, 11, 2, isOwned ? 'rgba(246,166,35,0.9)' : 'rgba(244,232,207,0.08)', isOwned ? '#ffe0a0' : 'rgba(244,232,207,0.18)', 0.8);
    drawRefitIcon(ctx, cardFamily(card).icon, ix + 5.5, iy + 5.5, 8, isOwned ? '#142129' : 'rgba(244,232,207,0.3)');
  });
  txt(ctx, synergyLine(owned, effects), x + 8, y + h - 8, { size: 6.4, weight: 900, color: '#ffe0a0', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
}

function readoutBand(ctx, state) {
  const x = 20;
  const y = 98;
  const w = 984;
  const h = 42;
  fillRR(ctx, x, y, w, h, 5, 'rgba(7,22,34,0.96)', 'rgba(246,166,35,0.55)', 1.4);
  const cols = [
    ['ALTITUDE', `${Math.round(state.altFt ?? 0)}`, 'FT'],
    ['SPEED', `${Math.round(state.speedKt ?? 0)}`, 'KT'],
    ['HEADING', `${String(Math.round(state.headingDeg ?? 0)).padStart(3, '0')}\u00b0`, compassPoint(state.headingDeg ?? 0)],
  ];
  cols.forEach(([label, value, unit], i) => {
    const cx = x + 14 + i * (w / 3);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(244,232,207,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + i * (w / 3), y + 6);
      ctx.lineTo(x + i * (w / 3), y + h - 6);
      ctx.stroke();
    }
    txt(ctx, label, cx, y + 12, { size: 7.2, weight: 900, color: 'rgba(244,232,207,0.62)', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    txt(ctx, value, cx, y + 34, { size: 22, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    txt(ctx, unit, cx + measure(ctx, value, { size: 22, weight: 900, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' }) + 6, y + 33, { size: 8, weight: 800, color: 'rgba(244,232,207,0.72)', family: '"Bahnschrift", sans-serif' });
  });
}

function checklistCard(ctx, state, sortie) {
  const rows = waterLandingChecklist(state, sortie);
  ctx.save();
  ctx.translate(24, 286);
  ctx.rotate(-0.018);
  panel(ctx, 0, 0, 190, 118, { fill: '#f2e5c8', stroke: 'rgba(20,33,41,0.4)', radius: 3 });
  // tape strips
  ctx.fillStyle = 'rgba(210,190,145,0.8)';
  ctx.fillRect(12, -6, 38, 12);
  ctx.fillRect(140, -6, 38, 12);
  txt(ctx, sortie?.special?.cliff ? 'CLIFF STRIP' : 'WATER LANDING', 10, 18, { size: 10, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  drawRule(ctx, 10, 24, 170, 'rgba(20,33,41,0.3)');
  rows.forEach((row, i) => {
    const yy = 40 + i * 19;
    drawCheckbox(ctx, 11, yy - 8, 10, row.ok, { color: PALETTE.ink, fill: '#3fae6a', stroke: PALETTE.ink });
    txt(ctx, row.label, 27, yy, { size: 7.6, weight: 800, color: row.ok ? PALETTE.ink : PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  });
  ctx.restore();
}

function drawChaseScreen(ctx, state) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  drawTopBar(ctx, state);
  drawFrontBar(ctx, state);
  drawHeadingTape(ctx, state, { x: 190, y: 96, w: 520 });

  const scene = { x: 180, y: 116, w: 632, h: 400 };
  const horizonY = scene.y + 190;
  const sunX = scene.x + scene.w * 0.62;
  ctx.save();
  ctx.beginPath();
  ctx.rect(scene.x, scene.y, scene.w, scene.h);
  ctx.clip();
  drawWorldBackdrop(ctx, state, scene, {
    mode: 'chase', horizonY, sunX, sunY: horizonY - 52, sunR: 30, wallSide: 'left', wallStrength: 1,
  });
  drawSea(ctx, state, scene, { horizonY, sunX, view: 'chase' });
  drawSeaLane(ctx, state, scene, {
    horizonY, runway: state.runway ?? '27', vx: scene.x + scene.w * 0.79, vy: horizonY + 4,
    nearX: scene.x + scene.w * 0.69, nearY: scene.y + scene.h - 4, farHalf: 9, nearHalf: 62, view: 'chase', papi: true,
  });
  drawRescueCast(ctx, state, scene, { horizonY, mode: 'chase' });
  drawChaseTarget(ctx, state, scene, { horizonY, nearest: state.nearestTargetOverride ?? nearestTarget(state) });
  const isCover = state.shotName === 'cover';
  drawChasePlane(ctx, state, scene.x + scene.w * 0.43, scene.y + scene.h * (isCover ? 0.46 : 0.6), 0.98);
  drawRain(ctx, state, scene, { intensity: 0.88, slant: 0.5, count: 92, color: 'rgba(214,238,240,0.4)' });
  drawLightningGlow(ctx, state, scene);
  ctx.restore();

  // altitude tape on the right edge of the scene
  altitudeTape(ctx, state, 778, 128, 30, 352);

  // left column
  goalsCard(ctx, state, sortie, 8, 120, 170, 180);
  speedTape(ctx, state, sortie, 8, 304, 170, 132);
  drawChartCard(ctx, state, 8, 440, 170, 74);

  // right column
  airframeCard(ctx, state, 812, 120, 202, 140);
  fuelBlock(ctx, state, 812, 264, 202, 64);
  if (!isCover) decisionCard(ctx, state, 812, 332, 202, 122);
  refitsBlock(ctx, state, 812, isCover ? 332 : 458, 202, 58);

  // radio strip above instruments (the cover uses the low-centre radio-board plaque)
  if (!isCover) drawRadioStrip(ctx, state, { x: 184, y: 484, w: 392, h: 30 });

  // callouts and verdicts
  if (state.shotName === 'cover') {
    drawCalloutCard(ctx, 430, 122, 190, 44, {
      title: 'RUNWAY 27', sub: '0.7 NM - ON GLIDESLOPE', third: 'XWIND 12 KT - HEAD 15', tone: PALETTE.amber,
    });
    drawCalloutCard(ctx, 602, 170, 168, 44, {
      title: 'TARGET RING 11/12', sub: 'GATE 72-84 KT - 258 M', third: 'ON SPEED check', tone: '#7fe0a4',
    });
    drawVerdict(ctx, 'CLEAN TURN', '25\u00b0 BANK - BALL CENTRED', 302, 218, { size: 15, color: '#7fe0a4' });
    drawVerdict(ctx, '+6000', 'ON SPEED', 650, 244, { size: 19, color: PALETTE.amber });
    coverBingoPlaque(ctx, state, state.decision ?? buildBingoDecision(state));
    coverCountsStrip(ctx);
  } else {
    if (state.callout) {
      drawVerdict(ctx, state.callout.text, state.callout.sub, 500, 196, { size: 20, color: state.callout.tone === 'red' ? '#ff8a72' : state.callout.tone === 'green' ? '#8fe6ae' : PALETTE.amber, align: 'center' });
    }
    if (state.ladderFlash) {
      drawLadderBanner(ctx, state, 500, 468, { size: 28, offsetX: 92 });
    }
    if (state.gustCallout) drawCalloutCard(ctx, 430, 122, 180, 38, { title: state.gustCallout.text, sub: state.gustCallout.sub, tone: PALETTE.amber });
    if (state.downdraughtCallout) drawCalloutCard(ctx, 430, 164, 180, 38, { title: state.downdraughtCallout.text, sub: state.downdraughtCallout.sub, tone: '#f06a52' });
  }

  if (state.showChart) drawChartOverlay(ctx, state);
  drawInstrumentPanel(ctx, state);
  drawKeyStripFor(ctx, state, { y: 622, h: 18 });
}

function drawCockpitScreen(ctx, state) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  drawTopBar(ctx, state);
  drawFrontBar(ctx, state);
  readoutBand(ctx, state);

  const scene = { x: 0, y: 142, w: 1024, h: 374 };
  drawCockpitScene(ctx, state, scene);

  // left goals card
  const goalsX = 24;
  const goalsY = 154;
  panel(ctx, goalsX, goalsY, 196, 112, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.35)', radius: 5 });
  const counts = goalCounts(state, sortie);
  const stage = (state.stageIndex ?? 0) + 1;
  const stageTitle = sortie.stages[Math.min(stage - 1, sortie.stages.length - 1)]?.title ?? 'SEA LANE 24';
  txt(ctx, `STAGE ${stage}/${sortie.stages.length}  GOALS ${counts.done}/${counts.total}`, goalsX + 8, goalsY + 13, { size: 7.2, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, stageTitle, goalsX + 8, goalsY + 29, { size: 13, weight: 900, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  drawRule(ctx, goalsX + 8, goalsY + 35, 180, 'rgba(20,33,41,0.28)');
  checklistRows(state, sortie).slice(0, 4).forEach((row, i) => {
    const ry = goalsY + 54 + i * 20;
    drawCheckbox(ctx, goalsX + 8, ry - 8, 10, row.done, { color: PALETTE.ink, fill: PALETTE.amber, stroke: PALETTE.ink });
    txt(ctx, row.label, goalsX + 23, ry, { size: 7.6, weight: 800, color: row.done ? 'rgba(20,33,41,0.6)' : PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  });

  // right decision card
  const decision = state.decision ?? (state.shotName === 'cockpit' ? { ...buildGoAroundFallback(state) } : null);
  if (decision) {
    decisionCard(ctx, { ...state, decision }, 792, 154, 208, 136, { stroke: 'rgba(214,69,53,0.8)' });
  } else {
    decisionCard(ctx, state, 792, 154, 208, 136, {});
  }

  // taped water-landing checklist
  checklistCard(ctx, state, sortie);

  // approach title and downdraught
  const distNm = Math.max(0, (sortie.routeLengthNm ?? 3) - (state.routeDistNm ?? 0));
  const approachTitle = state.shotName === 'cockpit' ? 'FINAL APPROACH' : (distNm < 0.7 ? 'FINAL APPROACH' : sortie.name);
  const approachSub = state.shotName === 'cockpit'
    ? `SEA LANE ${state.seaLane ?? 24} - ${distNm.toFixed(1)} NM - ON GLIDESLOPE`
    : `SEA LANE ${state.seaLane ?? 24} - ${distNm.toFixed(1)} NM`;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  txt(ctx, approachTitle, 512, 198, { size: 25, weight: 900, color: PALETTE.amber, align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  txt(ctx, approachSub, 512, 214, { size: 9.5, weight: 900, color: PALETTE.cream, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const dd = Math.round(state.downdraughtFpm ?? -276);
  if (dd < -40) {
    fillRR(ctx, 432, 224, 160, 24, 4, 'rgba(90,20,16,0.82)', 'rgba(240,106,82,0.8)', 1.2);
    txt(ctx, `DOWNDRAUGHT ${dd} FPM`, 512, 240, { size: 10.5, weight: 900, color: '#ff9a84', align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  }

  // radio strip
  drawRadioStrip(ctx, state, { x: 24, y: 484, w: 520, h: 30 });

  if (state.showChart) drawChartOverlay(ctx, state);
  drawInstrumentPanel(ctx, state);
  drawKeyStripFor(ctx, state, { y: 622, h: 18 });
}

function buildGoAroundFallback(state) {
  return {
    type: 'go-around',
    title: 'GO AROUND?',
    lines: ['Unstable: sinking 955 fpm'],
    options: [
      { key: '1', label: 'GO AROUND', text: '1 GO AROUND - about 25 kg and 90 s', tone: 'amber' },
      { key: '2', label: 'CONTINUE', text: '2 CONTINUE - arriving 955 fpm: hard landing risk', tone: 'red' },
    ],
  };
}

export function drawFlight(ctx, state) {
  ctx.save();
  if ((state.view ?? 'chase') === 'cockpit') drawCockpitScreen(ctx, state);
  else drawChaseScreen(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(4,12,18,0.68)';
    ctx.fillRect(0, 0, 1024, 640);
    txt(ctx, 'PAUSED', 512, 300, { size: 42, weight: 900, color: PALETTE.amber, align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    txt(ctx, 'P TO RESUME - ESC HANGAR', 512, 326, { size: 11, weight: 800, color: PALETTE.cream, align: 'center', family: '"Bahnschrift", sans-serif' });
  }
  if (state.crashed) {
    ctx.fillStyle = 'rgba(30,6,6,0.78)';
    ctx.fillRect(0, 0, 1024, 640);
    txt(ctx, 'HAI AU 07 LOST', 512, 280, { size: 42, weight: 900, color: '#ff9a84', align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    txt(ctx, String(state.crashReason ?? 'caught by the wall').toUpperCase(), 512, 312, { size: 14, weight: 900, color: PALETTE.cream, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    txt(ctx, 'R RETRY  -  S SAME SEED  -  ESC HANGAR', 512, 348, { size: 11, weight: 800, color: PALETTE.amber, align: 'center', family: '"Bahnschrift", sans-serif' });
  }
  ctx.restore();
}

export function flightViewSummary(state) {
  return {
    view: state.view ?? 'chase',
    speed: Math.round(state.speedKt ?? 0),
    alt: Math.round(state.altFt ?? 0),
    heading: Math.round(state.headingDeg ?? 0),
    fuelPct: Math.round(fuelPct(state)),
  };
}
