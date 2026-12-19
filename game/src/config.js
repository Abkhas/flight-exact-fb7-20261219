// Shared tuning, palette and layout constants for GLASS HARBOR.
// The game is drawn on one fixed 1024x640 poster canvas; every view reads these values.

export const VIEW = Object.freeze({ width: 1024, height: 640 });

export const PALETTE = Object.freeze({
  navy: '#071724',
  navy2: '#0c2537',
  navy3: '#12374b',
  ink: '#142129',
  inkSoft: '#24343d',
  cream: '#f4e8cf',
  cream2: '#e7d5b2',
  cream3: '#d8c39b',
  amber: '#f6a623',
  amberHot: '#ffc24a',
  orange: '#ef7d2d',
  red: '#d64535',
  redDark: '#8f241d',
  redSoft: '#e87862',
  teal: '#1f7f86',
  tealLight: '#35a6a4',
  sea: '#0e5b6b',
  seaDeep: '#083d4d',
  seaLight: '#2f9da2',
  skyTop: '#0d2439',
  skyMid: '#2f5b76',
  skyWarm: '#ee8a44',
  sun: '#ffd27a',
  brass: '#b98a45',
  brassLight: '#e0b56b',
  green: '#3fae6a',
  greenDim: '#245a3d',
  dim: '#6d7b82',
  dimDark: '#3e4c54',
  white: '#fff8e8',
  black: '#050b11',
  glass: '#8fd0d2',
});

export const FONTS = Object.freeze({
  display: '"Bahnschrift", "Arial Narrow", "Impact", sans-serif',
  body: '"Bahnschrift", "Segoe UI", "Arial Narrow", sans-serif',
  mono: '"Consolas", "Courier New", monospace',
});

export const STEP = 1 / 60;

export const CAMPAIGN = Object.freeze({
  landfallTotalSec: 5400,
  rampBudgetMin: 5,
  refitRerollMin: 2,
  restCrewMin: 4,
  crewMaxStamina: 5,
  repairFatiguePenaltyMin: 3,
  saveSlot: 1,
});

export const TURNAROUND = Object.freeze({
  refuel: 9,
  repair: 11,
  refit: 5,
  refuelTargetPct: 95,
  repairTargetPct: 87,
  repairFloatPct: 87,
});

export const FUEL = Object.freeze({
  defaultCapacityKg: 900,
  reserveKg: 6,
  baseBurnKgPerMin: 2.75,
  stormRangeFactor: 2.884,
  climbPenaltyFpmPerKg: 0.3033,
  bingoHoldKg: 80,
  bingoAlternateNm: 2.0,
  coverCapacityKg: 367,
});

export const FLIGHT = Object.freeze({
  emptyWeightKg: 2400,
  baseClimbFpm: 1100,
  baseStallKt: 58,
  minSpeedKt: 34,
  maxSpeedKt: 132,
  captureRadiusNm: 0.16,
  landTriggerNm: 0.24,
  routeStartNm: 0.22,
  bankMaxDeg: 34,
  pitchMaxDeg: 16,
  cleanTurnBankMin: 15,
  cleanTurnBankMax: 30,
  cleanTurnHoldSec: 1.15,
  ringScore: 2500,
  gateScore: 2500,
  streakBonus: 1000,
  cleanTurnScore: 500,
  landingScores: { S: 5000, A: 4000, B: 2500, C: 1000 },
  rescueScore: 1000,
  frontScore: 1000,
});

export const KEY_STRIP = Object.freeze([
  ['W/S', 'PITCH'],
  ['A/D', 'ROLL'],
  ['R/F', 'THROTTLE'],
  ['SPACE', 'DROP'],
  ['1/2', 'DECIDE'],
  ['C', 'VIEW'],
  ['M', 'CHART'],
  ['P', 'PAUSE'],
  ['N', 'MUTE'],
]);

export const SHOT_NAMES = Object.freeze(['cover', 'cockpit', 'turnaround', 'debrief']);

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function round(value, places = 0) {
  const f = 10 ** places;
  return Math.round(value * f) / f;
}

export function pad(value, length, char = '0') {
  return String(value).padStart(length, char);
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function formatLongClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h} H ${String(m).padStart(2, '0')} MIN`;
  return `${m} MIN ${String(r).padStart(2, '0')} SEC`;
}

export function decimalToDms(deg) {
  const d = Math.round(deg);
  return `${String(d).padStart(3, '0')}\u00b0`;
}

export function compassPoint(deg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}
