// Throttle lever, target speed, drag and on-speed discipline.
// The throttle answers immediately; speed lags with mass, flaps and gear.

import { FLIGHT, clamp } from './config.js';
import { floatStatus } from './floatAndHull.js';

export function updateThrottle(state, dt, input = {}) {
  if (typeof input.throttleAbs === 'number') {
    state.throttle = clamp(input.throttleAbs, 0, 100);
  } else {
    const up = input.throttleUp ? 1 : 0;
    const down = input.throttleDown ? 1 : 0;
    state.throttle = clamp((state.throttle ?? 50) + (up - down) * 58 * dt, 0, 100);
  }
  return state.throttle;
}

export function targetSpeed(state) {
  const flaps = state.flaps ?? 0;
  const gear = state.gearDown ? 1 : 0;
  const floats = floatStatus(state);
  const damageDrag = (100 - (state.airframe ?? 100)) * 0.08 + floats.drag * 18;
  const base = 74 + (state.throttle ?? 50) * 0.55 - flaps * 5 - gear * 3 - damageDrag;
  const sickPull = Math.abs(state.asymmetricPull ?? 0) * 2;
  return clamp(base - sickPull, 38, 132);
}

export function updateSpeed(state, dt, input = {}) {
  updateThrottle(state, dt, input);
  const target = targetSpeed(state);
  const speed = state.speedKt ?? 80;
  const response = target > speed ? 13 : 17;
  const delta = clamp(target - speed, -response * dt, response * dt);
  state.speedKt = clamp(speed + delta + (state.speedPush ?? 0) * dt, FLIGHT.minSpeedKt, FLIGHT.maxSpeedKt);
  state.speedTarget = target;
  return { speed: state.speedKt, target };
}

export function onSpeedWindow(sortie) {
  const min = sortie?.gateMin ?? 72;
  const max = sortie?.gateMax ?? 88;
  return { min, max, mid: Math.round((min + max) / 2) };
}

export function isOnSpeed(state, sortie) {
  const win = onSpeedWindow(sortie);
  return (state.speedKt ?? 0) >= win.min && (state.speedKt ?? 0) <= win.max;
}

export function throttleAdvice(state, sortie) {
  const win = onSpeedWindow(sortie);
  const speed = state.speedKt ?? 0;
  if (speed < win.min) return { text: 'ADD POWER', tone: 'amber', delta: Math.round(win.min - speed) };
  if (speed > win.max) return { text: 'EASE BACK', tone: 'red', delta: Math.round(speed - win.max) };
  return { text: 'ON SPEED', tone: 'green', delta: 0 };
}

export function throttleLabel(state) {
  const t = state.throttle ?? 0;
  if (t < 22) return 'IDLE';
  if (t < 42) return 'LOW';
  if (t < 68) return 'BEST RANGE';
  if (t < 88) return 'CRUISE';
  return 'FULL POWER';
}
