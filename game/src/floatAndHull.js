// Float and hull condition. A bent left float pulls the boat left and makes water
// landings unsafe; repairing it restores both handling and the water-landing gate.

import { clamp, round } from './config.js';
import { effectsFor } from './fuelPlanner.js';

export function floatStatus(state) {
  const effects = effectsFor(state);
  const left = clamp(state.leftFloat ?? 100, 0, 100);
  const right = clamp(state.rightFloat ?? 100, 0, 100);
  const hull = clamp(state.hull ?? 100, 0, 100);
  const gear = clamp(state.gearPct ?? 100, 0, 100);
  const threshold = Math.min(75, (effects.waterSafeThreshold ?? 0.5) * 100 + (effects.waterTolerance ?? 0) * 100);
  const bentLeft = left < threshold;
  const bentRight = right < threshold;
  const hullOk = hull >= 30;
  const waterLandingSafe = hullOk && !bentLeft && !bentRight;
  const pull = (bentLeft ? -1 : 0) + (bentRight ? 1 : 0);
  const drag = (bentLeft ? 0.08 : 0) + (bentRight ? 0.06 : 0) + (hull < 50 ? 0.05 : 0);
  return {
    left: Math.round(left),
    right: Math.round(right),
    hull: Math.round(hull),
    gear: Math.round(gear),
    threshold: Math.round(threshold),
    bentLeft,
    bentRight,
    hullOk,
    waterLandingSafe,
    pull,
    drag,
    note: bentLeft
      ? 'floats bent: pulls left, no water landing'
      : bentRight
        ? 'right float bent: pulls right, no water landing'
        : hull < 30
          ? 'hull holed: no water landing'
          : 'floats and hull sound',
  };
}

export function damageFloat(state, side, amount) {
  const effects = effectsFor(state);
  const scaled = amount * (effects.floatDamageMult ?? 1);
  if (side === 'left') state.leftFloat = clamp((state.leftFloat ?? 100) - scaled, 0, 100);
  if (side === 'right') state.rightFloat = clamp((state.rightFloat ?? 100) - scaled, 0, 100);
  if (side === 'hull') state.hull = clamp((state.hull ?? 100) - scaled, 0, 100);
  if (side === 'gear') state.gearPct = clamp((state.gearPct ?? 100) - scaled, 0, 100);
  return floatStatus(state);
}

export function repairFloat(state, amount = 45) {
  state.leftFloat = clamp((state.leftFloat ?? 100) + amount, 0, 100);
  state.rightFloat = clamp((state.rightFloat ?? 100) + amount * 0.35, 0, 100);
  state.hull = clamp((state.hull ?? 100) + amount * 0.25, 0, 100);
  state.gearPct = clamp((state.gearPct ?? 100) + amount * 0.2, 0, 100);
  return floatStatus(state);
}

export function floatBarLabel(state) {
  const status = floatStatus(state);
  return `LEFT FLOAT ${status.left}% / ${status.note}`;
}

export function waterLandingChecklist(state, sortie = null) {
  const cliff = Boolean(sortie?.special?.cliff);
  return [
    { label: cliff ? 'GEAR DOWN (STRIP)' : 'GEAR UP (HULL)', ok: cliff ? Boolean(state.gearDown) : !(state.gearDown ?? false) },
    { label: 'FLAPS 2', ok: (state.flaps ?? 0) >= 2 },
    { label: 'SPEED UNDER 80 KT', ok: (state.speedKt ?? 0) < 80 },
    { label: 'WINGS LEVEL', ok: Math.abs(state.bankDeg ?? 0) < 8 },
  ];
}

export function waterLandingReady(state, sortie = null) {
  const status = floatStatus(state);
  const checklist = waterLandingChecklist(state, sortie);
  const surfaceOk = sortie?.special?.cliff ? true : status.waterLandingSafe;
  return surfaceOk && checklist.every((item) => item.ok);
}

export function floatSummary(state) {
  const status = floatStatus(state);
  return {
    ...status,
    leftDeltaToSafe: Math.max(0, status.threshold - status.left),
    repairGain: 45,
  };
}
