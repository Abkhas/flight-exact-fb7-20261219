// Boot and the one loop. ?shot=cover|cockpit|turnaround|debrief stages the four demo states;
// otherwise the game runs a live campaign with keyboard and mouse.

import { STEP, VIEW } from './config.js';
import { COUNTS, countsHealthy } from './counts.js';
import {
  createCampaign, startNewCampaign, beginSortie, recordSortieResult, rescuedForSortie,
} from './campaign.js';
import { getSortie } from './sortieBoard.js';
import { createRenderer } from './renderer.js';
import { createInput } from './inputMap.js';
import { createSoundEngine } from './soundEngine.js';
import { buildShot } from './shotDirector.js';
import { stepFlight } from './flightModel.js';
import { throttleLabel } from './throttleDiscipline.js';
import { bingoKgFor } from './fuelPlanner.js';
import { buildBingoDecision, resolveBingoDecision } from './bingoDecision.js';
import { maybeCreateGoAround, resolveGoAroundDecision } from './sortieDecisions.js';
import { applyTurnaround, rerollRefit, restCrewAction } from './turnaroundEconomy.js';
import { turnaroundHit } from './turnaroundView.js';
import { debriefHit } from './debriefView.js';
import { evaluateFeats, ensureFeats } from './featLedger.js';
import {
  loadCampaign, saveCampaign, hasSave, writeBest, serializeCampaign,
} from './saveSlots.js';
import { aggregateRefitEffects, createRefitDeck, drawRefit } from './refitCatalog.js';
import { runSelfTest } from './selfTest.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 9;
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const sound = createSoundEngine();

const SHOT_ALIASES = { '0': 'cover', '1': 'cockpit', '2': 'turnaround', '3': 'debrief' };

function announce(text) {
  if (status) status.textContent = text;
}

function mergeSave(state, data) {
  Object.assign(state, data);
  state.featsEarned = ensureFeats(state);
  state.refitsOwned = data.refitsOwned ?? [];
  state.refitDeck = Array.isArray(data.refitDeck) ? data.refitDeck : createRefitDeck(state.seed ?? 9, state.refitsOwned);
  state.refitEffects = aggregateRefitEffects(state.refitsOwned);
  if (!state.refitOffered) state.refitOffered = drawRefit(state.refitDeck, state.refitsOwned)?.id ?? null;
  state.paused = false;
  state.decision = null;
  state.callout = null;
  state.radio = null;
  state.shotHold = false;
  state.mode = 'campaign';
  return state;
}

function retryCurrentSortie(state) {
  if (state.preSortieSnapshot) {
    const snapshot = JSON.parse(JSON.stringify(state.preSortieSnapshot));
    mergeSave(state, snapshot);
    beginSortie(state, Math.min(state.sortiesFlown ?? 0, 8));
    return;
  }
  startNewCampaign(state, state.seed ?? 9);
}

function continueCampaign(state) {
  const data = loadCampaign(1);
  if (!data || (data.sortiesFlown ?? 0) >= 9) {
    startNewCampaign(state, state.seed ?? 9);
    return;
  }
  mergeSave(state, data);
  beginSortie(state, Math.min(state.sortiesFlown ?? 0, 8));
}

function goTitle(state) {
  state.screen = 'title';
  state.phase = 'title';
  state.paused = false;
  state.decision = null;
  state.crashed = false;
  state.shotHold = false;
  state.animTime = 0;
  announce('GLASS HARBOR. Press Enter or click to fly.');
}

function rampCaught(state) {
  beginSortie(state, Math.min(state.sortiesFlown ?? 0, 8));
  state.crashed = true;
  state.crashReason = 'caught by the storm wall on the ramp';
  sound.beep('crash');
}

function resolveDecision(state, choice) {
  if (!state.decision) return;
  if (state.decision.type === 'bingo') resolveBingoDecision(state, choice);
  else resolveGoAroundDecision(state, choice);
  sound.beep('pick');
}

function handleTitle(state, input) {
  const click = input.takeClick();
  if (input.consumePress('Enter') || input.consumePress('Space') || click) {
    sound.unlock();
    if (hasSave(1)) continueCampaign(state);
    else startNewCampaign(state, state.seed ?? 9);
    announce('Sortie one. Check ride.');
  }
}

