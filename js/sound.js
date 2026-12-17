import { asset } from './kit.js';
// All cues are generated on-device after a user gesture.
let ctx,
  bus,
  wind,
  windGain,
  motor,
  motorGain,
  motorFilter,
  passing,
  passingGain,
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
  motorFilter=ctx.createBiquadFilter();
  motorFilter.type='lowpass';
  motor.connect(motorFilter).connect(motorGain).connect(bus);
  motor.start();
  passing=ctx.createOscillator();
  passing.type='sawtooth';
  const muffler=ctx.createBiquadFilter();
  muffler.type='lowpass';
  muffler.frequency.value=270;
  passingGain=ctx.createGain();
  passingGain.gain.value=0;
  passing.connect(muffler).connect(passingGain).connect(bus);
  passing.start();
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
export function nearEngine(distance,speed) {
  if(!ctx) return;
  const falloff=Math.max(0,1-distance/48)**2;
  passingGain.gain.setTargetAtTime(falloff*(.017+.023*Math.min(1,speed/7)),ctx.currentTime,.22);
  passing.frequency.setTargetAtTime(40+Math.max(0,speed)*6.7,ctx.currentTime,.16);
}
export function travel(active, ride, distance, speed, kind) {
  if (!ctx) return;
  const v = active && ride ? Math.min(1, Math.abs(speed) / 15) : 0, motorcycle=kind==='moto'&&active&&ride;
  if(motor.type!==(motorcycle?'sawtooth':'sine')) motor.type=motorcycle?'sawtooth':'sine';
  windGain.gain.setTargetAtTime(v * .14, ctx.currentTime, .16);
  motorFilter.frequency.setTargetAtTime(motorcycle ? 180+v*500 : 1700,ctx.currentTime,.15);
  motorGain.gain.setTargetAtTime(motorcycle ? .042+v*.075 : kind==='skate'?v*.012:v*.042,ctx.currentTime,.14);
  motor.frequency.setTargetAtTime(motorcycle ? 40+Math.abs(speed)*6.8 : kind==='skate'?92+v*95:110+v*235,ctx.currentTime,.11);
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

// Genuine pauses from the project's original Gemini takes. These optional
// greetings have their own caption; they never masquerade as a full dub.
// [source cue, first second, end second, exact words heard]
const greetings={
  soft:['同学，进门慢点。',.12,.90,'同学，'],
  low:['同学，一起拍张照？记得把学校也拍进去。',0,.63,'同学，'],
  gate:['同学，步行走窄闸，骑车走旁边的宽闸。',0,.61,'同学，'],
  desk:['后排那位，别低头了，点到你啦！',0,.84,'后排那位，'],
  water:['天热，别忘带水。',.96,2.24,'别忘带水。'],
  usual:['菁园十二号楼下，老规矩，冰鲜柠檬水。',1.93,2.91,'老规矩，'],
  line:['等行人先走。',0,1.45,'等行人先走。'],
  delivery:['菁园的快递取了吗？',0,2.2,'菁园的快递取了吗？'],
  card:['校园卡收好啦。',0,1.76,'校园卡收好啦。'],
  dining:['我这杯柠檬水才四块！',0,2.17,'我这杯柠檬水才四块！'],
  picnic:['下次一起去看牡丹吧。',0,1.73,'下次一起去看牡丹吧。'],
};
export async function speak(text, options) {
  if (!text || !ctx) return false;
  const id=++serial;
  if(currentVoice){ currentVoice.stop(); currentVoice=null; }
  try {
    if(ctx.state==='suspended' || ctx.state==='interrupted') await ctx.resume();
    const files=await loadVoices();
    let buffer=files[text] ? await recording(files[text]) : null;
    if(id!==serial) return false;
    let begin=0,finish=buffer?.duration,caption;
    if(!buffer) {
      const intro=greetings[options?.greeting];
      if(!intro || !files[intro[0]]) return false;
      buffer=await recording(files[intro[0]]);
      if(!buffer || id!==serial) return false;
      begin=intro[1];finish=Math.min(buffer.duration,intro[2]);caption=intro[3];
    }
    const voice=ctx.createBufferSource(),gain=ctx.createGain();
    voice.buffer=buffer;
    const samples=buffer.getChannelData(0).subarray(Math.floor(begin*buffer.sampleRate),Math.ceil(finish*buffer.sampleRate));
    let power=0,peak=0;
    for(const v of samples){power+=v*v;peak=Math.max(peak,Math.abs(v));}
    if(!peak || finish<=begin) return false;
    const amplitude=Math.min(2.2,.93/peak,.14/Math.max(.01,Math.sqrt(power/samples.length)));
    const start=ctx.currentTime, length=finish-begin;
    // Two very short fades prevent clicks at the edges of a natural breath.
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(amplitude,start+.006);
    gain.gain.setValueAtTime(amplitude,start+length-.015);
    gain.gain.linearRampToValueAtTime(0,start+length);
    voice.connect(gain).connect(ctx.destination);
    voice.onended=()=>{ voice.disconnect(); gain.disconnect(); if(currentVoice===voice)currentVoice=null; };
    voice.start(start,begin,length);
    currentVoice=voice;
    if(caption) options.onGreeting?.(caption);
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
