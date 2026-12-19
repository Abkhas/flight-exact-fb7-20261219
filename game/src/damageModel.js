// Airframe damage: component state, overall integrity, warnings and incident log.
// Damage is never cosmetic: it changes drag, thrust, float pull and landing safety.

import { clamp, round } from './config.js';
import { effectsFor } from './fuelPlanner.js';
import { engineHealthState } from './engineHealth.js';
import { floatStatus } from './floatAndHull.js';

export function ensureDamageState(state) {
  state.airframe ??= 100;
  state.hull ??= 100;
  state.leftFloat ??= 100;
  state.rightFloat ??= 100;
  state.gearPct ??= 100;
  state.leftEngine ??= 100;
  state.rightEngine ??= 100;
  state.incidents ??= [];
  return state;
}

export function applyDamage(state, { amount = 0, component = 'airframe', reason = 'storm', silent = false } = {}) {
  ensureDamageState(state);
  if (amount <= 0) return state;
  const effects = effectsFor(state);
  const scaled = amount * (effects.damageMult ?? 1);
  if (component === 'hull') state.hull = clamp(state.hull - scaled, 0, 100);
  else if (component === 'leftFloat') state.leftFloat = clamp(state.leftFloat - scaled, 0, 100);
  else if (component === 'rightFloat') state.rightFloat = clamp(state.rightFloat - scaled, 0, 100);
  else if (component === 'gear') state.gearPct = clamp(state.gearPct - scaled, 0, 100);
  else if (component === 'leftEngine') state.leftEngine = clamp(state.leftEngine - scaled, 0, 100);
  else if (component === 'rightEngine') state.rightEngine = clamp(state.rightEngine - scaled, 0, 100);
  state.airframe = clamp(state.airframe - scaled * 0.55, 0, 100);
  state.damageTakenPct = clamp((state.damageTakenPct ?? 0) + scaled * 0.55, 0, 100);
  if (!silent) {
    state.incidents.unshift(`${reason}: ${component} ${Math.round(scaled)}% damage`);
    state.incidents = state.incidents.slice(0, 8);
  }
  return state;
}

export function setDamageState(state, values = {}) {
  ensureDamageState(state);
  for (const key of ['airframe', 'hull', 'leftFloat', 'rightFloat', 'gearPct', 'leftEngine', 'rightEngine']) {
    if (typeof values[key] === 'number') state[key] = clamp(values[key], 0, 100);
  }
  if (typeof values.damageTakenPct === 'number') state.damageTakenPct = values.damageTakenPct;
  return state;
}

export function repairAirframe(state, amount = 22) {
  ensureDamageState(state);
  state.airframe = clamp(state.airframe + amount, 0, 100);
  state.leftFloat = clamp(state.leftFloat + amount * 1.1, 0, 100);
  state.hull = clamp(state.hull + amount * 0.55, 0, 100);
  state.gearPct = clamp(state.gearPct + amount * 0.45, 0, 100);
  return state;
}

export function airframeWarnings(state) {
  ensureDamageState(state);
  const engine = engineHealthState(state);
  const floats = floatStatus(state);
  const warnings = [];
  if (floats.bentLeft) warnings.push({ text: `LEFT FLOAT ${floats.left}%`, detail: floats.note, tone: 'red' });
  if (floats.bentRight) warnings.push({ text: `RIGHT FLOAT ${floats.right}%`, detail: 'right float bent: pulls right', tone: 'red' });
  if (floats.hull < 60) warnings.push({ text: `HULL ${floats.hull}%`, detail: floats.hull < 30 ? 'hull holed' : 'hull patched, watch the swell', tone: floats.hull < 30 ? 'red' : 'amber' });
  if (floats.gear < 90) warnings.push({ text: `GEAR ${floats.gear}%`, detail: 'hard landing damage', tone: floats.gear < 60 ? 'red' : 'amber' });
  if (engine.rightLossPct > 0) warnings.push({ text: `RIGHT ENGINE ${engine.right}%`, detail: `thrust down ${engine.rightLossPct}%`, tone: engine.right < 60 ? 'red' : 'amber' });
  if (engine.leftLossPct > 0) warnings.push({ text: `LEFT ENGINE ${engine.left}%`, detail: `thrust down ${engine.leftLossPct}%`, tone: engine.left < 60 ? 'red' : 'amber' });
  return warnings;
}

export function damageSummary(state) {
  ensureDamageState(state);
  return {
    airframe: Math.round(state.airframe),
    hull: Math.round(state.hull),
    leftFloat: Math.round(state.leftFloat),
    rightFloat: Math.round(state.rightFloat),
    gear: Math.round(state.gearPct),
    leftEngine: Math.round(state.leftEngine),
    rightEngine: Math.round(state.rightEngine),
    damageTaken: Math.round(state.damageTakenPct ?? 0),
    warnings: airframeWarnings(state),
  };
}

export function damageTint(state, component) {
  ensureDamageState(state);
  const map = {
    hull: state.hull,
    leftFloat: state.leftFloat,
    rightFloat: state.rightFloat,
    gear: state.gearPct,
    leftEngine: state.leftEngine,
    rightEngine: state.rightEngine,
  };
  return clamp(1 - (map[component] ?? 100) / 100, 0, 1);
}
