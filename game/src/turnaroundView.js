// TURNAROUND screen: dusk ramp, flying boat on the ramp, sortie board, mechanic,
// airframe/fuel/deck state and three priced cards. Cards are clickable and keyed.

import { PALETTE, clamp, formatLongClock } from './config.js';
import {
  txt, panel, fillRR, drawWrapped, pill, keyCap, drawRule, measure, drawCheckbox,
} from './drawKit.js';
import { drawWorldBackdrop } from './karstWorld.js';
import { drawRampPlane } from './chaseCamera.js';
import { drawMechanic, drawToolStand, drawJunk } from './rescueCast.js';
import { drawAirframeDiagram } from './airframeDiagram.js';
import { drawSortieIcon, drawRefitIcon } from './iconRenderer.js';
import {
  previewAllTurnarounds, boardSummary, refitDeckSummary, turnaroundSlotSummary, rampDebtFor,
} from './turnaroundEconomy.js';
import { crewSummary } from './mechanicCrew.js';
import { fuelSummary, fuelPct } from './fuelPlanner.js';
import { floatStatus } from './floatAndHull.js';
import { crewFatigue } from './mechanicCrew.js';
import { aggregateRefitEffects, synergyLine } from './refitCatalog.js';

export const CARD_RECTS = Object.freeze([
  { x: 260, y: 356, w: 158, h: 238, action: 'refuel' },
  { x: 426, y: 356, w: 158, h: 238, action: 'repair' },
  { x: 592, y: 356, w: 158, h: 238, action: 'refit' },
]);
export const REST_RECT = Object.freeze({ x: 24, y: 482, w: 92, h: 15, action: 'rest' });
export const REROLL_RECT = Object.freeze({ x: 598, y: 548, w: 146, h: 16, action: 'reroll' });

export function turnaroundHit(x, y) {
  for (const rect of CARD_RECTS) {
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return rect.action;
  }
  if (x >= REST_RECT.x && x <= REST_RECT.x + REST_RECT.w && y >= REST_RECT.y && y <= REST_RECT.y + REST_RECT.h) return 'rest';
  if (x >= REROLL_RECT.x && x <= REROLL_RECT.x + REROLL_RECT.w && y >= REROLL_RECT.y && y <= REROLL_RECT.y + REROLL_RECT.h) return 'reroll';
  return null;
}

function drawRampBackground(ctx, state) {
  const horizonY = 300;
  drawWorldBackdrop(ctx, state, { x: 0, y: 0, w: 1024, h: horizonY + 20 }, {
    mode: 'dusk', horizonY, sunX: 690, sunY: horizonY - 42, sunR: 34, wallSide: 'right', wallStrength: 1.05, dusk: true,
  });
  // sea strip
  const sea = ctx.createLinearGradient(0, horizonY, 0, horizonY + 70);
  sea.addColorStop(0, '#1d5c6a');
  sea.addColorStop(1, '#0a2c3a');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, 1024, 70);
  drawJunk(ctx, 132, horizonY + 26, 0.55, (state.animTime ?? 0) * 1.1);
  // ramp tarmac
  const ramp = ctx.createLinearGradient(0, horizonY + 40, 0, 640);
  ramp.addColorStop(0, '#23333b');
  ramp.addColorStop(0.4, '#182830');
  ramp.addColorStop(1, '#0b161d');
  ctx.fillStyle = ramp;
  ctx.fillRect(0, horizonY + 40, 1024, 640 - horizonY - 40);
  // tarmac sheen / puddles
  ctx.fillStyle = 'rgba(255,190,110,0.10)';
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.ellipse(90 + i * 128, 330 + (i % 3) * 24, 46 + (i % 2) * 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // painted ramp line
  ctx.strokeStyle = 'rgba(246,166,35,0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 16]);
  ctx.beginPath();
  ctx.moveTo(20, 340);
  ctx.lineTo(1004, 340);
  ctx.stroke();
  ctx.setLineDash([]);
  // ramp lights
  for (let i = 0; i < 7; i += 1) {
    const lx = 70 + i * 148;
    const glow = 0.6 + 0.4 * Math.sin((state.animTime ?? 0) * 2 + i);
    ctx.fillStyle = `rgba(255,196,90,${glow})`;
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(lx, 334, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // plane, mechanic and tool stand
  drawRampPlane(ctx, 500, 268, 1.02, state);
  drawToolStand(ctx, 356, 318, 0.86);
  drawMechanic(ctx, 664, 322, 0.95, { t: state.animTime ?? 0, flip: true });
  // soft vignette
  const vignette = ctx.createLinearGradient(0, 300, 0, 640);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 300, 1024, 340);
}

function portrait(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#1d4a5a';
  ctx.fill();
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r - 2, 0, Math.PI * 2);
  ctx.clip();
  // shoulders
  ctx.fillStyle = '#2f6272';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.95, r * 0.9, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e7a43c';
  ctx.fillRect(x - r * 0.6, y + r * 0.42, r * 1.2, r * 0.16);
  // head
  ctx.fillStyle = '#d9a878';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.08, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // cap
  ctx.fillStyle = '#163442';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.22, r * 0.46, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - r * 0.5, y - r * 0.25, r * 1.02, r * 0.14);
  ctx.fillRect(x + r * 0.08, y - r * 0.24, r * 0.5, r * 0.12);
  // eyes / moustache
  ctx.fillStyle = '#2b1a12';
  ctx.beginPath();
  ctx.arc(x - r * 0.15, y - r * 0.05, 1.6, 0, Math.PI * 2);
  ctx.arc(x + r * 0.15, y - r * 0.05, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - r * 0.14, y + r * 0.12, r * 0.28, 2.2);
  ctx.restore();
}

