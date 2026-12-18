import {T,box,cyl,group} from './kit.js';

const length={button:.46,flush:.61,swipe:.73,receive:1.04,offer:.88,
  sign:1.26,read:1.45,borrow:.91,returnBook:.85,piano:1.87,remote:.65,
  fill:1.18,glasses:.94,greet:.82,laundry:.92};
const seated=s=>s&&!['monitor','grandstand'].includes(s.kind);
const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp;
const ease=t=>{const u=clamp(t,0,1);return u*u*(3-2*u);};
export const serviceLocked=p=>!!(p.ride||p.vehicle||p.board||p.air||p.swim||p.flying||p.climb||
  p.punch||p.windup||p.chargeUse||p.washUse||p.drinkPose||p.mealPose||p.hoopPose||p.racketPose||
  p.escalator||p.skateTrick||(p.seat&&!seated(p.seat)));

// One small cancellable visual state. A service still completes exactly once at
// its previous interaction point; the animation never blocks movement or rules.
export function startService(P,kind,station=null) {
  if(!length[kind]||serviceLocked(P)||!Number.isFinite(P.x+P.y+P.z))return false;
  if(P.serviceUse?.kind===kind&&P.serviceUse.age<.14)return false;
  P.serviceUse={kind,age:0,duration:length[kind],x:P.x,y:P.y,z:P.z,seat:P.seat??null,
    station: Number.isFinite(station?.x+station?.z)?[station.x,station.z]:null};
  return true;
}
export function tickService(P,dt) {
  const a=P.serviceUse;
  if(!a)return;
  const liftButton=a.kind==='button'&&Math.abs(P.x-a.x)+Math.abs(P.z-a.z)<.18;
  if(serviceLocked(P)||Math.hypot(P.x-a.x,P.z-a.z)>.46
      ||(!liftButton&&Math.abs(P.y-a.y)>.28)||(P.seat??null)!==a.seat) {
    P.serviceUse=null;
    return;
  }
  a.age+=Math.max(0,dt);
  if(a.age>=a.duration)P.serviceUse=null;
}

function adorn(a, sx, yaw) {
  if(!a.station) return 0;
  const dx=a.station[0]-a.x,dz=a.station[1]-a.z;
  if(Math.sin(yaw)*dx+Math.cos(yaw)*dz<-.06) return 0;
  return clamp((Math.cos(yaw)*dx-Math.sin(yaw)*dz)*.16,-sx,sx);
}
export function serviceMotion(a,{seat,yaw=0,crouch=0}={}) {
  const p=clamp(a.age/a.duration,0,1), aim=adorn(a,.18,yaw), down=seat?.36:Math.min(.15,crouch*.12);
  const weight=ease(p/.18)*ease((1-p)/.23), extend=Math.sin(Math.PI*ease(p))**.85;
  let right,left,head=0,prop=null,anchor='right',angle=0,visible=p>.1&&p<.88;
  switch(a.kind){
    case 'button':
      right=[-.17+aim,mix(1.03,1.24,extend),mix(.22,.58,extend)];head=.07*weight;break;
    case 'flush':
      right=[-.23+aim,1.03-.26*extend,.24+.24*extend];head=.18*weight;break;
    case 'swipe':
      right=[mix(-.36,.05,ease((p-.19)/.58))+aim,1.04-.08*extend,.27+.24*extend];
      angle=-.74;prop='card';head=.14*weight;break;
    case 'receive':
    case 'offer':{
      const take=a.kind==='receive',q=take?ease((p-.38)/.5):1-ease((p-.14)/.5);
      const z=mix(.53,.30,q),y=mix(.91,1.03,q);
      right=[-.23+aim,y,z];left=[.23+aim,y,z];
      prop=take?'parcel':'tray';anchor='both';
      visible=take?p>.35&&p<.87:p>.12&&p<.67;head=.19*weight;break;
    }
    case 'sign': {
      const scratch=Math.sin(p*37), wobble=.042*scratch;
      left=[.14+aim,1.01,.38];right=[-.14+aim+.09*extend+wobble,1.105+.014*scratch,.40+.04*Math.cos(p*24)];
      prop='board';anchor='left';angle=.30;head=.25*weight;break;
    }
    case 'read':
    case 'borrow':
    case 'returnBook': {
      const reach=a.kind==='borrow'?1-ease((p-.20)/.6):a.kind==='returnBook'?ease((p-.18)/.54):.18;
      if(a.kind==='returnBook')visible=p>.1&&p<.69;
      if(a.kind==='borrow')visible=p>.27&&p<.89;
      const z=.31+.20*reach;
      right=[-.125+aim,.99+.13*reach,z+.036*Math.sin(p*21)];
      left=[.13+aim,.99+.13*reach,z];prop='book';anchor='both';angle=.58;
      head=(a.kind==='read'?.30:.19)*weight;break;
    }
    case 'piano': {
      const beat=p*49;
      right=[-.27+.07*Math.sin(p*7.4),1.01+.042*Math.cos(beat),.44+.032*Math.sin(beat)];
      left=[.27+.065*Math.cos(p*8.1),1.01+.040*Math.cos(beat+2.25),.45+.027*Math.sin(beat+3)];
      head=.20*weight;break;
    }
    case 'remote':
      right=[-.24+aim,1.02+.22*extend,.30+.27*extend];prop='remote';angle=-.22;
      break;
    case 'fill':
      right=[-.24+aim,.87-.04*extend,.37+.14*extend];prop='bottle';head=.20*weight;break;
    case 'glasses':
      right=[-.16+aim,1.06+.43*extend,.30-.08*extend];
      left=[.16+aim,1.07+.42*extend,.30-.08*extend];prop='glasses';anchor='both';
      break;
    case 'laundry':
      right=[-.24+aim,1.01+.30*extend,.33+.20*extend];left=[.18+aim,1.01+.09*extend,.33];
      prop='cloth';anchor='right';visible=p>.39&&p<.88;head=.10*weight;break;
    case 'greet':
      right=[-.28+aim-.055*Math.sin(p*16),1.03+.35*extend,.25+.18*extend];head=.08*weight;break;
  }
  for(const arm of [right,left]) if(arm)arm[1]-=down;
  return {right,left,head,weight,prop,anchor,angle,visible};
}

