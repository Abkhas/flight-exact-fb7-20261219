// Mid-flight GO AROUND? decision: unstable approach, cost of going around versus the
// hard-landing risk of continuing. Both choices change state and are logged.

import { effectiveGustKt } from './stormFronts.js';
import { waterLandingReady } from './floatAndHull.js';

export function buildGoAroundDecision(state) {
  const triggerFpm = state.goAroundTriggerFpm ?? 955;
  const costKg = state.goAroundCostKgOverride ?? Math.round(8 + effectiveGustKt(state) * 1.0);
  const costSec = 90;
  return {
    type: 'go-around',
    title: 'GO AROUND?',
    lines: [`Unstable: sinking ${triggerFpm} fpm`],
    options: [
      { key: '1', label: 'GO AROUND', text: `1 GO AROUND - about ${costKg} kg and ${costSec} s`, tone: 'amber' },
      { key: '2', label: 'CONTINUE', text: `2 CONTINUE - arriving ${triggerFpm} fpm: hard landing risk`, tone: 'red' },
    ],
    meta: { triggerFpm, costKg, costSec },
    ttl: 999,
  };
}

export function resolveGoAroundDecision(state, choice) {
  const decision = state.decision;
  if (!decision || decision.type !== 'go-around') return null;
  const meta = decision.meta;
  if (choice === 1) {
    state.fuelKg = Math.max(0, state.fuelKg - meta.costKg);
    state.landfallSec = Math.max(0, state.landfallSec - meta.costSec);
    state.elapsedSec = (state.elapsedSec ?? 0) + meta.costSec;
    const newDist = Math.max(0, (state.routeDistNm ?? 0) - 0.34);
    const heading = ((state.sortie?.heading ?? state.routeHeading ?? state.headingDeg ?? 0) * Math.PI) / 180;
    state.routeDistNm = newDist;
    state.lateralNm = 0;
    state.xNm = Math.sin(heading) * newDist;
    state.yNm = Math.cos(heading) * newDist;
    state.prevRouteDistNm = newDist;
    state.altFt = Math.min(420, (state.altFt ?? 140) + 220);
    state.speedKt = 82;
    state.vsFpm = 0;
    state.goAroundDone = true;
    state.goAroundCount = (state.goAroundCount ?? 0) + 1;
    state.callout = { text: 'GOING AROUND', sub: `-${meta.costKg} KG - ${meta.costSec} S`, tone: 'amber', ttl: 3.2 };
    state.decision = null;
    return { choice: 1, ...meta };
  }
  state.continueUnstable = true;
  state.forcedSinkFpm = meta.triggerFpm;
  state.callout = { text: 'CONTINUING', sub: `ARRIVING ${meta.triggerFpm} FPM - HARD LANDING RISK`, tone: 'red', ttl: 3.5 };
  state.decision = null;
  return { choice: 2, ...meta };
}

export function maybeCreateGoAround(state, sortie) {
  if (state.decision) return null;
  if (state.goAroundDone || state.continueUnstable) return null;
  const distanceToRunway = (sortie.routeLengthNm ?? 3) - (state.routeDistNm ?? 0);
  const unstable = (state.vsFpm ?? 0) < -620 || !waterLandingReady(state, sortie);
  if (distanceToRunway < 0.55 && distanceToRunway > 0.05 && unstable) {
    state.decision = buildGoAroundDecision(state);
    return state.decision;
  }
  return null;
}

export function activeDecision(state) {
  return state.decision ?? null;
}

export function decisionSummary(state) {
  const d = state.decision;
  return d ? { type: d.type, title: d.title, options: d.options.length } : null;
}
