// Local original rhythm and applause clips for the player's action wheel.
// No timer or queued audio survives a canceled animation or a new choice.
const moveTempo={bounce:120,shuffle:120,wave:120,flare:117,airflare:131,mill:114,spin:126};
const moveKick={bounce:[0,3,7,10],shuffle:[0,4,8,12],wave:[0,6,10],flare:[0,7,10,14],
  airflare:[0,4,7,11,14],mill:[0,7,8,13],spin:[0,6,10,13,15]};
const moveNotes={bounce:[48,55,58,55],shuffle:[45,52,57,55],wave:[50,57,60,57],
  flare:[43,50,53,55],airflare:[47,54,59,62],mill:[41,48,51,48],spin:[52,55,59,64]};
const moveClap={bounce:[0,.21,.47],shuffle:[0,.13,.28,.48],wave:[.05,.29,.54],
  flare:[0,.036,.16,.23,.35,.54],airflare:[0,.084,.17,.49,.57,.67],
  mill:[0,.12,.24,.36,.48,.60,.75],spin:[.04,.14,.24,.32]};
const rate=44100,tau=2*Math.PI;
function rhythm(def,applause){
  const cadence=moveClap[def.id]??moveClap.bounce;
  const pattern=moveNotes[def.id]??moveNotes.bounce, bpm=moveTempo[def.id]??120;
  const seconds=applause?cadence.at(-1)+.20:def.seconds;
  const d=new Float32Array(Math.ceil(rate*seconds));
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
  return d;
}

function cheers(){
  const duration=1.22,pcm=new Float32Array(Math.ceil(rate*duration));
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
  return pcm;
}

export function renderCue({def,applause}){
  return def?rhythm(def,applause):cheers();
}
if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
  self.onmessage=({data})=>{
    const samples=renderCue(data);
    self.postMessage({key:data.key,samples},[samples.buffer]);
  };
}
