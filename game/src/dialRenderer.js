// Brass-rimmed flight instruments. Every needle is driven by the flight state:
// airspeed, attitude, altimeter, turn coordinator, heading and vertical speed.

import { PALETTE, clamp } from './config.js';
import { txt } from './drawKit.js';

function bezel(ctx, x, y, r) {
  // outer brass ring
  const rim = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  rim.addColorStop(0, '#e0b56b');
  rim.addColorStop(0.35, '#8f6a33');
  rim.addColorStop(0.7, '#d3a45a');
  rim.addColorStop(1, '#5f4523');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(x, y, r + 2.4, 0, Math.PI * 2);
  ctx.fill();
  // face
  const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  face.addColorStop(0, '#1d3441');
  face.addColorStop(0.65, '#0d202b');
  face.addColorStop(1, '#07141c');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // glass highlight
  ctx.strokeStyle = 'rgba(190,235,235,0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r - 2.2, Math.PI * 1.08, Math.PI * 1.62);
  ctx.stroke();
  // screws
  ctx.fillStyle = 'rgba(224,181,107,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r + 1.2), y + Math.sin(a) * (r + 1.2), 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ticks(ctx, x, y, r, count, opts = {}) {
  const { start = -Math.PI * 1.25, sweep = Math.PI * 1.5, majorEvery = 2, color = 'rgba(244,232,207,0.72)' } = opts;
  ctx.save();
  ctx.strokeStyle = color;
  for (let i = 0; i <= count; i += 1) {
    const a = start + (i / count) * sweep;
    const major = i % majorEvery === 0;
    const r0 = r * (major ? 0.78 : 0.84);
    ctx.lineWidth = major ? 1.2 : 0.8;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94);
    ctx.stroke();
  }
  ctx.restore();
}

function needle(ctx, x, y, r, angle, color = '#f6a623', length = 0.78, width = 1.8) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.16, 0);
  ctx.lineTo(r * length, 0);
  ctx.stroke();
  ctx.fillStyle = '#e0b56b';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function dialLabel(ctx, x, y, r, value, color = '#f4e8cf') {
  txt(ctx, value, x, y + r * 0.62, { size: Math.max(5.5, r * 0.24), weight: 800, color, align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });
}

function drawAirspeed(ctx, x, y, r, state) {
  bezel(ctx, x, y, r);
  ticks(ctx, x, y, r, 10, { start: Math.PI * 0.78, sweep: Math.PI * 1.55 });
  const speed = clamp(state.speedKt ?? 0, 30, 150);
  const angle = Math.PI * 0.78 + ((speed - 30) / 120) * Math.PI * 1.55;
  // green arc for on-speed band
  ctx.save();
  ctx.strokeStyle = 'rgba(63,174,106,0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.88, Math.PI * 0.78 + ((70 - 30) / 120) * Math.PI * 1.55, Math.PI * 0.78 + ((88 - 30) / 120) * Math.PI * 1.55);
  ctx.stroke();
  ctx.restore();
  needle(ctx, x, y, r, angle, '#f6a623');
  dialLabel(ctx, x, y, r, `${Math.round(state.speedKt ?? 0)}`, '#f6a623');
}

