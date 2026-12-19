// The flight model: pitch, bank, throttle, wind, stall, fuel burn, targets, landing and
// stage flow. Every gauge needle and every callout reads the state this module advances.

import { FLIGHT, clamp } from './config.js';
import { aggregateRefitEffects } from './refitCatalog.js';
import { getSortie } from './sortieBoard.js';
import {
  burnKgPerMin, fuelCapacityKg, setFuelPct, stallSpeedFor,
} from './fuelPlanner.js';
import { engineHealthState, degradeEngine } from './engineHealth.js';
import { floatStatus } from './floatAndHull.js';
import { applyStallEffects } from './stallAndBuffet.js';
import { updateTurn, cleanTurnCheck } from './turnCoordinator.js';
import { updateSpeed, isOnSpeed } from './throttleDiscipline.js';
import { addStreak, ladderNameFor } from './disciplineLadder.js';
import { advanceClock } from './stormFronts.js';
import { createGustCells, updateGustCells } from './gustCells.js';
import { createDowndraughts, updateDowndraughts } from './downdraughtColumns.js';
import { gradeLanding } from './landingGrader.js';
import { createRecorder, recordSample, markEvent } from './touchdownRecorder.js';
import { applyLandingDamage, investigateCrash } from './crashInvestigator.js';
import { initMission, incrementGoal, advanceStageIfComplete, currentStageGoals } from './missionGoals.js';
import { buildRouteTargets, updateRoutePosition, updateTargets } from './ringThreading.js';
import { createMissionMarkers, updateMissionEvents } from './rescueEvents.js';
import { addScore, landingAward, cleanTurnAward } from './scoreLedger.js';
import { say, tickRadio } from './radioScript.js';

export function createFlightState(state, sortie = getSortie(state.sortieIndex ?? 0)) {
  state.sortie = sortie;
  state.sortieIndex = sortie.id - 1;
  state.frontId = sortie.frontId;
  state.frontPhase = sortie.frontPhase;
  state.gustKt = sortie.gustKt;
  state.runway = sortie.runway;
  state.seaLane = sortie.seaLane;
  state.routeHeading = sortie.heading;
  state.routeLengthNm = sortie.routeLengthNm;
  state.runwayDistanceNm = sortie.routeLengthNm;
  state.gateMin = sortie.gateMin;
  state.gateMax = sortie.gateMax;
  state.headingDeg = sortie.heading;
  state.xNm = 0;
  state.yNm = 0;
  state.routeDistNm = 0;
  state.lateralNm = 0;
  state.prevRouteDistNm = 0;
  state.altFt = sortie.startAlt ?? 320;
  state.speedKt = sortie.startSpeed ?? 86;
  state.vsFpm = 0;
  state.bankDeg = 0;
  state.bankRate = 0;
  state.pitchDeg = 0;
  state.throttle = 55;
  state.gearDown = false;
  state.flaps = 0;
  state.brakes = false;
  state.stalled = false;
  state.overspeed = false;
  state.buffet = 0;
  state.streak = 0;
  state.ladderTier = -1;
  state.turnHold = 0;
  state.time = 0;
  state.animTime = state.animTime ?? 0;
  state.decision = null;
  state.callout = null;
  state.ladderFlash = null;
  state.gustCallout = null;
  state.downdraughtCallout = null;
  state.gustPush = { vsPush: 0, bankPush: 0 };
  state.downdraughtPush = 0;
  state.downdraughtFpm = 0;
  state.forcedSinkFpm = null;
  state.continueUnstable = false;
  state.goAroundDone = false;
  state.bingoChoice = null;
  state.bingoReserveLanding = false;
  state.bingoPressOn = false;
  state.ringsDropped = 0;
  state.ringsThisSortie = 0;
  state.gatesThisSortie = 0;
  state.flaresThisSortie = 0;
  state.dropsThisSortie = 0;
  state.cleanTurns = 0;
  state.landings = 0;
  state.lastLanding = null;
  state.lastGate = null;
  state.crashed = false;
  state.crashReason = null;
  state.onGround = false;
  state.takeoffTimer = 0;
  state.recordTimer = 0;
  state.showChart = false;
  state.paused = false;
  state.phase = 'flight';
  state.screen = 'flight';
  state.refitEffects = aggregateRefitEffects(state.refitsOwned ?? []);
  state.fuelCapacityKg ??= 900;
  if (!Number.isFinite(state.fuelKg) || state.fuelKg <= 0) setFuelPct(state, sortie.startFuelPct ?? 72);
  state.recorder = createRecorder();
  state.targets = buildRouteTargets(sortie);
  state.missionMarkers = createMissionMarkers(sortie);
  state.gustCells = createGustCells(state.seed ?? 9, sortie);
  state.downdraughts = createDowndraughts(state.seed ?? 9, sortie);
  state.flares = [];
  state.drops = [];
  state.radio = null;
  if (sortie.special?.sickEngine) state.rightEngine = Math.min(state.rightEngine ?? 100, 58);
  initMission(state, sortie);
  say(state, 'hanh', `Hai Au 07, you are cleared for ${sortie.name}. The wall is moving.`, 8);
  return state;
}

