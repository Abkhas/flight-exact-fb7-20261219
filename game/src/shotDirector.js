// Shot director: builds the four demo states through the real campaign, flight, fuel,
// turnaround and debrief systems. Every displayed number is computed from state.

import { CAMPAIGN, FUEL, FLIGHT, formatClock } from './config.js';
import { createCampaign } from './campaign.js';
import { createFlightState } from './flightModel.js';
import { getSortie } from './sortieBoard.js';
import {
  aggregateRefitEffects, createRefitDeck, drawRefit, REFIT_CARDS,
} from './refitCatalog.js';
import { setGoalProgressById, goalCounts } from './missionGoals.js';
import { setFuelKg, fuelPct, bingoKgFor, fuelSummary, climbDeltaForFuelKg } from './fuelPlanner.js';
import { buildBingoDecision } from './bingoDecision.js';
import { buildGoAroundDecision } from './sortieDecisions.js';
import { say } from './radioScript.js';
import { gradeLanding, landingSummary } from './landingGrader.js';
import { createRecorder, recordSample, markEvent } from './touchdownRecorder.js';
import { REFIT_FAMILIES } from './refitCatalog.js';
import { FEATS } from './featLedger.js';

function setRoute(state, sortie, routeDistNm, lateralNm = 0) {
  const h = (sortie.heading * Math.PI) / 180;
  state.routeDistNm = routeDistNm;
  state.lateralNm = lateralNm;
  state.xNm = Math.sin(h) * routeDistNm + Math.cos(h) * lateralNm;
  state.yNm = Math.cos(h) * routeDistNm - Math.sin(h) * lateralNm;
  state.prevRouteDistNm = routeDistNm;
}

function prepareBase(seed = 9) {
  const state = createCampaign(seed);
  state.mode = 'shot';
  state.shotHold = true;
  state.paused = false;
  state.animTime = 0;
  return state;
}

function buildCover() {
  const state = prepareBase(9);
  const sortie = getSortie(8);
  const owned = ['weather-eye', 'gust-radar', 'storm-eyes'];
  state.sortiesFlown = 8;
  state.sortieIndex = 8;
  state.rescued = 9;
  state.score = 211450;
  state.best = 211450;
  state.landfallSec = 287; // 4:47
  state.elapsedSec = CAMPAIGN.landfallTotalSec - state.landfallSec;
  state.airframe = 89;
  state.hull = 100;
  state.leftFloat = 38;
  state.rightFloat = 100;
  state.gearPct = 100;
  state.leftEngine = 100;
  state.rightEngine = 74;
  state.fuelCapacityKg = FUEL.coverCapacityKg;
  state.fuelKg = 44;
  state.payload = null;
  state.payloadKg = 0;
  state.crewStamina = 4;
  state.rampDebtMin = 0;
  state.refitsOwned = owned;
  state.refitEffects = aggregateRefitEffects(owned);
  state.refitDeck = createRefitDeck(9, owned);
  state.refitOffered = drawRefit(state.refitDeck, owned)?.id ?? null;
  state.refitsDrawn = owned.length;
  state.grades = ['S', 'S', 'S', 'A', 'A', 'S', 'S', 'S'];
  state.sortieScores = [24100, 25800, 26400, 25900, 26100, 27800, 27650, 27700];
  state.sortieStats = state.grades.map((g, i) => ({ sortie: getSortie(i).name, grade: g, rings: 6, gates: 6 }));
  state.ringsTotal = 58;
  state.gatesTotal = 58;
  state.cleanTurnsTotal = 31;
  state.bestLadder = 8;
  state.damageTakenPct = 42;
  state.flightTimeSec = 1900;
  state.featsEarned = new Set(['first-light', 'clean-circuit', 'narrows-runner', 'fleet-flares', 'cua-van-lift', 'fog-finder', 'crate-runner', 'keepers-light', 'through-the-gate', 'on-rails', 'greaser', 'storm-eyes']);
  state.incidents = ['MEDEVAC AT CUA VAN: HARD landing at 640 fpm, gear 100%->83%, hull 100%->71%'];

  createFlightState(state, sortie);
  state.mode = 'shot';
  state.shotName = 'cover';
  state.shotHold = true;
  state.screen = 'flight';
  state.phase = 'flight';
  state.view = 'chase';
  state.sortieIndex = 8;
  state.sortiesFlown = 8;
  state.rescued = 9;
  state.score = 211450;
  state.best = 211450;
  state.landfallSec = 287;
  state.elapsedSec = 5113;
  state.wallNmOverride = 2.8;
  state.gustKtOverride = 32;
  state.locationOverride = 'HA LONG BAY - THE NARROWS';
  state.altFt = 311;
  state.speedKt = 93;
  state.headingDeg = 277;
  state.bankDeg = 25;
  state.bankRate = 0;
  state.pitchDeg = 2;
  state.vsFpm = -36;
  state.throttle = 30;
  state.throttleLabel = 'LOW';
  state.gearDown = true;
  state.flaps = 2;
  state.landingLight = true;
  state.hotEngineWarning = true;
  state.stalled = false;
  state.overspeed = false;
  state.buffet = 0;
  state.streak = 8;
  state.ladderTier = 3;
  state.bestLadder = 8;
  state.sprayOverride = true;
  state.onSpeedOverride = true;
  state.airframe = 89;
  state.hull = 100;
  state.leftFloat = 38;
  state.rightFloat = 100;
  state.gearPct = 100;
  state.leftEngine = 100;
  state.rightEngine = 74;
  state.fuelCapacityKg = FUEL.coverCapacityKg;
  state.fuelKg = 44;
  state.bingoDistanceNm = (124 - 86) / ((FUEL.baseBurnKgPerMin / (93 / 60)) * FUEL.stormRangeFactor);
  state.ringGoalRemaining = 2;
  state.bingoChoice = null;
  state.bingoReserveLanding = false;
  state.bingoPressOn = false;
  state.ringsDropped = 0;
  setRoute(state, sortie, 2.3, 0.0);
  state.routeLengthNm = 3.0;
  state.runway = '27';
  state.seaLane = 27;

  // goals: three done, rings 10/12, gates 10/16, land 27 open
  setGoalProgressById(state, 's9-land24', 1);
  setGoalProgressById(state, 's9-crew', 1);
  setGoalProgressById(state, 's9-flare', 1);
  setGoalProgressById(state, 's9-rings', 10);
  setGoalProgressById(state, 's9-gates', 10);
  setGoalProgressById(state, 's9-land27', 0);
  state.stageIndex = 2;
  state.ringsThisSortie = 10;
  state.gatesThisSortie = 10;
  state.targets = state.targets.map((target, i) => {
    if (i < 10) return { ...target, threaded: true, gatePassed: true, onSpeed: true };
    return { ...target, threaded: false, gatePassed: false, missed: false, dropped: false };
  });
  // Put ring 11/12 and the remaining gates ahead of the plane, inside the 0.7 NM to runway 27.
  const aheadDist = [2.55, 2.73, 2.82, 2.87, 2.92, 2.97];
  state.targets = state.targets.map((target, i) => {
    if (i < 10) return target;
    return { ...target, distNm: aheadDist[i - 10] ?? 2.9, latNm: i === 10 ? 0.015 : 0, isRing: i < 12, isGate: true };
  });
  state.nearestTargetOverride = { target: state.targets[10], distanceNm: 0.25 };
  state.decision = buildBingoDecision(state);
  state.radio = say(state, 'hanh', 'Flare path lit on 27, wind 310 at 19 gusting 32. Come home, Seven.', 999);
  state.callout = null;
  state.ladderFlash = null;
  state.recorder = createRecorder();
  return state;
}

