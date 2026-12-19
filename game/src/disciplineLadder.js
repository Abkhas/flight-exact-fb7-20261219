// The discipline ladder: STEADY x1 / SMOOTH x2 / IN THE GROOVE x4 / ON RAILS x8.
// Clean turns and on-speed gates extend the streak; sloppy flying breaks it.

export const LADDER = Object.freeze([
  { name: 'STEADY', target: 1, mult: 1 },
  { name: 'SMOOTH', target: 2, mult: 2 },
  { name: 'IN THE GROOVE', target: 4, mult: 4 },
  { name: 'ON RAILS', target: 8, mult: 8 },
]);

export function ladderForStreak(streak) {
  let tier = -1;
  for (let i = 0; i < LADDER.length; i += 1) {
    if (streak >= LADDER[i].target) tier = i;
  }
  if (tier < 0) return { index: -1, name: 'UNSTEADY', target: 1, mult: 0, next: LADDER[0] };
  return { ...LADDER[tier], index: tier, next: LADDER[tier + 1] ?? null };
}

export function ladderNameFor(streak) {
  const tier = ladderForStreak(streak);
  if (tier.index < 0) return 'UNSTEADY';
  return `${tier.name} x${tier.target}`;
}

export function ladderCells(state) {
  const streak = state.streak ?? 0;
  const active = ladderForStreak(streak);
  return LADDER.map((tier, index) => ({
    ...tier,
    index,
    lit: streak >= tier.target,
    active: active.index === index,
  }));
}

export function addStreak(state, amount = 1) {
  state.streak = Math.max(0, (state.streak ?? 0) + amount);
  const tier = ladderForStreak(state.streak);
  state.ladderTier = tier.index;
  state.bestLadder = Math.max(state.bestLadder ?? 0, state.streak);
  return { streak: state.streak, tier, name: ladderNameFor(state.streak) };
}

export function breakStreak(state, reason = 'sloppy flying') {
  const before = state.streak ?? 0;
  state.streak = 0;
  state.ladderTier = -1;
  state.lastStreakBreak = { before, reason, t: state.time ?? 0 };
  return { broken: before > 0, before, reason };
}

export function ladderBanner(state) {
  const streak = state.streak ?? 0;
  if (streak < 1) return null;
  const tier = ladderForStreak(streak);
  return { text: `${tier.name}!`, sub: `x${tier.target}`, tier };
}

export function ladderProgress(state) {
  const streak = state.streak ?? 0;
  const tier = ladderForStreak(streak);
  if (!tier.next) return { current: tier.name, next: null, remaining: 0 };
  return { current: tier.name, next: tier.next.name, remaining: tier.next.target - streak };
}
