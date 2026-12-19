// Landing grader: sink rate, speed, centreline offset and crab decide the grade.
// A GREASER is under 180 fpm, on speed, within 3 m of the centreline and 5 degrees of crab.

import { clamp, round } from './config.js';
import { stallSpeedFor } from './fuelPlanner.js';
import { floatStatus } from './floatAndHull.js';
import { swellForLanding } from './seaState.js';

export function gradeLanding(input, state = null) {
  const sink = Math.abs(input.sinkFpm ?? 0);
  const speed = input.speedKt ?? 0;
  const offset = Math.abs(input.offsetM ?? 0);
  const crab = Math.abs(input.crabDeg ?? 0);
  const stall = input.stallKt ?? (state ? stallSpeedFor(state) : 52);
  const targetSpeed = input.targetSpeedKt ?? Math.max(64, stall + 12);
  const water = input.water ?? true;
  const floats = state ? floatStatus(state) : { waterLandingSafe: true };
  const swell = state ? swellForLanding(state) : 0.08;
  const crash = sink > 1050 || speed < Math.max(36, stall * 0.62) || (water && input.hullOk === false);
  const greaser = !crash && sink <= 180 && Math.abs(speed - targetSpeed) <= 16 && offset <= 3 && crab <= 5;
  let score = 100;
  score -= Math.max(0, sink - 110) / 9;
  score -= Math.abs(speed - targetSpeed) * 1.1;
  score -= offset * 2.4;
  score -= crab * 1.8;
  if (water && !floats.waterLandingSafe) score -= 12;
  score -= swell * 20;
  score = clamp(score, 0, 100);
  let grade;
  if (crash) grade = 'CRASH';
  else if (greaser || score >= 92) grade = 'S';
  else if (score >= 78) grade = 'A';
  else if (score >= 60) grade = 'B';
  else grade = 'C';
  const hard = !crash && (sink > 420 || grade === 'C');
  const notes = [];
  if (greaser) notes.push('GREASER');
  if (sink > 420) notes.push('HARD');
  if (offset > 6) notes.push('OFF CENTRELINE');
  if (crab > 8) notes.push('CRABBED');
  if (speed < targetSpeed - 12) notes.push('SLOW');
  if (speed > targetSpeed + 20) notes.push('FAST');
  if (water && !floats.waterLandingSafe) notes.push('FLOAT DAMAGE');
  return {
    grade,
    greaser,
    hard,
    crash,
    sinkFpm: Math.round(sink),
    speedKt: Math.round(speed),
    offsetM: round(offset, 1),
    crabDeg: Math.round(crab),
    targetSpeedKt: Math.round(targetSpeed),
    stallKt: Math.round(stall),
    score: Math.round(score),
    damage: crash ? 100 : hard ? clamp((sink - 360) / 16 + offset * 1.5, 8, 60) : clamp(sink / 90 + offset * 0.4, 0, 8),
    notes,
    water,
  };
}

export function touchdownPlan(offsetM, crabDeg) {
  const offset = clamp(offsetM, -12, 12);
  const crab = clamp(crabDeg, -15, 15);
  return {
    offsetPct: offset / 12,
    crabPct: crab / 15,
    label: Math.abs(offset) <= 3 && Math.abs(crab) <= 5 ? 'GREASER' : Math.abs(offset) <= 6 ? 'ON THE LANE' : 'OFF CENTRELINE',
  };
}

export function landingGradeText(landing) {
  if (landing.crash) return 'CRASH';
  return `${landing.grade}${landing.greaser ? ' - GREASER' : landing.hard ? ' - HARD' : ''}`;
}

export function landingSummary(landing) {
  return {
    ...landing,
    gradeText: landingGradeText(landing),
    plan: touchdownPlan(landing.offsetM, landing.crabDeg),
  };
}