function handleFlight(state, input, dt) {
  const sortie = state.sortie ?? getSortie(state.sortieIndex ?? 0);
  if (state.crashed) {
    if (input.consumePress('KeyR')) { retryCurrentSortie(state); return; }
    if (input.consumePress('KeyS')) { startNewCampaign(state, state.seed ?? 9); return; }
    if (input.consumePress('Escape')) { goTitle(state); return; }
    return;
  }
  if (input.consumePress('KeyP')) { state.paused = !state.paused; return; }
  if (state.paused) {
    if (input.consumePress('Escape')) { state.paused = false; goTitle(state); }
    return;
  }
  if (input.consumePress('KeyC')) state.view = state.view === 'chase' ? 'cockpit' : 'chase';
  if (input.consumePress('KeyM')) state.showChart = !state.showChart;
  if (input.consumePress('KeyG')) {
    state.gearDown = !state.gearDown;
    state.callout = { text: state.gearDown ? 'GEAR DOWN' : 'GEAR UP', sub: state.gearDown ? 'WHEELS DOWN' : 'HULL CLEAN FOR WATER', tone: 'amber', ttl: 2.2 };
  }
  if (input.consumePress('KeyL')) {
    state.flaps = ((state.flaps ?? 0) + 1) % 3;
    state.callout = { text: `FLAPS ${state.flaps}`, sub: state.flaps === 0 ? 'CLEAN WING' : state.flaps === 1 ? 'TAKE-OFF' : 'LANDING', tone: 'amber', ttl: 2.2 };
  }
  if (input.consumePress('KeyB')) state.brakes = !state.brakes;
  if (input.consumePress('Escape')) { goTitle(state); return; }
  if (state.decision) {
    if (input.consumePress('Digit1')) { resolveDecision(state, 1); return; }
    if (input.consumePress('Digit2')) { resolveDecision(state, 2); return; }
    return;
  }
  const fi = input.flightInput();
  const result = stepFlight(state, dt, fi, sortie);
  state.throttleLabel = throttleLabel(state);
  if (!state.decision && !state.bingoChoice && state.fuelKg <= bingoKgFor(state) && (state.routeDistNm ?? 0) > 0.5) {
    state.decision = buildBingoDecision(state);
    sound.beep('warning');
  }
  if (!state.decision) {
    const goAround = maybeCreateGoAround(state, sortie);
    if (goAround) sound.beep('warning');
  }
  const events = result.events ?? [];
  if (events.includes('ring') || events.includes('gate')) sound.beep('ring');
  if (events.includes('flare') || events.includes('drop')) sound.beep('pick');
  if (events.includes('landed')) sound.beep('landing');
  if (events.includes('crash') || events.includes('dry') || events.includes('caught')) sound.beep('crash');
  if (events.includes('sortie-complete')) {
    const landing = result.landing ?? state.lastLanding;
    state.lastSortieDamage = Math.round(landing?.damage ?? 0);
    const rescued = rescuedForSortie(state, sortie);
    recordSortieResult(state, { grade: landing?.grade ?? 'C', rescued, damage: state.lastSortieDamage, landing });
    state.best = Math.max(state.best ?? 0, state.score ?? 0);
    writeBest(state.best);
    evaluateFeats(state);
    saveCampaign(state, 1);
    state.screen = state.sortiesFlown >= 9 ? 'debrief-final' : 'debrief-sortie';
    state.phase = 'debrief';
    state.paused = false;
    sound.beep('landing');
    announce(`Sortie complete. ${state.sortiesFlown} of 9 flown.`);
  }
}

function handleSortieDebrief(state, input) {
  const click = input.takeClick();
  if (input.consumePress('Enter') || click) {
    state.screen = 'turnaround';
    state.phase = 'turnaround';
    state.paused = false;
    if (!state.refitOffered) state.refitOffered = drawRefit(state.refitDeck, state.refitsOwned)?.id ?? null;
    saveCampaign(state, 1);
    sound.beep('pick');
    announce('Turnaround. Pick one of three.');
    return;
  }
  if (input.consumePress('KeyR')) { retryCurrentSortie(state); return; }
  if (input.consumePress('Escape')) { goTitle(state); return; }
}

