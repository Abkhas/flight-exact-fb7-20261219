// The refit deck: 18 cards in 6 families of 3 tiers, synergy pairs, and the draw pile.
// The turnaround's REFIT card draws from this deck without replacement.

import { createRandom, shuffle } from './seededRandom.js';

export const REFIT_FAMILIES = Object.freeze([
  { id: 'long-legs', name: 'LONG LEGS', index: 1, color: '#2b8c8c', icon: 'legs' },
  { id: 'storm-eyes', name: 'STORM EYES', index: 2, color: '#e0a33a', icon: 'eye' },
  { id: 'hull-plating', name: 'HULL PLATING', index: 3, color: '#4f7ea8', icon: 'hull' },
  { id: 'engine-care', name: 'ENGINE CARE', index: 4, color: '#c45b3f', icon: 'engine' },
  { id: 'light-airframe', name: 'LIGHT AIRFRAME', index: 5, color: '#7a9e55', icon: 'feather' },
  { id: 'rescue-rig', name: 'RESCUE RIG', index: 6, color: '#b24c6a', icon: 'hoist' },
]);

export const REFIT_CARDS = Object.freeze([
  {
    id: 'lean-mixture', family: 'long-legs', tier: 1, name: 'LEAN MIXTURE', rarity: 'COMMON',
    desc: 'Burn 8% less at cruise', effects: { burnMult: 0.92 }, consequence: 'Bingo moves 18 kg earlier',
  },
  {
    id: 'cruise-prop', family: 'long-legs', tier: 2, name: 'CRUISE PROP', rarity: 'COMMON',
    desc: 'Burn 5% less above 80 kt', effects: { burnMult: 0.95, cruiseBonus: 0.05 }, consequence: 'Long legs hold speed easier',
  },
  {
    id: 'long-range-tanks', family: 'long-legs', tier: 3, name: 'LONG RANGE TANKS', rarity: 'UNCOMMON',
    desc: '+12% fuel capacity, +0.4 NM range', effects: { fuelCapMult: 1.12, rangeBonusNm: 0.4 }, consequence: 'Bingo moves 22 kg later',
  },
  {
    id: 'weather-eye', family: 'storm-eyes', tier: 1, name: 'WEATHER EYE', rarity: 'COMMON',
    desc: 'Gusts 4% softer; calls 1 s earlier', effects: { gustSoften: 0.04, callEarly: 1 }, consequence: 'Gust cells hit softer',
  },
  {
    id: 'gust-radar', family: 'storm-eyes', tier: 2, name: 'GUST RADAR', rarity: 'UNCOMMON',
    desc: 'Gusts 7% softer; calls 2 s earlier', effects: { gustSoften: 0.07, callEarly: 2 }, consequence: 'Downdraughts called earlier',
  },
  {
    id: 'storm-eyes', family: 'storm-eyes', tier: 3, name: 'STORM EYES', rarity: 'RARE',
    desc: 'Gusts 10% softer; wall calls 3 s earlier', effects: { gustSoften: 0.10, callEarly: 3 }, consequence: 'Wall reads on the glass',
  },
  {
    id: 'patch-kit', family: 'hull-plating', tier: 1, name: 'PATCH KIT', rarity: 'COMMON',
    desc: 'Hull +8%; hard landings cost 10% less', effects: { hullBonus: 8, landingDamageMult: 0.9 }, consequence: 'Hull takes the first hit',
  },
  {
    id: 'keel-plate', family: 'hull-plating', tier: 2, name: 'KEEL PLATE', rarity: 'COMMON',
    desc: 'Hull +12%; water landings safe to 50% float', effects: { hullBonus: 12, waterSafeThreshold: 0.5 }, consequence: 'Water landings stay safe',
  },
  {
    id: 'double-skin', family: 'hull-plating', tier: 3, name: 'DOUBLE SKIN', rarity: 'UNCOMMON',
    desc: 'Hull +16%; damage taken -12%', effects: { hullBonus: 16, damageMult: 0.88 }, consequence: 'Airframe lasts longer',
  },
  {
    id: 'clean-plugs', family: 'engine-care', tier: 1, name: 'CLEAN PLUGS', rarity: 'COMMON',
    desc: 'Engines +8%; thrust down 4% less', effects: { engineBonus: 8, thrustLossMult: 0.96 }, consequence: 'Right engine pulls harder',
  },
  {
    id: 'cooling-vanes', family: 'engine-care', tier: 2, name: 'COOLING VANES', rarity: 'COMMON',
    desc: 'Engines +10%; hot-engine risk halved', effects: { engineBonus: 10, heatMult: 0.5 }, consequence: 'Long climbs stay cool',
  },
  {
    id: 'twin-mag', family: 'engine-care', tier: 3, name: 'TWIN MAG', rarity: 'UNCOMMON',
    desc: 'Engines +12%; asymmetric thrust -25%', effects: { engineBonus: 12, asymMult: 0.75 }, consequence: 'Sick engine pulls less',
  },
  {
    id: 'light-seats', family: 'light-airframe', tier: 1, name: 'LIGHT SEATS', rarity: 'COMMON',
    desc: '-40 kg; climb +45 fpm; stall -1 kt', effects: { weightDeltaKg: -40, climbBonusFpm: 45, stallDeltaKt: -1 }, consequence: 'Climb and stall improve',
  },
  {
    id: 'composite-float', family: 'light-airframe', tier: 2, name: 'COMPOSITE FLOAT', rarity: 'UNCOMMON',
    desc: '-60 kg; stall -2 kt; float damage -10%', effects: { weightDeltaKg: -60, stallDeltaKt: -2, floatDamageMult: 0.9 }, consequence: 'Floats shrug off hard water',
  },
  {
    id: 'feather-frame', family: 'light-airframe', tier: 3, name: 'FEATHER FRAME', rarity: 'RARE',
    desc: '-80 kg; climb +80 fpm; burn -4%', effects: { weightDeltaKg: -80, climbBonusFpm: 80, burnMult: 0.96 }, consequence: 'Light boat, long legs',
  },
  {
    id: 'hoist-rig', family: 'rescue-rig', tier: 1, name: 'HOIST RIG', rarity: 'COMMON',
    desc: '+1 rescued per sortie; payload +20 kg', effects: { rescueBonus: 1, payloadKg: 20 }, consequence: 'One more soul per lift',
  },
  {
    id: 'flare-rack', family: 'rescue-rig', tier: 2, name: 'FLARE RACK', rarity: 'COMMON',
    desc: 'Flare radius +20%; flare goal +1', effects: { flareRadiusMult: 1.2, flareBonus: 1 }, consequence: 'Fleets see you sooner',
  },
  {
    id: 'stretcher-bay', family: 'rescue-rig', tier: 3, name: 'STRETCHER BAY', rarity: 'UNCOMMON',
    desc: 'Medevac loads in 1 s; +1 rescued on MEDEVAC', effects: { loadTimeSec: 1, medevacBonus: 1 }, consequence: 'Patient loads faster',
  },
]);

