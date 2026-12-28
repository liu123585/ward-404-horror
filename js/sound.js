import { asset } from './kit.js';
import {laughClip} from './laugh-clip.js';
let laughBuffer;
let ctx,
  bus,
  output,
  effectsBus,
  danceBus,
  playingDance,
  wind,
  windGain,
  motor,
  motorGain,
  motorFilter,
  passing,
  passingGain;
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
  // Soft ceiling only on overlapping peaks; ordinary audio stays linear.
  output = ctx.createGain();
  output.gain.value = .25;
  const ceiling = ctx.createWaveShaper(), curve = new Float32Array(16385);
  for(let i=0;i<curve.length;i++){
    const x=8*i/(curve.length-1)-4, magnitude=Math.abs(x);
    curve[i]=Math.sign(x)*(magnitude<=.68?magnitude:.68+.29*(1-Math.exp(-(magnitude-.68)/.29)));
  }
  ceiling.curve=curve;
  bus.connect(output).connect(ceiling).connect(ctx.destination);
  // Keep effects separate from narration and music. Take the edge off the
  // presence band and smooth clusters of horn/brake/impact events, rather
  // than turning the whole game down.
  effectsBus = ctx.createGain();
  const bytes=Uint8Array.from(atob(laughClip),ch=>ch.charCodeAt(0));
  laughBuffer=ctx.decodeAudioData(bytes.buffer).catch(()=>null);
  const softTop = ctx.createBiquadFilter(), cluster = ctx.createDynamicsCompressor();
  softTop.type = 'highshelf';
  softTop.frequency.value = 1750;
  softTop.gain.value = -4.8;
  cluster.threshold.value = -15;
  cluster.knee.value = 15;
  cluster.ratio.value = 2;
  cluster.attack.value = .009;
  cluster.release.value = .11;
  effectsBus.connect(softTop).connect(cluster).connect(bus);
  danceBus = ctx.createGain();
  // The legacy shared shaper scales its linear range, so calibrate this send
  // against the final output and leave the established campus mix untouched.
  danceBus.gain.value = .23;
  danceBus.connect(ceiling);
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
  g.gain.linearRampToValueAtTime(v, s + 0.014);
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g).connect(effectsBus);
  o.start(s);
  o.stop(s + d);
}
// A compact, local WebAudio recording generator. Heavy impacts use a rounded
// low body thud and sheet-metal ringing; a light frame adds plastic chatter.
const collisionBuffers=new Map();
function collisionBuffer(light) {
  if(collisionBuffers.has(light))return collisionBuffers.get(light);
  const seconds=light ? .42:.35, sampleRate=ctx.sampleRate;
  const buffer=ctx.createBuffer(1,Math.ceil(seconds*sampleRate),sampleRate);
  const samples=buffer.getChannelData(0);
  let seed=light?311323:817972, slow=0,fast=0;
  for(let i=0;i<samples.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1,t=i/sampleRate;
    slow+=(noise-slow)*.045;fast+=(noise-fast)*.24;
    const attack=Math.sin(Math.min(1,t/.0045)*Math.PI/2);
    const body=(Math.sin(2*Math.PI*(85-t*72)*t)*.64+slow*.55)*Math.exp(-t*(light?28:19));
    const rings=(Math.sin(2*Math.PI*284*t)*.15+Math.sin(2*Math.PI*647*t)*.10+
      Math.sin(2*Math.PI*(light?1230:966)*t)*.074)*Math.exp(-t*32);
    const contact=(noise*.22+fast*.46)*Math.exp(-t*84);
    const scrape=t>.056?(fast-slow*.6)*Math.sin(Math.min(1,(t-.056)*12)*Math.PI/2)*Math.exp(-(t-.056)*12)*(light ? .46:.22):0;
    const plastic=light&&t>.071?(noise-fast)*.22*Math.exp(-(t-.071)*43):0;
    samples[i]=Math.max(-.92,Math.min(.92,(body+rings+contact+scrape+plastic)*attack*Math.min(1,(seconds-t)*45)));
  }
  collisionBuffers.set(light,buffer);
  return buffer;
}
export function vehicleCrash(level, light, distance) {
  if(!ctx||ctx.state==='closed'||distance>=58)return;
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  const strength=Math.max(.06,Math.min(1,level));
  src.buffer=collisionBuffer(!!light);
  src.playbackRate.value=(light?1.055:.92)+strength*.09;
  gain.gain.value=(.15+strength*.73)*Math.max(0,1-distance/58)**1.6;
  src.connect(gain).connect(effectsBus);
  src.onended=()=>{src.disconnect();gain.disconnect();};
  src.start(ctx.currentTime+.006);
}

