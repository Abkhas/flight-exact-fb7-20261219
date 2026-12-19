// Downdraught columns under the storm wall. They push the boat toward the sea
// and are called early by STORM EYES.

import { createRandom, range } from './seededRandom.js';
import { effectiveGustKt } from './stormFronts.js';
import { effectsFor } from './fuelPlanner.js';

export function createDowndraughts(seed, sortie) {
  const random = createRandom(`down-${seed}-${sortie.id}`);
  const count = sortie.frontId === 2 ? 5 : sortie.frontId === 1 ? 4 : 3;
  const columns = [];
  for (let i = 0; i < count; i += 1) {
    columns.push({
      id: `down-${i}`,
      distNm: sortie.routeLengthNm * (0.18 + (i / count) * 0.64 + range(random, -0.02, 0.02)),
      strength: range(random, 0.6, 1.0),
      radiusNm: range(random, 0.12, 0.22),
      called: false,
    });
  }
  return columns;
}

export function ensureDowndraughts(state, sortie) {
  if (!Array.isArray(state.downdraughts) || state.downdraughts.length === 0) {
    state.downdraughts = createDowndraughts(state.seed ?? 9, sortie);
  }
  return state.downdraughts;
}

export function updateDowndraughts(state, dt, sortie) {
  const columns = ensureDowndraughts(state, sortie);
  const effects = effectsFor(state);
  const callEarly = effects.callEarly ?? 0;
  const routeDist = state.routeDistNm ?? 0;
  const gust = effectiveGustKt(state);
  let vsPush = 0;
  let callout = null;
  for (const column of columns) {
    const callDist = column.distNm - 0.28 - callEarly * 0.04;
    if (!column.called && routeDist >= callDist) {
      column.called = true;
      callout = {
        text: 'DOWNDRAUGHT',
        sub: `-${Math.round(160 + gust * 7 * column.strength)} FPM`,
        tone: 'red',
        ttl: 3.4,
      };
      state.downdraughtCallout = callout;
    }
    const inside = Math.abs(routeDist - column.distNm) < column.radiusNm;
    if (inside) {
      const factor = 1 - Math.abs(routeDist - column.distNm) / column.radiusNm;
      vsPush -= (160 + gust * 7 * column.strength) * factor;
    }
  }
  state.downdraughtPush = vsPush;
  return { vsPush, callout };
}

export function downdraughtSummary(state) {
  const columns = state.downdraughts ?? [];
  return {
    total: columns.length,
    called: columns.filter((column) => column.called).length,
    currentFpm: Math.round(state.downdraughtFpm ?? 0),
  };
}
