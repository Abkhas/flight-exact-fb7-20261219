// Top-view airframe diagram: hull, wings, floats and engines tinted by their real health.
// Used on the cover's AIRFRAME card and the turnaround's AIRFRAME card.

import { PALETTE, clamp } from './config.js';
import { txt } from './drawKit.js';

function healthColor(pct, base = '#e9dcc0') {
  if (pct < 45) return '#c94736';
  if (pct < 65) return '#d98a3a';
  if (pct < 85) return '#d9b25c';
  return base;
}

export function drawAirframeDiagram(ctx, x, y, w, h, state, opts = {}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const s = Math.min(w / 150, h / 118);
  const hull = state.hull ?? 100;
  const leftFloat = state.leftFloat ?? 100;
  const rightFloat = state.rightFloat ?? 100;
  const leftEngine = state.leftEngine ?? 100;
  const rightEngine = state.rightEngine ?? 100;
  const gear = state.gearPct ?? 100;
  ctx.save();
  // soft shadow under the diagram
  ctx.fillStyle = 'rgba(20,33,41,0.10)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * s, 57 * s, 40 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // wings
  ctx.fillStyle = '#efe2c8';
  ctx.strokeStyle = 'rgba(20,33,41,0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx - 12 * s, cy - 8 * s);
  ctx.lineTo(cx - 62 * s, cy + 2 * s);
  ctx.lineTo(cx - 62 * s, cy + 11 * s);
  ctx.lineTo(cx - 12 * s, cy + 10 * s);
  ctx.lineTo(cx + 12 * s, cy + 10 * s);
  ctx.lineTo(cx + 62 * s, cy + 11 * s);
  ctx.lineTo(cx + 62 * s, cy + 2 * s);
  ctx.lineTo(cx + 12 * s, cy - 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // wing red tips
  ctx.fillStyle = '#c94736';
  ctx.fillRect(cx - 62 * s, cy + 2 * s, 9 * s, 9 * s);
  ctx.fillRect(cx + 53 * s, cy + 2 * s, 9 * s, 9 * s);

  // tailplane
  ctx.fillStyle = '#e9dcc0';
  ctx.beginPath();
  ctx.moveTo(cx - 8 * s, cy + 31 * s);
  ctx.lineTo(cx - 28 * s, cy + 37 * s);
  ctx.lineTo(cx - 28 * s, cy + 42 * s);
  ctx.lineTo(cx - 8 * s, cy + 38 * s);
  ctx.lineTo(cx + 8 * s, cy + 38 * s);
  ctx.lineTo(cx + 28 * s, cy + 42 * s);
  ctx.lineTo(cx + 28 * s, cy + 37 * s);
  ctx.lineTo(cx + 8 * s, cy + 31 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // floats
  const floatColorL = healthColor(leftFloat, '#d8c8a6');
  const floatColorR = healthColor(rightFloat, '#d8c8a6');
  for (const [side, color] of [[-1, floatColorL], [1, floatColorR]]) {
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(20,33,41,0.6)';
    ctx.beginPath();
    ctx.ellipse(cx + side * 25 * s, cy + 18 * s, 5.2 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // fuselage / flying-boat hull
  ctx.fillStyle = healthColor(hull, '#f4e8cf');
  ctx.strokeStyle = 'rgba(20,33,41,0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 45 * s);
  ctx.quadraticCurveTo(cx + 10 * s, cy - 30 * s, cx + 11 * s, cy - 4 * s);
  ctx.lineTo(cx + 9 * s, cy + 34 * s);
  ctx.quadraticCurveTo(cx, cy + 44 * s, cx - 9 * s, cy + 34 * s);
  ctx.lineTo(cx - 11 * s, cy - 4 * s);
  ctx.quadraticCurveTo(cx - 10 * s, cy - 30 * s, cx, cy - 45 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // red fuselage stripe and cockpit
  ctx.fillStyle = '#c94736';
  ctx.fillRect(cx - 2.2 * s, cy - 20 * s, 4.4 * s, 44 * s);
  ctx.fillStyle = '#173746';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 22 * s, 4.2 * s, 6.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fd1d2';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 23 * s, 2.8 * s, 4.1 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // engines / nacelles
  for (const [side, health] of [[-1, leftEngine], [1, rightEngine]]) {
    const ex = cx + side * 25 * s;
    const ey = cy - 1 * s;
    ctx.fillStyle = healthColor(health, '#d9c7a4');
    ctx.strokeStyle = 'rgba(20,33,41,0.65)';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 4.4 * s, 8.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // prop disc
    ctx.strokeStyle = 'rgba(20,33,41,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 8 * s, 10 * s, 2.6 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex, ey - 8 * s);
    ctx.lineTo(ex, ey - 4 * s);
    ctx.stroke();
  }

  // gear indicator dots
  ctx.fillStyle = gear < 60 ? '#c94736' : gear < 85 ? '#d98a3a' : '#3fae6a';
  ctx.beginPath();
  ctx.arc(cx, cy + 28 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();

  // tiny labels
  if (opts.labels !== false) {
    txt(ctx, 'L FLOAT', cx - 25 * s, cy + 39 * s, { size: 6.5, weight: 800, color: leftFloat < 65 ? '#a52f24' : PALETTE.inkSoft, align: 'center', family: '"Bahnschrift", sans-serif' });
    txt(ctx, 'R ENG', cx + 25 * s, cy + 39 * s, { size: 6.5, weight: 800, color: rightEngine < 80 ? '#a52f24' : PALETTE.inkSoft, align: 'center', family: '"Bahnschrift", sans-serif' });
  }
  ctx.restore();
}

export function airframeDiagramSummary(state) {
  return {
    hull: state.hull ?? 100,
    leftFloat: state.leftFloat ?? 100,
    rightFloat: state.rightFloat ?? 100,
    leftEngine: state.leftEngine ?? 100,
    rightEngine: state.rightEngine ?? 100,
    gear: state.gearPct ?? 100,
  };
}
