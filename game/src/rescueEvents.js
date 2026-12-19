// Mission markers and in-world rescue actions: flares, crate drops, fog search, escort.
// SPACE triggers the nearest marker; crossing a marker also triggers it when safe.

import { addScore } from './scoreLedger.js';
import { incrementGoal } from './missionGoals.js';
import { markEvent } from './touchdownRecorder.js';
import { say } from './radioScript.js';

export function createMissionMarkers(sortie) {
  const markers = [];
  const length = sortie.routeLengthNm ?? 3;
  if (sortie.id === 3) {
    for (let i = 0; i < 5; i += 1) {
      markers.push({ id: `flare-${i}`, type: 'flare', distNm: length * (0.14 + i * 0.15), done: false, label: `FLEET ${i + 1}` });
    }
  }
  if (sortie.id === 6) {
    for (let i = 0; i < 4; i += 1) {
      markers.push({ id: `drop-${i}`, type: 'drop', distNm: length * (0.16 + i * 0.17), done: false, label: `MARKER ${i + 1}` });
    }
  }
  if (sortie.id === 5) {
    markers.push({ id: 'search-0', type: 'search', distNm: length * 0.42, done: false, label: 'BA SAU' });
    markers.push({ id: 'escort-0', type: 'escort', distNm: length * 0.72, done: false, label: 'ESCORT' });
  }
  if (sortie.id === 7 || sortie.id === 9) {
    markers.push({ id: `flare-pier-${sortie.id}`, type: 'flare', distNm: 0.42, done: false, label: 'PIER 3' });
  }
  return markers;
}

export function ensureMissionMarkers(state, sortie) {
  if (!Array.isArray(state.missionMarkers) || state.missionMarkers.length === 0) {
    state.missionMarkers = createMissionMarkers(sortie);
  }
  return state.missionMarkers;
}

export function updateMissionEvents(state, sortie, dt, actionPressed = false) {
  const markers = ensureMissionMarkers(state, sortie);
  const routeDist = state.routeDistNm ?? 0;
  const events = [];
  state.flares ??= [];
  state.drops ??= [];
  for (const marker of markers) {
    if (marker.done) continue;
    const distance = Math.abs(marker.distNm - routeDist);
    if (marker.type === 'flare') {
      const near = distance <= 0.16 || (actionPressed && distance <= 0.34);
      if (near) {
        marker.done = true;
        state.flares.push({ id: marker.id, age: 0, x: 0.5 + Math.sin(marker.distNm * 9) * 0.12, label: marker.label });
        state.flaresThisSortie = (state.flaresThisSortie ?? 0) + 1;
        incrementGoal(state, 'flare', 1);
        addScore(state, 1500, 'flare');
        state.callout = { text: 'FLARE AWAY', sub: `${marker.label} LIT`, tone: 'amber', ttl: 2.8 };
        markEvent(state.recorder, 'flare', marker.label);
        events.push({ type: 'flare', marker });
      }
    } else if (marker.type === 'drop') {
      const slowEnough = (state.speedKt ?? 0) <= 90;
      const near = distance <= 0.15 || (actionPressed && distance <= 0.32);
      if (near && slowEnough) {
        marker.done = true;
        state.drops.push({ id: marker.id, age: 0, splash: 0, label: marker.label });
        state.dropsThisSortie = (state.dropsThisSortie ?? 0) + 1;
        incrementGoal(state, 'drop', 1);
        addScore(state, 1500, 'crate drop');
        state.callout = { text: 'CRATE AWAY', sub: `${marker.label} - SPLASH`, tone: 'green', ttl: 2.8 };
        markEvent(state.recorder, 'drop', marker.label);
        events.push({ type: 'drop', marker });
      } else if (actionPressed && distance <= 0.32 && !slowEnough) {
        state.callout = { text: 'TOO FAST', sub: 'DROP UNDER 90 KT', tone: 'red', ttl: 2.4 };
      }
    } else if (marker.type === 'search') {
      if (routeDist >= marker.distNm) {
        marker.done = true;
        state.searchDone = true;
        incrementGoal(state, 'search', 1);
        addScore(state, 2000, 'fog search');
        state.callout = { text: 'JUNK SIGHTED', sub: 'BA SAU - FOG BANK', tone: 'amber', ttl: 3.2 };
        say(state, 'basau', 'Hai Au 07, Ba Sau here. We see your mast light. Lead us home.', 8);
        markEvent(state.recorder, 'search', 'BA SAU');
        events.push({ type: 'search', marker });
      }
    } else if (marker.type === 'escort') {
      if (routeDist >= marker.distNm) {
        marker.done = true;
        state.escortDone = true;
        incrementGoal(state, 'escort', 1);
        addScore(state, 2000, 'escort');
        state.callout = { text: 'ESCORT COMPLETE', sub: 'BA SAU SAFE', tone: 'green', ttl: 3.0 };
        markEvent(state.recorder, 'escort', 'BA SAU');
        events.push({ type: 'escort', marker });
      }
    }
  }
  for (const flare of state.flares) flare.age += dt;
  state.flares = state.flares.filter((flare) => flare.age < 3.2);
  for (const drop of state.drops) {
    drop.age += dt;
    drop.splash = Math.min(1, drop.age / 1.2);
  }
  state.drops = state.drops.filter((drop) => drop.age < 2.4);
  return events;
}

export function missionMarkerSummary(state) {
  const markers = state.missionMarkers ?? [];
  return {
    total: markers.length,
    done: markers.filter((marker) => marker.done).length,
    flares: state.flaresThisSortie ?? 0,
    drops: state.dropsThisSortie ?? 0,
    search: Boolean(state.searchDone),
    escort: Boolean(state.escortDone),
  };
}