export function bell(raised = true) {
  tone(740, 746, 0, 0.20, 0.13);
  tone(raised ? 1030 : 590, raised ? 1043 : 574, 0.09, 0.24, 0.105);
}
export function nearEngine(distance,speed) {
  if(!ctx) return;
  const falloff=Math.max(0,1-distance/48)**2;
  passingGain.gain.setTargetAtTime(falloff*(.017+.023*Math.min(1,speed/7)),ctx.currentTime,.22);
  passing.frequency.setTargetAtTime(40+Math.max(0,speed)*6.7,ctx.currentTime,.16);
}
export function travel(active, ride, _distance, speed, kind) {
  if (!ctx) return;
  const v = active && ride ? Math.min(1, Math.abs(speed) / 15) : 0, motorcycle=kind==='moto'&&active&&ride;
  if(motor.type!==(motorcycle?'sawtooth':'sine')) motor.type=motorcycle?'sawtooth':'sine';
  windGain.gain.setTargetAtTime(v * .14, ctx.currentTime, .16);
  motorFilter.frequency.setTargetAtTime(motorcycle ? 155+v*380 : 1400,ctx.currentTime,.15);
  motorGain.gain.setTargetAtTime(motorcycle ? .039+v*.063 : kind==='skate'?v*.012:v*.042,ctx.currentTime,.14);
  motor.frequency.setTargetAtTime(motorcycle ? 40+Math.abs(speed)*6.8 : kind==='skate'?92+v*95:110+v*235,ctx.currentTime,.11);

}

