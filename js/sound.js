import { asset } from './kit.js';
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
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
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

let serial = 0, manifest, currentVoice, utterance;
const audioCache = new Map();
function loadVoices() {
  return manifest ??= fetch(asset('./assets/audio/npc/voices.json'))
    .then((r) => {
      if (!r.ok) throw Error('NPC voices ' + r.status);
      return r.json();
    })
    .catch(() => { manifest = null; return {}; });
}
loadVoices();

// Decode into the same gesture-unlocked audio context as the other game sounds.
function recording(url) {
  if (!audioCache.has(url)) {
    audioCache.set(url, fetch(asset(url)).then(async (r) => {
      if (!r.ok) throw Error(url);
      return ctx.decodeAudioData(await r.arrayBuffer());
    }).catch((err) => { audioCache.delete(url); throw err; }));
  }
  return audioCache.get(url);
}

export async function speak(text, k = 0) {
  if (!text) return;
  const id = ++serial;
  if (currentVoice) {
    currentVoice.stop();
    currentVoice = null;
  }
  if (utterance) {
    window.speechSynthesis.cancel();
    utterance = null;
  }
  try {
    const url = (await loadVoices())[text];
    if (id !== serial) return;
    if (url && ctx) {
      if (ctx.state === 'suspended') await ctx.resume();
      const buffer = await recording(url);
      if (id !== serial) return;
      const voice = ctx.createBufferSource();
      voice.buffer = buffer;
      voice.connect(ctx.destination);
      voice.onended = () => { if (currentVoice === voice) currentVoice = null; };
      voice.start();
      currentVoice = voice;
      return;
    }
  } catch (err) {
    console.warn('NPC 录音不可用，改用中文朗读', err);
  }
  // Unrecorded dialogue and unavailable files should still speak, not beep.
  if (id !== serial || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  const synth = window.speechSynthesis, line = new SpeechSynthesisUtterance(text);
  line.lang = 'zh-CN';
  const local = synth.getVoices().filter(v => v.localService && /^zh[-_]CN/i.test(v.lang));
  if (local.length) line.voice = local[k % local.length];
  line.onend = line.onerror = () => { if (utterance === line) utterance = null; };
  utterance = line;
  synth.speak(line);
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
