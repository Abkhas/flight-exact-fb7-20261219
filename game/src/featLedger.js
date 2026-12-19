// Twenty campaign feats. The ledger is data; earned feats are a Set on the campaign state.

export const FEATS = Object.freeze([
  { id: 'first-light', name: 'FIRST LIGHT', desc: 'Complete CHECK RIDE.', icon: 'sun' },
  { id: 'clean-circuit', name: 'CLEAN CIRCUIT', desc: 'Land CHECK RIDE with A or better.', icon: 'check' },
  { id: 'narrows-runner', name: 'NARROWS RUNNER', desc: 'Thread 8 rings in THE NARROWS.', icon: 'ring' },
  { id: 'fleet-flares', name: 'FLEET FLARES', desc: 'Flare five fleets in STORM WARNING.', icon: 'flare' },
  { id: 'cua-van-lift', name: 'CUA VAN LIFT', desc: 'Complete MEDEVAC AT CUA VAN.', icon: 'cross' },
  { id: 'fog-finder', name: 'FOG FINDER', desc: 'Find the lost junk in the fog.', icon: 'fog' },
  { id: 'crate-runner', name: 'CRATE RUNNER', desc: 'Drop 4 crates on the markers.', icon: 'crate' },
  { id: 'keepers-light', name: 'KEEPER\'S LIGHT', desc: 'Lift the lighthouse keeper.', icon: 'light' },
  { id: 'through-the-gate', name: 'THROUGH THE GATE', desc: 'Thread Heaven\'s Gate arch.', icon: 'arch' },
  { id: 'last-light', name: 'LAST LIGHT', desc: 'Land 27 before landfall.', icon: 'moon' },
  { id: 'on-rails', name: 'ON RAILS', desc: 'Reach ON RAILS x8.', icon: 'rails' },
  { id: 'greaser', name: 'GREASER', desc: 'Touchdown under 180 fpm.', icon: 'feather' },
  { id: 'dry-feet', name: 'DRY FEET', desc: 'Finish a sortie with no damage.', icon: 'drop' },
  { id: 'storm-eyes', name: 'STORM EYES', desc: 'Own the STORM EYES refit line.', icon: 'eye' },
  { id: 'lean-burn', name: 'LEAN BURN', desc: 'Own LEAN MIXTURE.', icon: 'flame' },
  { id: 'ramp-runner', name: 'RAMP RUNNER', desc: 'Pick a turnaround within 5 min.', icon: 'clock' },
  { id: 'crew-chief', name: 'CREW CHIEF', desc: 'Keep crew stamina at 3 or more.', icon: 'crew' },
  { id: 'front-runner', name: 'FRONT RUNNER', desc: 'Outrun THE OUTER BAND.', icon: 'band' },
  { id: 'gust-breaker', name: 'GUST BREAKER', desc: 'Outrun THE GUST FRONT.', icon: 'gust' },
  { id: 'wall-breaker', name: 'WALL BREAKER', desc: 'Outrun THE STORM WALL.', icon: 'wall' },
]);

export function ensureFeats(state) {
  if (!(state.featsEarned instanceof Set)) state.featsEarned = new Set(state.featsEarned ?? []);
  return state.featsEarned;
}

export function earnFeat(state, id) {
  const set = ensureFeats(state);
  if (!FEATS.some((feat) => feat.id === id)) return false;
  if (set.has(id)) return false;
  set.add(id);
  return true;
}

export function evaluateFeats(state) {
  const earned = [];
  const add = (id, condition) => {
    if (condition && earnFeat(state, id)) earned.push(id);
  };
  const grade = state.grades?.[0];
  add('first-light', (state.sortiesFlown ?? 0) >= 1);
  add('clean-circuit', grade === 'S' || grade === 'A');
  add('narrows-runner', (state.sortieStats?.[1]?.rings ?? 0) >= 8);
  add('fleet-flares', (state.sortieStats?.[2]?.flares ?? 0) >= 5);
  add('cua-van-lift', (state.sortiesFlown ?? 0) >= 4);
  add('fog-finder', (state.sortieStats?.[4]?.search ?? 0) >= 1);
  add('crate-runner', (state.sortieStats?.[5]?.drops ?? 0) >= 4);
  add('keepers-light', (state.sortieStats?.[6]?.crew ?? 0) >= 1);
  add('through-the-gate', (state.sortieStats?.[7]?.rings ?? 0) >= 6);
  add('last-light', (state.sortiesFlown ?? 0) >= 9);
  add('on-rails', (state.bestLadder ?? 0) >= 8);
  add('greaser', state.lastLanding?.greaser === true);
  add('dry-feet', state.lastSortieDamage === 0 && (state.sortiesFlown ?? 0) >= 1);
  add('storm-eyes', (state.refitsOwned ?? []).some((id) => id === 'storm-eyes'));
  add('lean-burn', (state.refitsOwned ?? []).includes('lean-mixture'));
  add('ramp-runner', state.lastTurnaroundMin !== undefined && state.lastTurnaroundMin <= 5);
  add('crew-chief', (state.crewStamina ?? 0) >= 3);
  add('front-runner', (state.sortiesFlown ?? 0) >= 4);
  add('gust-breaker', (state.sortiesFlown ?? 0) >= 6);
  add('wall-breaker', (state.sortiesFlown ?? 0) >= 9);
  return earned;
}

export function featCount(state) {
  return ensureFeats(state).size;
}

export function featList(state) {
  const set = ensureFeats(state);
  return FEATS.map((feat) => ({ ...feat, earned: set.has(feat.id) }));
}

export const FEAT_COUNTS = Object.freeze({ feats: FEATS.length });
