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

let serial = 0, manifest, currentVoice;
// Exact fingerprints of the 57 retired offline-synth clips from the old
// supplementary pack. Match bytes rather than filenames: revised recordings
// are arriving under the same names, and must start working without a rebuild.
const retired = new Set([
  0xbd37938f, 0x273cc651, 0xb291835c, 0xada420e1, 0xe66b1f06, 0x3e071bf1,
  0x3ae3a730, 0xb6dc0132, 0x62a99945, 0x6d5a9367, 0x3f439495, 0x6bb13356,
  0x2ce2660b, 0xfbb34381, 0xedde9db7, 0xabd9cca9, 0x11babd42, 0x5d3f23e8,
  0x8e1a3edd, 0x4e8b9cc9, 0xc6af7e24, 0xca99d6ca, 0x9af6c7c7, 0xe1f354c0,
  0xd77894b7, 0x4668f33b, 0xc6188026, 0x0269b96f, 0x7a654a79, 0x8e73ae6d,
  0xf1b89814, 0xad738c87, 0x108e6b74, 0xc6cec936, 0x020c5253, 0x9b34634b,
  0xd6377dd9, 0x9cf1de11, 0x72730c7a, 0x5aeda7bd, 0x3c03703f, 0x9f966433,
  0x41e44fc2, 0x86b4227a, 0x227482d6, 0xc3ae45f8, 0xa68d7875, 0xcfae6a6e,
  0xe2b30c92, 0xefe5a062, 0xb39e7da5, 0xf717cb27, 0xeb9f9a54, 0xbb9effaf,
  0xafcc325b, 0xd4d77d9b, 0x8720e573,
]);
function oldSynthesis(bytes) {
  let hash=2166136261;
  for(const byte of new Uint8Array(bytes)) hash=Math.imul(hash^byte,16777619);
  return retired.has(hash>>>0);
}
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
      const bytes=await r.arrayBuffer();
      if (oldSynthesis(bytes)) return null;
      return ctx.decodeAudioData(bytes);
    }).catch((err) => { audioCache.delete(url); throw err; }));
  }
  return audioCache.get(url);
}

export async function speak(text) {
  if (!text || !ctx) return false;
  const id=++serial;
  try {
    const url=(await loadVoices())[text];
    if(id!==serial) return false;
    if(currentVoice) {
      currentVoice.stop();
      currentVoice=null;
    }
    if(!url) return false;
    if(ctx.state==='suspended') await ctx.resume();
    const buffer=await recording(url);
    if(!buffer || id!==serial) return false;
    const voice=ctx.createBufferSource();
    voice.buffer=buffer;
    const volume=ctx.createGain();
    // Preserve delivery and pitch. Only level the loudness of different takes.
    const samples=buffer.getChannelData(0);
    let power=0;
    for(const n of samples)power+=n*n;
    volume.gain.value=Math.min(1.2,.14/Math.max(.01,Math.sqrt(power/samples.length)));
    voice.connect(volume).connect(ctx.destination);
    voice.onended=()=>{if(currentVoice===voice) currentVoice=null;};
    voice.start();
    currentVoice=voice;
    return true;
  } catch (err) {
    console.warn('NPC 录音不可用，仅显示原台词',err);
    return false;
  }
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
