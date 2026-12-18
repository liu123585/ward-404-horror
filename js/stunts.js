import * as T from '../vendor/three.module.min.js';
import { floor } from './halls.js';

// Original procedural stage moves. P and the collision body never leave
// their actual ground position just because the presentation moves in the air.
export const STUNTS = [
  { id:'bounce', title:'节奏律动', seconds:3.42, room:'bounce' },
  { id:'shuffle', title:'交叉步', seconds:3.65, room:'shuffle' },
  { id:'wave', title:'手臂波浪', seconds:3.30, room:'wave' },
  { id:'flare', title:'托马斯', seconds:3.62, room:'flare' },
  { id:'airflare', title:'A飞', sub:'Airflare', seconds:2.81, room:'airflare' },
  { id:'mill', title:'大风车', seconds:3.56, room:'mill' },
  { id:'spin', title:'360 Swipe', sub:'地板旋扫', seconds:2.36, room:'spin' },
];
const tau=Math.PI*2, count=STUNTS.length, slice=tau/count, up=-Math.PI/2;
const minmax=(v,a,b)=>Math.max(a,Math.min(b,v));
const sstep=v=>{v=minmax(v,0,1);return v*v*(3-2*v);};
export function stuntSector(dx,dy){
  if(Math.hypot(dx,dy)<25)return -1;
  const a=(Math.atan2(dy,dx)-up+tau+slice/2)%tau;
  return Math.floor(a/slice)%count;
}
function polar(a,r){return [130+Math.cos(a)*r,130+Math.sin(a)*r];}
function wedge(center){
  const a=center-slice*.486,b=center+slice*.486;
  return 'M '+polar(a,125)+' A 125 125 0 0 1 '+polar(b,125)+' L '+polar(b,39)+
    ' A 39 39 0 0 0 '+polar(a,39)+' Z';
}
export function stuntWheel(hud,{begin,choose,rotated=()=>false}){
  const doc=hud.ownerDocument, ns='http://www.w3.org/2000/svg';
  const make=(tag,cls,parent)=>{const e=doc.createElement(tag);e.className=cls;parent.append(e);return e;};
  const overlay=make('section','stunt-wheel',hud);
  overlay.hidden=true;
  overlay.setAttribute('aria-label','动作轮盘');
  const ring=make('div','stunt-ring',overlay);
  const svg=doc.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 260 260');svg.setAttribute('aria-hidden','true');
  ring.append(svg);
  const items=STUNTS.map((m,j)=>{
    const a=up+j*slice;
    const shape=doc.createElementNS(ns,'path');
    shape.setAttribute('d',wedge(a));svg.append(shape);
    const text=make('div','stunt-label',ring), pos=polar(a,82);
    text.style.left=pos[0]/2.6+'%'; text.style.top=pos[1]/2.6+'%';
    text.textContent=m.title;
    if(m.sub)make('small','',text).textContent=m.sub;
    return [shape,text];
  });
  const center=make('div','stunt-center',ring), selection=make('strong','',center);
  selection.setAttribute('aria-live','polite');
  const cursor=make('i','stunt-cursor',ring);cursor.setAttribute('aria-hidden','true');
  const hint=make('p','stunt-hint',overlay);
  const trigger=make('button','stunt-trigger',hud);
  trigger.type='button';trigger.textContent='动作';
  trigger.setAttribute('aria-label','按住并拖动选择舞蹈或特技');
  let origin=null, source=null, x=0,y=0,index=-1;
  function update(dx,dy){
    const len=Math.hypot(dx,dy),cap=Math.max(1,len/110);
    x=dx/cap;y=dy/cap;
    cursor.style.left=(50+x/2.6)+'%';cursor.style.top=(50+y/2.6)+'%';
    const next=stuntSector(x,y);
    if(next===index&&selection.textContent)return;
    index=next;
    items.forEach(([p,l],i)=>{p.classList.toggle('active',i===index);l.classList.toggle('active',i===index);});
    selection.textContent=index<0?'松开取消':STUNTS[index].title;
  }
  function open(from){
    if(source||!begin())return false;
    source=from;
    overlay.hidden=false;
    hint.textContent=from==='key'?'移动鼠标选方向 · 松开 X 执行 · Esc 取消':'拖向动作 · 松手执行 · 回到中心取消';
    update(0,0);
    return true;
  }
  function close(commit=false,from=source){
    if(!source||source!==from)return false;
    const selected=commit?STUNTS[index]:null;
    source=null;origin=null;overlay.hidden=true;update(0,0);
    if(selected)choose(selected);
    return true;
  }
  trigger.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation();
    if(!open('touch'))return;
    origin={id:e.pointerId,x:e.clientX,y:e.clientY};
    trigger.setPointerCapture?.(e.pointerId);
  };
  trigger.onpointermove=e=>{
    if(!origin||e.pointerId!==origin.id)return;
    const dx=e.clientX-origin.x,dy=e.clientY-origin.y;
    update(...(rotated()?[dy,-dx]:[dx,dy]));
  };
  trigger.onpointerup=e=>{if(e.pointerId===origin?.id)close(true,'touch');};
  trigger.onpointercancel=trigger.onlostpointercapture=()=>close(false,'touch');
  trigger.oncontextmenu=e=>e.preventDefault();
  return {
    get visible(){return !!source;}, open,close,
    mouse(dx,dy){if(source==='key')update(x+dx,y+dy);return !!source;},
  };
}