// Separate sole transients and sole roll. There is no continuous foot-noise
// layer; each cached sample falls to silence within its own short envelope.
const soleSurfaces={
  tile:[142,288,506,.042,.24,.095,.18],
  asphalt:[125,224,395,.045,.23,.049,.15],
  grass:[99,165,275,.054,.19,.046,.12],
  metal:[139,322,606,.041,.20,.079,.22],
};
const soleBuffers=new Map();
let lastSole=-Infinity,soleSerial=0;
function soleBuffer(surface,variant){
  const key=surface+':'+variant;
  if(soleBuffers.has(key))return soleBuffers.get(key);
  const rate=ctx.sampleRate,duration=.165;
  const buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate),out=buffer.getChannelData(0);
  const [heelMid,toeMid,gripMid,roll,heelShape,gripShape,toeShape]=soleSurfaces[surface];
  let seed=(432823+heelMid*9329+variant*19363)>>>0,lo=0,mid=0;
  const filt=f=>1-Math.exp(-Math.PI*2*f/rate);
  const lowCoeff=filt(250), midCoeff=filt(surface==='grass'?725:1330);
  const tune=1+(variant-1)*.026;
  const env=(u,ramp,drop)=>u<0?0:Math.min(1,u/ramp)**2*Math.exp(-u*drop);
  for(let i=0;i<out.length;i++){
    const t=i/rate,u=t-roll-variant*.003;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    lo+=(noise-lo)*lowCoeff;mid+=(noise-mid)*midCoeff;
    const w=(f,q,bend)=>Math.sin(tau*(f*tune*q+bend*q*q));
    const heel=(heelShape*w(heelMid,t,-180)+.069*w(gripMid,t,-250)+lo*.72+(mid-lo)*gripShape)
      *env(t,.005,77);
    const soleRoll=(toeShape*w(toeMid,u,-205)+lo*.21+(mid-lo)*(gripShape+.07))
      *env(u,.007,surface==='metal'?56:72);
    out[i]=(heel+soleRoll)*Math.min(1,(duration-t)*74);
  }
  soleBuffers.set(key,buffer);
  return buffer;
}
export function footstep(surface='tile',speed=2,side=1){
  if(ctx?.state!=='running'||!Number.isFinite(speed)||speed<=0)return false;
  const now=ctx.currentTime;
  if(now-lastSole<.112)return false;
  lastSole=now;
  if(!Object.hasOwn(soleSurfaces,surface))surface='tile';
  const variant=(soleSerial++)%3, run=Math.min(1,Math.max(0,(speed-3.2)/3.4));
  const source=ctx.createBufferSource(),gain=ctx.createGain(),out=ctx.createStereoPanner?.();
  source.buffer=soleBuffer(surface,variant);
  source.playbackRate.value=.95+.20*run+(variant-1)*.034;
  gain.gain.value=(.67+.31*run)*[.95,1.055,1][variant]*(surface==='grass'?1.07:1);
  source.connect(gain);
  if(out){out.pan.value=side>0?.11:-.11;gain.connect(out).connect(effectsBus);}
  else gain.connect(effectsBus);
  source.onended=()=>{source.disconnect();gain.disconnect();out?.disconnect();};
  source.start(now+.004);
  return true;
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
// For unrecorded station dialogue, prefer a complete local Mandarin line.
// Leave the speech queue alone if a classroom lesson is already speaking.
function stationSpeech(text,options,id){
  try{
    const engine=globalThis.speechSynthesis;
    if(!engine||engine.speaking||engine.pending||!globalThis.SpeechSynthesisUtterance)return false;
    const voice=engine.getVoices().find(v=>v.localService&&/^zh[-_]CN(?:$|[-_])/i.test(v.lang));
    if(!voice)return false;
    const line=new SpeechSynthesisUtterance(text);
    line.voice=voice;line.lang=voice.lang;line.rate=.96;line.volume=.62;
    const handle={stop(){
      line.onend=line.onerror=null;
      engine.cancel();
    }};
    line.onend=()=>{if(currentVoice===handle)currentVoice=null};
    line.onerror=()=>{
      if(id!==serial||currentVoice!==handle)return;
      currentVoice=null;
      speak(text,{...options,localFallback:false});
    };
    currentVoice=handle;
    engine.speak(line);
    return true;
  }catch{currentVoice=null;return false}
}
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
      if(options?.onGreeting&&options.localFallback!==false&&stationSpeech(text,options,id))return true;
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
    voice.connect(gain).connect(output);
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

// Locally synthesized one-shot effects. Cache the short samples, not the
// individual sources; every playback gets its own envelope, gain and rate.
// Each recipe is made from filtered noise and short resonances, not speech.
const effects = {
  unlatch: [.31,'doorOpen'], shut: [.29,'doorClose'],
  step: [.14,'footstep'], splash: [.61,'waterEntry'], swim: [.33,'waterStroke'],
  swing: [.16,'airSwing'], impact: [.19,'punchHit'], kickHit: [.28,'shoeHit'],
  personCrash: [.31,'bodyContact'], wallCrash: [.32,'wallContact'],
  brake: [.49,'braking'], card: [.27,'reader'], gateOpen: [.32,'rollingOpen'],
  gateClose: [.30,'rollingClose'], liftButton: [.12,'button'],
  liftStart: [.65,'traction'], liftArrive: [.55,'arrival'],
  hornCar: [.47,'horn'], hornTruck: [.60,'truckHorn'],
  hornEv: [.37,'evHorn'], hornBike: [.48,'bikeBell'],
};
const effectBuffers = new Map(), lastEffect = new Map();
// Keep music, voices, and ambience at their existing levels.
const cueGain = {
  swing:1.14,impact:1.45,kickHit:1.45,personCrash:1.26,wallCrash:1.24,
  hornCar:1.24,hornTruck:1.29,hornEv:1.15,hornBike:1.12,brake:1.18,
};
const tau = Math.PI * 2;
function sampleFor(kind) {
  if (effectBuffers.has(kind)) return effectBuffers.get(kind);
  const [length, recipe] = effects[kind], rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1,Math.ceil(length*rate),rate), data=buffer.getChannelData(0);
  let seed=252149039+kind.charCodeAt(0)*76813, low=0, high=0;
  for(let i=0;i<data.length;i++) {
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const n=seed/2147483648-1;
    low+=(n-low)*.044; high+=(n-high)*.23;
    const band=high-low, grit=n-high;
    const wave=(f,dt=t,b=0)=>Math.sin(tau*(f*dt+b*dt*dt));
    const body=(f,decay,dt=t,b=0)=>dt<0?0:wave(f,dt,b)*Math.exp(-dt*decay);
    const burst=(v,decay,dt=t)=>dt<0?0:v*Math.min(1,dt*320)*Math.exp(-dt*decay);
    const held=(a,b)=>Math.max(0,Math.min(1,(t-a)*57,(b-t)*49));
    let out=0;
    switch(recipe){
      case 'doorOpen':
        out=burst(.45*grit+.49*high,76)+.23*body(410,46)+burst(.58*band,17,t-.039)
          +.095*body(312,12,t-.045,155);break;
      case 'doorClose':
        out=.55*body(111,23,t,-95)+.21*body(292,35)+burst(.59*high,41)
          +burst(.61*grit,108,t-.042)+.1*body(624,91,t-.045);break;
      case 'footstep':
        out=.49*body(120,32,t,-98)+burst(.68*band+.43*low,31)+burst(.16*grit+.13*high,52,t-.028);break;
      case 'waterEntry':
      case 'waterStroke': {
        const heavy=recipe==='waterEntry';
        out=burst(.64*band+.28*grit,heavy?12:18)+burst(.52*low,heavy?9:13,t-.068);
        for(const [delay,hz] of [[.026,450],[.083,310],[.124,530],[.19,380],[.24,580],[.32,430]]) {
          if(!heavy&&delay>.16)break;
          out+=.12*body(hz,32,t-delay,-420)+burst(.27*band,43,t-delay);
        }
        break;
      }
      case 'airSwing':
        out=(.89*band+.37*low+.11*grit)*Math.sin(Math.PI*t/length)**2;break;
      case 'punchHit':
        out=.49*body(151,30,t,-110)+.31*body(88,24,t,-83)
          +burst(.91*band+.39*grit,63)+.19*body(274,53,t-.003);break;
      case 'shoeHit':
        out=.72*body(91,20,t,-51)+.24*body(155,42)
          +burst(.67*high+.29*grit,49)+burst(.44*band+.19*grit,29,t-.031);break;
      case 'bodyContact':
        out=.64*body(85,21,t,-43)+burst(.52*low+.53*band,26)
          +burst(.49*band+.17*grit,22,t-.048)+.18*body(157,29,t-.056);break;
      case 'wallContact':
        out=.49*body(123,21,t,-78)+.23*body(521,32)+burst(.53*band+.3*grit,33)
          +burst(.3*high,15,t-.061);break;
      case 'braking':
        out=(.62*band+.07*grit+.105*wave(1250,t,-570)+.049*wave(1790,t,-900))
          *Math.sin(Math.PI*t/length)**2*(.79+.21*wave(22));break;
      case 'reader':
        out=.54*(wave(1115)+.10*wave(2230))*held(.014,.081)
          +.38*(wave(1390)+.08*wave(2780))*held(.105,.224);break;
      case 'rollingOpen':
      case 'rollingClose':
        out=(.64*band+.19*wave(137))*Math.sin(Math.PI*t/length)**1.7
          +.33*body(recipe==='rollingOpen'?195:123,35,t-.22)+burst(.52*high,53,t-.215);break;
      case 'button':
        out=.5*body(790,54)+burst(.39*grit+.16*band,71);break;
      case 'traction':
        out=(.38*wave(83,t,18)+.15*wave(166,t,36)+.14*band)*Math.sin(Math.PI*t/length)**2;break;
      case 'arrival':
        out=.46*body(880,10)+.10*body(1760,15)+.34*body(1174,10,t-.105)+.07*body(2348,18,t-.105);break;
      case 'horn':
      case 'truckHorn': {
        const hz=recipe==='truckHorn'?131:256;
        out=(.4*wave(hz)+.3*wave(hz*1.21)+.12*wave(hz*2)+.050*wave(hz*3)+.026*wave(hz*3.63))*held(0,length-.018);
        break;
      }
      case 'evHorn':
        out=(.54*wave(780)+.085*wave(1560))*(held(0,.127)+.8*held(.162,.307));break;
      case 'bikeBell':
        out=.47*body(1390,11)+.15*body(2110,15)+.072*body(2750,20)
          +.33*body(1390,10,t-.115)+.12*body(2110,15,t-.115);break;
    }
    data[i]=Math.max(-.95,Math.min(.95,out))*Math.min(1,t*360,(length-t)*48);
  }
  effectBuffers.set(kind,buffer);
  return buffer;
}
export function cue(kind, level=1, rate=1, gap=0) {
  if (ctx?.state!=='running'||!effects[kind]||level<=.012) return;
  const t=ctx.currentTime;
  if(gap&&t-(lastEffect.get(kind)??-Infinity)<gap)return;
  lastEffect.set(kind,t);
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=sampleFor(kind);
  src.playbackRate.value=rate;
  gain.gain.value=Math.max(0,Math.min(1,level))*(cueGain[kind]??1);
  src.connect(gain).connect(effectsBus);
  src.onended=()=>{src.disconnect();gain.disconnect();};
  src.start(t+.004);
}
export function doorSound(distance, opening) {
  cue(opening?'unlatch':'shut',.63*Math.max(0,1-distance/15)**1.3,opening?1.02:.97,.15);
}
export function brakeSound(kind, speed) {
  const narrow=['cycle','ev','moto','skate'].includes(kind);
  cue('brake',Math.min(.68,(speed-.8)/13)*(narrow?.56:1),narrow?1.19:1,.32);
}
export function hornSound(kind) {
  cue(kind==='cycle'?'hornBike':kind==='ev'||kind==='parcel'?'hornEv':kind==='truck'?'hornTruck':'hornCar',.74);
}
export function wallBump(speed) {
  if(Math.abs(speed)>=1.25) cue('wallCrash',Math.min(.8,Math.abs(speed)/12),.9,.32);
}

