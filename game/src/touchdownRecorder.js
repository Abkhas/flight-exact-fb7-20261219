// Flight recorder: altitude, speed, vertical speed, bank and event markers.
// The debrief graph is plotted from these recorded samples, not painted.

export function createRecorder() {
  return { samples: [], events: [], maxAlt: 0, maxSpeed: 0, startedAt: 0 };
}

export function recordSample(recorder, state, t) {
  const sample = {
    t,
    alt: Math.max(0, state.altFt ?? 0),
    speed: Math.max(0, state.speedKt ?? 0),
    vs: state.vsFpm ?? 0,
    bank: state.bankDeg ?? 0,
    heading: state.headingDeg ?? 0,
    routeDist: state.routeDistNm ?? 0,
    event: null,
  };
  recorder.samples.push(sample);
  if (recorder.samples.length > 900) recorder.samples.shift();
  recorder.maxAlt = Math.max(recorder.maxAlt, sample.alt);
  recorder.maxSpeed = Math.max(recorder.maxSpeed, sample.speed);
  return sample;
}

export function markEvent(recorder, type, label, state = null) {
  const last = recorder.samples[recorder.samples.length - 1] ?? { t: 0, alt: state?.altFt ?? 0, speed: state?.speedKt ?? 0 };
  const event = {
    t: last.t,
    type,
    label,
    alt: state?.altFt ?? last.alt,
    speed: state?.speedKt ?? last.speed,
    index: recorder.samples.length - 1,
  };
  recorder.events.push(event);
  if (recorder.samples.length > 0) recorder.samples[recorder.samples.length - 1].event = type;
  return event;
}

export function recorderSeries(recorder, maxPoints = 72) {
  const samples = recorder.samples;
  if (samples.length <= maxPoints) return samples.slice();
  const out = [];
  const step = (samples.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i += 1) {
    out.push(samples[Math.round(i * step)]);
  }
  return out;
}

export function recorderEvents(recorder) {
  return recorder.events.slice();
}

export function recorderSummary(recorder) {
  return {
    samples: recorder.samples.length,
    events: recorder.events.length,
    maxAlt: Math.round(recorder.maxAlt),
    maxSpeed: Math.round(recorder.maxSpeed),
    duration: recorder.samples.length > 0 ? recorder.samples[recorder.samples.length - 1].t - recorder.samples[0].t : 0,
  };
}

export function resetRecorder(recorder) {
  recorder.samples.length = 0;
  recorder.events.length = 0;
  recorder.maxAlt = 0;
  recorder.maxSpeed = 0;
  return recorder;
}