export function safeStuntState(p,now){
  return !p.ride&&!p.board&&!p.chargeUse&&!p.seat&&!p.swim&&!p.air&&!p.climb&&
    !p.flying&&!p.escalator&&!p.drinkPose&&!p.mealPose&&!p.hoopPose&&!p.racketPose&&
    !(p.down>now)&&!(p.recover>now)&&!(p.shove?.until>now)&&!(p.punch>.05);
}
// Width/depth measured on the four visible player rigs in stage space,
// including their hands and shoes. Check the support surface separately:
// a raised classroom floor, for example, is not the terrain below it.
const clearance={
  bounce:[-.52,.53,-.33,.53], shuffle:[-.62,.51,-.39,.57], wave:[-.93,.92,-.35,.45],
  flare:[-1.08,1.03,-1.08,1.03], airflare:[-1.28,1.12,-1.02,1.15],
  mill:[-1.04,1.04,-1.15,1.06], spin:[-1.08,1.25,-1.12,1.18],
};
export function stuntRoom(w,p,id){
  const range=clearance[id];if(!range||p.carTop)return false;
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  const spot=(x,z)=>[p.x+c*x+s*z,p.z-s*x+c*z];
  if(!Number.isFinite(p.y))return false;
  const power=!feetTrack[id], support=power?.53:.30;
  // Check ground only where a hand, shoulder or foot could carry weight;
  // peripheral fingertips do not have to be on the same floor tile.
  const center=floor(w,p,p.x,p.z);
  if(!Number.isFinite(center)||Math.abs(center-p.y)>.12)return false;
  for(const [x,z] of [[0,0],[-support,-support],[-support,support],[support,-support],[support,support]]){
    const [a,b]=spot(x,z), h=floor(w,p,a,b);
    if(!Number.isFinite(h)||Math.abs(h-center)>.105||
      (w.lake(a,b)!=null&&w.deck(a,b,center)==null&&h<=w.bridgeHeight(a,b,center)+.05))return false;
  }
  const [left,right,back,front]=range;
  for(let i=0,n=Math.ceil((right-left)/.16);i<=n;i++){
    for(let j=0,m=Math.ceil((front-back)/.16);j<=m;j++){
      const [x,z]=spot(mix(left,right,i/n),mix(back,front,j/m));
      if(w.solid(x,z,.105,false,center+.14)||w.solid(x,z,.105,false,center+.98)||
        w.footTraffic?.(x,z,center,.105,null,x,z,false))return false;
    }
  }
  return true;
}
const unit=(x,y,z)=>[x,y,z];
const mix=(a,b,t)=>a+(b-a)*t;
const upVector=new T.Vector3(0,1,0);
const tiltEuler=new T.Euler(0,0,0,'YXZ');
// Timed beats rather than sinusoidal foot skating. A foot only changes
// its horizontal location during its swing; holds preserve the plant.
function keys(track,t){
  if(t<=track[0][0])return track[0].slice(1);
  for(let i=1;i<track.length;i++){
    if(t>track[i][0])continue;
    const a=track[i-1],b=track[i],f=sstep((t-a[0])/(b[0]-a[0]));
    return a.slice(1).map((v,j)=>mix(v,b[j+1],f));
  }
  return track.at(-1).slice(1);
}
const feetTrack={
  bounce:[
    [[0,-.17,0,0],[.08,-.17,0,0],[.135,-.27,.065,.10],[.20,-.33,0,.16],[.48,-.33,0,.16],[.55,-.25,.063,.06],[.62,-.17,0,0],[1,-.17,0,0]],
    [[0,.17,0,0],[.25,.17,0,0],[.31,.13,.08,-.12],[.37,.09,0,-.16],[.53,.09,0,-.16],[.60,.14,.06,-.07],[.67,.17,0,0],[1,.17,0,0]],
  ],
  shuffle:[
    [[0,-.17,0,0],[.08,-.17,0,0],[.15,-.28,.12,.12],[.22,-.32,0,.24],[.49,-.32,0,.24],[.56,-.19,.13,.08],[.63,-.16,0,-.10],[.88,-.16,0,-.10],[.94,-.17,.065,-.05],[1,-.17,0,0]],
    [[0,.17,0,0],[.25,.17,0,0],[.31,.035,.14,-.14],[.39,-.075,0,-.20],[.64,-.075,0,-.20],[.71,.085,.13,-.14],[.79,.23,0,.12],[.89,.23,0,.12],[.95,.20,.07,.07],[1,.17,0,0]],
  ],
  wave:[
    [[0,-.17,0,0],[.18,-.17,0,0],[.26,-.25,.07,.07],[.33,-.28,0,.11],[.72,-.28,0,.11],[.80,-.23,.055,.045],[.88,-.17,0,0],[1,-.17,0,0]],
    [[0,.17,0,0],[.34,.17,0,0],[.41,.22,.055,-.035],[.48,.23,0,-.07],[.72,.23,0,-.07],[.80,.20,.055,-.035],[.88,.17,0,0],[1,.17,0,0]],
  ],
};
const swipeTorso=[
  [0,0,0,0,0,0,0],[.14,-.38,-.16,-.28,.18,-.08,-.05],
  [.27,-1.18,-.32,-.12,.30,-.12,-.12],[.39,-1.37,.08,.63,.23,-.03,-.14],
  [.51,-1.36,.16,1.72,.23,.075,-.045],[.63,-1.28,.25,3.34,.24,.16,.06],
  [.74,-.88,.28,4.96,.31,.09,.13],[.85,.20,.12,tau,.35,.03,.09],
  [1,0,0,tau,0,0,0],
];
const airTorso=[
  [0,0,0,0,0,0,0],[.14,.46,-.54,-.18,.20,-.13,.08],
  [.26,.28,-2.12,.35,.12,-.235,.04],[.37,.05,-2.97,1.75,.02,-.15,-.05],
  [.49,-.23,-3.31,3.12,.06,.22,-.045],[.59,-.10,-2.97,4.63,.05,.235,.065],
  [.69,.19,-2.82,5.75,.055,-.16,.095],[.78,.28,-1.85,6.14,.16,-.155,.13],
  [.90,.45,-.50,tau,.25,.02,.10],[1,0,0,tau,0,0,0],
];
export function stuntPose(id,p){
  p=minmax(p,0,1);
  const power=!feetTrack[id], w=sstep(p*(power?9:11))*sstep((1-p)*(power?9:11));
  const a=p*tau*3,pulse=Math.sin(a);
  let pitch=0,roll=0,yaw=0,sway=0,shiftZ=0,drop=0,axial=0,joints,feet,brace,feetWeight=1;
  if(!power){
    const track=feetTrack[id];
    feet=s=>keys(track[s<0?0:1],p);
    if(id==='bounce'){
      const [weight,lean,hit]=keys([[0,0,0,0],[.16,-.10,.16,1],[.33,-.11,-.16,-.75],[.49,-.06,.10,1],[.65,.09,-.18,-.85],[.81,.06,.13,.8],[1,0,0,0]],p);
      sway=weight;pitch=.09+.06*Math.cos(a*2);roll=lean;
      drop=(.055+.048*(.5+.5*Math.cos(a*2)))*w;
      joints=s=>[unit(s*(.44+.29*Math.max(0,s*hit)),-.55+.27*s*hit,.32+s*hit*.25),
        unit(-s*.30,.29+.43*s*hit,.79)];
    } else if(id==='shuffle'){
      const [weight,turn,lean]=keys([[0,0,0,0],[.23,-.15,-.34,-.16],[.41,-.19,-.23,.08],[.63,-.06,.23,-.12],[.79,.145,.36,.15],[1,0,0,0]],p);
      sway=weight;roll=lean;pitch=.15+.06*Math.sin(a);drop=(.075+.045*Math.cos(a)**2)*w;
      // Keep the planted shoes facing the stage; torso and hips counter-turn.
      axial=turn;shiftZ=.044*Math.sin(a);
      joints=s=>[unit(s*.43,-.70,-.68*s*pulse),unit(-s*.12,.34,.55+.37*s*pulse)];
    } else {
      const u=p*2, phase=s=>u*2.4-(s<0?.27:1.03);
      const ripple=(f,delay)=>Math.sin(tau*(f-delay))*Math.exp(-((f-delay-.11)**2)*2.9);
      sway=.085*Math.sin(p*tau);pitch=.045;drop=.05*w;
      roll=.14*Math.sin(p*tau*2-.3);axial=.26*Math.sin(p*tau);
      joints=s=>{
        const f=phase(s)%1, shoulder=ripple(f,0),elbow=ripple(f,.17), wrist=ripple(f,.35);
        return [unit(s*(.84-.2*Math.abs(shoulder)),shoulder*.55-.10,.19),
          unit(s*(.78-.21*Math.abs(elbow)),elbow*.69,.21+wrist*.12),
          undefined,undefined,unit(s*.89,wrist*.65,.14)];
      };
    }
    pitch*=w;roll*=w;axial*=w;sway*=w;shiftZ*=w;
  } else if(id==='spin'){
    [pitch,roll,yaw,drop,sway,shiftZ]=keys(swipeTorso,p);
    // A low crab entry, leading palm, then opposite palm as the split legs
    // sweep across, followed by a compressed two-foot exit.
    const [lead,catchHand,sweep,recover]=keys([[0,0,0,0,0],[.22,1,0,-.8,0],[.37,1,.18,-.3,0],
       [.49,.68,1,.7,0],[.60,.18,1,1,0],[.70,0,.91,.45,.08],[.81,0,.14,-.15,1],[1,0,0,0,1]],p);
    axial=keys([[0,0],[.31,-.10],[.44,.22],[.55,.52],[.65,.86],[.73,.55],[.89,0],[1,0]],p)[0];
    brace=s=>s<0?lead:catchHand;
    joints=s=>[unit(s*.64,-.40,.64),unit(s*.32,.14,.92),
      unit(s*(.70-.35*recover),-.53+.22*s*sweep,.38+.58*s*sweep),
      unit(s*(.48-.25*recover),-.65+.43*s*sweep,.48+.60*s*sweep)];
    feet=s=>[s*.195,0,.03*s];
    feetWeight=Math.max(1-sstep((p-.10)/.13),sstep((p-.75)/.15));
  } else if(id==='airflare'){
    [pitch,roll,yaw,drop,sway,shiftZ]=keys(airTorso,p);
    // Almost inverted above each palm; the opposite arm reaches across in
    // advance of the catch, while the high split scissors rather than staying fixed.
    const [left,right,scissor]=keys([[0,0,0,0],[.16,1,0,-.25],[.32,1,0,1],[.41,.66,.91,.35],
       [.51,.13,1,-1],[.60,.15,1,-.42],[.69,1,.65,.82],[.78,.68,.08,.72],[.91,0,0,0],[1,0,0,0]],p);
    brace=s=>s<0?left:right;
    joints=s=>[unit(s*.79,.43,.24+.33*s*scissor),unit(s*.63,.35,.29+.30*s*scissor),
      unit(s*.76,-.61,.30+.59*s*scissor),unit(s*.65,-.70,.22+.51*s*scissor)];
    feet=s=>[s*.22,0,.055*s];
    feetWeight=Math.max(1-sstep((p-.07)/.14),sstep((p-.78)/.16));
  } else if(id==='mill'){
    const t=minmax((p-.13)/.75,0,1), cycle=t*tau*2, stroke=Math.sin(cycle);
    const lower=sstep(p/.22)*sstep((1-p)/.19);
    pitch=(-1.52+.105*stroke)*lower;
    yaw=-cycle;axial=-cycle;
    sway=.17*stroke*lower;shiftZ=.10*Math.cos(cycle)*lower;drop=.15*lower;
    feet=s=>[s*mix(.28,.174,sstep((p-.87)/.13)),0,s*.10*sstep((1-p)/.10)];
    feetWeight=Math.max(1-sstep((p-.07)/.13),sstep((p-.81)/.16));
    // One shoulder leads into the broad upper back; hands catch the
    // face-down quarter and push the torso over into the next rotation.
    brace=s=>sstep((-.14-Math.cos(cycle))*1.75)*sstep(.50+.78*s*stroke)*lower;
    joints=s=>[unit(s*.49,-.32,.72),unit(-s*.48,.36,.79),
      unit(s*.78,-.22,.60+.26*s*stroke),unit(s*.83,-.12,.52+.22*s*stroke)];
  } else {
    const t=minmax((p-.13)/.73,0,1),cycle=t*tau*2,stroke=Math.sin(cycle),lead=Math.cos(cycle), low=sstep(p/.19)*sstep((1-p)/.17);
    // The chest rocks front to back around nearly stationary hands. The
    // leading leg cuts across while the trailing leg climbs through.
    pitch=(-.66+1.18*lead)*low;roll=.40*stroke*low; yaw=.18*stroke;
    sway=.22*stroke*low;shiftZ=.20*lead*low;drop=.24*low;
    brace=s=>low*sstep(.66+.69*s*stroke);
    joints=s=>[unit(s*.62,-.62,.20),unit(s*.48,-.86,.22),
      unit(s*(.81-.16*s*stroke),-.22+.53*s*lead,.49+.65*s*stroke),
      unit(s*(.85-.18*s*stroke),-.11+.53*s*lead,.46+.64*s*stroke)];
  }
  return {w,pitch,roll,yaw,axial,drop,sway,shiftZ,joints,feet,brace,feetWeight,mill:id==='mill',
    swipeKick:id==='spin'?sstep((p-.23)/.16)*sstep((.79-p)/.13):0,
    stroke:Math.sin(minmax((p-.13)/.75,0,1)*tau*2)};
}
const pointers=['Arm','ForeArm','UpLeg','Leg','Foot'];
const tips=['ForeArm','Hand','Leg','Foot','ToeBase'];
const poses=new WeakMap(), points=new WeakMap();
const pivot=new T.Vector3(), p0=new T.Vector3(),p1=new T.Vector3(),axis=new T.Vector3(),goal=new T.Vector3(),
  target=new T.Vector3(),first=new T.Vector3(),second=new T.Vector3(),mid=new T.Vector3(),
  shifted=new T.Vector3(),pole=new T.Vector3(),contact=new T.Vector3(),
  q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),facing=new T.Quaternion(),
  tilt=new T.Quaternion(),twist=new T.Quaternion(),baseQ=new T.Quaternion(),orient=new T.Quaternion(),
  footTurn=new T.Quaternion(),shoeQ=new T.Quaternion();
