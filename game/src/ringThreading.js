// Target rings and speed gates along the route. A ring counts only on speed; an off-speed
// crossing is missed, breaks the discipline streak and never scores.

import { FLIGHT, clamp } from './config.js';
import { evaluateGate, gateCallout } from './speedGates.js';
import { addStreak, breakStreak, ladderNameFor, ladderForStreak } from './disciplineLadder.js';
import { ringAward, gateAward, addScore } from './scoreLedger.js';
import { incrementGoal, reduceGoalTarget } from './missionGoals.js';
import { markEvent } from './touchdownRecorder.js';

export function buildRouteTargets(sortie) {
  const count = Math.max(sortie.ringCount ?? 0, sortie.gateCount ?? 0);
  const heading = (sortie.heading ?? 0) * Math.PI / 180;
  const length = sortie.routeLengthNm ?? 3;
  const targets = [];
  for (let i = 0; i < count; i += 1) {
    const distNm = 0.38 + ((i + 0.5) / count) * Math.max(0.6, length - 0.9);
    const latNm = Math.sin(i * 1.63 + sortie.id * 0.91) * 0.075;
    targets.push({
      id: `t-${sortie.id}-${i}`,
      index: i,
      distNm,
      latNm,
      xNm: Math.sin(heading) * distNm + Math.cos(heading) * latNm,
      yNm: Math.cos(heading) * distNm - Math.sin(heading) * latNm,
      isRing: i < (sortie.ringCount ?? 0),
      isGate: i < (sortie.gateCount ?? 0),
      threaded: false,
      gatePassed: false,
      dropped: false,
      missed: false,
      onSpeed: null,
    });
  }
  return targets;
}

export function updateRoutePosition(state, sortie) {
  const heading = (sortie.heading ?? 0) * Math.PI / 180;
  const x = state.xNm ?? 0;
  const y = state.yNm ?? 0;
  state.routeDistNm = x * Math.sin(heading) + y * Math.cos(heading);
  state.lateralNm = x * Math.cos(heading) - y * Math.sin(heading);
  return { routeDistNm: state.routeDistNm, lateralNm: state.lateralNm };
}

export function ringGoalRemaining(state) {
  const goal = (state.goals ?? []).find((item) => item.type === 'rings' && !item.done);
  return goal ? Math.max(0, goal.target - goal.progress) : 0;
}

export function gateGoalRemaining(state) {
  const goal = (state.goals ?? []).find((item) => item.type === 'gates' && !item.done);
  return goal ? Math.max(0, goal.target - goal.progress) : 0;
}

export function threadTarget(state, sortie, target, onSpeed) {
  if (!target || target.threaded || target.dropped || target.missed) return null;
  target.onSpeed = onSpeed;
  if (!onSpeed) {
    target.missed = true;
    const result = evaluateGate(state, sortie);
    const broken = breakStreak(state, 'off-speed gate');
    state.callout = { text: 'OFF SPEED', sub: `${result.speed} KT - GATE MISSED`, tone: 'red', ttl: 3.2 };
    state.lastGate = { onSpeed: false, speed: result.speed, target: target.index };
    return { kind: 'miss', target, result, broken };
  }
  const before = ladderForStreak(state.streak ?? 0);
  const streak = addStreak(state, 1);
  const ladderName = ladderNameFor(state.streak ?? 0);
  let value = 0;
  if (target.isRing) {
    target.threaded = true;
    state.ringsThisSortie = (state.ringsThisSortie ?? 0) + 1;
    state.ringsTotal = (state.ringsTotal ?? 0) + 1;
    incrementGoal(state, 'rings', 1);
    value += ringAward(state, { onSpeed: true, gate: target.isGate, ladderName });
    markEvent(state.recorder, 'ring', `RING ${state.ringsThisSortie}`);
  }
  if (target.isGate) {
    target.gatePassed = true;
    state.gatesThisSortie = (state.gatesThisSortie ?? 0) + 1;
    incrementGoal(state, 'gates', 1);
    if (!target.isRing) value += gateAward(true);
  }
  if (value > 0) addScore(state, value, target.isRing ? 'ring on speed' : 'gate on speed');
  const callout = target.isRing
    ? { text: `+${value}`, sub: 'ON SPEED', tone: 'amber', ttl: 2.6 }
    : { text: `+${value}`, sub: 'GATE ON SPEED', tone: 'green', ttl: 2.4 };
  state.callout = callout;
  state.lastGate = { onSpeed: true, speed: Math.round(state.speedKt), target: target.index, value };
  if (streak.tier.index > before.index && streak.tier.index >= 0) {
    state.ladderFlash = { text: `${streak.tier.name}!`, sub: `x${streak.tier.target}`, ttl: 3.4 };
  }
  return { kind: target.isRing ? 'ring' : 'gate', target, value, streak, ladderName, callout };
}

export function updateTargets(state, sortie, dt) {
  if (!Array.isArray(state.targets)) state.targets = buildRouteTargets(sortie);
  const prev = state.prevRouteDistNm ?? state.routeDistNm ?? 0;
  const now = state.routeDistNm ?? 0;
  const events = [];
  for (const target of state.targets) {
    if (target.threaded || target.dropped || target.missed) continue;
    const crossed = prev < target.distNm && now >= target.distNm;
    if (!crossed) continue;
    const gate = evaluateGate(state, sortie);
    const event = threadTarget(state, sortie, target, gate.onSpeed);
    if (event) events.push(event);
  }
  state.prevRouteDistNm = now;
  return events;
}

export function nearestTarget(state) {
  const routeDist = state.routeDistNm ?? 0;
  let best = null;
  let bestDist = Infinity;
  for (const target of state.targets ?? []) {
    if (target.threaded || target.dropped || target.missed) continue;
    const d = Math.abs(target.distNm - routeDist);
    if (d < bestDist) {
      best = target;
      bestDist = d;
    }
  }
  return best ? { target: best, distanceNm: bestDist } : null;
}

export function tryThreadNearest(state, sortie) {
  const nearest = nearestTarget(state);
  if (!nearest || nearest.distanceNm > 0.3) return null;
  const gate = evaluateGate(state, sortie);
  return threadTarget(state, sortie, nearest.target, gate.onSpeed);
}

export function targetsAhead(state, maxCount = 3) {
  const routeDist = state.routeDistNm ?? 0;
  return (state.targets ?? [])
    .filter((target) => !target.threaded && !target.dropped && !target.missed && target.distNm >= routeDist - 0.02)
    .slice(0, maxCount);
}

export function targetProgress(state, sortie) {
  const rings = state.ringsThisSortie ?? 0;
  const gates = state.gatesThisSortie ?? 0;
  return {
    rings,
    ringTarget: sortie.ringCount,
    gates,
    gateTarget: sortie.gateCount,
    next: nearestTarget(state),
  };
}

export function estimateOffsetM(state) {
  return Math.abs(state.lateralNm ?? 0) * 1852 * 0.55;
}

export function headingErrorDeg(state, sortie) {
  let diff = ((state.headingDeg ?? 0) - (sortie.heading ?? 0) + 540) % 360 - 180;
  return clamp(diff, -180, 180);
}
