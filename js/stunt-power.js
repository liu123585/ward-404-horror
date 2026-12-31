// Original blocking and timing for the four breaking power moves.
const TAU=Math.PI*2, PI=Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(p,a,b)=>ease((p-a)/(b-a));
const gate=(p,a,b,c,d)=>ramp(p,a,b)*(1-ramp(p,c,d));
const v=(x,y,z)=>[x,y,z];
const circ=(a,y,r=1)=>v(Math.sin(a)*r,y,Math.cos(a)*r);
// Shape-preserving cubic interpolation: keep speed across monotonic
// keys instead of pausing on each drawing. Reverse-direction accents still ease.
function keys(rows,p){
  if(p<=rows[0][0])return rows[0].slice(1);
  const slope=(i,j)=>{
    if(i<=0||i>=rows.length-1)return 0;
    const a=rows[i-1],b=rows[i],c=rows[i+1];
    const left=b[0]-a[0],right=c[0]-b[0],u=(b[j]-a[j])/left,w=(c[j]-b[j])/right;
    if(u*w<=0)return 0;
    const f=2*right+left,g=right+2*left;
    return (f+g)/(f/u+g/w);
  };
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    if(p>b[0])continue;
    const d=b[0]-a[0],t=(p-a[0])/d,t2=t*t,t3=t2*t;
    return a.slice(1).map((x,j)=>{
      j++;
      return (2*t3-3*t2+1)*x+(t3-2*t2+t)*d*slope(i-1,j)
        +(-2*t3+3*t2)*b[j]+(t3-t2)*d*slope(i,j);
    });
  }
  return rows.at(-1).slice(1);
}

