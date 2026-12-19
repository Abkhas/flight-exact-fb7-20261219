// Small WebAudio sound engine: twin-engine hum, rain/wind noise, warning beeps and radio
// chirps. Audio is created only after a user gesture; a blocked context never breaks play.

export function createSoundEngine() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let enabled = true;
  let started = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 58;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineGain);
      engineGain.connect(master);
      engineOsc.start();
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.7;
      windGain = ctx.createGain();
      windGain.gain.value = 0.0;
      noise.connect(filter);
      filter.connect(windGain);
      windGain.connect(master);
      noise.start();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
    started = true;
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (master) master.gain.value = enabled ? 0.22 : 0;
  }

  function update(state) {
    if (!enabled || !ctx || !engineGain || !windGain) return;
    const throttle = (state.throttle ?? 50) / 100;
    const speed = (state.speedKt ?? 80) / 100;
    const flying = state.screen === 'flight' && !state.paused && !state.crashed;
    engineGain.gain.value = flying ? 0.05 + throttle * 0.12 : 0.0;
    engineOsc.frequency.value = 44 + throttle * 58 + speed * 14;
    const front = state.frontId ?? 0;
    windGain.gain.value = flying ? 0.015 + front * 0.012 + (state.gustKt ?? 12) * 0.0008 : 0.0;
  }

  function tone(freq, duration = 0.12, type = 'sine', volume = 0.12, delay = 0) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = 0;
      const t0 = c.currentTime + delay;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // ignore audio failures
    }
  }

  function beep(kind) {
    if (!enabled) return;
    if (kind === 'ring') {
      tone(880, 0.11, 'triangle', 0.12);
      tone(1320, 0.16, 'triangle', 0.1, 0.08);
    } else if (kind === 'warning') {
      tone(220, 0.18, 'square', 0.08);
      tone(220, 0.18, 'square', 0.08, 0.22);
    } else if (kind === 'landing') {
      tone(330, 0.2, 'sine', 0.12);
      tone(440, 0.25, 'sine', 0.1, 0.14);
    } else if (kind === 'radio') {
      tone(1040, 0.06, 'sine', 0.06);
      tone(780, 0.08, 'sine', 0.05, 0.07);
    } else if (kind === 'crash') {
      tone(110, 0.5, 'sawtooth', 0.14);
      tone(70, 0.6, 'square', 0.1, 0.12);
    } else if (kind === 'pick') {
      tone(520, 0.08, 'triangle', 0.1);
      tone(780, 0.1, 'triangle', 0.08, 0.06);
    }
  }

  function stop() {
    if (engineGain) engineGain.gain.value = 0;
    if (windGain) windGain.gain.value = 0;
  }

  return { unlock, setEnabled, update, beep, stop, isStarted: () => started };
}