function buildCockpit() {
  const state = prepareBase(9);
  const sortie = getSortie(3);
  state.sortiesFlown = 3;
  state.sortieIndex = 3;
  state.rescued = 0;
  state.score = 68050;
  state.best = 68050;
  state.landfallSec = 57 * 60 + 17; // 57:17
  state.elapsedSec = CAMPAIGN.landfallTotalSec - state.landfallSec;
  state.airframe = 100;
  state.hull = 100;
  state.leftFloat = 100;
  state.rightFloat = 100;
  state.gearPct = 100;
  state.leftEngine = 100;
  state.rightEngine = 100;
  state.fuelCapacityKg = 900;
  state.fuelKg = 420;
  state.crewStamina = 4;
  state.rampDebtMin = 0;
  state.refitsOwned = [];
  state.refitEffects = aggregateRefitEffects([]);
  state.refitDeck = createRefitDeck(9, []);
  state.refitOffered = drawRefit(state.refitDeck, [])?.id ?? null;
  state.grades = ['S', 'S', 'S'];
  state.sortieScores = [22000, 23000, 23050];
  state.sortieStats = state.grades.map((g, i) => ({ sortie: getSortie(i).name, grade: g }));
  state.ringsTotal = 18;
  state.cleanTurnsTotal = 8;
  state.bestLadder = 4;
  state.damageTakenPct = 0;
  state.flightTimeSec = 720;

  createFlightState(state, sortie);
  state.mode = 'shot';
  state.shotName = 'cockpit';
  state.shotHold = true;
  state.screen = 'flight';
  state.phase = 'flight';
  state.view = 'cockpit';
  state.sortieIndex = 3;
  state.sortiesFlown = 3;
  state.rescued = 0;
  state.score = 68050;
  state.best = 68050;
  state.landfallSec = 3437;
  state.elapsedSec = 1963;
  state.locationOverride = 'HA LONG BAY - CUA VAN';
  state.altFt = 141;
  state.speedKt = 74;
  state.headingDeg = 242;
  state.vsFpm = -276;
  state.downdraughtFpm = -276;
  state.bankDeg = 0;
  state.bankRate = 0;
  state.pitchDeg = -2;
  state.throttle = 41;
  state.throttleLabel = 'LOW';
  state.gearDown = false;
  state.flaps = 2;
  state.landingLight = true;
  state.hotEngineWarning = false;
  state.stalled = false;
  state.streak = 1;
  state.ladderTier = 0;
  state.bestLadder = 4;
  state.fuelCapacityKg = 900;
  state.fuelKg = 420;
  state.runway = '24';
  state.seaLane = 24;
  state.routeLengthNm = 3.0;
  setRoute(state, sortie, 2.7, 0.02);
  state.stageIndex = 0;
  setGoalProgressById(state, 's4-land', 0);
  setGoalProgressById(state, 's4-crew', 0);
  state.goAroundTriggerFpm = 955;
  state.goAroundCostKgOverride = 25;
  state.decision = buildGoAroundDecision(state);
  state.radio = say(state, 'hanh', 'Swell one metre at Cua Van, wind from the north-east. Lane 24 is lit.', 999);
  state.callout = null;
  state.ladderFlash = null;
  state.recorder = createRecorder();
  return state;
}

