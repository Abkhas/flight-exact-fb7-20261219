// Three storm fronts, landfall clock, wall distance and the front-progress track.
// The wall is not a bar: it is the visible storm wall closing from behind.

import { clamp, formatClock } from './config.js';
import { FRONTS, getFront, getSortie } from './sortieBoard.js';
import { effectsFor } from './fuelPlanner.js';

export function frontForState(state) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  return getFront(state.frontId ?? sortie.frontId);
}

export function frontPhaseForState(state) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  return state.frontPhase ?? sortie.frontPhase ?? 1;
}

export function displayGustKt(state) {
  if (typeof state.gustKtOverride === 'number') return state.gustKtOverride;
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  const base = state.gustKt ?? sortie.gustKt ?? 12;
  return Math.round(base + (state.rampDebtMin ?? 0) * 0.8);
}

export function effectiveGustKt(state) {
  const effects = effectsFor(state);
  return Math.round(displayGustKt(state) * (1 - (effects.gustSoften ?? 0)));
}

export function wallDistanceNm(state) {
  if (typeof state.wallNmOverride === 'number') return state.wallNmOverride;
  return clamp((state.landfallSec ?? 0) / 100, 0, 48);
}

export function landfallClock(state) {
  return Math.max(0, state.landfallSec ?? 0);
}

export function landfallText(state) {
  return formatClock(landfallClock(state));
}

export function advanceClock(state, dt) {
  state.landfallSec = Math.max(0, (state.landfallSec ?? 0) - dt);
  state.elapsedSec = (state.elapsedSec ?? 0) + dt;
  return state.landfallSec;
}

export function applyRampDebt(state, debtMin) {
  if (debtMin > 0) {
    state.rampDebtMin = (state.rampDebtMin ?? 0) + debtMin;
    state.rampDebtBorrowed = (state.rampDebtBorrowed ?? 0) + debtMin;
  }
  return state.rampDebtMin ?? 0;
}

export function decayRampDebt(state) {
  if ((state.rampDebtMin ?? 0) > 0) state.rampDebtMin = Math.max(0, state.rampDebtMin - 1);
  return state.rampDebtMin ?? 0;
}

export function frontBarText(state) {
  const front = frontForState(state);
  const phase = frontPhaseForState(state);
  const gust = displayGustKt(state);
  const base = `${front.name} / PHASE ${phase}/3 ${front.phaseText} - GUST ${gust} KT`;
  if (front.id === 2) return `${base} - WALL ${wallDistanceNm(state).toFixed(1)} NM BEHIND`;
  return base;
}

export function frontTrack(state) {
  const front = frontForState(state);
  const phase = frontPhaseForState(state);
  return FRONTS.map((item) => ({
    ...item,
    passed: item.id < front.id || (item.id === front.id && phase >= 3),
    current: item.id === front.id,
    phase: item.id === front.id ? phase : item.id < front.id ? 3 : 0,
  }));
}

export function frontProgressPct(state) {
  const front = frontForState(state);
  const phase = frontPhaseForState(state);
  return clamp(((front.id + (phase - 1) / 3) / FRONTS.length) * 100, 0, 100);
}

export function frontSummary(state) {
  const front = frontForState(state);
  return {
    id: front.id,
    name: front.name,
    phaseText: front.phaseText,
    phase: frontPhaseForState(state),
    gustDisplay: displayGustKt(state),
    gustEffective: effectiveGustKt(state),
    wallNm: wallDistanceNm(state),
    landfallSec: landfallClock(state),
    landfallText: landfallText(state),
    barText: frontBarText(state),
    track: frontTrack(state),
    progressPct: frontProgressPct(state),
  };
}

export function frontOutrunList(state) {
  const sortieIndex = state.sortieIndex ?? 0;
  const frontId = getSortie(sortieIndex).frontId;
  return FRONTS.map((front) => ({
    ...front,
    outrun: front.id < frontId || (front.id === frontId && (state.frontPhase ?? getSortie(sortieIndex).frontPhase) >= 3 && (state.sortiesFlown ?? 0) >= 9),
    reached: front.id <= frontId,
  }));
}