// Local original rhythm and applause clips for the player's action wheel.
// No timer or queued audio survives a canceled animation or a new choice.
const moveAudio=new Map(), moveTempo={bounce:120,shuffle:120,wave:120,flare:117,airflare:131,mill:114,spin:126};
const moveKick={bounce:[0,3,7,10],shuffle:[0,4,8,12],wave:[0,6,10],flare:[0,7,10,14],
  airflare:[0,4,7,11,14],mill:[0,7,8,13],spin:[0,6,10,13,15]};
const moveNotes={bounce:[48,55,58,55],shuffle:[45,52,57,55],wave:[50,57,60,57],
  flare:[43,50,53,55],airflare:[47,54,59,62],mill:[41,48,51,48],spin:[52,55,59,64]};
const moveClap={bounce:[0,.21,.47],shuffle:[0,.13,.28,.48],wave:[.05,.29,.54],
  flare:[0,.036,.16,.23,.35,.54],airflare:[0,.084,.17,.49,.57,.67],
  mill:[0,.12,.24,.36,.48,.60,.75],spin:[.04,.14,.24,.32]};
function actionBuffer(def,applause){
  const key=def.id+':'+def.seconds+':'+Number(applause);
  if(moveAudio.has(key))return moveAudio.get(key);
  const rate=ctx.sampleRate, cadence=moveClap[def.id]??moveClap.bounce;
  const pattern=moveNotes[def.id]??moveNotes.bounce, bpm=moveTempo[def.id]??120;
  const seconds=applause?cadence.at(-1)+.20:def.seconds;
  const b=ctx.createBuffer(1,Math.ceil(rate*seconds),rate), d=b.getChannelData(0);
  let seed=113981+pattern[0]*19231, low=0,mid=0;
  const kicks=moveKick[def.id]??moveKick.bounce;
  const wave=(f,t)=>Math.sin(Math.PI*2*f*t);
  const decay=(x,f)=>x<0?0:Math.min(1,x*560)*Math.exp(-x*f);
  if(applause){
    for(let i=0;i<d.length;i++){
      const t=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      low+=(noise-low)*.025;mid+=(noise-mid)*.25;
      const band=mid-low, grit=noise-mid;
      let v=0;
      for(const [j,offset] of cadence.entries()){
        const a=t-offset;
        v+=(.46*band+.2*grit+.18*wave(724+j*31,a))*decay(a,42)+
          (.38*band+.12*grit)*decay(a-.017,37);
      }
      d[i]=Math.max(-.92,Math.min(.92,v*Math.min(1,t*94,(seconds-t)*24)));
    }
  } else {
    // An eight-count backing loop with kick, snare, hats, a pitched bass and
    // clipped chord/melody stabs. All notes are synthesised locally.
    const eighth=30/bpm, sixteen=eighth/2;
    const voice=(offset,span,fn)=>{
      const n=Math.max(0,Math.round(offset*rate));
      for(let j=0;j<Math.min(d.length-n,Math.ceil(span*rate));j++){
        const u=j/rate;d[n+j]+=fn(u)*Math.min(1,u*340);
      }
    };
    for(let i=0;i*sixteen<seconds;i++){
      const at=i*sixteen,k=i%16;
      const root=pattern[Math.floor(i/8)%pattern.length];
      const bass=440*2**((root-69)/12);
      if(kicks.includes(k)){
        voice(at,.26,u=>.75*Math.sin(Math.PI*2*(49*u+2.6*(1-Math.exp(-u*58))))*Math.exp(-u*16));
      }
      if(k===4||k===12||(def.id==='shuffle'&&k===15)){
        voice(at,.19,u=>{
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const raw=seed/2147483648-1;
          mid+=(raw-mid)*.22;
          return (.72*mid+.20*(raw-mid)+.26*wave(178,u))*Math.exp(-u*22);
        });
      }
      if(k%2===0||k===3||k===15){
        voice(at,k===6||k===14?.16:.079,u=>{
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const raw=seed/2147483648-1;
          low+=(raw-low)*.39;
          return (raw-low)*(k%4===2?.24:.15)*Math.exp(-u*(k===6||k===14?23:65));
        });
      }
      if(k%4===0||k===6||k===11||k===14){
        const f=bass*(k===6?1.5:k===14?2:1);
        voice(at,eighth*.97,u=>(.51*wave(f,u)+.15*wave(f*2,u)+.07*wave(f*3,u))*Math.exp(-u*8));
      }
      if(k===2||k===6||k===9||k===14||(def.id==='wave'&&k===12)){
        const melody=pattern[(Math.floor(i/2)+1)%pattern.length];
        const f=440*2**((melody+(k===9?24:12)-69)/12);
        const chord=def.id==='wave'||def.id==='bounce'?1.25992:1.18921;
        voice(at,eighth*1.65,u=>{
          const env=Math.exp(-u*(def.id==='wave'?8:13));
          const vibrant=def.id==='shuffle'||def.id==='spin'||def.id==='airflare';
          return (.22*wave(f,u)+.16*wave(f*chord,u)+.11*wave(f*1.4983,u)+
            (vibrant?.083:.048)*wave(f*2,u)+.032*wave(f*3,u))*env;
        });
      }
    }
    let energy=0;
    for(let i=0;i<d.length;i++)energy+=d[i]*d[i];
    const gain=Math.min(2.2,.24/Math.sqrt(energy/d.length));
    for(let i=0;i<d.length;i++){
      const t=i/rate;
      d[i]=Math.tanh(d[i]*gain*1.04)*Math.min(1,t*125,(seconds-t)*30);
    }
  }
  moveAudio.set(key,b);return b;
}

