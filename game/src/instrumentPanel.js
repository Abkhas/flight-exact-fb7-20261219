// Bottom instrument panel: left instrument stack, annunciator row, six big brass dials,
// four small engine/fuel dials and the draggable throttle lever.

import { PALETTE, clamp } from './config.js';
import { txt, fillRR, roundRectPath } from './drawKit.js';
import { drawDial, drawSmallDial } from './dialRenderer.js';
import { fuelPct } from './fuelPlanner.js';
import { engineHealthState } from './engineHealth.js';

const PANEL_Y = 518;
const PANEL_H = 104;

function annunciator(ctx, x, y, w, h, label, lit, tone = 'amber') {
  const colors = {
    green: { on: '#2f8d58', glow: '#7fe0a4', text: '#eafff0' },
    amber: { on: '#c98726', glow: '#ffd27a', text: '#fff4d8' },
    red: { on: '#b33a2c', glow: '#ff8a72', text: '#fff0e8' },
    dim: { on: '#13252f', glow: 'transparent', text: 'rgba(244,232,207,0.32)' },
  };
  const c = lit ? colors[tone] : colors.dim;
  ctx.save();
  if (lit) {
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = 7;
  }
  fillRR(ctx, x, y, w, h, 2.5, c.on, lit ? 'rgba(255,255,255,0.28)' : 'rgba(244,232,207,0.12)', 1);
  ctx.restore();
  txt(ctx, label, x + w / 2, y + h / 2 + 0.5, { size: 6.1, weight: 800, color: c.text, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
}

export function drawInstrumentPanel(ctx, state, opts = {}) {
  const y0 = opts.y ?? PANEL_Y;
  const h = opts.h ?? PANEL_H;
  const speed = Math.round(state.speedKt ?? 0);
  const alt = Math.round(state.altFt ?? 0);
  const heading = Math.round(state.headingDeg ?? 0);
  const engine = engineHealthState(state);
  const fuel = Math.round(fuelPct(state));
  const flaps = state.flaps ?? 0;
  const gearDown = Boolean(state.gearDown);
  const lowFuel = fuel <= 20;
  const hot = engine.hot || Boolean(state.hotEngineWarning);
  const stalled = Boolean(state.stalled);

  ctx.save();
  // panel body
  const grad = ctx.createLinearGradient(0, y0, 0, y0 + h);
  grad.addColorStop(0, '#102936');
  grad.addColorStop(0.28, '#0a1b26');
  grad.addColorStop(1, '#06121a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y0, 1024, h);
  // brass top rail
  ctx.fillStyle = '#b98a45';
  ctx.fillRect(0, y0, 1024, 2);
  ctx.fillStyle = 'rgba(255,230,170,0.35)';
  ctx.fillRect(0, y0, 1024, 1);
  // subtle panel seams
  ctx.strokeStyle = 'rgba(244,232,207,0.08)';
  ctx.lineWidth = 1;
  for (const x of [158, 540, 700]) {
    ctx.beginPath();
    ctx.moveTo(x, y0 + 6);
    ctx.lineTo(x, y0 + h - 4);
    ctx.stroke();
  }
  // rivets
  ctx.fillStyle = 'rgba(224,181,107,0.45)';
  for (let i = 0; i < 26; i += 1) {
    ctx.beginPath();
    ctx.arc(20 + i * 39.5, y0 + 6, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // left stack
  txt(ctx, 'INSTRUMENTS', 12, y0 + 16, { size: 8.5, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, 'PANEL LIGHTS ON', 12, y0 + 28, { size: 6.5, weight: 800, color: '#7fe0a4', family: '"Bahnschrift", sans-serif' });
  txt(ctx, 'No. 7', 12, y0 + 44, { size: 12, weight: 900, color: PALETTE.cream, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, 'HAI AU 07', 12, y0 + 57, { size: 8, weight: 800, color: 'rgba(244,232,207,0.82)', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `${speed} KT - ${alt} FT`, 12, y0 + 76, { size: 10.5, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `HDG ${String(heading).padStart(3, '0')}\u00b0`, 12, y0 + 90, { size: 7, weight: 800, color: 'rgba(244,232,207,0.72)', family: '"Bahnschrift", sans-serif' });

  // annunciator row
  const ax = 166;
  const ay = y0 + 8;
  const aw = 60;
  const ah = 16;
  annunciator(ctx, ax, ay, aw, ah, gearDown ? 'GEAR DOWN' : 'GEAR UP', true, 'green');
  annunciator(ctx, ax + 63, ay, aw, ah, `FLAPS ${flaps}`, flaps >= 2, 'amber');
  annunciator(ctx, ax + 126, ay, aw, ah, 'LANDING LT', state.landingLight !== false, 'amber');
  annunciator(ctx, ax + 189, ay, aw, ah, 'LOW FUEL', lowFuel, 'red');
  annunciator(ctx, ax + 252, ay, aw, ah, 'STALL', stalled, 'red');
  annunciator(ctx, ax + 315, ay, aw, ah, 'HOT ENG', hot, 'red');

  // six big dials
  const dials = [
    ['airspeed', 'AIRSPEED'],
    ['attitude', 'ATTITUDE'],
    ['altimeter', 'ALTIMETER'],
    ['turn', 'TURN'],
    ['heading', 'HEADING'],
    ['vsi', 'V / S'],
  ];
  const dx0 = 190;
  const dy = y0 + 58;
  const dr = 22;
  dials.forEach(([kind, label], i) => {
    const dx = dx0 + i * 63;
    drawDial(ctx, kind, dx, dy, dr, state);
    txt(ctx, label, dx, y0 + 94, { size: 5.7, weight: 800, color: 'rgba(244,232,207,0.7)', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  });

  // four small dials
  const small = [
    ['FUEL L', fuel, '#f6a623', `${fuel}%`],
    ['FUEL R', fuel, '#f6a623', `${fuel}%`],
    ['L COOL', clamp(100 - (engine.leftLossPct ?? 0) - engine.heat * 20, 0, 100), '#35a6a4', `${Math.round(clamp(100 - engine.heat * 25, 0, 100))}`],
    ['R COOL', clamp(100 - (engine.rightLossPct ?? 0) - engine.heat * 20, 0, 100), '#35a6a4', `${Math.round(clamp(100 - (engine.rightLossPct ?? 0) * 1.4 - engine.heat * 25, 0, 100))}`],
  ];
  small.forEach(([label, pct, color, value], i) => {
    drawSmallDial(ctx, 566 + i * 38, dy + 2, 13, label, pct, color, value);
  });

  // throttle lever slot
  const tx = 724;
  const tw = 280;
  const ty = y0 + 62;
  txt(ctx, 'THROTTLE', tx, y0 + 22, { size: 8.5, weight: 900, color: PALETTE.amber, family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  txt(ctx, `${Math.round(state.throttle ?? 0)}% - ${state.throttleLabel ?? ''}`, tx + tw, y0 + 22, { size: 8, weight: 800, color: PALETTE.cream, align: 'right', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
  // slot
  fillRR(ctx, tx, ty, tw, 12, 6, '#08141c', 'rgba(185,138,69,0.65)', 1.2);
  const pct = clamp((state.throttle ?? 0) / 100, 0, 1);
  const fillW = Math.max(6, tw * pct);
  const fillGrad = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  fillGrad.addColorStop(0, '#2b8c8c');
  fillGrad.addColorStop(0.55, '#e0a33a');
  fillGrad.addColorStop(1, '#d64535');
  fillRR(ctx, tx + 2, ty + 2, Math.max(4, fillW - 4), 8, 4, fillGrad);
  // lever knob
  const kx = tx + 2 + (tw - 4) * pct;
  ctx.fillStyle = '#f4e8cf';
  ctx.strokeStyle = '#142129';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, kx - 5, ty - 5, 10, 22, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c94736';
  ctx.fillRect(kx - 1.5, ty - 1, 3, 14);
  // scale labels
  txt(ctx, 'LOW', tx, y0 + 88, { size: 6, weight: 800, color: 'rgba(244,232,207,0.58)', family: '"Bahnschrift", sans-serif' });
  txt(ctx, 'BEST RANGE', tx + tw * 0.36, y0 + 88, { size: 6, weight: 800, color: 'rgba(244,232,207,0.58)', align: 'center', family: '"Bahnschrift", sans-serif' });
  txt(ctx, 'CRUISE', tx + tw * 0.7, y0 + 88, { size: 6, weight: 800, color: 'rgba(244,232,207,0.58)', align: 'center', family: '"Bahnschrift", sans-serif' });
  txt(ctx, 'FULL', tx + tw, y0 + 88, { size: 6, weight: 800, color: 'rgba(244,232,207,0.58)', align: 'right', family: '"Bahnschrift", sans-serif' });
  txt(ctx, 'DRAG LEVER OR R / F', tx + tw / 2, y0 + 99, { size: 5.8, weight: 700, color: 'rgba(244,232,207,0.42)', align: 'center', family: '"Bahnschrift", sans-serif' });

  ctx.restore();
}

export function instrumentPanelSummary(state) {
  const engine = engineHealthState(state);
  return {
    speed: Math.round(state.speedKt ?? 0),
    alt: Math.round(state.altFt ?? 0),
    heading: Math.round(state.headingDeg ?? 0),
    fuelPct: Math.round(fuelPct(state)),
    throttle: Math.round(state.throttle ?? 0),
    gearDown: Boolean(state.gearDown),
    flaps: state.flaps ?? 0,
    hot: engine.hot || Boolean(state.hotEngineWarning),
  };
}
