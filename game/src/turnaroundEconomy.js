// TURNAROUND ECONOMY: every minute on the ramp is priced.
// REFUEL / REPAIR / REFIT cost storm minutes, draw on crew stamina, can borrow past the
// 5-minute ramp budget (making the next front stronger), and preview exact downstream deltas.

import { CAMPAIGN, TURNAROUND, round } from './config.js';
import {
  aggregateRefitEffects, cardFamily, drawRefit, getRefit, refitProgress, refitSynergy,
} from './refitCatalog.js';
import {
  climbDeltaForFuelKg, effectsFor, fuelCapacityKg, fuelPct, setFuelKg, bingoKgFor, weightKg, climbFpm, rangeNm,
} from './fuelPlanner.js';
import { applyCrewWork, crewFatigue, restCrew } from './mechanicCrew.js';
import { floatStatus, repairFloat } from './floatAndHull.js';
import { applyEngineRefitBonus } from './engineHealth.js';
import { getSortie, SORTIES } from './sortieBoard.js';

export function costLabel(min) {
  return `-${min} MIN OF STORM`;
}

export function rampDebtFor(state, costMin) {
  const extra = (state.rerollMin ?? 0) + (state.restMin ?? 0);
  return Math.max(0, costMin + extra - CAMPAIGN.rampBudgetMin);
}

export function previewRefuel(state) {
  const cap = fuelCapacityKg(state);
  const currentKg = state.fuelKg ?? 0;
  const currentPct = Math.round(fuelPct(state));
  const targetPct = TURNAROUND.refuelTargetPct;
  const targetKg = (targetPct / 100) * cap;
  const addedKg = Math.max(0, Math.round(targetKg - currentKg));
  const climbDelta = climbDeltaForFuelKg(state, addedKg);
  const costMin = TURNAROUND.refuel;
  const debt = rampDebtFor(state, costMin);
  const afterBingo = bingoKgFor({ ...state, fuelKg: Math.min(cap, currentKg + addedKg) });
  const beforeBingo = bingoKgFor(state);
  const bingoDelta = Math.max(0, afterBingo - beforeBingo);
  const rangeBeforeNm = Math.round(rangeNm(state) * 10) / 10;
  const rangeAfterNm = Math.round(rangeNm({ ...state, fuelKg: Math.min(cap, currentKg + addedKg) }) * 10) / 10;
  return {
    action: 'refuel',
    key: '1',
    title: 'REFUEL',
    takeLabel: '1 TAKE IT',
    costMin,
    priceLabel: costLabel(costMin),
    rampDebtMin: debt,
    debtChip: debt > 0 ? `BORROWS ${debt} MIN - NEXT GUST +${Math.round(debt * 0.8)} KT` : 'WITHIN 5 MIN BUDGET',
    crewCost: 1,
    currentPct,
    targetPct,
    currentKg: Math.round(currentKg),
    targetKg: Math.round(targetKg),
    addedKg,
    climbDeltaFpm: climbDelta,
    bingoDeltaKg: bingoDelta,
    bingoBeforeKg: beforeBingo,
    bingoAfterKg: afterBingo,
    rangeBeforeNm,
    rangeAfterNm,
    lines: [
      `Tanks ${currentPct}% -> ${targetPct}%`,
      `+${addedKg} kg fuel`,
      `Climb ${climbDelta} fpm with the weight`,
    ],
    consequence: `Bingo moves ${bingoDelta} kg earlier`,
    tone: '#e0a33a',
  };
}

export function previewRepair(state) {
  const status = floatStatus(state);
  const fatigue = crewFatigue(state);
  const currentLeft = status.left;
  const fullTargetLeft = TURNAROUND.repairFloatPct;
  const quality = fatigue.tired ? fatigue.qualityChance : 1;
  const delta = Math.round(Math.max(0, fullTargetLeft - currentLeft) * quality);
  const targetLeft = Math.min(100, currentLeft + delta);
  const costMin = TURNAROUND.repair + fatigue.nextRepairPenaltyMin;
  const debt = rampDebtFor(state, costMin);
  const safeAfter = targetLeft >= status.threshold;
  return {
    action: 'repair',
    key: '2',
    title: 'REPAIR',
    takeLabel: '2 TAKE IT',
    costMin,
    baseCostMin: TURNAROUND.repair,
    fatiguePenaltyMin: fatigue.nextRepairPenaltyMin,
    priceLabel: costLabel(costMin),
    rampDebtMin: debt,
    debtChip: debt > 0 ? `BORROWS ${debt} MIN - NEXT GUST +${Math.round(debt * 0.8)} KT` : 'WITHIN 5 MIN BUDGET',
    crewCost: 2,
    crewTired: fatigue.tired,
    qualityChance: quality,
    currentLeft,
    targetLeft,
    fullTargetLeft,
    delta,
    lines: [
      `LEFT FLOAT ${currentLeft}% -> ${targetLeft}%`,
      safeAfter ? 'Safe water landings again' : 'Still below water-landing limit',
      fatigue.tired ? `Chu Tu and two hands - tired: +${fatigue.nextRepairPenaltyMin} min, ${Math.round(fatigue.qualityChance * 100)}% full patch` : 'Chu Tu and two hands',
    ],
    consequence: safeAfter ? 'Water landings safe again' : 'Water landings still risky',
    tone: '#4f7ea8',
  };
}

