// Fuel, weight, range, bingo and climb. Fuel is real mass: adding it changes weight,
// climb rate, stall speed and the bingo decision.

import { FUEL, FLIGHT, clamp, round } from './config.js';
import { aggregateRefitEffects } from './refitCatalog.js';

export function effectsFor(state) {
  return state.refitEffects ?? aggregateRefitEffects(state.refitsOwned ?? []);
}

export function fuelCapacityKg(state) {
  const base = state.fuelCapacityKg ?? FUEL.defaultCapacityKg;
  return base * (effectsFor(state).fuelCapMult ?? 1);
}

export function fuelPct(state) {
  const cap = fuelCapacityKg(state);
  if (cap <= 0) return 0;
  return clamp((state.fuelKg / cap) * 100, 0, 100);
}

export function fuelPctRounded(state) {
  return Math.round(fuelPct(state));
}

export function setFuelKg(state, kg) {
  state.fuelKg = clamp(kg, 0, fuelCapacityKg(state));
  return state.fuelKg;
}

export function setFuelPct(state, pct) {
  state.fuelKg = clamp((pct / 100) * fuelCapacityKg(state), 0, fuelCapacityKg(state));
  return state.fuelKg;
}

export function addFuelKg(state, delta) {
  return setFuelKg(state, state.fuelKg + delta);
}

export function burnKgPerMin(state) {
  const effects = effectsFor(state);
  const base = state.baseBurnKgPerMin ?? FUEL.baseBurnKgPerMin;
  const damageDrag = 1 + (100 - (state.airframe ?? 100)) * 0.0008;
  return base * (effects.burnMult ?? 1) * damageDrag;
}

export function burnKgPerNm(state) {
  const speed = Math.max(40, state.speedKt ?? 90);
  const weightFactor = 1 + ((state.fuelKg ?? 0) / 900) * 0.05;
  return (burnKgPerMin(state) / (speed / 60)) * (state.stormRangeFactor ?? FUEL.stormRangeFactor) * weightFactor;
}

export function rangeNm(state) {
  const effects = effectsFor(state);
  const burn = burnKgPerNm(state);
  if (burn <= 0) return 0;
  return Math.max(0, state.fuelKg / burn + (effects.rangeBonusNm ?? 0));
}

export function enduranceMin(state) {
  const burn = burnKgPerMin(state);
  return burn > 0 ? state.fuelKg / burn : 0;
}

export function bingoKgFor(state, runway = state.runway) {
  if (typeof state.bingoKgOverride === 'number') return Math.round(state.bingoKgOverride);
  const dist = state.bingoDistanceNm ?? ((state.runwayDistanceNm ?? 2.3) + (state.bingoAlternateNm ?? FUEL.bingoAlternateNm));
  const hold = state.bingoHoldKg ?? FUEL.bingoHoldKg;
  const reserve = state.bingoReserveKg ?? FUEL.reserveKg;
  return Math.round(reserve + dist * burnKgPerNm(state) + hold);
}

export function reserveKgFor(state, sinkFpm = 160) {
  const reserve = state.bingoReserveKg ?? FUEL.reserveKg;
  return Math.round(reserve + Math.max(0, sinkFpm - 120) * 0.02);
}

export function inReach(state, distanceNm) {
  return rangeNm(state) >= Math.max(0, distanceNm) && state.fuelKg > 0;
}

export function fuelHeadroomKg(state) {
  return Math.max(0, fuelCapacityKg(state) - state.fuelKg);
}

export function weightKg(state) {
  const effects = effectsFor(state);
  return Math.max(1200,
    (state.emptyWeightKg ?? FLIGHT.emptyWeightKg)
    + state.fuelKg
    + (state.payloadKg ?? 0)
    + (effects.weightDeltaKg ?? 0));
}

export function climbFpm(state) {
  const effects = effectsFor(state);
  const base = state.baseClimbFpm ?? FLIGHT.baseClimbFpm;
  const extraWeight = Math.max(0, weightKg(state) - (state.emptyWeightKg ?? FLIGHT.emptyWeightKg));
  return Math.round(base + (effects.climbBonusFpm ?? 0) - extraWeight * (state.climbPenaltyFpmPerKg ?? FUEL.climbPenaltyFpmPerKg));
}

export function climbDeltaForFuelKg(state, fuelDeltaKg) {
  return -Math.round(fuelDeltaKg * (state.climbPenaltyFpmPerKg ?? FUEL.climbPenaltyFpmPerKg));
}

export function stallSpeedFor(state) {
  const effects = effectsFor(state);
  const extraWeight = Math.max(0, weightKg(state) - (state.emptyWeightKg ?? FLIGHT.emptyWeightKg));
  const flaps = state.flaps ?? 0;
  return Math.max(38,
    (state.baseStallKt ?? FLIGHT.baseStallKt)
    + extraWeight * 0.004
    - (effects.stallDeltaKt ?? 0)
    - flaps * 4);
}

export function fuelSummary(state) {
  const pct = fuelPct(state);
  const bingo = bingoKgFor(state);
  const burn = burnKgPerMin(state);
  const range = rangeNm(state);
  const endurance = enduranceMin(state);
  return {
    fuelKg: Math.round(state.fuelKg),
    fuelPct: Math.round(pct),
    fuelPctExact: pct,
    capacityKg: Math.round(fuelCapacityKg(state)),
    burnKgPerMin: round(burn, 2),
    burnKgPerNm: round(burnKgPerNm(state), 2),
    rangeNm: round(range, 1),
    enduranceMin: Math.round(endurance),
    bingoKg: bingo,
    reserveKg: reserveKgFor(state),
    inReach: inReach(state, state.runwayDistanceNm ?? 2.3),
    weightKg: Math.round(weightKg(state)),
    climbFpm: climbFpm(state),
    stallKt: Math.round(stallSpeedFor(state)),
    shortfallKg: Math.max(0, bingo - Math.round(state.fuelKg)),
  };
}

export function fuelGaugeState(state) {
  const pct = fuelPct(state);
  return {
    pct,
    low: pct <= 20,
    critical: pct <= 12,
    bingo: state.fuelKg <= bingoKgFor(state),
  };
}
