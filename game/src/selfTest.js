// Headless self-test: counts, flight mechanics, decisions, turnaround economy, negative-EV
// blind pressing and the four demo states. Run with ?test=1 and read window.__testResult.

import { COUNTS, countsHealthy } from './counts.js';
import { createCampaign, beginSortie, recordSortieResult, rescuedForSortie } from './campaign.js';
import { getSortie } from './sortieBoard.js';
import { stepFlight, createFlightState, attemptLanding } from './flightModel.js';
import { previewRefuel, previewRepair, previewRefit, applyTurnaround, previewAllTurnarounds, restCrewAction } from './turnaroundEconomy.js';
import { aggregateRefitEffects, createRefitDeck, drawRefit, REFIT_CARDS } from './refitCatalog.js';
import { climbFpm, bingoKgFor, fuelPct, setFuelKg, fuelSummary } from './fuelPlanner.js';
import { buildBingoDecision, resolveBingoDecision } from './bingoDecision.js';
import { buildGoAroundDecision, resolveGoAroundDecision } from './sortieDecisions.js';
import { updateTargets } from './ringThreading.js';
import { buildShot } from './shotDirector.js';
import { gradeLanding } from './landingGrader.js';
import { featCount, ensureFeats } from './featLedger.js';
import { saveCampaign, loadCampaign, clearSlot } from './saveSlots.js';
import { formatClock } from './config.js';

function check(checks, name, condition, detail = '') {
  checks.push({ name, ok: Boolean(condition), detail });
}

function simulateStrategy(kind) {
  const state = createCampaign(9);
  state.sortiesFlown = 0;
  state.sortieIndex = 0;
  state.landfallSec = 5400;
  state.elapsedSec = 0;
  state.score = 0;
  state.rescued = 0;
  state.airframe = 92;
  state.hull = 80;
  state.leftFloat = 55;
  state.rightFloat = 90;
  state.gearPct = 90;
  state.leftEngine = 95;
  state.rightEngine = 95;
  state.fuelCapacityKg = 900;
  state.fuelKg = 222;
  state.crewStamina = 4;
  state.rampDebtMin = 0;
  state.refitsOwned = ['weather-eye'];
  state.refitEffects = aggregateRefitEffects(state.refitsOwned);
  state.refitDeck = createRefitDeck(9, state.refitsOwned);
  state.refitOffered = drawRefit(state.refitDeck, state.refitsOwned)?.id ?? null;
  state.grades = [];
  state.sortieScores = [];
  state.sortieStats = [];
  state.featsEarned = ensureFeats(state);
  let crashed = false;
  let completed = 0;
  for (let i = 0; i < 9; i += 1) {
    if (crashed || state.landfallSec <= 0 || state.airframe <= 0) break;
    const sortie = getSortie(i);
    const front = sortie.frontId;
    const effects = aggregateRefitEffects(state.refitsOwned);
    // A bent float cannot survive a water landing; a dry tank cannot finish.
    if (state.leftFloat < 50 && !sortie.special?.cliff) {
      crashed = true;
      break;
    }
    if (state.fuelKg < 28) {
      crashed = true;
      break;
    }
    const debtDrag = (state.rampDebtMin ?? 0) * 0.9;
    const damage = (5 + front * 1.8 + debtDrag) * (effects.damageMult ?? 1);
    state.leftFloat = Math.max(0, state.leftFloat - damage * 1.3 * (effects.floatDamageMult ?? 1));
    state.hull = Math.max(0, state.hull - damage * 0.6);
    state.airframe = Math.max(0, state.airframe - damage * 0.4);
    state.fuelKg = Math.max(0, state.fuelKg - (20 + front * 4));
    state.rampDebtMin = 0;
    state.score += 18000 + state.refitsOwned.length * 2200 + (state.leftFloat >= 60 ? 2500 : 0) - (state.rampDebtMin ?? 0) * 500;
    state.rescued += 1;
    completed += 1;
    state.sortiesFlown = completed;
    state.sortieIndex = Math.min(8, completed);
    if (state.airframe <= 0) { crashed = true; break; }
    if (i === 8) break;
    let action;
    if (kind === 'always1') {
      action = 'refuel';
    } else {
      if (state.crewStamina <= 1 && state.leftFloat >= 62) {
        restCrewAction(state);
        action = null;
      } else if (state.leftFloat < 68) {
        action = 'repair';
      } else if (state.refitsOwned.length < 5) {
        action = 'refit';
      } else if (fuelPct(state) < 55) {
        action = 'refuel';
      } else {
        action = 'refit';
      }
    }
    if (action) applyTurnaround(state, action);
    if (state.landfallSec <= 0) { crashed = true; break; }
  }
  return { kind, completed, score: state.score, rescued: state.rescued, crashed, landfallSec: state.landfallSec, leftFloat: state.leftFloat, refits: state.refitsOwned.length, rampDebt: state.rampDebtMin };
}