// Contact locations stay stationary between takeoff and release; a move may
// reuse a hand later at a different stage coordinate, just like a real step.
function contact(p,windows){
  for(const [x,z,a,b,c,d] of windows){
    const w=gate(p,a,b,c,d);
    if(w>.001)return [x,z,w];
  }
  return null;
}
const localLeg=(s)=>[v(s*.21,-.94,.21),v(s*.16,-.96,.16)];
const feetDefault=s=>[s*.183,0,0];
const arm=(s,reaching=0)=>[v(s*.62,-.5+reaching*.62,.37),v(s*(.23+.14*reaching),-.75+reaching*.76,.6)];
const pack=(armPose,legPose=localLeg)=>(s)=>[...armPose(s),...legPose(s)];
function standard(p){
  return {w:gate(p,0,.09,.92,1),pitch:0,roll:0,yaw:0,axial:0,drop:0,sway:0,shiftZ:0,
    joints:pack(arm),feet:feetDefault,feetWeight:1,footYaw:0,
    mill:false,swipeKick:0,stroke:0,clearance:0};
}
const swipeBody=[
  // pitch, roll, rotation, long-axis twist, hip drop, lateral, fore-aft
  [0,0,0,0,0,0,0,0],
  [.12,.17,-.14,-.19,0,.19,-.08,.085],
  [.22,-1.15,-.29,-.29,.02,.47,-.09,.045],
  [.31,-1.38,-.26,-.08,.27,.46,-.05,.018],
  [.415,-1.17,-.16,.75,.51,.31,.045,-.02],
  [.515,-1.19,.13,2.35,.97,.215,.10,.03],
  [.61,-1.10,.15,3.45,.86,.20,.09,.068],
  [.70,-.99,.06,4.55,.65,.25,.035,.061],
  [.79,-.62,-.09,5.76,.22,.35,-.04,.082],
  [.89,.14,.018,TAU,0,.32,-.035,.052],
  [1,0,0,TAU,0,0,0,0],
];
function swipe(p,m){
  [m.pitch,m.roll,m.yaw,m.axial,m.drop,m.sway,m.shiftZ]=keys(swipeBody,p);
  m.handPins=s=>s<0?contact(p,[
    [-.39,-.25,.12,.225,.355,.426],[-.32,.075,.595,.676,.777,.841],
  ]):contact(p,[
    [.28,-.29,.205,.28,.323,.367],[.40,.19,.367,.421,.704,.783],
  ]);
  m.joints=pack(s=>arm(s,1-(m.handPins(s)?.[2]??0)));
  m.armDirs=s=>[v(s*.17,-1,-.11),v(s*.08,-1,-.065),m.handPins(s)?.[2]??0];
  const [phase,up,fanning]=keys([[0,-.42,0,.52],[.30,-.42,0,.48],[.385,.32,.28,.58],[.52,2.08,.58,.62],
    [.63,3.59,.46,.57],[.75,5.38,.025,.46],[.86,TAU,-.38,.32],[1,TAU,-.40,.24]],p);
  // Lead with one heel, follow with the other and tuck for the landing.
  const kick=gate(p,.274,.376,.765,.872);
  m.head=.46*gate(p,.18,.36,.65,.85);
  m.legDirs=s=>{
    const a=phase+s*(fanning+.27*kick), height=up+s*.46*Math.cos(phase-.43)+.12;
    return [circ(a,height),circ(a+s*.086,height-.04-.54*ramp(p,.635,.81)),kick];
  };
  m.feet=s=>{
    const ready=keys([[0,.18,0],[.14,.23,.06],[.27,.32,.41],[.60,.32,.41],[.82,.23,.40],[.90,.22,.24],[1,.183,0]],p);
    return [s*ready[0],s>0 ? .15*gate(p,.26,.35,.40,.50):0,ready[1]+s*.032*gate(p,.08,.22,.90,.99)];
  };
  m.feetWeight=Math.max(1-ramp(p,.272,.397),ramp(p,.755,.889));
  m.shoeTurn=s=>s*.15-.22*gate(p,.10,.21,.30,.49)+.36*gate(p,.69,.825,.875,.995);
  return m;
}
const airBody=[
  [0,0,0,0,0,0,0,0],
  [.115,.42,-.20,.18,0,.13,-.16,-.06],
  [.20,.55,-1.19,.075,0,.08,-.29,-.02],
  [.30,.21,-2.53,.62,0,.013,-.23,.13],
  [.39,-.24,-2.73,1.36,.08,.04,.08,.13],
  [.48,-.48,-2.17,2.41,.19,.04,.25,-.03],
  [.54,-.24,-2.79,3.35,.18,.025,.03,-.22],
  [.63,.15,-2.75,4.61,.13,.05,-.24,-.19],
  [.72,.31,-2.10,5.58,.12,.09,-.33,.01],
  [.82,.39,-1.08,6.06,0,.19,-.23,.13],
  [.91,.30,-.38,TAU,0,.20,-.075,.08],
  [1,0,0,TAU,0,0,0,0],
];
function air(p,m){
  [m.pitch,m.roll,m.yaw,m.axial,m.drop,m.sway,m.shiftZ]=keys(airBody,p);
  m.handPins=s=>s<0?contact(p,[[-.40,.13,.13,.203,.352,.425],[-.34,-.27,.503,.55,.713,.810]]):
    contact(p,[[.38,-.065,.318,.379,.435,.462],[.285,.16,.708,.771,.84,.89]]);
  m.joints=pack(s=>{
    const swing=s<0?gate(p,.358,.452,.478,.563):gate(p,.245,.33,.404,.459);
    return [v(s*(.73-.14*swing),.11+.61*swing,.24+.32*swing),
      v(s*(.59-.45*swing),-.13+.39*swing,.28+.32*swing)];
  });
  const [phase,raise,split]=keys([[0,-.3,-.56,.28],[.14,-.38,-.49,.48],[.24,.25,.18,.69],[.35,1.12,.91,.79],
    [.44,2.22,.68,.77],[.55,3.58,.89,.69],[.675,5.2,.75,.73],[.765,6.10,.17,.68],[.86,6.3,-.48,.43],[1,TAU,-1,.22]],p);
  const legs=gate(p,.142,.25,.727,.89);
  m.legDirs=s=>{
    const a=phase+s*(split+.56*legs), height=raise*.78+s*.51*Math.cos(phase-.29);
    return [circ(a,height,.74),circ(a+s*.06,height+.07,.77),legs];
  };
  m.feet=s=>[s*(.183+.11*gate(p,.03,.12,.84,.98)),s>0?.27*gate(p,.12,.22,.26,.34):0,.06*s*gate(p,.04,.12,.87,1)];
  m.feetWeight=Math.max(1-ramp(p,.132,.245),ramp(p,.753,.955));
  // Actual throw gap: a very short left-palm release before the right catches.
  m.clearance=.064*gate(p,.441,.479,.488,.534);
  m.shoeTurn=s=>s*.13-.29*gate(p,.037,.145,.189,.267)+.23*gate(p,.78,.875,.915,.993);
  return m;
}
function windmill(p,m){
  const low=gate(p,.09,.235,.83,.985);
  const k=keys([[0,0],[.176,0],[.24,.70],[.34,2.51],[.425,4.28],[.50,TAU],[.58,7.82],
    [.678,9.70],[.77,11.62],[.835,TAU*2],[1,TAU*2]],p)[0];
  const side=Math.sin(k),back=Math.cos(k);
  // Entry curls chest-down to its freeze, then rolls shoulder/back/front.
  const setup=gate(p,.04,.12,.18,.29);
  m.pitch=(-1.91+.12*side-.08*back)*low+.53*setup;
  m.roll=(.27*side+.043*Math.sin(k*2))*low+.18*setup;
  m.yaw=-k+.19*side*low;
  m.axial=-k+.16*side*low;
  m.drop=.36*low+.15*setup;
  m.sway=.14*side*low-.10*setup;
  m.shiftZ=(.03+.105*back)*low+.16*setup;
  const catchOn=gate(p,.17,.22,.80,.89);
  m.handPins=s=>{
    if(p<.205&&s<0)return contact(p,[[-.31,.26,.10,.155,.184,.207]]);
    // Only the front quarter takes a deliberate catch; the rest rides the shoulder/back.
    const w=catchOn*ease((-back-.42)/.50)*(s<0 ? ease(.70+side):ease(.44-side));
    return w>.005?[s*.34,.13,w]:null;
  };
  m.joints=pack(s=>{
    const brace=m.handPins(s)?.[2]||0;
    return [v(s*.42,-.18-.55*brace,.68),v(-s*.31,.62-.99*brace,.46)];
  });
  const legs=gate(p,.113,.274,.812,.93);
  m.legDirs=s=>{
    const a=m.yaw+s*1.28+.40, up=.31+s*.32*Math.sin(k+.51);
    return [circ(a,up,.88),circ(a+s*.025,up-.028,.89),legs];
  };
  m.feet=s=>[s*mix(.24,.183,ramp(p,.9,1)),0,.06*s*gate(p,0,.13,.94,1)];
  m.feetWeight=Math.max(1-ramp(p,.105,.267),ramp(p,.804,.918));
  return m;
}
function flare(p,m){
  const low=gate(p,.005,.211,.836,.987);
  const load=gate(p,.055,.146,.187,.269);
  const k=keys([[0,-.21],[.17,-.21],[.265,1.48],[.356,3.23],[.455,4.99],[.52,TAU],
    [.602,7.75],[.704,9.53],[.80,11.60],[.867,TAU*2],[1,TAU*2]],p)[0];
  const side=Math.sin(k),fore=Math.cos(k), scoop=Math.sin(k*2-.52);
  // Two broad split leg circles; the shoulders stay broadly pointed at
  // the audience while the weight crosses from one locked palm to the other.
  m.pitch=(-.04-1.045*fore)*low+.28*load;
  m.roll=(-1.14*side-.035*scoop)*low;
  m.yaw=(.27*side+.06*scoop)*low;
  m.axial=(.20*side)*low;
  m.drop=(.17+.064*fore)*low+.30*load;
  m.sway=-.108*side*low;
  m.shiftZ=(.354*fore+.032*scoop)*low;
  const hands=gate(p,.083,.225,.836,.93);
  m.handPins=s=>{
    const weight=hands*ease((.49+s*side)/.38);
    return weight>.002?[s*.365,-.038,weight]:null;
  };
  m.joints=pack(s=>{
    const release=1-(m.handPins(s)?.[2]??0);
    return [v(s*.64,-.64+.92*release,.12+.39*release),
      v(s*.32,-.88+1.1*release,.22+.40*release)];
  });
  m.armDirs=s=>[v(s*.20,-1,-.095),v(s*.12,-1,-.09),m.handPins(s)?.[2]??0];
  const legs=gate(p,.12,.249,.786,.945);
  m.legDirs=s=>{
    const a=k+s*(1.30+.095*fore)-.25;
    const up=.39+.37*Math.cos(a+.24)+.12*s*side;
    return [circ(a,up),circ(a+s*.036,up-.035),legs];
  };
  m.feet=s=>[s*mix(.26,.183,ramp(p,.87,1)),s>0?.13*gate(p,.075,.151,.193,.259):0,
    .095*s*gate(p,.035,.20,.94,1)];
  m.feetWeight=Math.max(1-ramp(p,.125,.240),ramp(p,.782,.965));
  m.shoeTurn=s=>s*.12-.20*gate(p,.035,.151,.185,.3)+.21*gate(p,.80,.88,.91,.995);
  return m;
}
export function powerPose(id,p){
  p=clamp(p);
  const m=standard(p);
  switch(id){
    case 'spin':return swipe(p,m);
    case 'airflare':return air(p,m);
    case 'mill':return windmill(p,m);
    case 'flare':return flare(p,m);
    default:return null;
  }
}
