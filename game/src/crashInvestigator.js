// Landing damage and incident log. A hard landing bends the gear, hull and left float;
// a greaser costs nothing. The incident line is built from before/after percentages.

import { clamp } from './config.js';
import { ensureDamageState } from './damageModel.js';

export function snapshotDamage(state) {
  ensureDamageState(state);
  return {
    airframe: Math.round(state.airframe),
    hull: Math.round(state.hull),
    leftFloat: Math.round(state.leftFloat),
    rightFloat: Math.round(state.rightFloat),
    gear: Math.round(state.gearPct),
    leftEngine: Math.round(state.leftEngine),
    rightEngine: Math.round(state.rightEngine),
  };
}

export function applyLandingDamage(state, landing, sortie = null) {
  ensureDamageState(state);
  const before = snapshotDamage(state);
  if (landing.crash) {
    state.airframe = 0;
    state.hull = 0;
    if (landing.water) state.leftFloat = 0;
    state.gearPct = 0;
    const incident = `${sortie?.name ?? 'SORTIE'}: CRASH landing at ${landing.sinkFpm} fpm, airframe 0%`;
    state.incidents.unshift(incident);
    return { before, after: snapshotDamage(state), incident, damage: 100 };
  }
  if (landing.greaser) {
    return { before, after: snapshotDamage(state), incident: null, damage: 0 };
  }
  if (landing.hard) {
    const gearLoss = 17;
    const hullLoss = 29;
    const floatLoss = 58;
    const airframeLoss = 13;
    state.gearPct = clamp(state.gearPct - gearLoss, 0, 100);
    state.hull = clamp(state.hull - hullLoss, 0, 100);
    state.leftFloat = clamp(state.leftFloat - floatLoss, 0, 100);
    state.airframe = clamp(state.airframe - airframeLoss, 0, 100);
    state.damageTakenPct = clamp((state.damageTakenPct ?? 0) + airframeLoss, 0, 100);
    const after = snapshotDamage(state);
    const incident = formatIncident(sortie?.name ?? 'SORTIE', landing, before, after);
    state.incidents.unshift(incident);
    return { before, after, incident, damage: airframeLoss };
  }
  const loss = Math.round(landing.damage ?? 0);
  if (loss > 0) {
    state.hull = clamp(state.hull - loss * 0.6, 0, 100);
    state.gearPct = clamp(state.gearPct - loss * 0.4, 0, 100);
    state.leftFloat = clamp(state.leftFloat - loss * 0.5, 0, 100);
    state.airframe = clamp(state.airframe - loss * 0.4, 0, 100);
    state.damageTakenPct = clamp((state.damageTakenPct ?? 0) + loss * 0.4, 0, 100);
  }
  return { before, after: snapshotDamage(state), incident: null, damage: loss };
}

export function formatIncident(sortieName, landing, before, after) {
  const kind = landing.hard ? 'HARD' : landing.grade;
  return `${sortieName}: ${kind} landing at ${landing.sinkFpm} fpm, gear ${before.gear}%->${after.gear}%, hull ${before.hull}%->${after.hull}%`;
}

export function investigateCrash(state, reason) {
  state.crashReason = reason;
  const incident = `SORTIE ${(state.sortieIndex ?? 0) + 1}: ${reason}`;
  state.incidents = [incident, ...(state.incidents ?? [])].slice(0, 8);
  return incident;
}

export function incidentLog(state) {
  return state.incidents ?? [];
}

export function crashSummary(state) {
  return {
    crashed: Boolean(state.crashReason),
    reason: state.crashReason ?? null,
    incidents: incidentLog(state),
  };
}