export function previewRefit(state) {
  const card = getRefit(state.refitOffered) ?? getRefit(state.refitDeck?.[0]);
  const costMin = TURNAROUND.refit;
  const debt = rampDebtFor(state, costMin);
  if (!card) {
    return {
      action: 'refit', key: '3', title: 'REFIT', takeLabel: '3 TAKE IT', costMin, priceLabel: costLabel(costMin),
      rampDebtMin: debt, debtChip: 'DECK EMPTY', crewCost: 1, card: null,
      lines: ['No refits left in the deck'], consequence: 'Deck exhausted', tone: '#7a9e55',
    };
  }
  const family = cardFamily(card);
  const ownedProgress = refitProgress(state.refitsOwned ?? [], card.family);
  return {
    action: 'refit',
    key: '3',
    title: 'REFIT',
    takeLabel: '3 TAKE IT',
    costMin,
    priceLabel: costLabel(costMin),
    rampDebtMin: debt,
    debtChip: debt > 0 ? `BORROWS ${debt} MIN - NEXT GUST +${Math.round(debt * 0.8)} KT` : 'WITHIN 5 MIN BUDGET',
    crewCost: 1,
    card,
    family,
    familyLine: `${family.name} ${family.index}/6 - ${card.rarity}`,
    ownedInFamily: ownedProgress,
    lines: [card.name, card.desc, `${family.name} ${family.index}/6 - ${card.rarity}`],
    consequence: card.consequence,
    deckRemaining: state.refitDeck?.length ?? 0,
    deckTotal: 18,
    tone: family.color,
  };
}

export function previewTurnaround(state, action) {
  if (action === 'refuel') return previewRefuel(state);
  if (action === 'repair') return previewRepair(state);
  return previewRefit(state);
}

export function previewAllTurnarounds(state) {
  return [previewRefuel(state), previewRepair(state), previewRefit(state)];
}

export function applyTurnaround(state, action) {
  const preview = previewTurnaround(state, action);
  const costMin = preview.costMin;
  const debt = preview.rampDebtMin;
  state.landfallSec = Math.max(0, (state.landfallSec ?? 0) - costMin * 60);
  state.elapsedSec = (state.elapsedSec ?? 0) + costMin * 60;
  state.rampDebtMin = (state.rampDebtMin ?? 0) + debt;
  state.rampDebtBorrowed = (state.rampDebtBorrowed ?? 0) + debt;
  state.lastTurnaroundMin = costMin;
  state.lastTurnaroundAction = action;
  state.lastTurnaroundAt = state.landfallSec;
  state.turnaroundCount = (state.turnaroundCount ?? 0) + 1;
  state.rerollMin = 0;
  state.restMin = 0;
  let result = { ...preview };
  if (action === 'refuel') {
    setFuelKg(state, preview.targetKg);
    applyCrewWork(state, 'refuel');
    result.applied = { fuelKg: Math.round(state.fuelKg), fuelPct: Math.round(fuelPct(state)) };
  } else if (action === 'repair') {
    const fatigue = crewFatigue(state);
    const quality = fatigue.tired ? fatigue.qualityChance : 1;
    repairFloat(state, preview.delta);
    applyCrewWork(state, 'repair');
    result.applied = { leftFloat: Math.round(state.leftFloat), quality };
  } else {
    const card = getRefit(state.refitOffered);
    if (card) {
      state.refitsOwned = [...(state.refitsOwned ?? []), card.id];
      state.refitEffects = aggregateRefitEffects(state.refitsOwned);
      state.refitsDrawn = (state.refitsDrawn ?? 0) + 1;
      applyEngineRefitBonus(state);
      state.refitOffered = drawRefit(state.refitDeck, state.refitsOwned)?.id ?? null;
      result.applied = { cardId: card.id, owned: state.refitsOwned.length, effects: state.refitEffects };
      if (card.id === 'storm-eyes') state.featsEarned?.add?.('storm-eyes');
      if (card.id === 'lean-mixture') state.featsEarned?.add?.('lean-burn');
    }
    applyCrewWork(state, 'refit');
    result.applied = { ...(result.applied ?? {}), refitsOwned: state.refitsOwned.length, nextOffer: state.refitOffered };
  }
  if (costMin <= CAMPAIGN.rampBudgetMin) state.featsEarned?.add?.('ramp-runner');
  if ((state.crewStamina ?? 0) >= 3) state.featsEarned?.add?.('crew-chief');
  state.turnaroundLog = [...(state.turnaroundLog ?? []), { action, costMin, debt, sortieIndex: state.sortiesFlown ?? 0 }];
  return result;
}