function buildTurnaround() {
  const state = prepareBase(9);
  const owned = ['weather-eye', 'patch-kit'];
  state.sortiesFlown = 4;
  state.sortieIndex = 4;
  state.rescued = 1;
  state.score = 102200;
  state.best = 102200;
  state.landfallSec = 52 * 60; // 52:00
  state.elapsedSec = CAMPAIGN.landfallTotalSec - state.landfallSec;
  state.airframe = 87;
  state.hull = 71;
  state.leftFloat = 42;
  state.rightFloat = 100;
  state.gearPct = 83;
  state.leftEngine = 95;
  state.rightEngine = 95;
  state.fuelCapacityKg = 900;
  state.fuelKg = 222;
  state.payload = null;
  state.payloadKg = 0;
  state.crewStamina = 3;
  state.rampDebtMin = 0;
  state.rerollMin = 0;
  state.restMin = 0;
  state.refitsOwned = owned;
  state.refitEffects = aggregateRefitEffects(owned);
  state.refitDeck = createRefitDeck(9, owned).filter((id) => id !== 'lean-mixture');
  state.refitOffered = 'lean-mixture';
  state.refitsDrawn = 2;
  state.grades = ['S', 'S', 'S', 'A'];
  state.sortieScores = [26000, 27000, 27500, 21700];
  state.sortieStats = [
    { sortie: 'CHECK RIDE', grade: 'S', rings: 4, gates: 4 },
    { sortie: 'THE NARROWS', grade: 'S', rings: 8, gates: 8 },
    { sortie: 'STORM WARNING', grade: 'S', rings: 6, gates: 6, flares: 5 },
    { sortie: 'MEDEVAC AT CUA VAN', grade: 'A', rings: 6, gates: 6, landing: { grade: 'A', sinkFpm: 640, hard: true } },
  ];
  state.incidents = ['MEDEVAC AT CUA VAN: HARD landing at 640 fpm, gear 100%->83%, hull 100%->71%'];
  state.lastLanding = { grade: 'A', hard: true, greaser: false, sinkFpm: 640, speedKt: 68, offsetM: 4.2, crabDeg: 6, damage: 13, notes: ['HARD'] };
  state.lastSortieDamage = 13;
  state.ringsTotal = 30;
  state.gatesTotal = 30;
  state.cleanTurnsTotal = 14;
  state.bestLadder = 8;
  state.damageTakenPct = 55;
  state.flightTimeSec = 1200;
  state.featsEarned = new Set(['first-light', 'clean-circuit', 'narrows-runner', 'fleet-flares', 'cua-van-lift', 'on-rails', 'storm-eyes']);
  state.crewQuoteOverride = 'I can fill the tanks or patch the left float, Linh. Not both - the sky won\'t wait.';
  state.screen = 'turnaround';
  state.phase = 'turnaround';
  state.shotName = 'turnaround';
  state.shotHold = true;
  state.view = 'chase';
  state.sortieIndex = 4;
  state.runway = '18';
  state.runwayDistanceNm = 2.3;
  state.speedKt = 90;
  state.routeLengthNm = 3.6;
  state.animTime = 0;
  return state;
}

