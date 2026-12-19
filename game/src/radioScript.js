// Harbour radio and crew lines. Radio timing is real: a line has a speaker, a role and a
// time-to-live; the strip fades when the message expires.

export const RADIO_SPEAKERS = Object.freeze({
  hanh: { name: 'HANH', role: 'HARBOUR RADIO' },
  chutu: { name: 'CHU TU', role: 'CHIEF MECHANIC' },
  basau: { name: 'BA SAU', role: 'JUNK CAPTAIN' },
  linh: { name: 'LINH', role: 'HAI AU 07' },
});

export function say(state, speakerKey, text, ttl = 9) {
  const speaker = RADIO_SPEAKERS[speakerKey] ?? RADIO_SPEAKERS.hanh;
  state.radio = { key: speakerKey, speaker: speaker.name, role: speaker.role, text, ttl, age: 0 };
  return state.radio;
}

export function tickRadio(state, dt) {
  if (!state.radio) return null;
  state.radio.age += dt;
  if (state.radio.age >= state.radio.ttl) state.radio = null;
  return state.radio;
}

export function radioLine(state) {
  if (state.radio) return state.radio;
  return {
    key: 'hanh',
    speaker: 'HANH',
    role: 'HARBOUR RADIO',
    text: 'Hai Au 07, harbour radio. The bay is closing. Call your state.',
    ttl: 9,
    age: 0,
  };
}

export function radioForEvent(state, event, sortie = null) {
  const name = sortie?.name ?? 'this sortie';
  const lines = {
    start: `Hai Au 07, you are cleared for ${name}. The wall is moving.`,
    ring: 'On speed, Seven. Keep the ball centred.',
    cleanTurn: 'Clean turn. Hold that discipline.',
    gust: 'Gust cell off the port bow. Watch your bank.',
    downdraught: 'Downdraught under the wall. Add power.',
    bingo: 'You are below bingo. Straight in or press on - your call.',
    goAround: 'Unstable approach. Go around or continue - say it now.',
    landing: 'Touchdown. Welcome home, Seven.',
    turnaround: 'Ramp is yours, Seven. Every minute counts.',
    wall: 'The wall is at the bay mouth. Last light, last chance.',
    win: 'Everyone is home. Harbour radio, out.',
  };
  const text = lines[event] ?? lines.start;
  return say(state, 'hanh', text, 8);
}

export function radioText(state) {
  const line = radioLine(state);
  return `${line.speaker} - ${line.role} / ${line.text}`;
}
