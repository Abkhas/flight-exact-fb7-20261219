// Chu Tu and two hands: stamina, fatigue and repair quality.
// Back-to-back repairs tire the crew; a tired repair costs +3 min and has a 65% chance
// of a full patch. Resting them costs a turnaround slot.

import { CAMPAIGN, clamp } from './config.js';

export function crewFatigue(state) {
  const max = CAMPAIGN.crewMaxStamina;
  const stamina = clamp(state.crewStamina ?? max, 0, max);
  const tired = stamina <= 2;
  return {
    stamina,
    max,
    pips: Array.from({ length: max }, (_, i) => i < stamina),
    tired,
    nextRepairPenaltyMin: tired ? CAMPAIGN.repairFatiguePenaltyMin : 0,
    qualityChance: tired ? 0.65 : 1,
    note: tired ? 'CREW TIRED - NEXT REPAIR +3 MIN, 65% FULL PATCH' : 'CREW READY',
  };
}

export function applyCrewWork(state, action) {
  const cost = action === 'repair' ? 2 : 1;
  state.crewStamina = clamp((state.crewStamina ?? CAMPAIGN.crewMaxStamina) - cost, 0, CAMPAIGN.crewMaxStamina);
  return crewFatigue(state);
}

export function restCrew(state) {
  state.crewStamina = CAMPAIGN.crewMaxStamina;
  return { ...crewFatigue(state), costMin: CAMPAIGN.restCrewMin };
}

export function crewQuote(state, sortieIndex = 0) {
  if (state.crewQuoteOverride) return state.crewQuoteOverride;
  const fatigue = crewFatigue(state);
  if (fatigue.tired) return 'Two patches in a row, Linh. My hands are slowing down. Give us a minute or take the risk.';
  if (sortieIndex >= 8) return 'Last turnaround. I can top the tanks, patch the float, or fit one more trick. The wall takes the rest.';
  return 'I can fill the tanks or patch the left float, Linh. Not both - the sky won\'t wait.';
}

export function crewPips(state) {
  return crewFatigue(state).pips;
}

export function crewSummary(state) {
  const fatigue = crewFatigue(state);
  return {
    ...fatigue,
    quote: crewQuote(state),
    restCostMin: CAMPAIGN.restCrewMin,
  };
}