export const SYNERGY_PAIRS = Object.freeze([
  {
    id: 'gust-calls', label: 'STORM EYES', families: ['storm-eyes', 'light-airframe'], max: 6,
    tiers: [
      { at: 3, label: 'GUSTS 10% SOFTER', callEarly: 1.0, gustSoften: 0.0 },
      { at: 6, label: 'GUST CALLS FREE', callEarly: 2.5, gustSoften: 0.06 },
    ],
  },
  {
    id: 'safe-landing', label: 'SAFE LANDING', families: ['hull-plating', 'rescue-rig'], max: 6,
    tiers: [
      { at: 3, label: 'WATER LANDINGS +10% TOLERANCE', waterTolerance: 0.10 },
      { at: 6, label: 'HARD LANDINGS -25% DAMAGE', landingDamageMult: 0.75 },
    ],
  },
  {
    id: 'economy', label: 'ECONOMY', families: ['engine-care', 'long-legs'], max: 6,
    tiers: [
      { at: 3, label: 'BURN -4% MORE', burnMult: 0.96 },
      { at: 6, label: 'BINGO MOVES 12 KG LATER', burnMult: 0.92 },
    ],
  },
]);

export function getRefit(id) {
  return REFIT_CARDS.find((card) => card.id === id) ?? null;
}

export function familyFor(id) {
  return REFIT_FAMILIES.find((family) => family.id === id) ?? null;
}

export function cardFamily(card) {
  return familyFor(card.family);
}

export function createRefitDeck(seed = 9, owned = []) {
  const random = createRandom(`refit-deck-${seed}`);
  const available = REFIT_CARDS.filter((card) => !owned.includes(card.id));
  return shuffle(random, available.map((card) => card.id));
}

