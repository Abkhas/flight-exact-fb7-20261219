// Title / hangar screen: the poster promise, the real counts, controls and the start prompt.
// The background is the live bay scene so the game never opens on a cold menu.

import { PALETTE, KEY_STRIP, formatClock } from './config.js';
import { txt, fillRR, pill, drawWrapped, keyCap, drawKeyStrip, measure } from './drawKit.js';
import { drawWorldBackdrop } from './karstWorld.js';
import { drawSea } from './seaRenderer.js';
import { drawRescueCast } from './rescueCast.js';
import { drawRain } from './rainAndSpray.js';
import { drawChasePlane } from './chaseCamera.js';
import { COUNTS, countsTitle } from './counts.js';
import { slotSummary } from './saveSlots.js';

export function drawTitle(ctx, state) {
  const rect = { x: 0, y: 0, w: 1024, h: 640 };
  const horizonY = 360;
  drawWorldBackdrop(ctx, state, rect, {
    mode: 'chase', horizonY, sunX: 700, sunY: horizonY - 70, sunR: 46, wallSide: 'left', wallStrength: 1.08,
  });
  drawSea(ctx, state, rect, { horizonY, sunX: 700, view: 'chase' });
  drawRescueCast(ctx, state, rect, { horizonY, mode: 'chase' });
  drawChasePlane(ctx, state, 700, 350, 1.22, {});
  drawRain(ctx, state, rect, { intensity: 0.7, slant: 0.42, count: 70, color: 'rgba(214,238,240,0.3)' });
  // left readability gradient
  const shade = ctx.createLinearGradient(0, 0, 720, 0);
  shade.addColorStop(0, 'rgba(5,14,22,0.90)');
  shade.addColorStop(0.55, 'rgba(5,14,22,0.62)');
  shade.addColorStop(1, 'rgba(5,14,22,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 720, 640);

  // title block
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  txt(ctx, 'GLASS HARBOR', 38, 104, { size: 66, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  ctx.restore();
  txt(ctx, 'TYPHOON No. 9 - HA LONG BAY', 42, 130, { size: 14, weight: 900, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, 'HAI AU 07 - RESCUE FLYING BOAT', 42, 148, { size: 9, weight: 800, color: 'rgba(244,232,207,0.68)', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // story
  drawWrapped(ctx,
    'You are Linh, pilot of the rescue flying boat Hai Au 07. Nine sorties. Eighteen stages. Three storm fronts. Fly every sortie before Typhoon No. 9 makes landfall and bring everyone home.',
    42, 182, 520, 16, { size: 11.2, weight: 700, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // counts row
  const counts = [
    [COUNTS.sorties, 'SORTIES'],
    [COUNTS.stages, 'STAGES'],
    [COUNTS.fronts, 'STORM FRONTS'],
    [COUNTS.refits, 'REFITS'],
    [COUNTS.feats, 'FEATS'],
  ];
  counts.forEach(([value, label], i) => {
    const cx = 42 + i * 102;
    fillRR(ctx, cx, 248, 92, 54, 4, 'rgba(7,22,34,0.82)', 'rgba(246,166,35,0.35)', 1);
    txt(ctx, String(value), cx + 46, 276, { size: 25, weight: 900, color: PALETTE.amber, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
    txt(ctx, label, cx + 46, 293, { size: 6.4, weight: 900, color: 'rgba(244,232,207,0.75)', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  });

  // controls card
  fillRR(ctx, 42, 318, 500, 154, 5, 'rgba(7,22,34,0.88)', 'rgba(244,232,207,0.22)', 1);
  txt(ctx, 'FLIGHT MANUAL', 54, 336, { size: 8.5, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const controls = [
    ['W/S', 'PITCH'], ['A/D', 'ROLL'], ['R/F', 'THROTTLE'], ['SPACE', 'THREAD / DROP / FLARE'],
    ['1/2', 'DECIDE'], ['C', 'CHASE / COCKPIT'], ['M', 'CHART'], ['P', 'PAUSE'],
    ['N', 'MUTE'], ['G', 'GEAR'], ['L', 'FLAPS'], ['B', 'BRAKES'],
    ['ENTER', 'LAND / CONFIRM'], ['ESC', 'HANGAR'],
  ];
  controls.forEach(([key, label], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = 54 + col * 246;
    const cy = 350 + row * 16.5;
    const kw = keyCap(ctx, key, cx, cy, { size: 6.4, height: 12, color: PALETTE.cream, fill: 'rgba(244,232,207,0.1)', stroke: 'rgba(244,232,207,0.35)' });
    txt(ctx, label, cx + kw + 5, cy + 6.5, { size: 6.8, weight: 800, color: 'rgba(244,232,207,0.82)', baseline: 'middle', family: '"Bahnschrift", sans-serif' });
  });

  // start button
  const pulse = 0.82 + 0.18 * Math.sin((state.animTime ?? 0) * 3.2);
  ctx.save();
  ctx.shadowColor = '#f6a623';
  ctx.shadowBlur = 18 * pulse;
  fillRR(ctx, 42, 492, 300, 46, 6, PALETTE.amber, '#ffe0a0', 2);
  ctx.restore();
  txt(ctx, 'ENTER - START CAMPAIGN', 192, 516, { size: 16, weight: 900, color: PALETTE.ink, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif' });
  txt(ctx, `CLICK TO FLY  -  SEED ${state.seed ?? 9}`, 42, 556, { size: 8.5, weight: 900, color: 'rgba(244,232,207,0.78)', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const best = Math.max(state.best ?? 0, 0);
  txt(ctx, `BEST ${String(best).padStart(6, '0')}`, 42, 572, { size: 10, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  const slot = slotSummary(1);
  if (slot.filled) {
    pill(ctx, 42, 584, 300, 18, { fill: 'rgba(7,22,34,0.9)', color: PALETTE.cream, text: `${slot.label} - ENTER CONTINUES`, size: 7.2, weight: 900, stroke: 'rgba(246,166,35,0.45)' });
  }

  // bottom key strip
  drawKeyStrip(ctx, KEY_STRIP, 0, 622, 1024, { height: 18, bg: PALETTE.black, label: 'GLASS HARBOR', labelColor: PALETTE.amber });
  txt(ctx, countsTitle().toUpperCase(), 1012, 608, { size: 7.2, weight: 900, color: 'rgba(244,232,207,0.6)', align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
}

export function titleSummary(state) {
  return {
    counts: COUNTS,
    countsTitle: countsTitle(),
    best: state.best ?? 0,
  };
}
