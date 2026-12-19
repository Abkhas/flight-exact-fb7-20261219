// Bank, turn rate, ball slip and CLEAN TURN detection.
// A clean turn is 15-30 degrees of bank, ball centred, held for 1.15 seconds.

import { FLIGHT, clamp } from './config.js';
import { controlAuthority } from './stallAndBuffet.js';

export function turnRateDegPerSec(state) {
  const bank = (state.bankDeg ?? 0) * Math.PI / 180;
  const speed = Math.max(40, state.speedKt ?? 80);
  return (1091 * Math.tan(bank)) / speed;
}

export function ballOffset(state) {
  // Ball sits opposite the slip: uncommanded bank changes and asymmetric thrust push it.
  const rate = state.bankRate ?? 0;
  const asym = state.asymmetricPull ?? 0;
  return clamp(-rate / 32 - asym * 0.55, -1, 1);
}

export function ballCentered(state) {
  return Math.abs(ballOffset(state)) < 0.34;
}

export function updateTurn(state, dt, input = {}) {
  const authority = controlAuthority(state);
  const rollInput = (input.rollRight ? 1 : 0) - (input.rollLeft ? 1 : 0);
  const prevBank = state.bankDeg ?? 0;
  // A/D roll the boat and releasing the key holds the bank; roll opposite to level out.
  // This lets the pilot hold the 15-30 degree clean-turn band instead of snapping to 0 or 34.
  const rate = 52 * authority;
  const targetBank = rollInput === 0 ? prevBank : clamp(prevBank + rollInput * rate * dt, -FLIGHT.bankMaxDeg, FLIGHT.bankMaxDeg);
  const delta = clamp(targetBank - prevBank, -rate * dt, rate * dt);
  state.bankDeg = clamp(prevBank + delta, -FLIGHT.bankMaxDeg, FLIGHT.bankMaxDeg);
  state.bankRate = dt > 0 ? (state.bankDeg - prevBank) / dt : 0;
  if (input.rollLeft || input.rollRight) state.bankHeldFor = (state.bankHeldFor ?? 0) + dt;
  else state.bankHeldFor = 0;
  const turn = turnRateDegPerSec(state);
  state.turnRate = turn;
  state.headingDeg = ((state.headingDeg ?? 0) + turn * dt + 360) % 360;
  state.ball = ballOffset(state);
  return { bankDeg: state.bankDeg, turnRate: turn, ball: state.ball };
}

export function cleanTurnCheck(state, dt, onSpeed = true) {
  const bank = Math.abs(state.bankDeg ?? 0);
  const inBand = bank >= FLIGHT.cleanTurnBankMin && bank <= FLIGHT.cleanTurnBankMax;
  const centered = ballCentered(state);
  const steady = Math.abs(state.bankRate ?? 0) < 5.5;
  if (inBand && centered && steady && onSpeed && !state.stalled) {
    state.turnHold = (state.turnHold ?? 0) + dt;
    if (state.turnHold >= FLIGHT.cleanTurnHoldSec) {
      state.turnHold = 0;
      state.lastCleanTurn = { bank: Math.round(bank), ball: 'BALL CENTRED', t: state.time ?? 0 };
      return { cleanTurn: true, bank: Math.round(bank), ball: 'BALL CENTRED' };
    }
  } else {
    state.turnHold = 0;
  }
  return { cleanTurn: false, bank: Math.round(bank), ball: centered ? 'BALL CENTRED' : 'BALL OFF CENTRE' };
}

export function turnCoordinatorState(state) {
  return {
    bankDeg: Math.round(state.bankDeg ?? 0),
    turnRate: Math.round((state.turnRate ?? 0) * 10) / 10,
    ball: ballOffset(state),
    centered: ballCentered(state),
    turnHold: state.turnHold ?? 0,
  };
}
