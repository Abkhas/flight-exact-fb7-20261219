// Engine health, thrust loss, heat and asymmetric pull. A damaged engine smokes,
// loses thrust and drags the boat toward the sick side.

import { clamp, round } from './config.js';
import { effectsFor } from './fuelPlanner.js';

export function thrustLossPct(health) {
  return Math.round(clamp((100 - health) * 0.54, 0, 60));
}

export function engineHealthState(state) {
  const effects = effectsFor(state);
  const left = clamp(state.leftEngine ?? 100, 0, 100);
  const right = clamp(state.rightEngine ?? 100, 0, 100);
  const leftLoss = round(thrustLossPct(left) * (effects.thrustLossMult ?? 1), 0);
  const rightLoss = round(thrustLossPct(right) * (effects.thrustLossMult ?? 1), 0);
  const asymBase = (left - right) / 100;
  const asym = asymBase * (effects.asymMult ?? 1);
  const heatBase = (state.throttle ?? 0) / 100 * 0.6 + (100 - Math.min(left, right)) / 100 * 0.7;
  const heat = clamp(heatBase * (effects.heatMult ?? 1), 0, 1.4);
  return {
    left,
    right,
    leftLossPct: leftLoss,
    rightLossPct: rightLoss,
    leftThrust: clamp(1 - leftLoss / 100, 0.2, 1),
    rightThrust: clamp(1 - rightLoss / 100, 0.2, 1),
    totalThrust: clamp((2 - (leftLoss + rightLoss) / 100) / 2, 0.25, 1),
    asymmetricPull: asym,
    hotLeft: left < 55 || heat > 1.05,
    hotRight: right < 55 || heat > 1.05,
    hot: left < 55 || right < 55 || heat > 1.05,
    smokeLeft: left < 55,
    smokeRight: right < 55,
    heat,
  };
}

export function degradeEngine(state, side, amount) {
  if (side === 'left') state.leftEngine = clamp((state.leftEngine ?? 100) - amount, 0, 100);
  else state.rightEngine = clamp((state.rightEngine ?? 100) - amount, 0, 100);
  return engineHealthState(state);
}

export function repairEngines(state, amount = 8) {
  state.leftEngine = clamp((state.leftEngine ?? 100) + amount, 0, 100);
  state.rightEngine = clamp((state.rightEngine ?? 100) + amount, 0, 100);
  return engineHealthState(state);
}

export function applyEngineRefitBonus(state) {
  const effects = effectsFor(state);
  const bonus = effects.engineBonus ?? 0;
  if (bonus > 0) {
    state.leftEngine = clamp((state.leftEngine ?? 100) + bonus * 0.25, 0, 100);
    state.rightEngine = clamp((state.rightEngine ?? 100) + bonus * 0.25, 0, 100);
  }
  return engineHealthState(state);
}

export function engineNote(state) {
  const health = engineHealthState(state);
  if (health.hot) return 'HOT ENGINE - THROTTLE BACK';
  if (health.smokeLeft || health.smokeRight) return 'SMOKE - ASYMMETRIC THRUST';
  if ((state.fuelPct ?? 100) <= 12) return 'LOW FUEL - ENGINE NOTE FALLING';
  return 'TWIN ENGINES STEADY';
}
