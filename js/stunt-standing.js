// Original standing choreography: eight counts at exactly 120 BPM (4 s).
// Solidity is in stage coords: the stance shoe never follows torso twist.
export const STANDING_SECONDS=4;
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const lerp=(a,b,f)=>a+(b-a)*f;
const radians=(x)=>x*Math.PI/180;
const vec=(x,y,z)=>[x,y,z];
const neutral=s=>[s*.166,0,.018*s];

// Tracks give accents their own curves rather than forcing all joints into
// a single oscillator. Identical neighboring keys are deliberate holds.
function at(track,beat){
  for(let i=1;i<track.length;i++){
    const a=track[i-1], b=track[i];
    if(beat<=b[0]){
      const t=smooth((beat-a[0])/(b[0]-a[0]));
      return a.slice(1).map((v,j)=>lerp(v,b[j+1],t));
    }
  }
  return track.at(-1).slice(1);
}

// A foot stays still between swings. Bring the shoe toward the front before
// crossing laterally to avoid dragging or hitting the stationary ankle.
function shoes(s,beat,plan){
  let x=neutral(s)[0], z=neutral(s)[2];
  for(const [start,end,dx,dz,h,cross] of plan){
    if(beat<=start)break;
    if(beat<end){
      const t=(beat-start)/(end-start), k=smooth(t);
      const bow=cross ? Math.sin(Math.PI*t)**2*.14 : 0;
      const lift=h*Math.sin(Math.PI*t)**2;
      return [lerp(x,dx,k),lift,lerp(z,dz,k)+bow];
    }
    x=dx; z=dz;
  }
  return [x,0,z];
}

// Work around the current stance point: a shoe follows a heel/toe arc
// during transfers, instead of turning both foot targets around the body.
function shoeRoll(beat, plan, accent=1){
  for(const [start,end] of plan){
    if(beat>=start-.10&&beat<end+.09){
      const t=clamp((beat-start+.10)/(end-start+.19));
      return Math.sin(Math.PI*t)**2*Math.cos(Math.PI*t)*accent;
    }
  }
  return 0;
}

const bounceShoes=[
  [[.27,.99,-.342,-.038,.083],[3.50,3.97,-.178,-.019,.079],
   [4.42,4.94,-.271,.123,.073],[7.22,7.66,-.166,-.018,.068]],
  [[1.40,1.98,.302,.081,.083],[4.00,4.37,.166,.018,.068],
   [5.42,5.98,.302,-.029,.068],[7.67,7.96,.166,.018,.051]],
];
// Beat, hip x, hip z, knee sink, torso/shoulder roll, chest pitch,
// independent chest twist, and the paired ear->chest arm accent.
const groove=[
  [0,0,0,0,0,0,0,0],[.38,-.023,-.012,.033,1,4,-2,.18],
  [1,-.133,-.026,.139,11,8,-7,.88],[1.24,-.137,-.026,.125,8,6,-4,.86],
  [1.53,-.031,-.012,.047,1,3,-1,.15],[2,.128,.042,.161,-10,9,8,-.92],
  [2.54,.038,.018,.05,-2,4,1,-.18],[3,-.133,.012,.194,11,12,-8,.93],
  [3.22,-.126,.009,.158,8,8,-5,.73],[3.48,-.081,.001,.139,5,7,-4,.35],
  [4,.078,.011,.215,-12,13,10,-.93],[4.26,.027,.002,.174,-5,8,4,-.56],
  [4.53,-.026,.034,.084,3,5,-5,.34],[5,-.138,.065,.17,11,10,-9,1],
  [5.54,-.042,.027,.056,3,3,-2,.08],[6,.139,-.004,.149,-11,8,10,-1],
  [6.52,.030,.002,.043,0,2,0,-.1],[7,-.103,.04,.127,8,7,-8,.83],
  [7.23,-.073,.028,.084,6,6,-5,.48],[7.67,.005,.006,.025,1,1,0,.05],
  [8,0,0,0,0,0,0,0],
];
function bounce(beat){
  const [sway,shiftZ,drop,roll,pitch,axial,hit]=at(groove,beat);
  const pulse=Math.sin(beat*Math.PI)**2;
  return {sway,shiftZ:shiftZ+.021*pulse,drop,
    roll:radians(roll*.81),pitch:radians(pitch),axial:radians(axial*.57),
    chest:radians(axial*.58+4*Math.sin(beat*Math.PI)*pulse),
    head:radians(axial*-.16),
    feet:s=>shoes(s,beat,bounceShoes[s<0?0:1]),
    shoeRoll:s=>shoeRoll(beat,bounceShoes[s<0?0:1],.57),
    shoeTurn:s=>s*.13,
    joints:s=>{
      const bias=clamp((1+s*hit)*.5);
      const accent=Math.abs(hit);
      // One arm draws up next to the ear while its partner catches
      // across the chest. Midpoint releases back into the down groove.
      return [
        vec(s*(.48+.36*bias*accent),-.78+.64*bias*accent,.39+.22*(1-bias)),
        vec(s*lerp(-.67,.24,bias),.32+.51*bias*accent,.73-.16*bias),
      ];
    }};
}