function vertices(geom){
  let set=points.get(geom);
  if(set)return set;
  const pos=geom.getAttribute('position'), unique=new Map();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const key=[Math.round(x*1e5),Math.round(y*1e5),Math.round(z*1e5)].join(':');
    if(!unique.has(key))unique.set(key,[x,y,z]);
  }
  set=new Float32Array([...unique.values()].flat());points.set(geom,set);return set;
}
function skeleton(body){
  if(poses.has(body))return poses.get(body);
  const get=name=>body.getObjectByName(name), surfaces=[];
  body.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||!o.visible||!o.geometry?.getAttribute('position'))return;
    let n=o.parent;
    while(n&&n!==body&&!n.isBone)n=n.parent;
    if(n?.isBone)surfaces.push({mesh:o,points:vertices(o.geometry),name:n.name});
  });
  const q={sides:['Right','Left'].map((side,i)=>({
    side,sign:i*2-1,shoe:new T.Quaternion(),pairs:pointers.map((b,j)=>[get(side+b),get(side+tips[j])])
  })), surfaces};
  poses.set(body,q);return q;
}
function aim(bone,child,direction,weight){
  if(!bone?.parent||!child||weight<=0)return;
  child.getWorldPosition(p1);bone.getWorldPosition(p0);
  axis.subVectors(p1,p0);
  if(axis.lengthSq()<1e-8)return;
  q0.setFromUnitVectors(axis.normalize(),direction);
  bone.getWorldQuaternion(q1).premultiply(q0);
  bone.parent.getWorldQuaternion(q2).invert();
  bone.quaternion.slerp(q1.premultiply(q2),weight);
  bone.updateWorldMatrix(false,true);
}
function plant(chain,pair,desired,poleDir,weight){
  const [a,b]=chain,[,c]=pair;
  if(!a||!b||!c)return;
  a.getWorldPosition(p0);b.getWorldPosition(p1);c.getWorldPosition(contact);
  const l=p0.distanceTo(p1),r=p1.distanceTo(contact);
  first.subVectors(desired,p0);
  const length=minmax(first.length(),Math.abs(l-r)+.001,l+r-.002);
  first.normalize();
  const along=(length*length+l*l-r*r)/(2*length);
  mid.copy(poleDir).addScaledVector(first,-poleDir.dot(first)).normalize();
  if(mid.lengthSq()<.01)mid.set(1,0,0).addScaledVector(first,-first.x).normalize();
  mid.multiplyScalar(Math.sqrt(Math.max(0,l*l-along*along))).addScaledVector(first,along);
  second.copy(first).multiplyScalar(length).sub(mid).normalize();
  aim(a,b,mid.normalize(),weight);
  aim(b,c,second,weight);
}
// The wardrobe's rigid meshes follow the joints. Use real visible soles, hands
// and clothing, not the invisible GLB skeleton or a fixed virtual hip height.
function minimumY(surfaces,only){
  let low=Infinity;
  for(const {mesh,points,name} of surfaces){
    if(only&&name!==only)continue;
    const m=mesh.matrixWorld.elements,x=m[1],y=m[5],z=m[9],d=m[13];
    for(let i=0;i<points.length;i+=3)low=Math.min(low,x*points[i]+y*points[i+1]+z*points[i+2]+d);
  }
  return low;
}
export function paintStunt(actor,height,yaw,def,p){
  if(!actor?.body||!actor.root)return;
  const {root,body}=actor, rig=skeleton(body),m=stuntPose(def.id,p);
  if(m.w<=0)return;
  const blend=sstep(m.w*3);
  root.updateWorldMatrix(true,true);
  const before=blend<1?minimumY(rig.surfaces):height+.003;
  if(m.feet&&m.feetWeight>.001){
    footTurn.setFromAxisAngle(upVector,m.yaw);
    for(const {pairs,shoe} of rig.sides)pairs[4][0].getWorldQuaternion(shoe).premultiply(footTurn);
  }
  const hips=body.getObjectByName('Hips');
  if(!hips)return;
  root.worldToLocal(hips.getWorldPosition(pivot));
  pivot.sub(body.position);
  baseQ.copy(body.quaternion);
  tilt.setFromEuler(tiltEuler.set(m.pitch,m.yaw,m.roll,'YXZ'));
  tilt.multiply(twist.setFromAxisAngle(upVector,m.axial));
  pivot.add(shifted.copy(pivot).applyQuaternion(tilt).negate());
  body.position.add(pivot);
  body.position.x+=m.sway;
  body.position.z+=m.shiftZ;
  body.position.y-=m.drop;
  body.quaternion.copy(tilt).multiply(baseQ);
  body.updateWorldMatrix(false,true);
  body.getWorldQuaternion(orient);
  facing.setFromAxisAngle(upVector,yaw+m.yaw);
  for(const {side,sign,pairs,shoe} of rig.sides){
    const dirs=m.joints(sign);
    dirs.slice(0,4).forEach((d,i)=>{if(d)aim(...pairs[i],goal.fromArray(d).normalize().applyQuaternion(orient),m.w);});
    if(dirs[4]){
      const [,hand]=pairs[1];
      hand?.rotateX(dirs[4][1]*.62*m.w);
      hand?.rotateZ(sign*dirs[4][1]*.25*m.w);
      hand?.updateWorldMatrix(false,true);
    }
    if(m.swipeKick>0){
      const lead=sign*Math.sin(m.yaw-.42);
      aim(...pairs[2],goal.set(sign*.79,.23+.31*lead,.61+.25*lead).normalize().applyQuaternion(facing),m.swipeKick);
      aim(...pairs[3],goal.set(sign*.79,.14+.28*lead,.63+.19*lead).normalize().applyQuaternion(facing),m.swipeKick);
    }
    if(m.mill){
      const scissor=sign*m.stroke, rollLegs=m.w*sstep((p-.10)/.10)*(1-sstep((p-.80)/.14));
      aim(...pairs[2],goal.set(sign*.75,.32+.22*scissor,.79-.19*scissor).normalize().applyQuaternion(facing),rollLegs);
      aim(...pairs[3],goal.set(sign*.82,.30+.22*scissor,.63-.18*scissor).normalize().applyQuaternion(facing),rollLegs);
    }
    if(m.feet&&m.feetWeight>.001){
      const footMix=blend*m.feetWeight;
      const [x,lift,z]=m.feet(sign);
      const [foot]=pairs[4];
      const level=()=>{
        foot.parent.getWorldQuaternion(shoeQ).invert().multiply(shoe);
        foot.quaternion.slerp(shoeQ,footMix);
        foot.updateWorldMatrix(false,true);
      };
      level();
      foot.getWorldPosition(contact);
      const sole=minimumY(rig.surfaces,side+'Foot');
      const offset=Number.isFinite(sole)?contact.y-sole:.09;
      target.set(x,0,z).applyQuaternion(facing).add(root.position);
      target.y=height+offset+lift*m.w;
      pole.set(sign*.18,0,1).applyQuaternion(facing);
      plant(pairs[2],pairs[3],target,pole,footMix);
      level();
    }
    if(m.brace){
      const strength=m.brace(sign)*m.w;
      if(def.id==='airflare'){
        const release=m.w*(1-sstep(strength*1.65))*sstep((p-.17)/.10)*sstep((.81-p)/.12);
        aim(...pairs[0],goal.set(sign*.85,.34,-.18).normalize().applyQuaternion(facing),release);
        aim(...pairs[1],goal.set(sign*.28,.46,.80).normalize().applyQuaternion(facing),release);
      }
      if(strength>.001){
        const [shoulder,elbow]=pairs[0];
        shoulder.getWorldPosition(p0);elbow.getWorldPosition(p1);pairs[1][1].getWorldPosition(contact);
        const span=p0.distanceTo(p1)+p1.distanceTo(contact);
        const opening=def.id==='airflare'?.16:def.id==='spin'?.21:.11;
        target.set(sign*opening,-span*.94,def.id==='spin'?-.07:.09).applyQuaternion(facing).add(p0);
        pole.set(sign*.42,0,-1).applyQuaternion(facing);
        plant(pairs[0],pairs[1],target,pole,strength);
      }
    }
  }
  body.updateWorldMatrix(false,true);
  const floor=minimumY(rig.surfaces);
  if(Number.isFinite(floor)){
    // Signed correction is important: always lower floating poses as well as
    // lifting penetrations. Fade only the small normal idle-to-sole offset.
    body.position.y+=mix(Math.max(height+.003,Number.isFinite(before)?before:height+.003),height+.003,blend)-floor;
    body.updateWorldMatrix(false,true);
  }
}
const stageColors=[0x6edaff,0xf8c66d,0xc6a2fd,0xffb16c,0x92e1ef,0xcfaaf1,0xffceb5];
const confettiColors=[0xffd06a,0xff6f85,0x71e1ed,0x9f96ff,0xf5f8fd];
const stageTail=1.45;
function stageEffects(scene){
  const group=new T.Group();
  group.name='stunt-stage-fx'; group.visible=false;
  const stage=new T.Group(); stage.name='stunt-stage-light'; group.add(stage);
  const light=new T.SpotLight(0xffffff,12,5,.33,.72,1.6);
  light.position.set(0,2.76,0);stage.add(light,light.target);
  const wash=new T.Mesh(
    new T.PlaneGeometry(3.33,3.33),
    new T.ShaderMaterial({
      uniforms:{color:{value:new T.Color()},strength:{value:1}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec3 color; uniform float strength; varying vec2 tex;
        void main(){float r=length(tex-.5)*2.;float edge=.17*exp(-pow((r-.77)*28.,2.));
        float core=.24*(1.-smoothstep(.27,.98,r));gl_FragColor=vec4(color,(edge+core)*strength);}`,
    }),
  );
  wash.rotation.x=-Math.PI/2; wash.position.y=.014; stage.add(wash);
  const beam=new T.Mesh(
    new T.ConeGeometry(1.23,2.71,36,1,true),
    new T.ShaderMaterial({
      uniforms:{color:{value:new T.Color()},strength:{value:1}},
      transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,
      vertexShader:`varying vec3 p;varying vec3 n; varying vec3 v; void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);p=position;n=normalize(normalMatrix*normal);v=-mv.xyz;
        gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform vec3 color;uniform float strength;varying vec3 p;varying vec3 n;varying vec3 v;
        void main(){float y=(p.y+1.355)/2.71;float shoulder=smoothstep(.02,.2,y)*(1.-smoothstep(.83,1.,y));
        float side=pow(1.-abs(dot(normalize(n),normalize(v))),1.8);
        gl_FragColor=vec4(color,(.027+.083*side)*shoulder*strength);}`,
    }),
  );
  beam.position.y=1.39;stage.add(beam);
  const confetti=new T.InstancedMesh(new T.PlaneGeometry(.069,.045),
    new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:1}),
    62);
  confetti.name='stunt-confetti'; confetti.frustumCulled=false;
  confetti.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(confetti);
  let seed=21988071;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const shards=Array.from({length:confetti.count},(_,i)=>{
    confetti.setColorAt(i,new T.Color(confettiColors[i%confettiColors.length]));
    const azimuth=tau*rnd(), speed=.65+1.47*rnd();
    return [Math.cos(azimuth)*speed,Math.sin(azimuth)*speed,1.64+2.3*rnd(),
      tau*rnd(),.7+.48*rnd(),rnd()*.16,3+rnd()*7];
  });
  const bit=new T.Object3D();
  scene.add(group);
  return {
    place(actor,height){group.position.set(actor.root.position.x,height,actor.root.position.z);},
    begin(def){
      const color=stageColors[STUNTS.indexOf(def)]??stageColors[0];
      light.color.setHex(color);
      wash.material.uniforms.color.value.setHex(color);
      beam.material.uniforms.color.value.setHex(color);
      confetti.visible=false;
    },
    during(elapsed){
      group.visible=stage.visible=true;
      const v=sstep(elapsed/.22)*(.91+.09*Math.sin(elapsed*tau*.7));
      light.intensity=12*v;
      wash.material.uniforms.strength.value=beam.material.uniforms.strength.value=v;
    },
    finale(age){
      group.visible=true;stage.visible=false;
      confetti.visible=true;confetti.material.opacity=1-sstep((age-.78)/.67);
      for(let i=0;i<shards.length;i++){
        const [x,z,y,roll,size,delay,spin]=shards[i], t=Math.max(0,age-delay);
        const d=(1-Math.exp(-t*1.6))/.85;
        const h=1.08+y*t-3.61*t*t;
        bit.scale.setScalar(h>.045&&age>=delay?size*(.94+.06*Math.cos(t*spin)):0);
        bit.position.set(x*d+.11*Math.sin(t*5+roll)*t,Math.max(.045,h),z*d);
        bit.rotation.set(roll+t*spin,roll-t*spin*.59,t*spin*.68);
        bit.updateMatrix();confetti.setMatrixAt(i,bit.matrix);
      }
      confetti.instanceMatrix.needsUpdate=true;
    },
    hide(){group.visible=stage.visible=confetti.visible=false;},
  };
}
export function playerStunts(audio,scene){
  let active=null,elapsed=0,tail=-1,stopSound=null,fx;
  function silence(){stopSound?.();stopSound=null;}
  function stop(){silence();active=null;elapsed=0;tail=-1;fx?.hide();}
  return {
    get active(){return active;},stop,
    start(def){
      stop();active=def;
      if(scene){fx??=stageEffects(scene);fx.begin(def);}
      stopSound=audio.start(def);
    },
    tick(dt){
      if(active){
        elapsed+=dt;
        if(elapsed>=active.seconds){
          const done=active;
          active=null;tail=0;fx?.hide();
          silence();stopSound=audio.finish(done);
        }
      } else if(tail>=0){
        tail+=dt;
        if(tail>=stageTail)stop();
      }
    },
    paint(actor,ground,yaw){
      if(active){
        paintStunt(actor,ground,yaw,active,elapsed/active.seconds);
        fx?.place(actor,ground);fx?.during(elapsed);
      } else if(tail>=0)fx?.finale(tail);
    },
  };
}