export function stuntSound(def,applause=false){
  // Called from pointer-up / key-up, so suspended mobile contexts can recover.
  enable();
  if(!ctx||ctx.state==='closed')return;
  const node=ctx.createBufferSource(), gain=ctx.createGain();
  node.buffer=actionBuffer(def,applause);
  gain.gain.value=applause?.26:.94;
  node.connect(gain).connect(danceBus);
  let ended=false, stopping=false;
  const lift=()=>{
    if(playingDance!==node)return;
    playingDance=null;
    bus.gain.setTargetAtTime(.44,ctx.currentTime,.13);
  };
  if(!applause){
    playingDance=node;
    bus.gain.setTargetAtTime(.23,ctx.currentTime,.05);
  }
  node.onended=()=>{
    if(ended)return;
    ended=true;lift();node.disconnect();gain.disconnect();
  };
  const started=ctx.currentTime+(applause?0:.016);
  node.start(started);
  const stop=()=>{
    if(ended||stopping)return;
    stopping=true;lift();
    const t=ctx.currentTime;
    gain.gain.setTargetAtTime(0,t,.006);
    node.stop(t+.029);
  };
  if(!applause)stop.elapsed=()=>ctx.state==='running'?Math.max(0,ctx.currentTime-started):null;
  return stop;
}

