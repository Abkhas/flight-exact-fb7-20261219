// Speed-gate evaluation: a gate only counts when the boat crosses it inside the sortie's
// on-speed window. Off-speed crossings are negative-EV and break the discipline streak.

import { onSpeedWindow } from './throttleDiscipline.js';

export function gateWindow(sortie) {
  return onSpeedWindow(sortie);
}

export function evaluateGate(state, sortie) {
  const win = gateWindow(sortie);
  const speed = Math.round(state.speedKt ?? 0);
  const onSpeed = speed >= win.min && speed <= win.max;
  return {
    onSpeed,
    speed,
    min: win.min,
    max: win.max,
    delta: speed < win.min ? win.min - speed : speed > win.max ? speed - win.max : 0,
    label: onSpeed ? 'ON SPEED' : speed < win.min ? 'TOO SLOW' : 'TOO FAST',
  };
}

export function gateCallout(result) {
  if (result.onSpeed) return { text: '+6000', sub: 'ON SPEED', tone: 'amber' };
  return { text: 'OFF SPEED', sub: `${result.speed} KT - GATE MISSED`, tone: 'red' };
}

export function gateBand(sortie) {
  const win = gateWindow(sortie);
  return { min: win.min, max: win.max, mid: win.mid };
}

export function gateScore(state, result) {
  if (!result.onSpeed) return 0;
  return 2500 + ((state.ladderTier ?? 0) >= 3 ? 1000 : 0);
}
