// BINGO FUEL: a live, priced decision. Straight in lands with reserve and drops two rings;
// pressing on finishes the run but arrives short at the strip.

import { bingoKgFor, burnKgPerNm, fuelPct } from './fuelPlanner.js';

export function buildBingoDecision(state) {
  const runway = state.runway ?? '27';
  const fuelKg = Math.round(state.fuelKg ?? 0);
  const bingoKg = bingoKgFor(state, runway);
  const shortfallKg = Math.max(0, bingoKg - fuelKg);
  const pressOnBurnKg = Math.round(2 * burnKgPerNm(state) + 9);
  const shortfallAtStrip = shortfallKg + pressOnBurnKg;
  const dropsRings = Math.min(2, state.ringGoalRemaining ?? 2);
  return {
    type: 'bingo',
    title: 'BINGO FUEL',
    lines: [`${fuelKg} kg aboard: bingo for RWY ${runway} at ${bingoKg} kg`],
    options: [
      { key: '1', label: 'STRAIGHT IN', text: `1 STRAIGHT IN - lands with reserve, drops ${dropsRings} rings`, tone: 'amber' },
      { key: '2', label: 'PRESS ON', text: `2 PRESS ON - about ${shortfallAtStrip} kg short at the strip`, tone: 'red' },
    ],
    meta: {
      fuelKg,
      bingoKg,
      shortfallKg,
      pressOnBurnKg,
      shortfallAtStrip,
      dropsRings,
      fuelPct: Math.round(fuelPct(state)),
    },
    ttl: 999,
  };
}

export function resolveBingoDecision(state, choice) {
  const decision = state.decision;
  if (!decision || decision.type !== 'bingo') return null;
  const meta = decision.meta;
  if (choice === 1) {
    state.bingoChoice = 1;
    state.bingoReserveLanding = true;
    state.ringsDropped = (state.ringsDropped ?? 0) + meta.dropsRings;
    const targets = (state.targets ?? []).filter((target) => target.isRing && !target.threaded && !target.dropped).slice(-meta.dropsRings);
    for (const target of targets) target.dropped = true;
    state.callout = { text: 'STRAIGHT IN', sub: `RESERVE LANDING - ${meta.dropsRings} RINGS DROPPED`, tone: 'amber', ttl: 3.5 };
    state.decision = null;
    return { choice: 1, ...meta };
  }
  state.bingoChoice = 2;
  state.bingoPressOn = true;
  state.bingoShortfallAtStrip = meta.shortfallAtStrip;
  state.callout = { text: 'PRESS ON', sub: `${meta.shortfallAtStrip} KG SHORT AT THE STRIP`, tone: 'red', ttl: 3.5 };
  state.decision = null;
  return { choice: 2, ...meta };
}

export function bingoCard(state) {
  return state.decision?.type === 'bingo' ? state.decision : null;
}

export function bingoSummary(state) {
  const fuelKg = Math.round(state.fuelKg ?? 0);
  const bingoKg = bingoKgFor(state);
  return {
    fuelKg,
    bingoKg,
    belowBingo: fuelKg <= bingoKg,
    shortfallKg: Math.max(0, bingoKg - fuelKg),
    choice: state.bingoChoice ?? null,
  };
}
