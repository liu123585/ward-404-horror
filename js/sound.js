import { asset } from './kit.js';
import {laughClip} from './laugh-clip.js';
import {mascotClip} from './mascot-chuckle.js';
let laughBuffer,mascotBuffer;

// Sample every 20 ms once at decode time, then interpolate on the audio clock.
function measureLaugh(buffer){
  const pcm=buffer.getChannelData(0),stride=Math.round(buffer.sampleRate*.02);
  const levels=new Float32Array(Math.ceil(pcm.length/stride)+1);
  for(let i=0;i<pcm.length;i+=stride){
    let energy=0;
    for(let j=i;j<Math.min(i+stride,pcm.length);j++)energy+=pcm[j]*pcm[j];
    const db=10*Math.log10(energy/stride+1e-10);
    levels[i/stride]=Math.min(1,Math.max(0,(db+32)/12));
  }
  for(let i=1;i<levels.length-1;i++)levels[i]=levels[i]*.6+.2*(levels[i-1]+levels[i+1]);
  return {buffer,levels};
}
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
  warmShots();
  const bytes=Uint8Array.from(atob(laughClip),ch=>ch.charCodeAt(0));
  laughBuffer=ctx.decodeAudioData(bytes.buffer).catch(()=>null);
  const sample=Uint8Array.from(atob(mascotClip),ch=>ch.charCodeAt(0));
  mascotBuffer=ctx.decodeAudioData(sample.buffer).then(measureLaugh).catch(()=>null);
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
let exhaustWave;
export function travel(active, ride, _distance, speed, kind, vehicle) {
  if (!ctx) return;
  const rolling=active&&ride,velocity=rolling?Math.abs(speed):0;
  const v=Math.min(1,velocity/15),now=ctx.currentTime;
  windGain.gain.setTargetAtTime(v*.14,now,.16);
  if(rolling&&vehicle?.root.userData.outlets&&!vehicle.wrecked&&!vehicle.afloat){
    // One fundamental plus uneven firing harmonics through the existing low pass.
    if(!exhaustWave)exhaustWave=ctx.createPeriodicWave(new Float32Array(10),
      new Float32Array([0,.69,.21,.44,.17,.26,.085,.14,.055,.032]));
    if(motor.type!=='custom')motor.setPeriodicWave(exhaustWave);
    const bike=kind==='moto',heavy=kind==='truck',sport=vehicle.name.startsWith('兰');
    const idle=bike?46:heavy?32:sport?53:41;
    const load=bike?v:Math.min(1,vehicle.thrust||0);
    const span=bike?8:heavy?7:sport?13:10;
    const gear=Math.min(5,Math.floor(velocity/span));
    const rev=Math.min(1.16,velocity/(span*(1+gear*.73)));
    const pulse=Math.sin(now*10.7)+.34*Math.sin(now*21.9);
    const frequency=idle+(bike?208:heavy?64:sport?173:119)*rev+load*11+pulse*1.1;
    motor.frequency.setTargetAtTime(frequency,now,.084);
    motorFilter.frequency.setTargetAtTime(frequency*(2.4+load*2.7),now,.085);
    motorGain.gain.setTargetAtTime(.035+.034*v+.034*load,now,.068);
    return;
  }
  if(motor.type!=='sine')motor.type='sine';
  motorFilter.frequency.setTargetAtTime(1400,now,.15);
  motorGain.gain.setTargetAtTime(vehicle?.wrecked||vehicle?.afloat?0:kind==='skate'?v*.012:v*.042,now,.14);
  motor.frequency.setTargetAtTime(kind==='skate'?92+v*95:110+v*235,now,.11);
}