const templates=new Map();
function model(kind) {
  if(templates.has(kind))return templates.get(kind).clone();
  const holder=new T.Group(), paper=0xf4e7cf, ink=0x385265;
  const plank=(c,x,y,z,a,b,d)=>box(holder,c,x,y,z,a,b,d);
  switch(kind){
    case 'card':
      plank(0x147e7a,0,.008,.017,.090,.008,.057);
      plank(0xf6e3b0,0,.014,.010,.065,.002,.008);break;
    case 'parcel':
      plank(0xac7447,0,.040,.033,.33,.21,.24);
      plank(0xe5bb85,0,.146,.033,.044,.005,.242);
      plank(paper,.081,.149,.044,.085,.003,.070);
      for(let j=0;j<4;j++) plank(ink,.063+.010*j,.152,.046,.004,.002,.036);
      break;
    case 'tray':
      plank(0x398785,0,.033,.03,.55,.035,.35);
      cyl(holder,0xe6dfca,.016,.065,.05,.094,.036);
      break;
    case 'board':
      plank(0x81563d,-.08,.026,.04,.23,.023,.286);
      plank(paper,-.08,.040,.043,.202,.004,.25);
      plank(ink,-.08,.046,.151,.078,.012,.026);
      for(let j=0;j<4;j++) plank(0x6b8392,-.080,.044,.017+j*.030,.15,.002,.004);
      break;
    case 'book':
      for(const s of [-1,1]){
        plank(0x396d75,s*.088,.012,.035,.169,.023,.199);
        plank(paper,s*.086,.028,.035,.158,.019,.183);
        for(let j=0;j<4;j++)plank(0x86959c,s*.083,.039,.002+j*.025,.11,.002,.006);
      } break;
    case 'remote':
      plank(0x34454d,0,.015,.031,.058,.025,.119);
      for(let j=0;j<3;j++) plank(j?paper:0xe86d61,0,.031,.003+.020*j,.029,.009,.012);
      break;
    case 'bottle':
      cyl(holder,0xb5e6f4,0,.028,.025,.043,.17);
      cyl(holder,0x3284bf,0,.122,.025,.035,.025);
      cyl(holder,0xe0f3f4,0,.041,.025,.044,.044);
      break;
    case 'glasses':
      for(const s of [-1,1]){
        plank(ink,s*.079,.041,.017,.123,.012,.011);
        plank(ink,s*.079,-.016,.017,.123,.012,.011);
        for (const k of [-1,1])plank(ink,s*.079+k*.058,.013,.017,.010,.059,.012);
      }
      plank(ink,0,.018,.017,.044,.012,.011);break;
    case 'cloth':
      plank(0x8497ba,0,.014,.038,.17,.017,.155);
      plank(0xb5c1d9,.018,.026,.045,.14,.012,.108);
      break;
  }
  templates.set(kind,holder);
  return holder.clone();
}

// Props live under the actor, only for the duration of the gesture. Their
// position is derived from the solved wrist bones, never from the camera.
export function actorServiceProps(root,right,left) {
  let holder=null,current=null;
  const a=new T.Vector3(),b=new T.Vector3();
  return pose=>{
    if(!pose?.prop||!pose.visible||!right||!left){if(holder)holder.visible=false;return;}
    if(!holder||current!==pose.prop){
      holder?.removeFromParent();holder=model(pose.prop);root.add(holder);current=pose.prop;
    }
    holder.visible=true;
    const hand=pose.anchor==='left'?left:right;
    root.worldToLocal(hand.getWorldPosition(a));
    if(pose.anchor==='both')a.lerp(root.worldToLocal(left.getWorldPosition(b)),.5);
    holder.position.copy(a);holder.rotation.set(pose.angle??0,0,0);
  };
}