function buildApproachRecorder() {
  const recorder = createRecorder();
  const steps = 64;
  const fake = { altFt: 720, speedKt: 116, vsFpm: 0, bankDeg: 0, headingDeg: 277, routeDistNm: 0 };
  for (let i = 0; i < steps; i += 1) {
    const f = i / (steps - 1);
    const alt = 720 * Math.pow(1 - f, 1.35);
    const speed = 116 - 64 * Math.pow(f, 0.82) + Math.sin(f * 9) * 2.2;
    const vs = -Math.max(40, (720 * 1.35 * Math.pow(1 - f, 0.35)) / (60 / 1));
    fake.altFt = Math.max(0, alt);
    fake.speedKt = Math.max(52, speed);
    fake.vsFpm = i === steps - 1 ? 0 : -Math.abs(vs);
    fake.bankDeg = Math.sin(f * 10) * 6 * (1 - f);
    fake.routeDistNm = 2.3 + f * 0.7;
    recordSample(recorder, fake, f * 60);
    if (i === 8) markEvent(recorder, 'ring', 'RING 8');
    if (i === 18) markEvent(recorder, 'ring', 'RING 9');
    if (i === 22) markEvent(recorder, 'gust', 'GUST');
    if (i === 28) markEvent(recorder, 'ring', 'RING 10');
    if (i === 38) markEvent(recorder, 'ring', 'RING 11');
    if (i === 46) markEvent(recorder, 'flare', 'FLARE');
    if (i === steps - 1) markEvent(recorder, 'touchdown', 'TOUCHDOWN');
  }
  recorder.maxAlt = 720;
  recorder.maxSpeed = 116;
  return recorder;
}

function buildDebrief() {
  const state = prepareBase(9);
  state.sortiesFlown = 9;
  state.sortieIndex = 8;
  state.rescued = 9;
  state.score = 250304;
  state.best = 250304;
  state.landfallSec = 224; // 3:44
  state.elapsedSec = CAMPAIGN.landfallTotalSec - state.landfallSec;
  state.airframe = 58;
  state.hull = 71;
  state.leftFloat = 42;
  state.rightFloat = 86;
  state.gearPct = 83;
  state.leftEngine = 92;
  state.rightEngine = 74;
  state.fuelCapacityKg = 900;
  state.fuelKg = 99; // 11%
  state.fuelLeftPct = 11;
  state.crewStamina = 3;
  state.rampDebtMin = 0;
  state.refitsOwned = ['weather-eye', 'gust-radar', 'storm-eyes'];
  state.refitEffects = aggregateRefitEffects(state.refitsOwned);
  state.refitDeck = createRefitDeck(9, state.refitsOwned);
  state.refitOffered = drawRefit(state.refitDeck, state.refitsOwned)?.id ?? null;
  state.grades = ['S', 'S', 'S', 'A', 'A', 'S', 'S', 'S', 'A'];
  state.sortieScores = [24100, 26800, 27400, 25900, 26100, 27800, 28600, 29500, 34104];
  state.sortieStats = state.grades.map((g, i) => ({ sortie: getSortie(i).name, grade: g, rings: i === 8 ? 12 : 7, gates: 8 }));
  state.ringsTotal = 70;
  state.gatesTotal = 70;
  state.cleanTurnsTotal = 35;
  state.bestLadder = 8;
  state.damageTakenPct = 55;
  state.flightTimeSec = 37 * 60 + 24; // 37:24
  state.incidents = ['MEDEVAC AT CUA VAN: HARD landing at 640 fpm, gear 100%->83%, hull 100%->71%'];
  state.featsEarned = new Set(['first-light', 'clean-circuit', 'narrows-runner', 'fleet-flares', 'cua-van-lift', 'on-rails', 'greaser']);
  const landing = gradeLanding({ sinkFpm: 176, speedKt: 52, offsetM: 1.7, crabDeg: 3, stallKt: 50, targetSpeedKt: 52, water: true, hullOk: true }, state);
  state.lastLanding = landingSummary(landing);
  state.recorder = buildApproachRecorder();
  state.screen = 'debrief-final';
  state.phase = 'debrief';
  state.shotName = 'debrief';
  state.shotHold = true;
  state.view = 'chase';
  state.sortieIndex = 8;
  state.animTime = 0;
  return state;
}

export function buildShot(shotName) {
  if (shotName === 'cockpit') return buildCockpit();
  if (shotName === 'turnaround') return buildTurnaround();
  if (shotName === 'debrief') return buildDebrief();
  return buildCover();
}

export function shotAudit(state) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  return {
    shot: state.shotName,
    screen: state.screen,
    sortie: `${(state.sortieIndex ?? 0) + 1}/9 ${sortie.name}`,
    score: state.score,
    rescued: state.rescued,
    landfall: formatClock(state.landfallSec ?? 0),
    fuelPct: Math.round(fuelPct(state)),
    fuelKg: Math.round(state.fuelKg ?? 0),
    bingoKg: bingoKgFor(state),
    refits: state.refitsOwned?.length ?? 0,
    goals: goalCounts(state, sortie),
    streak: state.streak ?? 0,
    view: state.view,
  };
}
