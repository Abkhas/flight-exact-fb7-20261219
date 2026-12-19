// Campaign state: creation, sortie start, sortie result recording and progress.
// All counts and derived values stay in one state object so every view reads the same truth.

import { CAMPAIGN, FLIGHT } from './config.js';
import { SORTIES, getSortie } from './sortieBoard.js';
import {
  aggregateRefitEffects, createRefitDeck, drawRefit,
} from './refitCatalog.js';
import { createFlightState } from './flightModel.js';
import { readBest, saveCampaign, serializeCampaign } from './saveSlots.js';

export function createCampaign(seed = 9) {
  const deck = createRefitDeck(seed, []);
  const offered = drawRefit(deck, []);
  const state = {
    seed,
    mode: 'campaign',
    screen: 'title',
    phase: 'title',
    time: 0,
    animTime: 0,
    sortieIndex: 0,
    sortiesFlown: 0,
    rescued: 0,
    score: 0,
    best: readBest(),
    sortieStartScore: 0,
    landfallTotalSec: CAMPAIGN.landfallTotalSec,
    landfallSec: CAMPAIGN.landfallTotalSec,
    elapsedSec: 0,
    airframe: 100,
    hull: 100,
    leftFloat: 100,
    rightFloat: 100,
    gearPct: 100,
    leftEngine: 100,
    rightEngine: 100,
    fuelCapacityKg: 900,
    fuelKg: 0.78 * 900,
    payload: null,
    payloadKg: 0,
    refitsOwned: [],
    refitDeck: deck,
    refitOffered: offered?.id ?? null,
    refitEffects: aggregateRefitEffects([]),
    refitsDrawn: 0,
    crewStamina: CAMPAIGN.crewMaxStamina,
    rampDebtMin: 0,
    rampDebtBorrowed: 0,
    rerollMin: 0,
    restMin: 0,
    turnaroundCount: 0,
    turnaroundLog: [],
    grades: [],
    sortieScores: [],
    sortieStats: [],
    incidents: [],
    featsEarned: new Set(),
    ringsTotal: 0,
    gatesTotal: 0,
    cleanTurnsTotal: 0,
    bestLadder: 0,
    damageTakenPct: 0,
    flightTimeSec: 0,
    lastSortieDamage: 0,
    lastLanding: null,
    lastTurnaroundMin: undefined,
    view: 'chase',
    soundOn: true,
    paused: false,
    decision: null,
    callout: null,
    radio: null,
    streak: 0,
    ladderTier: -1,
    targets: [],
    goals: [],
    stageIndex: 0,
    recorder: null,
    flares: [],
    drops: [],
    shotHold: false,
  };
  return state;
}

export function startNewCampaign(state, seed = state.seed ?? 9) {
  const fresh = createCampaign(seed);
  Object.keys(state).forEach((key) => { delete state[key]; });
  Object.assign(state, fresh);
  beginSortie(state, 0);
  return state;
}

export function beginSortie(state, index = state.sortiesFlown ?? 0) {
  const sortie = getSortie(index);
  state.sortieIndex = index;
  state.sortieStartScore = state.score ?? 0;
  state.sortieStartTime = state.flightTimeSec ?? 0;
  state.sortieStartLandfall = state.landfallSec ?? CAMPAIGN.landfallTotalSec;
  state.preSortieSnapshot = serializeCampaign(state);
  createFlightState(state, sortie);
  state.screen = 'flight';
  state.phase = 'flight';
  state.mode = 'campaign';
  state.paused = false;
  state.shotHold = false;
  saveCampaign(state, CAMPAIGN.saveSlot);
  return state;
}

export function recordSortieResult(state, result = {}) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  const sortieScore = Math.max(0, (state.score ?? 0) - (state.sortieStartScore ?? 0));
  const grade = result.grade ?? state.lastLanding?.grade ?? 'C';
  const rescued = result.rescued ?? rescuedForSortie(state, sortie);
  state.grades.push(grade);
  state.sortieScores.push(sortieScore);
  state.sortieStats.push({
    sortie: sortie.name,
    grade,
    score: sortieScore,
    rings: state.ringsThisSortie ?? 0,
    gates: state.gatesThisSortie ?? 0,
    cleanTurns: state.cleanTurns ?? 0,
    flares: state.flaresThisSortie ?? 0,
    drops: state.dropsThisSortie ?? 0,
    search: state.searchDone ? 1 : 0,
    escort: state.escortDone ? 1 : 0,
    crew: state.crewLoaded ?? 0,
    landing: state.lastLanding ?? null,
    fuelLeftPct: Math.round(((state.fuelKg ?? 0) / (state.fuelCapacityKg ?? 900)) * 100),
  });
  state.sortiesFlown = (state.sortiesFlown ?? 0) + 1;
  state.rescued = Math.min(9, (state.rescued ?? 0) + rescued);
  state.flightTimeSec = (state.flightTimeSec ?? 0) + Math.max(0, (state.time ?? 0));
  state.lastSortieDamage = result.damage ?? 0;
  state.lastLanding = result.landing ?? state.lastLanding;
  state.sortieIndex = state.sortiesFlown;
  state.best = Math.max(state.best ?? 0, state.score ?? 0);
  // Ramp debt is borrowed against the sortie just flown; it clears when that sortie is logged.
  state.rampDebtMin = 0;
  return { sortieScore, grade, rescued, sortiesFlown: state.sortiesFlown };
}

export function rescuedForSortie(state, sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0)) {
  if (!sortie) return 0;
  const base = sortie.id === 4 ? 2 : sortie.id === 9 ? 3 : 1;
  const bonus = (state.refitEffects?.rescueBonus ?? 0) + (sortie.id === 4 ? (state.refitEffects?.medevacBonus ?? 0) : 0);
  return base + Math.min(1, bonus);
}

export function campaignProgress(state) {
  const flown = state.sortiesFlown ?? 0;
  return {
    flown,
    total: SORTIES.length,
    pct: Math.round((flown / SORTIES.length) * 100),
    rescued: state.rescued ?? 0,
    score: state.score ?? 0,
    landfallSec: state.landfallSec ?? 0,
    refits: state.refitsOwned?.length ?? 0,
    feats: state.featsEarned?.size ?? 0,
    nextSortie: getSortie(Math.min(flown, SORTIES.length - 1)),
  };
}

export function isCampaignWon(state) {
  return (state.sortiesFlown ?? 0) >= SORTIES.length && (state.rescued ?? 0) >= 9 && !state.crashed;
}

export function isCampaignLost(state) {
  return Boolean(state.crashed) || (state.airframe ?? 100) <= 0 || (state.landfallSec ?? 1) <= 0;
}

export function landingGradeValue(grade) {
  return { S: 4, A: 3, B: 2, C: 1 }[grade] ?? 0;
}

export function campaignSummary(state) {
  return {
    seed: state.seed ?? 9,
    progress: campaignProgress(state),
    won: isCampaignWon(state),
    lost: isCampaignLost(state),
    grades: state.grades ?? [],
    score: state.score ?? 0,
    best: state.best ?? 0,
    rescued: state.rescued ?? 0,
    rings: state.ringsTotal ?? 0,
    cleanTurns: state.cleanTurnsTotal ?? 0,
    bestLadder: state.bestLadder ?? 0,
    fuelLeftPct: Math.round(((state.fuelKg ?? 0) / (state.fuelCapacityKg ?? FLIGHT.emptyWeightKg)) * 100),
    damageTaken: Math.round(state.damageTakenPct ?? 0),
    timeSec: state.flightTimeSec ?? 0,
  };
}