let localCrowdCheer;
export function stuntCheer(){
  if(!ctx||ctx.state==='closed')return;
  const rate=ctx.sampleRate,duration=1.22;
  if(!localCrowdCheer||localCrowdCheer.sampleRate!==rate){
    localCrowdCheer=ctx.createBuffer(1,Math.ceil(rate*duration),rate);
    const pcm=localCrowdCheer.getChannelData(0);
    // Staggered rising-and-falling vowel calls, not another burst of claps.
    const voices=[
      [.05,.70,215,390,670,1290,.31],[.14,.78,162,455,820,1420,.24],
      [.25,.83,255,470,720,1550,.27],[.38,.70,192,360,920,1490,.23],
      [.19,.94,137,410,710,1175,.21],
    ];
    const phases=voices.map(()=>0);
    let seed=1030751,slow=0,breath=0;
    for(let i=0;i<pcm.length;i++){
      const seconds=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;
      slow+=(white-slow)*.049;breath+=(white-breath)*.31;
      let sample=0;
      for(let v=0;v<voices.length;v++){
        const [delay,len,base,crest,f1,f2,volume]=voices[v],t=(seconds-delay)/len;
        if(t<=0||t>=1)continue;
        const pitch=base+(crest-base)*Math.sin(Math.PI*t)**1.52+6*Math.sin(seconds*(45+3*v));
        const phase=phases[v]+=tau*pitch/rate;
        const envelope=Math.sin(Math.PI*t)**.70*Math.min(1,t/.13,(1-t)/.16);
        let vowel=.27*Math.sin(phase);
        for(let j=2;j<=8;j++){
          const frequency=pitch*j;
          const formant=.68*Math.exp(-Math.pow((frequency-f1)/260,2))+.48*Math.exp(-Math.pow((frequency-f2)/370,2));
          vowel+=formant*Math.sin(phase*j)/Math.sqrt(j);
        }
        sample+=volume*envelope*(vowel+.27*(breath-slow));
      }
      pcm[i]=Math.tanh(sample*1.24)*Math.min(1,(duration-seconds)*25);
    }
  }
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=localCrowdCheer; gain.gain.value=.29;
  node.connect(gain).connect(danceBus);
  let ended=false;
  const dispose=()=>{if(ended)return;ended=true;node.disconnect();gain.disconnect();};
  node.onended=dispose;node.start();
  return ()=>{if(ended)return;node.stop();dispose();};
}