function handleTurnaround(state, input) {
  const click = input.takeClick();
  if (input.consumePress('Escape')) { goTitle(state); return; }
  if (input.consumePress('KeyR')) {
    const result = rerollRefit(state);
    if (result) {
      sound.beep('pick');
      if (state.landfallSec <= 0) rampCaught(state);
    }
    return;
  }
  if (input.consumePress('KeyT')) {
    restCrewAction(state);
    sound.beep('pick');
    if (state.landfallSec <= 0) rampCaught(state);
    return;
  }
  let action = null;
  if (input.consumePress('Digit1')) action = 'refuel';
  else if (input.consumePress('Digit2')) action = 'repair';
  else if (input.consumePress('Digit3')) action = 'refit';
  else if (click) {
    const hit = turnaroundHit(click.x, click.y);
    if (hit === 'rest') {
      restCrewAction(state);
      sound.beep('pick');
      if (state.landfallSec <= 0) rampCaught(state);
      return;
    }
    if (hit === 'reroll') {
      const result = rerollRefit(state);
      if (result) sound.beep('pick');
      if (state.landfallSec <= 0) rampCaught(state);
      return;
    }
    action = hit;
  }
  if (!action) return;
  applyTurnaround(state, action);
  evaluateFeats(state);
  sound.beep('pick');
  if (state.landfallSec <= 0) {
    rampCaught(state);
    return;
  }
  saveCampaign(state, 1);
  beginSortie(state, state.sortiesFlown);
  announce(`Sortie ${state.sortieIndex + 1}. ${state.sortie?.name ?? ''}.`);
}

function handleFinalDebrief(state, input) {
  const click = input.takeClick();
  let action = click ? debriefHit(click.x, click.y) : null;
  if (input.consumePress('KeyR')) action = 'again';
  if (input.consumePress('KeyS')) action = 'same';
  if (input.consumePress('Escape')) action = 'hangar';
  if (action === 'again' || action === 'same') {
    startNewCampaign(state, state.seed ?? 9);
    sound.beep('pick');
    announce('New campaign.');
  } else if (action === 'hangar') {
    goTitle(state);
  }
}

function runLive() {
  const state = createCampaign(seed);
  state.screen = 'title';
  state.phase = 'title';
  state.animTime = 0;
  window.__GLASS_HARBOR__ = {
    state,
    counts: COUNTS,
    countsHealthy: countsHealthy(),
    startNewCampaign: () => startNewCampaign(state, state.seed ?? 9),
    buildShot,
  };
  const input = createInput(canvas);
  sound.setEnabled(state.soundOn);
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    if (input.consumePress('KeyN')) {
      state.soundOn = !state.soundOn;
      sound.setEnabled(state.soundOn);
      sound.unlock();
    }
    if (state.screen === 'title') {
      state.animTime = (state.animTime ?? 0) + dt;
      handleTitle(state, input);
    } else if (state.screen === 'flight') {
      handleFlight(state, input, dt);
    } else if (state.screen === 'debrief-sortie') {
      state.animTime = (state.animTime ?? 0) + dt;
      handleSortieDebrief(state, input);
    } else if (state.screen === 'turnaround') {
      state.animTime = (state.animTime ?? 0) + dt;
      handleTurnaround(state, input);
    } else if (state.screen === 'debrief-final') {
      state.animTime = (state.animTime ?? 0) + dt;
      handleFinalDebrief(state, input);
    }
    renderer.draw(state, input.pointer);
    input.endFrame();
    sound.update(state);
  }
  announce('GLASS HARBOR. Press Enter or click to fly.');
  requestAnimationFrame(frame);
}

function runShot(shotName) {
  const state = buildShot(shotName);
  state.animTime = 2.2;
  window.__GLASS_HARBOR__ = { state, counts: COUNTS, countsHealthy: countsHealthy(), mode: 'shot', shot: shotName };
  window.__shotName = shotName;
  let frames = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (state.screen === 'flight') stepFlight(state, STEP, {}, state.sortie ?? getSortie(state.sortieIndex ?? 0));
    else state.animTime = (state.animTime ?? 0) + STEP;
    renderer.draw(state, null);
    frames += 1;
    if (frames >= 2) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

async function runTests() {
  const result = await runSelfTest();
  window.__testResult = result;
  announce(JSON.stringify(result));
  renderer.draw(createCampaign(seed), null);
}

if (params.get('test') === '1') {
  runTests();
} else if (shotParam) {
  const name = SHOT_ALIASES[shotParam] ?? shotParam;
  runShot(name);
} else {
  runLive();
}