export function takeoffReset(state, sortie) {
  state.xNm = 0;
  state.yNm = 0;
  state.routeDistNm = 0;
  state.lateralNm = 0;
  state.prevRouteDistNm = 0;
  state.altFt = 300;
  state.speedKt = 86;
  state.vsFpm = 0;
  state.bankDeg = 0;
  state.bankRate = 0;
  state.pitchDeg = 0;
  state.gearDown = false;
  state.flaps = 0;
  state.onGround = false;
  state.takeoffTimer = 0;
  state.forcedSinkFpm = null;
  state.continueUnstable = false;
  state.goAroundDone = false;
  state.decision = null;
  state.targets = buildRouteTargets(sortie);
  state.missionMarkers = createMissionMarkers(sortie);
  state.callout = { text: 'AIRBORNE', sub: 'NEXT STAGE', tone: 'amber', ttl: 2.6 };
  markEvent(state.recorder, 'takeoff', 'AIRBORNE');
  return state;
}

export function tickCallouts(state, dt) {
  for (const key of ['callout', 'ladderFlash', 'gustCallout', 'downdraughtCallout']) {
    const item = state[key];
    if (!item) continue;
    item.ttl -= dt;
    if (item.ttl <= 0) state[key] = null;
  }
}

export function attemptLanding(state, sortie) {
  if (state.onGround || state.crashed) return { event: null };
  const water = !sortie.special?.cliff;
  const sink = Math.abs(state.forcedSinkFpm ?? state.vsFpm ?? 160);
  const offsetM = Math.abs(state.lateralNm ?? 0) * 1852 * 0.55;
  const crabDeg = Math.abs((((state.headingDeg ?? 0) - (sortie.heading ?? 0) + 540) % 360) - 180);
  const floats = floatStatus(state);
  const hullOk = water ? floats.waterLandingSafe : true;
  const landing = gradeLanding({
    sinkFpm: sink,
    speedKt: state.speedKt ?? 0,
    offsetM,
    crabDeg,
    stallKt: stallSpeedFor(state),
    water,
    hullOk,
  }, state);
  if (water && state.gearDown && !landing.crash) {
    landing.hard = true;
    landing.greaser = false;
    landing.grade = 'C';
    landing.damage += 24;
    landing.notes.push('GEAR DOWN ON WATER');
  }
  if (!water && !state.gearDown && !landing.crash) {
    landing.hard = true;
    landing.greaser = false;
    landing.grade = 'C';
    landing.damage += 18;
    landing.notes.push('GEAR UP ON STRIP');
  }
  const damage = applyLandingDamage(state, landing, sortie);
  state.lastLanding = landing;
  state.landings = (state.landings ?? 0) + 1;
  markEvent(state.recorder, 'touchdown', landing.grade);
  if (landing.crash) {
    state.crashed = true;
    state.crashReason = 'CRASH landing';
    state.airframe = 0;
    state.callout = { text: 'CRASH', sub: `${landing.sinkFpm} FPM - ${landing.speedKt} KT`, tone: 'red', ttl: 6 };
    investigateCrash(state, `CRASH landing at ${landing.sinkFpm} fpm`);
    return { event: 'crash', landing, damage };
  }
  addScore(state, landingAward(landing.grade), `landing ${landing.grade}`);
  state.callout = landing.greaser
    ? { text: 'GREASER', sub: `${landing.sinkFpm} FPM - ${landing.speedKt} KT`, tone: 'green', ttl: 3.4 }
    : { text: `${landing.grade} LANDING`, sub: `${landing.sinkFpm} FPM - ${landing.speedKt} KT`, tone: landing.hard ? 'red' : 'amber', ttl: 3.4 };
  say(state, 'hanh', landing.hard ? 'Touchdown. That one rattled the windows, Seven.' : 'Touchdown. Welcome home, Seven.', 7);
  state.onGround = true;
  state.altFt = 0;
  state.vsFpm = 0;
  incrementGoal(state, 'land', 1);
  if (currentStageGoals(state).some((goal) => goal.type === 'crew' && !goal.done)) {
    incrementGoal(state, 'crew', 1);
    markEvent(state.recorder, 'crew', 'LOADED');
  }
  const adv = advanceStageIfComplete(state, sortie);
  if (adv.completedSortie) {
    return { event: 'sortie-complete', landing, damage, advanced: adv.advanced };
  }
  state.takeoffTimer = 2.7;
  state.callout = { text: 'TOUCHDOWN', sub: 'LOADED - CLIMB OUT FOR NEXT STAGE', tone: 'amber', ttl: 2.8 };
  return { event: 'landed', landing, damage, advanced: adv.advanced };
}