export async function runSelfTest() {
  const checks = [];
  check(checks, 'counts 9/18/3/18/20', countsHealthy() && COUNTS.sorties === 9 && COUNTS.stages === 18 && COUNTS.fronts === 3 && COUNTS.refits === 18 && COUNTS.feats === 20, JSON.stringify(COUNTS));

  // Refuel changes climb, weight, range and bingo.
  const s = createCampaign(9);
  s.fuelCapacityKg = 900;
  s.fuelKg = 222;
  s.speedKt = 90;
  s.runwayDistanceNm = 2.3;
  s.bingoDistanceNm = 7.43;
  const beforeClimb = climbFpm(s);
  const beforeBingo = bingoKgFor(s);
  const beforeRange = fuelSummary(s).rangeNm;
  const refuel = previewRefuel(s);
  applyTurnaround(s, 'refuel');
  const afterClimb = climbFpm(s);
  const afterBingo = bingoKgFor(s);
  const afterRange = fuelSummary(s).rangeNm;
  check(checks, 'refuel preview +633 kg / -192 fpm', refuel.addedKg === 633 && refuel.climbDeltaFpm === -192, `${refuel.addedKg} kg, ${refuel.climbDeltaFpm} fpm`);
  check(checks, 'refuel changes climb', afterClimb < beforeClimb, `${beforeClimb} -> ${afterClimb}`);
  check(checks, 'refuel changes bingo', afterBingo !== beforeBingo, `${beforeBingo} -> ${afterBingo}`);
  check(checks, 'refuel changes range', afterRange > beforeRange, `${beforeRange} -> ${afterRange}`);
  check(checks, 'refuel costs 9 min and borrows 4', refuel.costMin === 9 && refuel.rampDebtMin === 4, `${refuel.costMin} min, debt ${refuel.rampDebtMin}`);

  // Repair and refit previews.
  const t = createCampaign(9);
  t.fuelCapacityKg = 900;
  t.fuelKg = 222;
  t.leftFloat = 42;
  t.hull = 71;
  t.gearPct = 83;
  t.airframe = 87;
  t.crewStamina = 3;
  t.refitsOwned = ['weather-eye', 'patch-kit'];
  t.refitEffects = aggregateRefitEffects(t.refitsOwned);
  t.refitDeck = createRefitDeck(9, t.refitsOwned).filter((id) => id !== 'lean-mixture');
  t.refitOffered = 'lean-mixture';
  const repair = previewRepair(t);
  const refit = previewRefit(t);
  check(checks, 'repair 42 -> 87 and safe again', repair.currentLeft === 42 && repair.targetLeft === 87 && repair.consequence === 'Water landings safe again', `${repair.currentLeft}->${repair.targetLeft}`);
  check(checks, 'refit LEAN MIXTURE burn -8%', refit.card?.id === 'lean-mixture' && refit.lines.includes('Burn 8% less at cruise') && refit.familyLine.includes('LONG LEGS 1/6'), refit.familyLine);
  check(checks, 'three priced cards', previewAllTurnarounds(t).length === 3 && previewAllTurnarounds(t).map((p) => p.costMin).join(',') === '9,11,5', previewAllTurnarounds(t).map((p) => p.costMin).join(','));

  // Blind card 1 loses to a mixed strategy over a simulated campaign.
  const always1 = simulateStrategy('always1');
  const mixed = simulateStrategy('mixed');
  check(checks, 'always card 1 loses to mixed strategy', mixed.completed > always1.completed && mixed.score > always1.score && always1.crashed, `always1 ${always1.completed}/9 score ${always1.score} crashed=${always1.crashed}; mixed ${mixed.completed}/9 score ${mixed.score} crashed=${mixed.crashed}`);

  // Flight model: controls answer, ring threads on speed, landing completes a sortie.
  const f = createCampaign(9);
  beginSortie(f, 0);
  const sortie = getSortie(0);
  const startSpeed = f.speedKt;
  for (let i = 0; i < 60; i += 1) stepFlight(f, 1 / 60, { throttleUp: true, pitchUp: true }, sortie);
  check(checks, 'throttle and pitch answer', f.speedKt !== startSpeed && f.altFt > 320, `speed ${startSpeed}->${Math.round(f.speedKt)}, alt ${Math.round(f.altFt)}`);
  f.speedKt = 80;
  f.routeDistNm = f.targets[0].distNm + 0.01;
  f.prevRouteDistNm = f.targets[0].distNm - 0.01;
  const ev = updateTargets(f, sortie, 1 / 60);
  check(checks, 'ring threads on speed', ev.length > 0 && f.ringsThisSortie === 1 && f.streak === 1, `rings ${f.ringsThisSortie}, streak ${f.streak}`);
  const off = createCampaign(9);
  beginSortie(off, 0);
  off.speedKt = 50;
  off.routeDistNm = off.targets[0].distNm + 0.01;
  off.prevRouteDistNm = off.targets[0].distNm - 0.01;
  const offEv = updateTargets(off, getSortie(0), 1 / 60);
  check(checks, 'off-speed gate is negative-EV', offEv.length > 0 && offEv[0].kind === 'miss' && off.ringsThisSortie === 0 && off.streak === 0, JSON.stringify(offEv[0]?.kind));
  const land = createCampaign(9);
  beginSortie(land, 0);
  land.routeDistNm = 2.55;
  land.lateralNm = 0.005;
  land.altFt = 40;
  land.vsFpm = -150;
  land.speedKt = 78;
  land.flaps = 2;
  land.gearDown = false;
  for (const goal of land.goals) { goal.progress = goal.target; goal.done = true; }
  const landRes = attemptLanding(land, getSortie(0));
  check(checks, 'landing grades and completes sortie', landRes.event === 'sortie-complete' && land.lastLanding && !land.lastLanding.crash, `${landRes.event} ${land.lastLanding?.grade}`);

  // Decisions change state.
  const b = createCampaign(9);
  beginSortie(b, 8);
  b.fuelCapacityKg = 367;
  b.fuelKg = 44;
  b.speedKt = 93;
  b.bingoDistanceNm = 7.428;
  const bingo = buildBingoDecision(b);
  check(checks, 'bingo decision 44 kg / 124 kg / 99 kg short', bingo.meta.fuelKg === 44 && bingo.meta.bingoKg === 124 && bingo.meta.shortfallAtStrip === 99, JSON.stringify(bingo.meta));
  const b2 = JSON.parse(JSON.stringify({ ...b, featsEarned: [] }));
  b2.decision = buildBingoDecision(b2);
  resolveBingoDecision(b2, 1);
  check(checks, 'bingo straight-in drops 2 rings', b2.bingoChoice === 1 && b2.ringsDropped === 2, `choice ${b2.bingoChoice}, dropped ${b2.ringsDropped}`);
  const g = createCampaign(9);
  beginSortie(g, 3);
  g.goAroundTriggerFpm = 955;
  g.goAroundCostKgOverride = 25;
  g.fuelKg = 300;
  g.landfallSec = 3000;
  const go = buildGoAroundDecision(g);
  g.decision = go;
  resolveGoAroundDecision(g, 1);
  check(checks, 'go-around costs 25 kg and 90 s', go.meta.costKg === 25 && g.fuelKg === 275 && g.landfallSec === 2910, `${g.fuelKg} kg, ${g.landfallSec} s`);

  // Turnaround deck without replacement.
  const d = createCampaign(9);
  d.refitsOwned = ['weather-eye', 'patch-kit'];
  d.refitEffects = aggregateRefitEffects(d.refitsOwned);
  d.refitDeck = createRefitDeck(9, d.refitsOwned).filter((id) => id !== 'lean-mixture');
  d.refitOffered = 'lean-mixture';
  const deckBefore = d.refitDeck.length;
  applyTurnaround(d, 'refit');
  check(checks, 'refit draws from deck without replacement', d.refitsOwned.length === 3 && d.refitDeck.length === deckBefore - 1 && !d.refitsOwned.includes(d.refitOffered), `owned ${d.refitsOwned.length}, deck ${d.refitDeck.length}`);

  // Demo states.
  const cover = buildShot('cover');
  check(checks, 'cover numbers consistent', cover.score === 211450 && cover.rescued === 9 && formatClock(cover.landfallSec) === '4:47' && Math.round(fuelPct(cover)) === 12 && Math.round(cover.fuelKg) === 44 && cover.refitsOwned.length === 3 && cover.streak === 8 && cover.altFt === 311 && cover.speedKt === 93 && Math.round(cover.headingDeg) === 277, `fuel ${Math.round(fuelPct(cover))}% ${cover.fuelKg} kg, bingo ${bingoKgFor(cover)}`);
  const cockpit = buildShot('cockpit');
  check(checks, 'cockpit numbers', cockpit.altFt === 141 && cockpit.speedKt === 74 && Math.round(cockpit.headingDeg) === 242 && cockpit.decision?.type === 'go-around' && cockpit.decision?.meta.costKg === 25, `${cockpit.altFt} ft, ${cockpit.speedKt} kt`);
  const turn = buildShot('turnaround');
  const turnPreviews = previewAllTurnarounds(turn);
  check(checks, 'turnaround shot numbers', turnPreviews[0].addedKg === 633 && turnPreviews[0].climbDeltaFpm === -192 && turnPreviews[1].targetLeft === 87 && turnPreviews[2].card?.id === 'lean-mixture' && turn.sortiesFlown === 4 && turn.rescued === 1, `${turnPreviews[0].addedKg} kg, ${turnPreviews[1].targetLeft}%`);
  const debrief = buildShot('debrief');
  check(checks, 'debrief numbers', debrief.score === 250304 && debrief.rescued === 9 && debrief.sortieScores.reduce((a, b) => a + b, 0) === 250304 && featCount(debrief) === 7 && debrief.lastLanding?.greaser === true && debrief.lastLanding?.sinkFpm === 176, `score ${debrief.score}, feats ${featCount(debrief)}`);

  // Save round-trip.
  clearSlot(1);
  const sv = createCampaign(9);
  sv.sortiesFlown = 4;
  sv.score = 102200;
  saveCampaign(sv, 1);
  const loaded = loadCampaign(1);
  check(checks, 'save slot round-trip', loaded && loaded.sortiesFlown === 4 && loaded.score === 102200, loaded ? `${loaded.sortiesFlown} flown` : 'missing');

  // No external network requests.
  let external = 0;
  try {
    const entries = performance.getEntriesByType('resource');
    external = entries.filter((entry) => /^https?:\/\//.test(entry.name) && !entry.name.startsWith(window.location.origin)).length;
  } catch { external = 0; }
  check(checks, 'no external network requests', external === 0, `external ${external}`);

  const failures = checks.filter((c) => !c.ok);
  return { ok: failures.length === 0, total: checks.length, failed: failures.length, failures, checks, strategies: { always1, mixed } };
}