const crossShoes=[
  [[.44,1.01,.336,.373,.127,true],[1.35,1.96,-.177,-.027,.133,true],
   [4.39,5.01,.326,.397,.144,true],[5.37,5.96,-.166,-.018,.139,true]],
  [[2.43,3.01,-.333,.395,.146,true],[3.37,3.97,.174,.027,.128,true],
   [6.37,7.02,-.324,.363,.135,true],[7.39,7.92,.166,.018,.121,true]],
];
// Out/in arm counterphrase; the supporting knee softens on each cross
// accent and the next step starts only after weight is back at center.
const rock=[
  [0,0,0,0,0,0,0,0],[.38,.123,-.014,.077,-6,6,-5,.23],
  [1,.157,.075,.147,-9,11,-27,1],[1.19,.128,.068,.137,-7,9,-23,.95],
  [1.64,.113,.03,.086,-3,4,-11,.35],[2,0,0,.079,0,5,2,.05],
  [2.43,-.114,.018,.08,6,6,10,.25],[3,-.156,.077,.159,9,12,30,1],
  [3.19,-.145,.067,.143,8,9,25,.89],[3.67,-.103,.034,.092,4,6,10,.34],
  [4,0,0,.065,0,5,-2,.05],[4.4,.121,.018,.083,-6,5,-9,.25],
  [5,.166,.089,.155,-10,12,-31,1],[5.23,.143,.07,.141,-8,10,-27,.88],
  [5.67,.09,.031,.081,-4,6,-13,.40],[6,0,0,.066,0,4,1,.07],
  [6.38,-.117,.02,.085,5,5,9,.24],[7,-.151,.087,.148,8,11,26,1],
  [7.27,-.114,.071,.126,6,9,19,.85],[7.63,-.065,.025,.060,3,5,8,.27],
  [8,0,0,0,0,0,0,0],
];
function shuffle(beat){
  const [sway,shiftZ,drop,roll,pitch,axial,open]=at(rock,beat);
  const side=Math.sin(beat*Math.PI*.5), twist=axial*.8;
  return {sway:sway*.86,shiftZ,drop,roll:radians(roll),pitch:radians(pitch),axial:radians(twist),
    chest:radians(axial*.43),head:radians(-twist*.34+side*6*open),
    feet:s=>shoes(s,beat,crossShoes[s<0?0:1]),
    shoeRoll:s=>shoeRoll(beat,crossShoes[s<0?0:1],.64),
    shoeTurn:s=>s*.16+side*.29*open,
    joints:s=>{
      const lead=lerp(.77,1,clamp((1+s*side)*.5));
      const reach=open*(.73+.27*lead);
      const counter=(1-open)*Math.sin(beat*Math.PI)*.20;
      return [
        vec(s*lerp(.36,.98,reach),lerp(-.81,.08,open*lead),lerp(.43,.14*lead,open)+s*counter),
        vec(s*lerp(-.80,.92,open),lerp(.19,.45*lead,open),lerp(.62,.15,open)+s*counter),
      ];
    }};
}

// Timing is the illusion: the wrist folds, straightens through the elbow,
// crest reaches the shoulder/chest, then leaves the other wrist. The torso
// responds only when the crest passes the shoulders. The return reverses it.
const bell=(b,c,r)=>{const t=Math.abs((b-c)/r);return t<1?.5+.5*Math.cos(Math.PI*t):0;};
function wave(beat){
  const stage=smooth((beat-.05)/.78)*smooth((7.96-beat)/.88);
  const phrase=[[.87,1],[4.22,-1]];
  const component=(s,j)=>phrase.reduce((v,[start,dir])=>{
    const inOrder=s===dir?j:5-j;
    return v+bell(beat,start+inOrder*.355,.53);
  },0);
  const rightShoulder=component(-1,2),leftShoulder=component(1,2);
  const chest=phrase.reduce((v,[start,dir])=>v+dir*bell(beat,start+.88,.49),0);
  const peak=phrase.reduce((v,[start])=>v+bell(beat,start+.88,.53),0);
  return {
    sway:(leftShoulder-rightShoulder)*.053,
    shiftZ:peak*-.021, drop:.035*stage+.042*peak,
    roll:radians(11)*(leftShoulder-rightShoulder),
    pitch:radians(3+6*peak)*stage, axial:radians(4)*chest,
    chest:radians(8)*chest,head:radians(-9)*chest,
    shoeTurn:s=>s*.14,
    feet:s=>shoes(s,beat,s<0?[[.24,.70,-.265,-.071,.059],[7.33,7.91,-.166,-.018,.062]]:
      [[.72,1.04,.232,.043,.042],[7.00,7.29,.166,.018,.046]]),
    joints:s=>{
      const shoulder=component(s,2),elbow=component(s,1),wrist=component(s,0);
      return [
        vec(s*(.95-.19*elbow),lerp(-.73,.024,stage)+.55*elbow+.22*shoulder,.13+.09*shoulder),
        vec(s*(.91-.14*wrist-.10*elbow),lerp(.05,.016,stage)-.57*elbow+.22*shoulder+.22*wrist,
          lerp(.61,.12,stage)+.15*wrist-.045*shoulder),
        undefined,undefined,vec(s*.9,1.28*wrist-.22*elbow,.1),
      ];
    }};
}

const poses={bounce,shuffle,wave};
export function standingPose(id,p){
  const choreography=poses[id];if(!choreography)return;
  p=clamp(p);const beat=p*8;
  const w=smooth(beat/.65)*smooth((8-beat)/.61);
  return {w,yaw:0,brace:undefined,feetWeight:1,mill:false,swipeKick:0,stroke:0,...choreography(beat)};
}
