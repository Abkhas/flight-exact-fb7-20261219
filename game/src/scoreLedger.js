// Score ledger: ring/gate awards, landing grades, clean turns, rescues and fronts.
// The final score is computed from campaign stats; the debrief bars read sortieScores.

import { FLIGHT, round } from './config.js';

export function addScore(state, amount, reason = '') {
  const value = Math.round(amount);
  state.score = Math.max(0, (state.score ?? 0) + value);
  state.scoreLog = [...(state.scoreLog ?? []), { amount: value, reason, t: state.time ?? 0 }].slice(-40);
  return state.score;
}

export function ringAward(state, { onSpeed = true, gate = true, ladderName = '' } = {}) {
  if (!onSpeed) return 0;
  let value = FLIGHT.ringScore;
  if (gate) value += FLIGHT.gateScore;
  if (ladderName.includes('ON RAILS')) value += FLIGHT.streakBonus;
  return value;
}

export function gateAward(onSpeed) {
  return onSpeed ? FLIGHT.gateScore : 0;
}

export function cleanTurnAward() {
  return FLIGHT.cleanTurnScore;
}

export function landingAward(grade) {
  return FLIGHT.landingScores[grade] ?? 0;
}

export function rescueAward(count = 1) {
  return count * FLIGHT.rescueScore;
}

export function frontAward(count = 1) {
  return count * FLIGHT.frontScore;
}

export function computeFinalScore(stats) {
  const rings = stats.rings ?? 0;
  const cleanTurns = stats.cleanTurns ?? 0;
  const landings = stats.landings ?? 0;
  const rescued = stats.rescued ?? 0;
  const fronts = stats.fronts ?? 0;
  const precision = stats.precisionBonus ?? 0;
  return rings * FLIGHT.ringScore
    + cleanTurns * FLIGHT.cleanTurnScore
    + landings * FLIGHT.landingScores.S
    + rescued * FLIGHT.rescueScore
    + fronts * FLIGHT.frontScore
    + precision;
}

export function setScore(state, total) {
  state.score = Math.max(0, Math.round(total));
  return state.score;
}

export function scoreTotalFromSorties(state) {
  return (state.sortieScores ?? []).reduce((sum, value) => sum + (value ?? 0), 0);
}

export function scoreBySortie(state) {
  const scores = state.sortieScores ?? [];
  const grades = state.grades ?? [];
  const max = Math.max(1, ...scores);
  return scores.map((score, index) => ({
    sortie: index + 1,
    score: score ?? 0,
    grade: grades[index] ?? '-',
    pct: round(((score ?? 0) / max) * 100, 1),
  }));
}

export function finalScoreSummary(state) {
  const total = state.score ?? 0;
  const previousBest = state.best ?? 0;
  const best = Math.max(previousBest, total);
  return {
    total,
    best,
    newBest: total >= previousBest && total > 0,
    bySortie: scoreBySortie(state),
    grades: state.grades ?? [],
  };
}

export function scoreSummary(state) {
  return {
    score: state.score ?? 0,
    best: state.best ?? 0,
    streak: state.streak ?? 0,
    bestLadder: state.bestLadder ?? 0,
    rings: state.ringsTotal ?? 0,
    cleanTurns: state.cleanTurnsTotal ?? 0,
  };
}
