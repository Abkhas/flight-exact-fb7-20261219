// Stall speed, buffet, overspeed shake and the control-authority feel.
// Control authority scales with airspeed so the boat answers at every speed.

import { FLIGHT, clamp } from './config.js';
import { stallSpeedFor } from './fuelPlanner.js';

export function stallSpeed(state) {
  return stallSpeedFor(state);
}

export function isStalled(state) {
  return (state.speedKt ?? 0) < stallSpeed(state);
}

export function isOverspeed(state) {
  return (state.speedKt ?? 0) > 124;
}

export function buffetAmount(state) {
  const speed = state.speedKt ?? 0;
  const stall = stallSpeed(state);
  if (speed < stall) return clamp(1 + (stall - speed) / 10, 1, 2.2);
  if (speed < stall + 7) return clamp((stall + 7 - speed) / 7, 0, 1);
  if (speed > 124) return clamp((speed - 124) / 10, 0, 1.2);
  return 0;
}

export function controlAuthority(state) {
  const speed = state.speedKt ?? 80;
  return clamp(0.45 + speed / 150, 0.45, 1.15);
}

export function applyStallEffects(state, dt) {
  const stall = isStalled(state);
  if (stall) {
    state.vsFpm = (state.vsFpm ?? 0) - 620 * dt;
    state.speedKt = Math.max(FLIGHT.minSpeedKt, (state.speedKt ?? 0) - 5.5 * dt);
    state.bankDeg = (state.bankDeg ?? 0) + Math.sin((state.time ?? 0) * 11) * 18 * dt;
    state.stalled = true;
  } else {
    state.stalled = false;
  }
  state.overspeed = isOverspeed(state);
  state.buffet = buffetAmount(state);
  return { stall, overspeed: state.overspeed, buffet: state.buffet };
}

export function speedState(state) {
  return {
    speedKt: Math.round(state.speedKt ?? 0),
    stallKt: Math.round(stallSpeed(state)),
    stalled: isStalled(state),
    overspeed: isOverspeed(state),
    buffet: buffetAmount(state),
    authority: controlAuthority(state),
  };
}