export function rerollRefit(state) {
  const cost = CAMPAIGN.refitRerollMin;
  if (!state.refitDeck || state.refitDeck.length === 0) return null;
  state.landfallSec = Math.max(0, (state.landfallSec ?? 0) - cost * 60);
  state.elapsedSec = (state.elapsedSec ?? 0) + cost * 60;
  state.rerollMin = (state.rerollMin ?? 0) + cost;
  state.rerolls = (state.rerolls ?? 0) + 1;
  const discarded = state.refitOffered;
  const next = drawRefit(state.refitDeck, state.refitsOwned ?? []);
  state.refitOffered = next?.id ?? null;
  return { discarded, offered: state.refitOffered, costMin: cost };
}

export function restCrewAction(state) {
  const cost = CAMPAIGN.restCrewMin;
  state.landfallSec = Math.max(0, (state.landfallSec ?? 0) - cost * 60);
  state.elapsedSec = (state.elapsedSec ?? 0) + cost * 60;
  state.restMin = (state.restMin ?? 0) + cost;
  state.rests = (state.rests ?? 0) + 1;
  restCrew(state);
  return { costMin: cost, stamina: state.crewStamina };
}

export function turnaroundBoard(state) {
  const flown = state.sortiesFlown ?? 0;
  return SORTIES.map((sortie, index) => ({
    ...sortie,
    index,
    status: index < flown ? 'flown' : index === flown ? 'next' : 'future',
    grade: state.grades?.[index] ?? null,
    score: state.sortieScores?.[index] ?? 0,
  }));
}

export function boardSummary(state) {
  const flown = state.sortiesFlown ?? 0;
  const next = getSortie(flown);
  return {
    flown,
    total: SORTIES.length,
    nextName: next.name,
    nextJob: next.job,
    rows: turnaroundBoard(state),
  };
}

export function refitDeckSummary(state) {
  return {
    owned: state.refitsOwned?.length ?? 0,
    total: 18,
    remaining: state.refitDeck?.length ?? 0,
    offered: state.refitOffered ?? null,
    drawn: (state.refitsDrawn ?? 0) + (state.refitOffered ? 1 : 0),
    synergy: refitSynergy(state.refitsOwned ?? []),
    effects: effectsFor(state),
    weightKg: Math.round(weightKg(state)),
    climbFpm: climbFpm(state),
  };
}

export function turnaroundSlotSummary(state) {
  const pct = Math.round(((state.sortiesFlown ?? 0) / SORTIES.length) * 100);
  const min = Math.ceil((state.landfallSec ?? 0) / 60);
  return {
    slot: CAMPAIGN.saveSlot,
    progressPct: pct,
    landfallMin: min,
    label: `SAVE SLOT ${CAMPAIGN.saveSlot} - ${pct}% - ${min} MIN LEFT`,
  };
}

export function turnaroundSummary(state) {
  return {
    landfallSec: state.landfallSec ?? 0,
    landfallMin: Math.ceil((state.landfallSec ?? 0) / 60),
    budgetMin: CAMPAIGN.rampBudgetMin,
    rampDebtMin: state.rampDebtMin ?? 0,
    crew: crewFatigue(state),
    board: boardSummary(state),
    deck: refitDeckSummary(state),
    slot: turnaroundSlotSummary(state),
    previews: previewAllTurnarounds(state),
    quote: state.crewQuoteOverride ?? null,
  };
}
