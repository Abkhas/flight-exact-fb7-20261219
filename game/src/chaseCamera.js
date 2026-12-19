// Chase camera: the cream/red twin-engine flying boat, banked with visible control
// surfaces, blurred props, spray, damage smoke and the target ring ahead.

import { PALETTE, clamp } from './config.js';
import { drawPropBlur, drawSpray } from './rainAndSpray.js';
import { txt } from './drawKit.js';

function drawEngine(ctx, x, y, state, side, t) {
  const health = side === 'left' ? (state.leftEngine ?? 100) : (state.rightEngine ?? 100);
  const damaged = health < 80;
  // nacelle
  const grad = ctx.createLinearGradient(x - 13, y - 8, x + 13, y + 24);
  grad.addColorStop(0, '#fff3d9');
  grad.addColorStop(0.55, '#e7d5b2');
  grad.addColorStop(1, '#b99f77');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(20,33,41,0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 6);
  ctx.quadraticCurveTo(x - 14, y + 12, x - 10, y + 27);
  ctx.lineTo(x + 10, y + 27);
  ctx.quadraticCurveTo(x + 14, y + 12, x + 12, y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // red cowl ring
  ctx.fillStyle = damaged ? '#a84a32' : '#c94736';
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,33,41,0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // exhaust
  ctx.fillStyle = '#3a3f40';
  ctx.fillRect(x + (side === 'left' ? -16 : 9), y + 12, 7, 4);
  // prop blur
  drawPropBlur(ctx, x, y - 10, 27, t * 38 + (side === 'left' ? 0 : 1.1), damaged ? 'rgba(210,190,170,0.16)' : 'rgba(235,245,240,0.24)');
  // smoke from a sick engine
  if (damaged) {
    for (let i = 0; i < 5; i += 1) {
      const ph = ((t * 0.9 + i * 0.21) % 1);
      ctx.fillStyle = `rgba(35,40,42,${0.34 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(x + (side === 'left' ? -4 : 4) + Math.sin(ph * 5 + i) * 6, y + 20 - ph * 48, 4 + ph * 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFloat(ctx, x, y, state, side) {
  const health = side === 'left' ? (state.leftFloat ?? 100) : (state.rightFloat ?? 100);
  const color = health < 50 ? '#b85a3f' : '#e7d5b2';
  // struts
  ctx.strokeStyle = '#2c3b40';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x - 10, y - 22);
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + 10, y - 22);
  ctx.stroke();
  // float body
  const grad = ctx.createLinearGradient(x - 12, y, x + 12, y + 38);
  grad.addColorStop(0, '#f7ecd4');
  grad.addColorStop(0.6, color);
  grad.addColorStop(1, '#9c825c');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(20,33,41,0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - 10, y);
  ctx.quadraticCurveTo(x - 14, y + 18, x - 7, y + 38);
  ctx.quadraticCurveTo(x, y + 44, x + 7, y + 38);
  ctx.quadraticCurveTo(x + 14, y + 18, x + 10, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c94736';
  ctx.fillRect(x - 8, y + 6, 16, 4);
  if (health < 50) {
    ctx.strokeStyle = 'rgba(80,25,18,0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 16);
    ctx.lineTo(x + 3, y + 24);
    ctx.lineTo(x - 2, y + 31);
    ctx.stroke();
  }
}

export function drawChasePlane(ctx, state, cx, cy, scale = 1, opts = {}) {
  const t = state.animTime ?? 0;
  const bank = (state.bankDeg ?? 0) * 0.82;
  const pitch = (state.pitchDeg ?? 0) * 0.35;
  const alt = state.altFt ?? 300;
  const low = alt < 90 || Boolean(state.sprayOverride);
  ctx.save();
  ctx.translate(cx, cy - pitch * 0.8);
  ctx.rotate((bank * Math.PI) / 180);
  ctx.scale(scale, scale);

  // soft shadow / glow under the boat
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 62, 142, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 20, 155, 88, 0, 0, Math.PI * 2);
  ctx.stroke();

  // floats
  drawFloat(ctx, -96, 22, state, 'left');
  drawFloat(ctx, 96, 22, state, 'right');

  // wings
  const wingGrad = ctx.createLinearGradient(0, -18, 0, 30);
  wingGrad.addColorStop(0, '#fff6e1');
  wingGrad.addColorStop(0.55, '#f0e1c2');
  wingGrad.addColorStop(1, '#c9b38c');
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = 'rgba(20,33,41,0.82)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-18, -18);
  ctx.lineTo(-136, -4);
  ctx.quadraticCurveTo(-144, -2, -142, 8);
  ctx.lineTo(-132, 27);
  ctx.lineTo(-26, 20);
  ctx.lineTo(26, 20);
  ctx.lineTo(132, 27);
  ctx.lineTo(142, 8);
  ctx.quadraticCurveTo(144, -2, 136, -4);
  ctx.lineTo(18, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // red wing tips
  ctx.fillStyle = '#c94736';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 122, -4);
    ctx.lineTo(side * 140, 2);
    ctx.lineTo(side * 132, 27);
    ctx.lineTo(side * 114, 25);
    ctx.closePath();
    ctx.fill();
  }
  // panel lines
  ctx.strokeStyle = 'rgba(20,33,41,0.22)';
  ctx.lineWidth = 1;
  for (const x of [-92, -44, 44, 92]) {
    ctx.beginPath();
    ctx.moveTo(x, -7);
    ctx.lineTo(x * 0.98, 22);
    ctx.stroke();
  }
  // ailerons (deflect opposite bank)
  const aileron = clamp((state.bankDeg ?? 0) / 34, -1, 1) * 7;
  for (const side of [-1, 1]) {
    const x0 = side * 44;
    const x1 = side * 112;
    const defl = side * aileron;
    ctx.fillStyle = '#d9c7a4';
    ctx.strokeStyle = 'rgba(20,33,41,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, 19);
    ctx.lineTo(x1, 24);
    ctx.lineTo(x1 - side * 4, 30 + defl);
    ctx.lineTo(x0 + side * 4, 24 + defl);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // engines
  drawEngine(ctx, -64, -8, state, 'left', t);
  drawEngine(ctx, 64, -8, state, 'right', t);

  // fuselage / flying-boat hull
  const hullGrad = ctx.createLinearGradient(-20, -74, 24, 78);
  hullGrad.addColorStop(0, '#fff7e6');
  hullGrad.addColorStop(0.45, '#f1e2c4');
  hullGrad.addColorStop(0.8, '#d4bd94');
  hullGrad.addColorStop(1, '#a88d64');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = 'rgba(20,33,41,0.86)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.quadraticCurveTo(16, -72, 18, -44);
  ctx.lineTo(22, 8);
  ctx.quadraticCurveTo(22, 48, 12, 76);
  ctx.quadraticCurveTo(0, 86, -12, 76);
  ctx.quadraticCurveTo(-22, 48, -22, 8);
  ctx.lineTo(-18, -44);
  ctx.quadraticCurveTo(-16, -72, 0, -78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // boat-hull chine and red stripe
  ctx.fillStyle = '#c94736';
  ctx.beginPath();
  ctx.moveTo(-20, 14);
  ctx.quadraticCurveTo(0, 22, 20, 14);
  ctx.lineTo(20, 25);
  ctx.quadraticCurveTo(0, 33, -20, 25);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,33,41,0.18)';
  ctx.beginPath();
  ctx.moveTo(-18, 52);
  ctx.quadraticCurveTo(0, 64, 18, 52);
  ctx.lineTo(12, 74);
  ctx.quadraticCurveTo(0, 82, -12, 74);
  ctx.closePath();
  ctx.fill();

  // cockpit glass
  ctx.fillStyle = '#12303d';
  ctx.strokeStyle = 'rgba(20,33,41,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-12, -58);
  ctx.quadraticCurveTo(0, -68, 12, -58);
  ctx.lineTo(13, -38);
  ctx.quadraticCurveTo(0, -32, -13, -38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(143,208,210,0.75)';
  ctx.beginPath();
  ctx.moveTo(-9, -56);
  ctx.quadraticCurveTo(-2, -63, 5, -57);
  ctx.lineTo(4, -48);
  ctx.lineTo(-9, -48);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,33,41,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.lineTo(0, -34);
  ctx.stroke();

  // nose red tip
  ctx.fillStyle = '#c94736';
  ctx.beginPath();
  ctx.moveTo(-7, -74);
  ctx.quadraticCurveTo(0, -82, 7, -74);
  ctx.lineTo(5, -66);
  ctx.lineTo(-5, -66);
  ctx.closePath();
  ctx.fill();

  // panel lines and rivets
  ctx.strokeStyle = 'rgba(20,33,41,0.25)';
  ctx.lineWidth = 1;
  for (const y of [-28, 2, 34, 52]) {
    ctx.beginPath();
    ctx.moveTo(-16, y);
    ctx.quadraticCurveTo(0, y + 4, 16, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20,33,41,0.35)';
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.arc(-13 + (i % 2) * 26, -20 + i * 10, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // tailplane
  ctx.fillStyle = '#ead9b8';
  ctx.strokeStyle = 'rgba(20,33,41,0.82)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8, 54);
  ctx.lineTo(-52, 62);
  ctx.lineTo(-52, 70);
  ctx.lineTo(-10, 68);
  ctx.lineTo(10, 68);
  ctx.lineTo(52, 70);
  ctx.lineTo(52, 62);
  ctx.lineTo(8, 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c94736';
  ctx.fillRect(-52, 62, 12, 8);
  ctx.fillRect(40, 62, 12, 8);
  // elevators
  const elevator = clamp((state.pitchDeg ?? 0) / 16, -1, 1) * 5;
  ctx.fillStyle = '#d4bd94';
  ctx.beginPath();
  ctx.moveTo(-50, 70);
  ctx.lineTo(-10, 68);
  ctx.lineTo(-10, 73 + elevator);
  ctx.lineTo(-46, 75 + elevator);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(50, 70);
  ctx.lineTo(10, 68);
  ctx.lineTo(10, 73 + elevator);
  ctx.lineTo(46, 75 + elevator);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // vertical fin
  const finGrad = ctx.createLinearGradient(-12, 50, 12, 104);
  finGrad.addColorStop(0, '#e55a44');
  finGrad.addColorStop(0.6, '#c94736');
  finGrad.addColorStop(1, '#8f241d');
  ctx.fillStyle = finGrad;
  ctx.strokeStyle = 'rgba(20,33,41,0.86)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-12, 54);
  ctx.lineTo(-8, 94);
  ctx.quadraticCurveTo(0, 106, 8, 94);
  ctx.lineTo(12, 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f4e8cf';
  ctx.fillRect(-8, 84, 16, 5);
  txt(ctx, '07', 0, 78, { size: 16, weight: 900, color: '#fff3d9', align: 'center', baseline: 'middle', family: '"Bahnschrift", "Arial Narrow", sans-serif' });

  // fluttering antenna ribbon from the fin
  ctx.strokeStyle = '#f4e8cf';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 102);
  for (let i = 1; i <= 8; i += 1) {
    const px = Math.sin(t * 6 + i * 1.1) * (3 + i * 0.9);
    const py = 102 + i * 5.2;
    ctx.lineTo(px, py);
  }
  ctx.stroke();

  // low-altitude spray off the floats
  if (low) {
    ctx.save();
    ctx.translate(0, 72);
    drawSpray(ctx, state, 0, 0, 0.72, {});
    ctx.restore();
  }

  ctx.restore();
}

export function drawChaseTarget(ctx, state, rect, opts = {}) {
  const { horizonY = rect.y + rect.h * 0.48, nearest = null } = opts;
  const target = nearest?.target;
  if (!target) return;
  const routeDist = state.routeDistNm ?? 0;
  const ahead = target.distNm - routeDist;
  if (ahead < -0.05 || ahead > 1.4) return;
  const f = clamp(ahead / 1.2, 0, 1);
  const x = rect.x + rect.w * 0.66 + target.latNm * 420 + Math.sin(target.index * 1.3) * 12;
  const y = horizonY - 8 + f * 64;
  const rx = 26 + f * 34;
  const ry = 18 + f * 26;
  const onSpeed = state.onSpeedOverride ?? ((state.speedKt ?? 0) >= (state.gateMin ?? 72) && (state.speedKt ?? 0) <= (state.gateMax ?? 88));
  const color = onSpeed ? '#f6a623' : '#e87862';
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(244,232,207,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  // gate bars
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * rx * 0.45, y + ry * 0.72);
    ctx.lineTo(x + i * rx * 0.45, y + ry * 1.18);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRampPlane(ctx, x, y, scale = 1, state = {}, opts = {}) {
  const t = state.animTime ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // shadow on the ramp
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 24, 150, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // floats
  for (const side of [-1, 1]) {
    ctx.fillStyle = side === -1 && (state.leftFloat ?? 100) < 50 ? '#b85a3f' : '#e7d5b2';
    ctx.strokeStyle = 'rgba(20,33,41,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 54 - 12, 6);
    ctx.quadraticCurveTo(side * 54 - 16, 18, side * 54 - 8, 28);
    ctx.quadraticCurveTo(side * 54, 34, side * 54 + 8, 28);
    ctx.quadraticCurveTo(side * 54 + 16, 18, side * 54 + 12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#2c3b40';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(side * 54, 8);
    ctx.lineTo(side * 46, -16);
    ctx.stroke();
  }
  // hull
  const hullGrad = ctx.createLinearGradient(0, -42, 0, 26);
  hullGrad.addColorStop(0, '#fff7e6');
  hullGrad.addColorStop(0.55, '#f1e2c4');
  hullGrad.addColorStop(1, '#b99f77');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = 'rgba(20,33,41,0.88)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-122, -2);
  ctx.quadraticCurveTo(-112, -24, -84, -26);
  ctx.lineTo(68, -26);
  ctx.quadraticCurveTo(108, -24, 128, -4);
  ctx.quadraticCurveTo(142, 8, 126, 14);
  ctx.lineTo(-106, 14);
  ctx.quadraticCurveTo(-132, 10, -122, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // red waterline
  ctx.fillStyle = '#c94736';
  ctx.beginPath();
  ctx.moveTo(-116, 4);
  ctx.lineTo(132, 4);
  ctx.lineTo(126, 14);
  ctx.lineTo(-106, 14);
  ctx.closePath();
  ctx.fill();
  // cockpit windows
  ctx.fillStyle = '#12303d';
  ctx.beginPath();
  ctx.moveTo(-100, -22);
  ctx.lineTo(-72, -30);
  ctx.lineTo(-62, -14);
  ctx.lineTo(-98, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(143,208,210,0.7)';
  ctx.beginPath();
  ctx.moveTo(-94, -21);
  ctx.lineTo(-78, -26);
  ctx.lineTo(-74, -16);
  ctx.lineTo(-92, -13);
  ctx.closePath();
  ctx.fill();
  // cabin windows
  ctx.fillStyle = '#173746';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-40 + i * 22, -12, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // wing (side view, high wing)
  ctx.fillStyle = '#efe0c2';
  ctx.strokeStyle = 'rgba(20,33,41,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-62, -34);
  ctx.lineTo(48, -44);
  ctx.lineTo(92, -40);
  ctx.lineTo(70, -28);
  ctx.lineTo(-48, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // engines on wing
  for (const ex of [-34, 32]) {
    ctx.fillStyle = '#e7d5b2';
    ctx.strokeStyle = 'rgba(20,33,41,0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(ex, -34, 18, 8, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c94736';
    ctx.beginPath();
    ctx.ellipse(ex - 15, -34, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPropBlur(ctx, ex - 18, -34, 22, t * 0.6 + ex, 'rgba(235,245,240,0.18)');
  }
  // tail fin
  ctx.fillStyle = '#c94736';
  ctx.strokeStyle = 'rgba(20,33,41,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(88, -24);
  ctx.lineTo(114, -76);
  ctx.quadraticCurveTo(124, -82, 132, -72);
  ctx.lineTo(136, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f4e8cf';
  ctx.fillRect(112, -58, 16, 5);
  txt(ctx, '07', 119, -42, { size: 17, weight: 900, color: '#fff3d9', align: 'center', baseline: 'middle' });
  // tailplane
  ctx.fillStyle = '#ead9b8';
  ctx.strokeStyle = 'rgba(20,33,41,0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(96, -24);
  ctx.lineTo(142, -28);
  ctx.lineTo(150, -20);
  ctx.lineTo(104, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // registration
  txt(ctx, 'HAI AU 07', -56, 2, { size: 9, weight: 900, color: '#142129', align: 'left', baseline: 'middle' });
  ctx.restore();
}

export function chaseCameraState(state) {
  return {
    bankDeg: Math.round((state.bankDeg ?? 0) * 0.82),
    visualBank: Math.round((state.bankDeg ?? 0) * 0.82),
    low: (state.altFt ?? 0) < 90,
  };
}
