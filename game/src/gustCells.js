// Gust cells along the route. Each cell is called before it arrives (earlier with
// STORM EYES), then pushes the boat down and off bank while it is inside.

import { createRandom, range } from './seededRandom.js';
import { effectiveGustKt } from './stormFronts.js';
import { effectsFor } from './fuelPlanner.js';

export function createGustCells(seed, sortie) {
  const random = createRandom(`gust-${seed}-${sortie.id}`);
  const count = sortie.frontId === 2 ? 6 : sortie.frontId === 1 ? 5 : 4;
  const cells = [];
  for (let i = 0; i < count; i += 1) {
    const fraction = 0.16 + (i / count) * 0.68 + range(random, -0.025, 0.025);
    cells.push({
      id: `gust-${i}`,
      distNm: sortie.routeLengthNm * fraction,
      strength: range(random, 0.55, 1.0),
      radiusNm: range(random, 0.16, 0.28),
      called: false,
      hit: false,
      side: random() > 0.5 ? 1 : -1,
    });
  }
  return cells;
}

export function ensureGustCells(state, sortie) {
  if (!Array.isArray(state.gustCells) || state.gustCells.length === 0) {
    state.gustCells = createGustCells(state.seed ?? 9, sortie);
  }
  return state.gustCells;
}

export function updateGustCells(state, dt, sortie) {
  const cells = ensureGustCells(state, sortie);
  const effects = effectsFor(state);
  const callEarly = effects.callEarly ?? 0;
  const routeDist = state.routeDistNm ?? 0;
  const gust = effectiveGustKt(state);
  let vsPush = 0;
  let bankPush = 0;
  let callout = null;
  for (const cell of cells) {
    const callDist = cell.distNm - 0.24 - callEarly * 0.035;
    if (!cell.called && routeDist >= callDist) {
      cell.called = true;
      callout = {
        text: 'GUST CELL',
        sub: `+${Math.round(gust * cell.strength)} KT - ${cell.side > 0 ? 'FROM STARBOARD' : 'FROM PORT'}`,
        tone: 'amber',
        ttl: 3.2,
      };
      state.gustCallout = callout;
    }
    const inside = Math.abs(routeDist - cell.distNm) < cell.radiusNm;
    if (inside) {
      const factor = 1 - Math.abs(routeDist - cell.distNm) / cell.radiusNm;
      vsPush -= gust * 9.5 * cell.strength * factor;
      bankPush += cell.side * gust * 0.22 * cell.strength * factor;
      cell.hit = true;
    }
  }
  state.gustPush = { vsPush, bankPush };
  return { vsPush, bankPush, callout };
}

export function gustCellsSummary(state) {
  const cells = state.gustCells ?? [];
  return {
    total: cells.length,
    called: cells.filter((cell) => cell.called).length,
    hit: cells.filter((cell) => cell.hit).length,
  };
}