// Separate sole transients and sole roll. There is no continuous foot-noise
// layer; each cached sample falls to silence within its own short envelope.
const soleSurfaces={
  tile:[142,288,506,.042,.24,.095,.18],
  asphalt:[125,224,395,.045,.23,.049,.15],
  snow:[78,114,181,.066,.08,.32,.036],
  wet:[137,217,390,.051,.19,.18,.095],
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
    let contact=0;
    if(surface==='snow'){
      // A soft granular compression that follows the sole roll.
      const crush=.4+.6*Math.sin(t*178+variant)**6;
      contact=(mid-lo)*crush*(env(t,.009,28)+.73*env(u,.012,35))*.52;
    }else if(surface==='wet'){
      const spray=(noise-mid)*.17+.06*Math.sin(tau*t*(740+3200*t));
      contact=spray*(env(t,.003,43)+.66*env(u,.005,49));
    }
    out[i]=(heel+soleRoll+contact)*Math.min(1,(duration-t)*74);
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

// Synthesize once during campus loading. No PCM loops on key release or landing.
const moveAudio=new Map();
let preparation;
export function prepareStunts(defs){
  if(preparation||!window.AudioContext)return preparation;
  const url=new URL('./stunt-samples.js',import.meta.url);
  url.search=new URL(import.meta.url).search;
  const jobs=defs.flatMap(({id,seconds})=>[false,true].map(applause=>({
    key:id+':'+Number(applause),def:{id,seconds},applause
  })));
  jobs.push({key:'cheer'});
  const save=(key,samples)=>{
    const b=new AudioBuffer({length:samples.length,numberOfChannels:1,sampleRate:44100});
    b.copyToChannel(samples,0);
    moveAudio.set(key,b);
  };
  preparation=new Promise((resolve,reject)=>{
    let worker;
    try{
      worker=new Worker(url,{type:'module'});
      worker.onerror=()=>{worker.terminate();reject(new Error('Audio worker unavailable'));};
      worker.onmessage=({data})=>{
        save(data.key,data.samples);
        if(moveAudio.size===jobs.length){worker.terminate();resolve();}
      };
      for(const job of jobs)worker.postMessage(job);
    }catch(e){worker?.terminate();reject(e);}
  }).catch(async()=>{
    // Older browsers without module workers can still prepare during loading.
    const {renderCue}=await import(url.href);
    for(const job of jobs)if(!moveAudio.has(job.key)){
      await new Promise(done=>setTimeout(done,0));
      save(job.key,renderCue(job));
    }
  }).catch(err=>console.warn('Dance cues unavailable',err));
  return preparation;
}

export function stuntSound(def,applause=false){
  // Called from pointer-up / key-up, so suspended mobile contexts can recover.
  enable();
  if(!ctx||ctx.state==='closed')return;
  const node=ctx.createBufferSource(), gain=ctx.createGain();
  const clip=moveAudio.get(def.id+':'+Number(applause));
  if(!clip)return;
  node.buffer=clip;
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

export function stuntCheer(){
  const localCrowdCheer=moveAudio.get('cheer');
  if(!ctx||ctx.state==='closed'||!localCrowdCheer)return;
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
// One wheel gesture. The clip has about 120 ms of quiet before the first chuckle.
export function expression(outfit){
  const mascot=outfit===25||outfit===23;
  const start=performance.now()*.001, lead=.18;
  let source,recording,onset,stopped=false;
  const out=ctx?.createGain();
  if(out){
    out.gain.value=1.4;
    out.connect(effectsBus);
    (mascot?mascotBuffer:Promise.resolve(null)).then(async take=>{
      const buffer=take?.buffer??await laughBuffer;
      if(!buffer||stopped)return;
      const elapsed=performance.now()*.001-start-lead;
      if(elapsed>=buffer.duration){out.disconnect();return;}
      recording=take;
      onset=ctx.currentTime-elapsed;
      source=ctx.createBufferSource();
      source.buffer=buffer;
      source.connect(out);
      source.onended=()=>out.disconnect();
      source.start(Math.max(ctx.currentTime,onset),Math.max(0,elapsed));
    });
  }
  return {kind:'puff',beat:0,stop(){
    if(stopped)return;
    stopped=true;
    if(source){
      out.gain.setTargetAtTime(0,ctx.currentTime,.005);
      source.stop(ctx.currentTime+.03);
    }else out?.disconnect();
  },update(){
    if(stopped)return false;
    const age=recording?ctx.currentTime-onset:performance.now()*.001-start-lead;
    if(age<.10){
      this.beat=Math.sin(Math.PI*(age+lead)/(lead+.10));
    }else{
      this.kind='laugh';
      if(recording){
        const x=age*50,i=Math.floor(x),a=recording.levels[i]||0;
        this.beat=a+((recording.levels[i+1]||0)-a)*(x-i);
        return age<recording.buffer.duration;
      }
      this.beat=chuckles.reduce((a,[t,d])=>Math.max(a,Math.sin(Math.PI*Math.min(1,Math.max(0,(age-t)/d)))),0);
    }
    return age<2.02;
  }};
}

// Original layered Foley. Keep the direct hit centered and scatter only reflections.
const shotBuffers=new Map();
function renderShot(id){
  const rate=24000;
  const duration={1:.36,2:.18,4:.81,5:.47,6:1.23,8:.87,9:.15,airGun:.26,missile:.67}[id];
  const b=ctx.createBuffer(2,Math.ceil(duration*rate),rate);
  const a=b.getChannelData(0),right=b.getChannelData(1);
  // A resonant noise band and a falling pressure pulse, both with short attack ramps.
  function burst(start,decay,hz,amount,rise=.00065){
    let y=0,last=0;
    const k=1-Math.exp(-2*Math.PI*hz/rate);
    for(let i=Math.round(start*rate),t=0;i<a.length&&t<decay*7;i++,t+=1/rate){
      y+=k*(Math.random()*2-1-y);
      last+=k*.23*(y-last);
      a[i]+=(y-last)*amount/Math.sqrt(k)*Math.min(1,t/rise)*Math.exp(-t/decay);
    }
  }
  function pulse(start,hz,end,decay,amount){
    let phase=0;
    for(let i=Math.round(start*rate),t=0;i<a.length&&t<decay*7;i++,t+=1/rate){
      phase+=2*Math.PI*(end+(hz-end)*Math.exp(-4*t/decay))/rate;
      a[i]+=amount*Math.sin(phase)*Math.min(1,t/.0009)*Math.exp(-t/decay);
    }
  }
  function clack(t,hz,gain){
    burst(t,.006,4600,gain);
    pulse(t,hz,hz*.92,.012,gain*.32);
    pulse(t,hz*1.65,hz*1.6,.007,gain*.18);
  }
  let taps=[];
  switch(id){
    case 1: // pistol slide
      burst(0,.013,8100,1.55);pulse(.001,490,148,.031,.77);
      burst(.006,.033,1250,.83);clack(.042,2120,.65);clack(.083,1330,.43);
      taps=[[.091,.18],[.147,.075]];break;
    case 2: // short, dry bolt chatter
      burst(0,.009,4100,1.31);pulse(0,370,205,.018,.65);
      clack(.018,960,.6);burst(.027,.021,900,.45);break;
    case 4: // wide blast, followed by two strokes of the pump
      burst(0,.039,5400,1.4);burst(.009,.092,410,1.68);pulse(.003,164,54,.099,.94);
      burst(.312,.045,2600,.6,.03);clack(.389,830,.88);
      burst(.46,.043,1480,.68,.018);clack(.531,650,1.02);
      taps=[[.116,.22],[.193,.13]];break;
    case 5: // sharp crack over a firm midrange body
      burst(0,.016,9000,1.68);burst(.004,.047,960,1.27);
      pulse(.002,298,92,.049,.92);clack(.057,1580,.52);
      taps=[[.071,.24],[.133,.105]];break;
    case 6: // isolated snap, long outdoor return and bolt
      burst(0,.009,9800,2.15);burst(.012,.067,1850,1.52);
      pulse(.008,235,65,.117,1.06);burst(.04,.19,390,.91,.028);
      clack(.59,1240,.67);burst(.62,.046,3100,.52,.015);clack(.81,790,.85);
      taps=[[.169,.38],[.296,.22],[.43,.125],[.536,.075]];break;
    case 8: case 'missile': {
      const air=id==='missile';
      burst(0,.036,810,1.54);pulse(0,air?245:156,49,.081,.99);
      burst(.021,.19,air?4200:2100,1.27,.077);burst(.066,.155,515,1.32,.054);
      taps=[[.113,.16]];break;
    }
    case 9: // overlapping rotary pulses
      pulse(0,188,85,.023,.94);burst(0,.014,1740,1.46);
      burst(.004,.008,6600,.78);clack(.032,590,.53);break;
    case 'airGun':
      burst(0,.021,2600,1.25);pulse(0,132,48,.046,1.08);
      burst(.021,.046,390,1.06);clack(.048,465,.53);break;
  }

  // Reverse traversal reads only dry samples. No feedback or per-shot delay nodes.
  for(let i=a.length-1;i>=0;i--){
    let left=a[i],r=left;
    for(const [delay,gain] of taps){
      const j=i-Math.round(delay*rate);
      if(j>0)left+=gain*(a[j]+a[j-1])*.5;
      if(j>249)r+=gain*(a[j-248]+a[j-249])*.5;
    }
    const fade=Math.min(1,(a.length-1-i)/(rate*.018));
    a[i]=Math.tanh(left)*fade;right[i]=Math.tanh(r)*fade;
  }
  return b;
}
const shotLevel={1:.31,2:.245,4:.32,5:.28,6:.34,8:.29,9:.19,airGun:.21,missile:.27};
// Fill one variant per idle slice, outside the render loop. The first shot
// can always fall back to synchronous generation on a cold start.
const shotSerial=new Map();
function warmShots(){
  if(!window.requestIdleCallback)return;
  const todo=[8,'missile',...Object.keys(shotLevel).map(k=>Number(k)||k).filter(k=>k!==8&&k!=='missile')];
  let index=0;
  function next(deadline){
    if(deadline.timeRemaining()>6){
      if(!shotBuffers.has(0)){prepareImpact(0);window.requestIdleCallback(next);return;}
      const id=todo[index%todo.length],key=id+':'+Math.floor(index/todo.length);
      if(!shotBuffers.has(key))shotBuffers.set(key,renderShot(id));
      index++;
    }
    if(index<todo.length*3)window.requestIdleCallback(next);
  }
  window.requestIdleCallback(next);
}
export function shotSound(id){
  if(!ctx)return;
  if(shotLevel[id]){
    const variant=shotSerial.get(id)||0,key=id+':'+variant;
    shotSerial.set(id,(variant+1)%3);
    if(!shotBuffers.has(key))shotBuffers.set(key,renderShot(id));
    const src=ctx.createBufferSource(),g=ctx.createGain();
    src.buffer=shotBuffers.get(key);
    src.playbackRate.value=.982+Math.random()*.036;
    g.gain.value=shotLevel[id];
    src.connect(g).connect(effectsBus);src.start();return;
  }
  if(!shotBuffers.has(id))prepareImpact(id);
  const src=ctx.createBufferSource(),g=ctx.createGain();
  src.buffer=shotBuffers.get(id);src.playbackRate.value=.966+Math.random()*.068;
  g.gain.value=id===0?.47:.29;src.connect(g).connect(effectsBus);src.start();
}

function prepareImpact(id){
  // Impacts are separate from firing sounds.
  const [hz,length,noise,delay]=({
    0:[69,1.36,.95,.156],'-1':[160,.21,.9,.044],'-2':[1240,.46,.95,.013]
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
      const tail=(id===0?2.8*low:hi*.57)*Math.exp(-u*4);
      const click=t>delay?.22*Math.sin(6.283*hz*6*t)*Math.exp(-(t-delay)*95):0;
      const echo=t>delay?a[i-Math.floor(delay*rate)]*.21:0;
      a[i]=Math.tanh(crack+thud+tail+click+echo)*attack*Math.min(1,(1-u)*20);
    }
    shotBuffers.set(id,b);
  }
}

// Two independent stereo loops avoid allocating nodes for individual drops.
let rainMix;
export function prepareRain(){
  if(!ctx||rainMix)return;
  const warm=()=>{if(ctx&&!rainMix)rainMix=makeRain()};
  if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:600});
  else setTimeout(warm,45);
}
function makeRain(){
  const level=ctx.createGain(), shade=ctx.createBiquadFilter(), impacts=ctx.createGain();
  level.gain.value=0;
  shade.type='lowpass';shade.Q.value=.48;
  impacts.connect(shade);shade.connect(level).connect(bus);
  for(const close of [false,true]){
    const rate=24000, n=close?151217:105829;
    const clip=ctx.createBuffer(2,n,rate);
    for(let channel=0;channel<2;channel++){
      const samples=clip.getChannelData(channel);
      let low=0,mid=0;
      for(let i=0;i<n;i++){
        const x=Math.random()*2-1;
        low+=(x-low)*.026;mid+=(x-mid)*.36;
        if(!close)samples[i]=(.49*low+.19*mid+.055*x)*(.89+.11*Math.sin(6.283*i/n));
      }
      if(close)for(let start=0;start<n;start+=60+Math.floor(Math.random()*620)){
        const amp=.025+.26*Math.random()**3, pitch=.31+Math.random()*.92;
        let envelope=amp,phase=0;
        for(let j=0;j<620;j++){
          phase+=pitch*(1+.001*j);
          samples[(start+j)%n]+=envelope*(.31*Math.sin(phase)+Math.random()*1.5-.75);
          envelope*=.991;
        }
      }
    }
    const src=ctx.createBufferSource();
    src.buffer=clip;src.loop=true;src.connect(close?impacts:shade);src.start();
  }
  return {level,shade,impacts};
}
const stormMix={
  off:[0,850,.1],shelter:[.29,900,.16],street:[.72,9700,1.14],
  open:[.64,6900,.61],water:[.69,5400,.92],
};
export function rainfall(place){
  if(!ctx||(!rainMix&&place==='off'))return;
  rainMix??=makeRain();
  if(place===rainMix.place)return;
  const [volume,cutoff,drops]=stormMix[place];
  rainMix.place=place;
  rainMix.level.gain.setTargetAtTime(volume,ctx.currentTime,volume?.17:.045);
  rainMix.shade.frequency.setTargetAtTime(cutoff,ctx.currentTime,.12);
  rainMix.impacts.gain.setTargetAtTime(drops,ctx.currentTime,.12);
}

// Follow the strongest nearby rolling sound rather than stacking every motor.
let roadBed;
export function roadNoise(level=0,pan=0,speed=0,wet=false,own=0){
  if(!ctx||!ctx.createStereoPanner)return;
  if(!roadBed){
    if(!level&&!own)return;
    const layer=()=>{
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),stereo=ctx.createStereoPanner();
      src.buffer=wind.buffer;src.loop=true;filter.type='bandpass';filter.Q.value=.58;gain.gain.value=0;
      src.connect(filter).connect(gain).connect(stereo).connect(bus);src.start(0,Math.random());
      return {filter,gain,stereo};
    };
    roadBed=[layer(),layer()];
  }
  const [near,tires]=roadBed,t=ctx.currentTime;
  near.stereo.pan.setTargetAtTime(Math.max(-1,Math.min(1,pan)),t,.09);
  near.filter.frequency.setTargetAtTime((wet?1050:230)+Math.abs(speed)*19,t,.09);
  near.gain.gain.setTargetAtTime(level*.42,t,.085);
  tires.filter.frequency.setTargetAtTime((wet?1470:270)+own*12,t,.13);
  tires.gain.gain.setTargetAtTime(Math.min(1,own/33)*(wet?.17:.115),t,.12);
}
