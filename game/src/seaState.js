// Sea state: swell height, whitecaps, wave phase and the sea's colour under the front.
// The renderer uses these values; the flight model uses swell for water landings.

import { clamp, round } from './config.js';
import { frontForState, frontPhaseForState, effectiveGustKt } from './stormFronts.js';

export function swellHeightM(state) {
  const front = frontForState(state);
  const phase = frontPhaseForState(state);
  const gust = effectiveGustKt(state);
  return round(0.35 + front.id * 0.35 + (phase - 1) * 0.22 + gust * 0.012, 2);
}

export function whitecapAmount(state) {
  const gust = effectiveGustKt(state);
  return clamp((gust - 8) / 30, 0.12, 0.95);
}

export function seaPhase(state, t) {
  const speed = 0.55 + (state.gustKt ?? 12) * 0.012;
  return (t * speed) % (Math.PI * 2);
}

export function waveOffset(t, index, phase = 0) {
  return Math.sin(t * 1.35 + index * 1.71 + phase) * 0.5 + Math.sin(t * 0.73 + index * 0.57) * 0.5;
}

export function seaColor(state) {
  const front = frontForState(state);
  if (front.id === 2) return { deep: '#072f3d', mid: '#0c4d5d', light: '#1c7f88', crest: '#c8e6df' };
  if (front.id === 1) return { deep: '#08394a', mid: '#0f5a6a', light: '#2a8f96', crest: '#d8efe6' };
  return { deep: '#0a4252', mid: '#126575', light: '#2c999d', crest: '#e3f3e9' };
}

export function seaStateSummary(state) {
  return {
    swellM: swellHeightM(state),
    whitecaps: round(whitecapAmount(state), 2),
    phase: round(seaPhase(state, state.animTime ?? 0), 2),
    color: seaColor(state),
  };
}

export function swellForLanding(state) {
  return clamp(swellHeightM(state) * 0.18, 0.05, 0.4);
}
