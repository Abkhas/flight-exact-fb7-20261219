// Save slots and best score. localStorage is optional; a memory fallback keeps the game
// playable when storage is blocked. The slot summary is computed from the campaign state.

const BEST_KEY = 'glass-harbor.best';
const SLOT_PREFIX = 'glass-harbor.slot.';
const memory = new Map();

function storageGet(key) {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
  } catch {
    // private windows can block storage
  }
  return memory.get(key) ?? null;
}

function storageSet(key, value) {
  memory.set(key, value);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // keep the memory copy
  }
}

export function readBest() {
  const raw = storageGet(BEST_KEY);
  const value = Number.parseInt(raw ?? '0', 10);
  return Number.isFinite(value) ? value : 0;
}

export function writeBest(value) {
  const best = Math.max(readBest(), Math.round(value));
  storageSet(BEST_KEY, String(best));
  return best;
}

export function serializeCampaign(state) {
  return {
    version: 1,
    seed: state.seed ?? 9,
    sortieIndex: state.sortieIndex ?? 0,
    sortiesFlown: state.sortiesFlown ?? 0,
    stageIndex: state.stageIndex ?? 0,
    rescued: state.rescued ?? 0,
    score: state.score ?? 0,
    landfallSec: state.landfallSec ?? 0,
    elapsedSec: state.elapsedSec ?? 0,
    fuelKg: state.fuelKg ?? 0,
    fuelCapacityKg: state.fuelCapacityKg ?? 900,
    airframe: state.airframe ?? 100,
    hull: state.hull ?? 100,
    leftFloat: state.leftFloat ?? 100,
    rightFloat: state.rightFloat ?? 100,
    gearPct: state.gearPct ?? 100,
    leftEngine: state.leftEngine ?? 100,
    rightEngine: state.rightEngine ?? 100,
    crewStamina: state.crewStamina ?? 5,
    rampDebtMin: state.rampDebtMin ?? 0,
    refitsOwned: state.refitsOwned ?? [],
    refitDeck: state.refitDeck ?? [],
    refitOffered: state.refitOffered ?? null,
    grades: state.grades ?? [],
    sortieScores: state.sortieScores ?? [],
    sortieStats: state.sortieStats ?? [],
    incidents: state.incidents ?? [],
    featsEarned: [...(state.featsEarned ?? [])],
    ringsTotal: state.ringsTotal ?? 0,
    cleanTurnsTotal: state.cleanTurnsTotal ?? 0,
    bestLadder: state.bestLadder ?? 0,
    damageTakenPct: state.damageTakenPct ?? 0,
    flightTimeSec: state.flightTimeSec ?? 0,
    savedAt: Date.now(),
  };
}

export function saveCampaign(state, slot = 1) {
  const data = serializeCampaign(state);
  storageSet(`${SLOT_PREFIX}${slot}`, JSON.stringify(data));
  return data;
}

export function loadCampaign(slot = 1) {
  const raw = storageGet(`${SLOT_PREFIX}${slot}`);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return null;
    return { ...data, featsEarned: new Set(data.featsEarned ?? []) };
  } catch {
    return null;
  }
}

export function clearSlot(slot = 1) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(`${SLOT_PREFIX}${slot}`);
  } catch {
    // ignore
  }
  memory.delete(`${SLOT_PREFIX}${slot}`);
}

export function slotSummaryFromState(state, slot = 1) {
  const flown = state.sortiesFlown ?? 0;
  const total = 9;
  const pct = Math.round((flown / total) * 100);
  const min = Math.ceil((state.landfallSec ?? 0) / 60);
  return {
    slot,
    filled: flown > 0 || (state.score ?? 0) > 0,
    progressPct: pct,
    landfallMin: min,
    label: `SAVE SLOT ${slot} - ${pct}% - ${min} MIN LEFT`,
  };
}

export function slotSummary(slot = 1) {
  const data = loadCampaign(slot);
  if (!data) return { slot, filled: false, progressPct: 0, landfallMin: 0, label: `SAVE SLOT ${slot} - EMPTY` };
  return slotSummaryFromState(data, slot);
}

export function hasSave(slot = 1) {
  return loadCampaign(slot) !== null;
}