let washBuffer;
// Separate, cancellable flowing water, started only after game audio is enabled.
export function washWater(){
  if(ctx?.state!=='running')return null;
  const sr=ctx.sampleRate;
  if(!washBuffer||washBuffer.sampleRate!==sr){
    washBuffer=ctx.createBuffer(1,Math.floor(sr*.914),sr);
    const data=washBuffer.getChannelData(0);
    let slow=0,fast=0,seed=218331317;
    for(let i=0;i<data.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;
      slow+=(white-slow)*.029;fast+=(white-fast)*.28;
      data[i]=(.81*(fast-slow)+.084*(white-fast))*(.91+.09*Math.sin(i/sr*tau*11));
    }
  }
  const audio=ctx,t=audio.currentTime,src=audio.createBufferSource(),gain=audio.createGain(),filter=audio.createBiquadFilter();
  src.buffer=washBuffer;src.loop=true;
  filter.type='highpass';filter.frequency.value=530;
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.29,t+.075);
  src.connect(filter).connect(gain).connect(effectsBus);
  src.start(t);
  src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
  return ()=>{
    const at=audio.currentTime;
    gain.gain.cancelScheduledValues(at);
    gain.gain.setTargetAtTime(0,at,.028);src.stop(at+.14);
  };
}

// Classroom voice is independent of one-shot NPC dialogue and can be
// cancelled synchronously even while the sample is still downloading.
export function classroomVoice(url,{done,unavailable,volume=1}={}){
  let stopped=false, source=null, gain=null, filter=null, level=volume;
  const clear=()=>{
    source?.disconnect();gain?.disconnect();filter?.disconnect();
    source=gain=filter=null;
  };
  (async()=>{
    try{
      await Promise.resolve();
      if(stopped)return;
      if(!ctx)throw Error('Audio not initialized');
      if(ctx.state==='suspended'||ctx.state==='interrupted')await ctx.resume();
      const buffer=await recording(url);
      if(stopped)return;
      if(!buffer||ctx.state!=='running')throw Error('Classroom recording unavailable');
      source=ctx.createBufferSource();gain=ctx.createGain();filter=ctx.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=4200;
      gain.gain.value=Math.max(0,level);
      source.buffer=buffer;source.connect(filter).connect(gain).connect(output);
      source.onended=()=>{clear();if(!stopped)done?.();};
      source.start();
    }catch{
      clear();
      if(!stopped)unavailable?.();
    }
  })();
  return {
    stop(){stopped=true;if(source)source.stop();clear();},
    level(v){level=v;if(gain)gain.gain.setTargetAtTime(Math.max(0,v),ctx.currentTime,.06);}
  };
}
let classroomPaper;
export function bookPaper(kind){
  if(ctx?.state!=='running')return;
  const sr=ctx.sampleRate;
  if(!classroomPaper||classroomPaper.sampleRate!==sr){
    classroomPaper=ctx.createBuffer(1,Math.ceil(sr*.39),sr);
    const data=classroomPaper.getChannelData(0);let smooth=0,sus=0,seed=258074011;
    for(let i=0;i<data.length;i++){
      const t=i/sr;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;
      smooth+=.185*(white-smooth);sus+=.033*(smooth-sus);
      const fade=Math.sin(Math.PI*t/.39)**1.44;
      const folds=.70+.30*Math.sin(t*137+.8*Math.sin(t*92));
      data[i]=(.65*(smooth-sus)+.20*(white-smooth))*fade*folds;
    }
  }
  const note=ctx.createBufferSource(),gain=ctx.createGain(),f=ctx.createBiquadFilter();
  note.buffer=classroomPaper;note.playbackRate.value=kind==='turn'?1.10:.86;
  f.type='lowpass';f.frequency.value=kind==='turn'?3600:2500;
  gain.gain.value=kind==='turn'?.37:.23;
  note.connect(f).connect(gain).connect(effectsBus);
  note.onended=()=>{note.disconnect();f.disconnect();gain.disconnect();};
  note.start();
}

