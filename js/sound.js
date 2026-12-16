// All cues are generated on-device after a user gesture.
let ctx,
  bus,
  wind,
  windGain,
  motor,
  motorGain,
  stepDistance = 0;
export function enable() {
  if (!window.AudioContext) return;
  if (ctx) {
    ctx.resume().catch(() => {});
    return;
  }
  ctx = new AudioContext();
  bus = ctx.createGain();
  bus.gain.value = 0.44;
  bus.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
    a = buf.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  wind = ctx.createBufferSource();
  wind.buffer = buf;
  wind.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 650;
  windGain = ctx.createGain();
  windGain.gain.value = 0;
  wind.connect(filter).connect(windGain).connect(bus);
  wind.start();
  motor = ctx.createOscillator();
  motor.type = 'sine';
  motorGain = ctx.createGain();
  motorGain.gain.value = 0;
  motor.connect(motorGain).connect(bus);
  motor.start();
}
export function tone(f, to, t, d, v) {
  if (!ctx) return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    s = ctx.currentTime + t;
  o.frequency.setValueAtTime(f, s);
  o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(0.0001, s);
  g.gain.linearRampToValueAtTime(v, s + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g).connect(bus);
  o.start(s);
  o.stop(s + d);
}
export function bell(raised = true) {
  tone(810, 815, 0, 0.19, 0.14);
  tone(raised ? 1200 : 620, raised ? 1225 : 605, 0.09, 0.24, 0.12);
}
export function travel(active, ride, distance, speed) {
  if (!ctx) return;
  const v = active && ride ? Math.min(1, Math.abs(speed) / 15) : 0;
  windGain.gain.setTargetAtTime(v * 0.14, ctx.currentTime, 0.16);
  motorGain.gain.setTargetAtTime(v * 0.042, ctx.currentTime, 0.14);
  motor.frequency.setTargetAtTime(110 + v * 235, ctx.currentTime, 0.1);
  if (!ride && active) {
    stepDistance += distance;
    if (stepDistance > 0.83) {
      stepDistance = 0;
      tone(140, 65, 0, 0.082, 0.068);
    }
  }
}

let serial = 0;
let voiceMap = null;
let voicePromise = null;
let currentVoice = null;
const audioCache = new Map();

function loadVoices() {
  if (voiceMap) return Promise.resolve(voiceMap);
  if (!voicePromise) {
    voicePromise = fetch('./assets/audio/npc/voices.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((m) => (voiceMap = m || {}))
      .catch(() => (voiceMap = {}));
  }
  return voicePromise;
}
loadVoices();

export function speak(text, k = 0) {
  const id = ++serial;
  if (currentVoice) {
    try {
      currentVoice.pause();
      currentVoice.currentTime = 0;
    } catch {}
    currentVoice = null;
  }
  function backup() {
    if (serial !== id) return;
    for (let i = 0; i < 6; i++) {
      let f = 220 + (k % 4) * 42 + [0, 50, 82, 30, 0][i % 5];
      tone(f, f * 0.92, i * 0.085, 0.095, 0.075);
    }
  }
  loadVoices().then((map) => {
    if (serial !== id) return;
    const url = map && map[text];
    if (!url) {
      backup();
      return;
    }
    try {
      let a = audioCache.get(url);
      if (!a) {
        a = new Audio(url);
        a.preload = 'auto';
        audioCache.set(url, a);
      }
      a.currentTime = 0;
      a.volume = 0.92;
      currentVoice = a;
      const p = a.play();
      if (p && p.catch) p.catch(() => backup());
    } catch {
      backup();
    }
  });
}

// Short filtered noise transients, mixed through the existing game bus.
export function cue(kind) {
  if (!ctx) return;
  const [hz, end, duration, amp] = {
    unlatch: [1800, 480, 0.092, 0.33],
    shut: [680, 80, 0.22, 0.65],
    step: [740, 130, 0.12, 0.21],
    splash: [2800, 330, 0.54, 0.57],
    swing: [880, 160, 0.17, 0.18],
    impact: [770, 110, 0.145, 0.44],
  }[kind];
  const n = Math.ceil(ctx.sampleRate * duration),
    buffer = ctx.createBuffer(1, n, ctx.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  src.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(hz, t);
  filter.frequency.exponentialRampToValueAtTime(end, t + duration);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(amp, t + (kind === 'swing' ? 0.055 : 0.004));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(filter).connect(gain).connect(bus);
  src.start();
  if (kind === 'shut') {
    tone(119, 43, 0, 0.23, 0.29);
    tone(336, 84, 0.033, 0.084, 0.12);
  }
  if (kind === 'unlatch') tone(590, 183, 0.018, 0.052, 0.092);
}