export function stepFlight(state, dt, input = {}, sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0)) {
  if (state.shotHold) {
    state.animTime = (state.animTime ?? 0) + dt;
    tickCallouts(state, dt);
    tickRadio(state, dt);
    return { events: [] };
  }
  if (state.paused) return { events: [] };
  if (state.decision) {
    tickCallouts(state, dt);
    tickRadio(state, dt);
    return { events: ['decision'] };
  }
  if (state.crashed) return { events: ['crashed'] };
  state.time = (state.time ?? 0) + dt;
  state.animTime = (state.animTime ?? 0) + dt;
  advanceClock(state, dt);
  if (state.landfallSec <= 0) {
    state.crashed = true;
    state.crashReason = 'caught by the storm wall';
    investigateCrash(state, 'caught by the storm wall at landfall');
    return { events: ['caught'] };
  }
  if (state.takeoffTimer > 0) {
    state.takeoffTimer -= dt;
    tickCallouts(state, dt);
    tickRadio(state, dt);
    if (state.takeoffTimer <= 0) takeoffReset(state, sortie);
    return { events: ['takeoff'] };
  }
  const pitchInput = (input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0);
  const targetPitch = pitchInput * FLIGHT.pitchMaxDeg;
  state.pitchDeg = clamp((state.pitchDeg ?? 0) + clamp(targetPitch - (state.pitchDeg ?? 0), -28 * dt, 28 * dt), -FLIGHT.pitchMaxDeg, FLIGHT.pitchMaxDeg);
  updateSpeed(state, dt, input);
  updateTurn(state, dt, input);
  const engine = engineHealthState(state);
  const floats = floatStatus(state);
  state.asymmetricPull = engine.asymmetricPull;
  state.headingDeg = ((state.headingDeg ?? 0) - engine.asymmetricPull * 7 * dt + floats.pull * 3.5 * dt + 360) % 360;
  const rad = (state.headingDeg * Math.PI) / 180;
  state.xNm = (state.xNm ?? 0) + ((state.speedKt ?? 0) * Math.sin(rad) * dt) / 3600;
  state.yNm = (state.yNm ?? 0) + ((state.speedKt ?? 0) * Math.cos(rad) * dt) / 3600;
  updateRoutePosition(state, sortie);
  const gust = updateGustCells(state, dt, sortie);
  const down = updateDowndraughts(state, dt, sortie);
  state.downdraughtFpm = Math.round(down.vsPush);
  if (gust.callout) state.gustCallout = gust.callout;
  if (down.callout) state.downdraughtCallout = down.callout;
  const pitchVs = (state.pitchDeg ?? 0) * 46 + ((state.throttle ?? 50) - 50) * 2.0;
  state.vsFpm = pitchVs + gust.vsPush + down.vsPush;
  const stallState = applyStallEffects(state, dt);
  if (stallState.stall) state.vsFpm -= 380;
  state.bankDeg = clamp((state.bankDeg ?? 0) + gust.bankPush * dt, -FLIGHT.bankMaxDeg, FLIGHT.bankMaxDeg);
  state.altFt = clamp((state.altFt ?? 0) + (state.vsFpm / 60) * dt, 0, 6000);
  if (state.altFt <= 0 && !state.onGround) {
    const nearRunway = (sortie.routeLengthNm - (state.routeDistNm ?? 0)) < 0.5;
    if (nearRunway) {
      const res = attemptLanding(state, sortie);
      if (res.event) return { events: [res.event], landing: res.landing };
    } else {
      state.crashed = true;
      state.crashReason = 'water impact';
      state.airframe = 0;
      investigateCrash(state, 'water impact outside the sea lane');
      return { events: ['crash'] };
    }
  }
  const onSpeed = isOnSpeed(state, sortie);
  const clean = cleanTurnCheck(state, dt, onSpeed);
  if (clean.cleanTurn) {
    const streak = addStreak(state, 1);
    state.cleanTurns = (state.cleanTurns ?? 0) + 1;
    state.cleanTurnsTotal = (state.cleanTurnsTotal ?? 0) + 1;
    addScore(state, cleanTurnAward(), 'clean turn');
    state.callout = { text: 'CLEAN TURN', sub: `${clean.bank}\u00b0 BANK - BALL CENTRED`, tone: 'green', ttl: 2.8 };
    markEvent(state.recorder, 'clean-turn', 'CLEAN TURN');
    if (streak.tier.index >= 3) state.ladderFlash = { text: `${streak.tier.name}!`, sub: `x${streak.tier.target}`, ttl: 3.4 };
  }
  const targetEvents = updateTargets(state, sortie, dt);
  const missionEvents = updateMissionEvents(state, sortie, dt, Boolean(input.action));
  const adv = advanceStageIfComplete(state, sortie);
  if (adv.completedSortie) {
    return { events: ['sortie-complete'], targetEvents, missionEvents };
  }
  const distToRunway = sortie.routeLengthNm - (state.routeDistNm ?? 0);
  const wantLand = Boolean(input.confirm || input.action);
  if (!state.onGround && distToRunway <= 0.34 && (state.altFt ?? 0) <= 230 && (wantLand || distToRunway <= 0.1)) {
    const res = attemptLanding(state, sortie);
    if (res.event) return { events: [res.event], landing: res.landing, targetEvents, missionEvents };
  }
  state.fuelKg = Math.max(0, (state.fuelKg ?? 0) - (burnKgPerMin(state) / 60) * dt);
  if (state.fuelKg <= 0) {
    state.crashed = true;
    state.crashReason = 'dry tanks';
    investigateCrash(state, 'dry tanks before landing');
    return { events: ['dry'] };
  }
  if (engine.hot && (state.throttle ?? 0) > 80) {
    degradeEngine(state, engine.hotRight ? 'right' : 'left', 0.4 * dt);
  }
  if ((state.airframe ?? 100) <= 0) {
    state.crashed = true;
    state.crashReason = 'airframe 0%';
    investigateCrash(state, 'airframe failed');
    return { events: ['crash'] };
  }
  state.recordTimer = (state.recordTimer ?? 0) + dt;
  if (state.recordTimer >= 0.25) {
    state.recordTimer = 0;
    recordSample(state.recorder, state, state.time);
  }
  tickCallouts(state, dt);
  tickRadio(state, dt);
  return {
    events: [...targetEvents.map((event) => event.kind), ...missionEvents.map((event) => event.type)],
    targetEvents,
    missionEvents,
  };
}

export function flightSnapshot(state) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  const engine = engineHealthState(state);
  const floats = floatStatus(state);
  return {
    sortie: sortie.name,
    altFt: Math.round(state.altFt ?? 0),
    speedKt: Math.round(state.speedKt ?? 0),
    headingDeg: Math.round(state.headingDeg ?? 0),
    vsFpm: Math.round(state.vsFpm ?? 0),
    bankDeg: Math.round(state.bankDeg ?? 0),
    throttle: Math.round(state.throttle ?? 0),
    fuelKg: Math.round(state.fuelKg ?? 0),
    stallKt: Math.round(stallSpeedFor(state)),
    onSpeed: isOnSpeed(state, sortie),
    ladder: ladderNameFor(state.streak ?? 0),
    engine,
    floats,
  };
}