function drawSortieBoard(ctx, state, board, x, y, w, h) {
  panel(ctx, x, y, w, h, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.35)', radius: 5 });
  txt(ctx, 'SORTIE BOARD', x + 10, y + 16, { size: 8.5, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `${board.flown}/9 FLOWN`, x + w - 10, y + 18, { size: 15, weight: 900, color: PALETTE.ink, align: 'right', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  drawRule(ctx, x + 10, y + 25, w - 20, 'rgba(20,33,41,0.28)');
  const rowH = 21.5;
  board.rows.forEach((row, i) => {
    const ry = y + 38 + i * rowH;
    const flown = row.status === 'flown';
    const next = row.status === 'next';
    if (next) {
      fillRR(ctx, x + 7, ry - 2, w - 14, rowH - 2, 3, 'rgba(246,166,35,0.25)', 'rgba(246,166,35,0.8)', 1);
    }
    const color = flown ? PALETTE.ink : next ? PALETTE.ink : 'rgba(20,33,41,0.36)';
    drawSortieIcon(ctx, i, x + 18, ry + 8, 13, next ? PALETTE.redDark : color);
    txt(ctx, `${row.id}. ${row.name}`, x + 30, ry + 11, { size: row.name.length > 16 ? 6.6 : 7.4, weight: 900, color, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    if (flown) {
      const g = row.grade ?? '-';
      ctx.save();
      ctx.strokeStyle = g === 'S' ? '#2f8d58' : g === 'A' ? '#c98726' : PALETTE.redDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + w - 31, ry + 1, 20, 14);
      ctx.restore();
      txt(ctx, g, x + w - 21, ry + 12, { size: 11, weight: 900, color: g === 'S' ? '#2f8d58' : g === 'A' ? '#c98726' : PALETTE.redDark, align: 'center', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    } else if (next) {
      pill(ctx, x + w - 46, ry + 1, 36, 13, { fill: PALETTE.amber, color: PALETTE.ink, text: 'NEXT', size: 6.5, weight: 900 });
    } else {
      txt(ctx, '-', x + w - 20, ry + 12, { size: 9, weight: 800, color: 'rgba(20,33,41,0.3)', align: 'center', family: '"Bahnschrift", sans-serif' });
    }
  });
}

function drawMechanicCard(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.35)', radius: 5 });
  portrait(ctx, x + 38, y + 42, 28);
  txt(ctx, 'CHU TU - CHIEF MECHANIC', x + 74, y + 18, { size: 7.2, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const quote = state.crewQuoteOverride ?? 'I can fill the tanks or patch the left float, Linh. Not both - the sky won\'t wait.';
  drawWrapped(ctx, `"${quote}"`, x + 74, y + 30, w - 82, 8.6, { size: 7.1, weight: 700, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  // crew stamina pips
  const crew = crewSummary(state);
  txt(ctx, 'CREW STAMINA', x + 10, y + h - 30, { size: 6.8, weight: 900, color: PALETTE.inkSoft, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  crew.pips.forEach((lit, i) => {
    ctx.save();
    if (lit) {
      ctx.shadowColor = '#3fae6a';
      ctx.shadowBlur = 5;
    }
    fillRR(ctx, x + 74 + i * 14, y + h - 38, 10, 10, 2, lit ? '#3fae6a' : 'rgba(20,33,41,0.16)', 'rgba(20,33,41,0.5)', 1);
    ctx.restore();
  });
  txt(ctx, `${crew.stamina}/${crew.max}`, x + w - 10, y + h - 29, { size: 8.5, weight: 900, color: crew.tired ? PALETTE.redDark : '#2f7a4c', align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  // rest chip
  const restHover = false;
  fillRR(ctx, REST_RECT.x, REST_RECT.y, REST_RECT.w, REST_RECT.h, 3, crew.tired ? 'rgba(214,69,53,0.18)' : 'rgba(20,33,41,0.08)', 'rgba(20,33,41,0.35)', 1);
  txt(ctx, 'REST CREW -4 MIN [T]', REST_RECT.x + REST_RECT.w / 2, REST_RECT.y + 8, { size: 6.2, weight: 900, color: crew.tired ? PALETTE.redDark : PALETTE.inkSoft, align: 'center', baseline: 'middle', family: '"Bahnschrift", sans-serif' });
  txt(ctx, crew.tired ? 'TIRED: NEXT REPAIR +3 MIN - 65% PATCH' : 'CREW READY - FULL PATCH', x + w - 10, y + h - 10, { size: 5.8, weight: 800, color: crew.tired ? PALETTE.redDark : '#2f7a4c', align: 'right', family: '"Bahnschrift", sans-serif' });
}

function drawRightColumn(ctx, state, x, y) {
  const w = 248;
  const airframeH = 196;
  panel(ctx, x, y, w, airframeH, { fill: PALETTE.cream, stroke: 'rgba(20,33,41,0.35)', radius: 5 });
  txt(ctx, 'AIRFRAME', x + 10, y + 16, { size: 8.5, weight: 900, color: PALETTE.inkSoft, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `${Math.round(state.airframe ?? 100)}%`, x + w - 10, y + 24, { size: 25, weight: 900, color: (state.airframe ?? 100) < 70 ? PALETTE.red : PALETTE.ink, align: 'right', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  drawAirframeDiagram(ctx, x + 4, y + 28, 112, 122, state, { labels: true });
  const rows = [
    ['LEFT FLOAT', Math.round(state.leftFloat ?? 100), '#c94736'],
    ['HULL', Math.round(state.hull ?? 100), '#c98726'],
    ['GEAR', Math.round(state.gearPct ?? 100), '#c98726'],
    ['RIGHT FLOAT', Math.round(state.rightFloat ?? 100), '#2f7d6a'],
  ];
  rows.forEach(([label, value, color], i) => {
    const ry = y + 48 + i * 27;
    txt(ctx, label, x + 122, ry, { size: 6.8, weight: 900, color: PALETTE.inkSoft, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    txt(ctx, `${value}%`, x + w - 10, ry, { size: 9.5, weight: 900, color, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    fillRR(ctx, x + 122, ry + 5, w - 132, 5, 2.5, 'rgba(20,33,41,0.12)', null);
    fillRR(ctx, x + 122, ry + 5, (w - 132) * clamp(value / 100, 0, 1), 5, 2.5, color, null);
  });
  const floats = floatStatus(state);
  txt(ctx, floats.waterLandingSafe ? 'WATER LANDING: SAFE' : 'WATER LANDING: NOT SAFE', x + 10, y + airframeH - 12, { size: 7.2, weight: 900, color: floats.waterLandingSafe ? '#2f7a4c' : PALETTE.redDark, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `ENGINES ${Math.round(state.leftEngine ?? 100)}% / ${Math.round(state.rightEngine ?? 100)}%`, x + w - 10, y + airframeH - 12, { size: 6.2, weight: 800, color: PALETTE.inkSoft, align: 'right', family: '"Bahnschrift", sans-serif' });

  // FUEL block
  const fy = y + airframeH + 8;
  const fuel = fuelSummary(state);
  fillRR(ctx, x, fy, w, 66, 5, 'rgba(7,22,34,0.95)', 'rgba(246,166,35,0.5)', 1.2);
  txt(ctx, 'FUEL', x + 10, fy + 14, { size: 8.5, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `${fuel.fuelPct}%`, x + w - 10, fy + 26, { size: 24, weight: 900, color: fuel.fuelPct <= 25 ? '#ffb38a' : PALETTE.amber, align: 'right', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  txt(ctx, `${fuel.fuelKg} KG / ${fuel.capacityKg} KG`, x + 10, fy + 29, { size: 8.2, weight: 900, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  fillRR(ctx, x + 10, fy + 38, w - 20, 8, 4, 'rgba(244,232,207,0.12)', 'rgba(244,232,207,0.2)', 1);
  fillRR(ctx, x + 12, fy + 40, Math.max(4, (w - 24) * clamp(fuel.fuelPct / 100, 0, 1)), 4, 2, fuel.fuelPct <= 25 ? '#e87862' : PALETTE.amber, null);
  txt(ctx, `BINGO ${fuel.bingoKg} KG - ${fuel.fuelKg <= fuel.bingoKg ? 'BELOW BINGO' : 'ABOVE BINGO'}`, x + 10, fy + 59, { size: 6.8, weight: 900, color: fuel.fuelKg <= fuel.bingoKg ? '#ff9a84' : '#7fe0a4', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // refits / save block
  const sy = fy + 74;
  const sh = 110;
  fillRR(ctx, x, sy, w, sh, 5, 'rgba(7,22,34,0.95)', 'rgba(246,166,35,0.35)', 1.2);
  const slot = turnaroundSlotSummary(state);
  const deck = refitDeckSummary(state);
  txt(ctx, 'PAYLOAD', x + 10, sy + 15, { size: 6.8, weight: 900, color: 'rgba(244,232,207,0.55)', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, state.payload ? String(state.payload) : 'NONE', x + w - 10, sy + 15, { size: 8.2, weight: 900, color: PALETTE.cream, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  drawRule(ctx, x + 10, sy + 21, w - 20, 'rgba(244,232,207,0.16)');
  txt(ctx, `REFITS ${deck.owned}/18 - RESCUED ${state.rescued ?? 0}`, x + 10, sy + 36, { size: 8.2, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `DECK ${deck.remaining}/18 LEFT - ${deck.drawn} DRAWN`, x + 10, sy + 50, { size: 6.8, weight: 800, color: 'rgba(244,232,207,0.72)', family: '"Bahnschrift", sans-serif' });
  txt(ctx, synergyLine(state.refitsOwned ?? [], aggregateRefitEffects(state.refitsOwned ?? [])), x + 10, sy + 63, { size: 6.4, weight: 900, color: '#ffe0a0', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  drawRule(ctx, x + 10, sy + 70, w - 20, 'rgba(244,232,207,0.16)');
  txt(ctx, slot.label, x + 10, sy + 86, { size: 8.4, weight: 900, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `RAMP DEBT ${state.rampDebtMin ?? 0} MIN`, x + 10, sy + 101, { size: 7, weight: 900, color: (state.rampDebtMin ?? 0) > 0 ? '#ff9a84' : '#7fe0a4', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `NEXT: ${(state.sortiesFlown ?? 0) < 9 ? boardNextName(state) : 'DEBRIEF'}`, x + w - 10, sy + 101, { size: 6.6, weight: 800, color: 'rgba(244,232,207,0.65)', align: 'right', family: '"Bahnschrift", sans-serif' });
}

function boardNextName(state) {
  const names = ['CHECK RIDE', 'THE NARROWS', 'STORM WARNING', 'MEDEVAC AT CUA VAN', 'LOST JUNK', 'SUPPLY RUN', 'LIGHTHOUSE KEEPER', 'HEAVEN\'S GATE', 'LAST LIGHT'];
  return names[Math.min(8, state.sortiesFlown ?? 0)];
}

function drawCard(ctx, preview, rect, hovered, state) {
  const lift = hovered ? -7 : 0;
  const x = rect.x;
  const y = rect.y + lift;
  const w = rect.w;
  const h = rect.h;
  ctx.save();
  if (hovered) {
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
  }
  panel(ctx, x, y, w, h, { fill: hovered ? '#fff6e2' : PALETTE.cream, stroke: 'rgba(20,33,41,0.45)', radius: 6, shadow: false });
  ctx.restore();
  // top band
  fillRR(ctx, x, y, w, 38, 6, preview.tone, null);
  ctx.fillStyle = preview.tone;
  ctx.fillRect(x, y + 28, w, 10);
  txt(ctx, preview.title, x + 10, y + 23, { size: 19, weight: 900, color: '#fff8e8', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  pill(ctx, x + w - 54, y + 9, 46, 17, { fill: 'rgba(7,22,34,0.82)', color: '#fff8e8', text: preview.takeLabel, size: 6.6, weight: 900 });
  // body
  let by = y + 54;
  const bodyW = w - 20;
  if (preview.action === 'refit' && preview.card) {
    txt(ctx, preview.card.name, x + 10, by, { size: 13, weight: 900, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    by += 15;
    drawWrapped(ctx, preview.card.desc, x + 10, by, bodyW, 8.8, { size: 7.8, weight: 800, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    by += 20;
    txt(ctx, preview.familyLine, x + 10, by, { size: 7.2, weight: 900, color: preview.family.color, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    by += 13;
  } else {
    preview.lines.forEach((line, i) => {
      const size = i === 0 ? 9.2 : 7.8;
      const weight = i === 0 ? 900 : 800;
      const lines = drawWrapped(ctx, line, x + 10, by, bodyW, 9.2, { size, weight, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
      by += lines * 9.2 + 4;
    });
  }
  // consequence
  by = Math.max(by + 2, y + 128);
  fillRR(ctx, x + 8, by - 8, w - 16, 28, 3, 'rgba(20,33,41,0.08)', 'rgba(20,33,41,0.18)', 1);
  txt(ctx, 'IF YOU TAKE IT', x + 13, by + 1, { size: 5.6, weight: 900, color: PALETTE.redDark, family: '"Bahnschrift", sans-serif' });
  drawWrapped(ctx, preview.consequence, x + 13, by + 11, w - 26, 8, { size: 7.2, weight: 900, color: PALETTE.ink, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  // chips
  let cy = y + 158;
  const chipH = 14;
  const chip = (text, fill, color = PALETTE.cream, stroke = 'rgba(244,232,207,0.25)') => {
    fillRR(ctx, x + 8, cy, w - 16, chipH, 3, fill, stroke, 1);
    txt(ctx, text, x + 12, cy + chipH / 2 + 0.5, { size: 6.1, weight: 900, color, baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
    cy += chipH + 3;
  };
  chip(`CREW -${preview.crewCost}  |  ${preview.action === 'repair' ? (preview.crewTired ? 'TIRED +3 MIN' : 'FULL PATCH') : 'READY'}`, 'rgba(20,33,41,0.10)', PALETTE.ink, 'rgba(20,33,41,0.25)');
  chip(preview.debtChip, preview.rampDebtMin > 0 ? 'rgba(143,36,29,0.86)' : 'rgba(47,122,76,0.86)', '#fff8e8', 'rgba(255,255,255,0.2)');
  if (preview.action === 'refit') {
    chip(`DECK ${preview.deckRemaining ?? 0}/18 LEFT - R REROLL -2 MIN`, 'rgba(20,33,41,0.10)', PALETTE.inkSoft, 'rgba(20,33,41,0.25)');
  } else {
    chip(preview.action === 'refuel' ? `RANGE ${preview.rangeBeforeNm} -> ${preview.rangeAfterNm} NM  |  BINGO ${preview.bingoBeforeKg} KG` : `FLOAT +${preview.delta}%  |  SAFE AFTER`, 'rgba(20,33,41,0.10)', PALETTE.inkSoft, 'rgba(20,33,41,0.25)');
  }
  // price ribbon
  const py = y + h - 34;
  fillRR(ctx, x + 8, py, w - 16, 26, 4, preview.rampDebtMin > 0 ? '#7e2019' : '#142129', 'rgba(255,255,255,0.18)', 1);
  txt(ctx, preview.priceLabel, x + w / 2, py + 14, { size: 11, weight: 900, color: '#fff8e8', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  if (hovered) {
    txt(ctx, 'CLICK TO TAKE', x + w / 2, y + h - 40, { size: 6.2, weight: 900, color: PALETTE.redDark, align: 'center', family: '"Bahnschrift", sans-serif' });
  }
  // reroll button on refit card
  if (preview.action === 'refit') {
    fillRR(ctx, REROLL_RECT.x, REROLL_RECT.y + lift, REROLL_RECT.w, REROLL_RECT.h, 3, 'rgba(246,166,35,0.22)', 'rgba(20,33,41,0.4)', 1);
    txt(ctx, 'R REROLL REFIT -2 MIN', REROLL_RECT.x + REROLL_RECT.w / 2, REROLL_RECT.y + lift + 8.5, { size: 6.4, weight: 900, color: PALETTE.ink, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  }
}

export function drawTurnaround(ctx, state, pointer = null) {
  const board = boardSummary(state);
  const previews = previewAllTurnarounds(state);
  const landfallMin = Math.floor((state.landfallSec ?? 0) / 60);
  const hours = Math.floor(landfallMin / 60);
  const mins = landfallMin % 60;
  drawRampBackground(ctx, state);

  // header
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  txt(ctx, 'TURNAROUND', 24, 54, { size: 46, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  // red ribbon
  ctx.save();
  ctx.translate(322, 34);
  ctx.rotate(-0.045);
  fillRR(ctx, 0, -15, 154, 30, 3, '#b73529', 'rgba(255,220,190,0.35)', 1.2);
  txt(ctx, 'PICK 1 OF 3', 77, 1, { size: 15, weight: 900, color: '#fff3df', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();

  // black landfall bar
  ctx.fillStyle = 'rgba(5,11,17,0.94)';
  ctx.fillRect(0, 68, 1024, 26);
  txt(ctx, `LANDFALL IN ${hours} H ${String(mins).padStart(2, '0')} MIN - EVERY MINUTE ON THE RAMP IS A MINUTE CLOSER`, 512, 85, { size: 10.5, weight: 900, color: PALETTE.cream, align: 'center', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // tags
  pill(ctx, 24, 100, 164, 16, { fill: PALETTE.amber, color: PALETTE.ink, text: 'HAI AU 07 ON THE RAMP', size: 7.2, weight: 900 });
  pill(ctx, 196, 100, 246, 16, { fill: 'rgba(8,24,36,0.9)', color: PALETTE.cream, text: 'RAMP BUDGET 5 MIN PER TURNAROUND - TIGHT', size: 6.8, weight: 900, stroke: 'rgba(246,166,35,0.55)' });
  pill(ctx, 450, 100, 118, 16, { fill: (state.rampDebtMin ?? 0) > 0 ? '#8f241d' : 'rgba(47,122,76,0.9)', color: '#fff8e8', text: `RAMP DEBT ${state.rampDebtMin ?? 0} MIN`, size: 7.2, weight: 900 });
  pill(ctx, 576, 100, 148, 16, { fill: 'rgba(8,24,36,0.9)', color: PALETTE.cream, text: `CREW ${crewFatigue(state).stamina}/5 - ${crewFatigue(state).tired ? 'TIRED' : 'READY'}`, size: 7, weight: 900, stroke: 'rgba(244,232,207,0.3)' });

  // left column
  drawSortieBoard(ctx, state, board, 16, 124, 236, 240);
  drawMechanicCard(ctx, state, 16, 370, 236, 136);

  // right column
  drawRightColumn(ctx, state, 760, 124);

  // cards
  const px = pointer?.x ?? -1;
  const py = pointer?.y ?? -1;
  previews.forEach((preview, i) => {
    const rect = CARD_RECTS[i];
    const hovered = px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
    drawCard(ctx, preview, rect, hovered, state);
  });

  // bottom strip
  ctx.fillStyle = 'rgba(5,11,17,0.96)';
  ctx.fillRect(0, 612, 1024, 28);
  let cx = 14;
  const items = [['1', 'REFUEL'], ['2', 'REPAIR'], ['3', 'REFIT'], ['R', 'REROLL REFIT -2 MIN'], ['CLICK', 'PICK A CARD'], ['T', 'REST CREW -4 MIN'], ['N', 'MUTE']];
  items.forEach(([key, label]) => {
    const kw = keyCap(ctx, key, cx, 619, { size: 7, height: 14, color: PALETTE.cream, fill: 'rgba(244,232,207,0.1)', stroke: 'rgba(244,232,207,0.4)' });
    cx += kw + 4;
    txt(ctx, label, cx, 627, { size: 7.2, weight: 800, color: 'rgba(244,232,207,0.85)', baseline: 'middle', family: '"Bahnschrift", sans-serif' });
    cx += measure(ctx, label, { size: 7.2, weight: 800, family: '"Bahnschrift", sans-serif' }) + 14;
  });
  txt(ctx, 'GLASS HARBOR', 1010, 627, { size: 8.5, weight: 900, color: PALETTE.amber, align: 'right', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
}

export function turnaroundViewSummary(state) {
  const previews = previewAllTurnarounds(state);
  return {
    landfallMin: Math.ceil((state.landfallSec ?? 0) / 60),
    cards: previews.map((p) => ({ action: p.action, costMin: p.costMin, debt: p.rampDebtMin })),
    crew: crewFatigue(state).stamina,
  };
}