// One envelope drives the voiced pulses and the face, even on a slow frame.
const chuckles=[[.10,.18],[.35,.27],[.67,.21],[.92,.20],[1.16,.19],[1.37,.19]];
export function expression(kind,variant){
  const start=performance.now()*.001;
  const out=ctx?.createGain();
  let stopped=false;
  if(out&&kind==='laugh'){
    out.gain.value=1.4;
    out.connect(effectsBus);
    laughBuffer?.then(buffer=>{
      if(!buffer||stopped)return;
      const source=ctx.createBufferSource();
      source.buffer=buffer;
      source.connect(out);
      source.onended=()=>out.disconnect();
      source.start();
    });
  }else if(out){
    out.gain.value=.72;
    out.connect(effectsBus);
    const shift=variant===25?1.16:variant===26?.79:1;
    for(const [delay,dur,hz] of [[.08,.3,265],[.52,.42,211]]){
      const t=ctx.currentTime+delay,o=ctx.createOscillator(),env=ctx.createGain();
      o.type='sawtooth';
      o.frequency.setValueAtTime(hz*shift*.76,t);
      o.frequency.exponentialRampToValueAtTime(hz*shift*1.08,t+.036);
      o.frequency.exponentialRampToValueAtTime(hz*shift*.66,t+dur);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(.43,t+.032);
      env.gain.exponentialRampToValueAtTime(.001,t+dur);
      o.connect(env);
      for(const f of [440,900]){
        const formant=ctx.createBiquadFilter();
        formant.type='bandpass';formant.frequency.value=f*shift;formant.Q.value=4;
        env.connect(formant).connect(out);
      }
      o.start(t);o.stop(t+dur);
    }
  }
  return {kind,beat:0,stop(){stopped=true;out?.disconnect();},update(){
    const age=performance.now()*.001-start;
    this.beat=kind==='laugh'?chuckles.reduce((a,[t,d])=>Math.max(a,Math.sin(Math.PI*Math.min(1,Math.max(0,(age-t)/d)))),0):Math.sin(age*2.2);
    return age<(kind==='laugh'?2.02:1.4);
  }};
}

// Original procedural transients, low body, delayed reflection, and mechanical click.
const shotBuffers=new Map();
export function shotSound(id){
  if(!ctx)return;
  const [hz,length,noise,delay]=({
    0:[69,1.36,.95,.156],1:[165,.32,.62,.066],2:[222,.19,.55,.044],3:[103,.61,.68,.118],
    4:[92,.52,.94,.09],5:[141,.36,.74,.072],6:[109,.86,.78,.162],7:[184,.25,.58,.051],
    8:[72,.73,.87,.092],9:[125,.22,.65,.048],10:[124,.47,.72,.08],11:[205,.17,.6,.036],
    12:[85,.58,.93,.078],13:[130,.52,.75,.089],14:[113,.29,.75,.071],
    '-1':[160,.21,.9,.044],'-2':[1240,.46,.95,.013]
  })[id]||[133,.29,.65,.068];
  if(!shotBuffers.has(id)){
    const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(length*rate),rate),a=b.getChannelData(0);
    let low=0,hi=0;
    for(let i=0;i<a.length;i++){
      const t=i/rate,n=Math.random()*2-1;
      low+=.055*(n-low);hi+=.52*(n-hi);
      const attack=Math.min(1,t/.0013),u=t/length;
      const crack=(n-hi)*noise*Math.exp(-u*25);
      const thud=(Math.sin(6.283*hz*t*(1-.43*u))*.48+low*1.42)*Math.exp(-u*8);
      const tail=(id===0?2.8*low:id===8?hi:hi*.57)*Math.exp(-u*4);
      const click=t>delay?.22*Math.sin(6.283*hz*6*t)*Math.exp(-(t-delay)*95):0;
      const echo=t>delay?a[i-Math.floor(delay*rate)]*.21:0;
      a[i]=Math.tanh(crack+thud+tail+click+echo)*attack*Math.min(1,(1-u)*20);
    }
    shotBuffers.set(id,b);
  }
  const src=ctx.createBufferSource(),g=ctx.createGain();
  src.buffer=shotBuffers.get(id);src.playbackRate.value=.966+Math.random()*.068;
  g.gain.value=id===0?.47:id===9?.18:.29;src.connect(g).connect(effectsBus);src.start();
}