export function drawRefit(deck, owned = []) {
  const pile = Array.isArray(deck) ? deck : [];
  while (pile.length > 0) {
    const id = pile.shift();
    if (!owned.includes(id)) return getRefit(id);
  }
  return null;
}

export function refitProgress(owned = [], familyId) {
  return owned.filter((id) => getRefit(id)?.family === familyId).length;
}

export function familyTier(owned = [], familyId) {
  return owned.reduce((tier, id) => {
    const card = getRefit(id);
    return card && card.family === familyId ? Math.max(tier, card.tier) : tier;
  }, 0);
}

export function refitSynergy(owned = []) {
  const rows = SYNERGY_PAIRS.map((pair) => {
    const progress = owned.filter((id) => pair.families.includes(getRefit(id)?.family)).length;
    let level = 0;
    let active = null;
    for (const tier of pair.tiers) {
      if (progress >= tier.at) {
        level += 1;
        active = tier;
      }
    }
    return {
      id: pair.id,
      label: pair.label,
      progress,
      max: pair.max,
      level,
      active,
      nextAt: pair.tiers.find((tier) => progress < tier.at)?.at ?? null,
    };
  });
  const primary = rows[0];
  return { rows, primary, ...primary };
}

export function aggregateRefitEffects(owned = []) {
  const effects = {
    burnMult: 1,
    fuelCapMult: 1,
    rangeBonusNm: 0,
    gustSoften: 0,
    callEarly: 0,
    hullBonus: 0,
    landingDamageMult: 1,
    damageMult: 1,
    waterSafeThreshold: 0.5,
    engineBonus: 0,
    thrustLossMult: 1,
    heatMult: 1,
    asymMult: 1,
    weightDeltaKg: 0,
    climbBonusFpm: 0,
    stallDeltaKt: 0,
    floatDamageMult: 1,
    rescueBonus: 0,
    payloadKg: 0,
    flareRadiusMult: 1,
    flareBonus: 0,
    loadTimeSec: 2,
    medevacBonus: 0,
    waterTolerance: 0,
    refitCount: owned.length,
  };
  // Within a family the highest owned tier replaces the lower tiers. Synergy adds on top.
  for (const family of REFIT_FAMILIES) {
    const tier = familyTier(owned, family.id);
    if (tier <= 0) continue;
    const card = owned.map(getRefit).filter((c) => c && c.family === family.id).sort((a, b) => b.tier - a.tier)[0];
    if (!card) continue;
    for (const [key, value] of Object.entries(card.effects)) {
      if (key.endsWith('Mult')) effects[key] *= value;
      else if (key === 'weightDeltaKg' || key === 'stallDeltaKt') effects[key] = Math.min(effects[key], value);
      else if (key === 'loadTimeSec') effects[key] = Math.min(effects[key], value);
      else if (key === 'waterSafeThreshold') effects[key] = Math.max(effects[key], value);
      else effects[key] += value;
    }
  }
  const synergy = refitSynergy(owned);
  for (const row of synergy.rows) {
    if (!row.active) continue;
    if (row.active.callEarly) effects.callEarly += row.active.callEarly;
    if (row.active.gustSoften) effects.gustSoften += row.active.gustSoften;
    if (row.active.waterTolerance) effects.waterTolerance += row.active.waterTolerance;
    if (row.active.landingDamageMult) effects.landingDamageMult *= row.active.landingDamageMult;
    if (row.active.burnMult) effects.burnMult *= row.active.burnMult;
  }
  effects.gustSoften = Math.min(0.35, effects.gustSoften);
  effects.burnMult = Math.max(0.72, effects.burnMult);
  effects.callEarly = Math.min(4, effects.callEarly);
  return effects;
}

export function synergyLine(owned = [], effects = aggregateRefitEffects(owned)) {
  const synergy = refitSynergy(owned);
  const primary = synergy.primary;
  const pct = Math.round(effects.gustSoften * 100);
  if (primary.progress <= 0) return 'STORM EYES 0/6 - NO SYNERGY YET';
  return `${primary.label} ${primary.progress}/${primary.max} - GUSTS ${pct}% SOFTER`;
}

export function refitSummary(owned = []) {
  const effects = aggregateRefitEffects(owned);
  const synergy = refitSynergy(owned);
  return { owned, effects, synergy };
}

export const REFIT_COUNTS = Object.freeze({ refits: REFIT_CARDS.length, families: REFIT_FAMILIES.length });