function drawAttitude(ctx, x, y, r, state) {
  bezel(ctx, x, y, r);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(((state.bankDeg ?? 0) * Math.PI) / 180);
  ctx.translate(0, clamp((state.pitchDeg ?? 0) * 1.8, -r * 0.5, r * 0.5));
  // sky and ground
  ctx.fillStyle = '#2f7d95';
  ctx.fillRect(-r * 1.4, -r * 1.6, r * 2.8, r * 1.6);
  ctx.fillStyle = '#7b4a2a';
  ctx.fillRect(-r * 1.4, 0, r * 2.8, r * 1.6);
  ctx.strokeStyle = 'rgba(255,248,232,0.9)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-r * 1.2, 0);
  ctx.lineTo(r * 1.2, 0);
  ctx.stroke();
  // pitch ladder
  ctx.strokeStyle = 'rgba(255,248,232,0.45)';
  ctx.lineWidth = 0.8;
  for (let i = -2; i <= 2; i += 1) {
    if (i === 0) continue;
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, i * r * 0.22);
    ctx.lineTo(r * 0.34, i * r * 0.22);
    ctx.stroke();
  }
  ctx.restore();
  // aircraft reference symbol
  ctx.save();
  ctx.strokeStyle = '#f6a623';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y);
  ctx.lineTo(x - r * 0.12, y);
  ctx.lineTo(x - r * 0.04, y + r * 0.12);
  ctx.moveTo(x + r * 0.42, y);
  ctx.lineTo(x + r * 0.12, y);
  ctx.lineTo(x + r * 0.04, y + r * 0.12);
  ctx.stroke();
  ctx.fillStyle = '#f6a623';
  ctx.beginPath();
  ctx.arc(x, y, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAltimeter(ctx, x, y, r, state) {
  bezel(ctx, x, y, r);
  ticks(ctx, x, y, r, 10, { start: -Math.PI / 2, sweep: Math.PI * 2, majorEvery: 1 });
  const alt = clamp(state.altFt ?? 0, 0, 1000);
  const angle = -Math.PI / 2 + (alt / 1000) * Math.PI * 2;
  needle(ctx, x, y, r, angle, '#f4e8cf', 0.72, 1.6);
  // second needle for 10,000 ft (not needed in this bay, kept short)
  dialLabel(ctx, x, y, r, `${Math.round(state.altFt ?? 0)}`, '#f4e8cf');
}

function drawTurn(ctx, x, y, r, state) {
  bezel(ctx, x, y, r);
  // mini aircraft wings
  ctx.save();
  ctx.translate(x, y - r * 0.05);
  ctx.rotate(((state.bankDeg ?? 0) * Math.PI) / 180 * 0.8);
  ctx.strokeStyle = '#f4e8cf';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.46, 0);
  ctx.lineTo(r * 0.46, 0);
  ctx.stroke();
  ctx.fillStyle = '#f6a623';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // ball tube
  const tubeY = y + r * 0.42;
  ctx.strokeStyle = 'rgba(244,232,207,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.46, tubeY);
  ctx.lineTo(x + r * 0.46, tubeY);
  ctx.stroke();
  const ball = clamp(state.ball ?? 0, -1, 1);
  ctx.fillStyle = Math.abs(ball) < 0.34 ? '#3fae6a' : '#e87862';
  ctx.beginPath();
  ctx.arc(x + ball * r * 0.36, tubeY, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  dialLabel(ctx, x, y, r, 'TURN', '#f4e8cf');
}

function drawHeading(ctx, x, y, r, state) {
  bezel(ctx, x, y, r);
  ticks(ctx, x, y, r, 12, { start: -Math.PI / 2, sweep: Math.PI * 2, majorEvery: 1 });
  const heading = ((state.headingDeg ?? 0) % 360 + 360) % 360;
  const angle = -Math.PI / 2 + (heading * Math.PI) / 180;
  // compass letters
  const letters = [['N', 0], ['E', 90], ['S', 180], ['W', 270]];
  for (const [label, deg] of letters) {
    const a = -Math.PI / 2 + (deg * Math.PI) / 180;
    txt(ctx, label, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, { size: r * 0.26, weight: 800, color: label === 'N' ? '#f6a623' : 'rgba(244,232,207,0.75)', align: 'center', baseline: 'middle' });
  }
  needle(ctx, x, y, r, angle, '#f6a623', 0.7, 1.7);
  dialLabel(ctx, x, y, r, `${String(Math.round(heading)).padStart(3, '0')}\u00b0`, '#f6a623');
}

function drawVerticalSpeed(ctx, x, y, r, state) {
  bezel(ctx, x, y, r);
  ticks(ctx, x, y, r, 8, { start: Math.PI * 0.5, sweep: Math.PI * 1.5, majorEvery: 2 });
  const vs = clamp(state.vsFpm ?? 0, -2000, 2000);
  const angle = Math.PI * 0.5 + ((vs + 2000) / 4000) * Math.PI * 1.5;
  needle(ctx, x, y, r, angle, vs < -400 ? '#e87862' : '#f4e8cf', 0.7, 1.6);
  dialLabel(ctx, x, y, r, `${vs >= 0 ? '+' : ''}${Math.round(vs / 10) * 10}`, vs < -400 ? '#e87862' : '#f4e8cf');
}

export function drawDial(ctx, kind, x, y, r, state) {
  ctx.save();
  if (kind === 'airspeed') drawAirspeed(ctx, x, y, r, state);
  else if (kind === 'attitude') drawAttitude(ctx, x, y, r, state);
  else if (kind === 'altimeter') drawAltimeter(ctx, x, y, r, state);
  else if (kind === 'turn') drawTurn(ctx, x, y, r, state);
  else if (kind === 'heading') drawHeading(ctx, x, y, r, state);
  else if (kind === 'vsi') drawVerticalSpeed(ctx, x, y, r, state);
  ctx.restore();
}

export function drawSmallDial(ctx, x, y, r, label, pct, color = '#f6a623', valueText = null) {
  ctx.save();
  // face
  ctx.fillStyle = '#0a1a24';
  ctx.strokeStyle = 'rgba(185,138,69,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r + 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // arc
  const start = Math.PI * 0.78;
  const sweep = Math.PI * 1.44;
  ctx.strokeStyle = 'rgba(244,232,207,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 2.2, start, start + sweep);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r - 2.2, start, start + sweep * clamp(pct / 100, 0, 1));
  ctx.stroke();
  // needle
  const a = start + sweep * clamp(pct / 100, 0, 1);
  ctx.strokeStyle = '#f4e8cf';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
  ctx.stroke();
  ctx.fillStyle = '#e0b56b';
  ctx.beginPath();
  ctx.arc(x, y, 1.5, 0, Math.PI * 2);
  ctx.fill();
  txt(ctx, label, x, y + r + 6, { size: 5.8, weight: 800, color: 'rgba(244,232,207,0.78)', align: 'center', baseline: 'middle' });
  if (valueText) txt(ctx, valueText, x, y + r * 0.46, { size: 6, weight: 800, color, align: 'center', baseline: 'middle' });
  ctx.restore();
}

export function dialSummary(state) {
  return {
    speed: Math.round(state.speedKt ?? 0),
    alt: Math.round(state.altFt ?? 0),
    heading: Math.round(state.headingDeg ?? 0),
    vs: Math.round(state.vsFpm ?? 0),
    bank: Math.round(state.bankDeg ?? 0),
  };
}
