import * as T from '../vendor/three.module.min.js';
import { floor } from './halls.js';
import { powerPose } from './stunt-power.js';
import { standingPose, STANDING_SECONDS } from './stunt-standing.js';

// Original procedural stage moves. P and the collision body never leave
// their actual ground position just because the presentation moves in the air.
export const STUNTS = [
  { id:'bounce', title:'节奏律动', seconds:STANDING_SECONDS, room:'bounce' },
  { id:'shuffle', title:'交叉步', seconds:STANDING_SECONDS, room:'shuffle' },
  { id:'wave', title:'手臂波浪', seconds:STANDING_SECONDS, room:'wave' },
  { id:'flare', title:'托马斯', seconds:3.62, room:'flare' },
  { id:'airflare', title:'A飞', sub:'Airflare', seconds:2.81, room:'airflare' },
  { id:'mill', title:'大风车', seconds:3.56, room:'mill' },
  { id:'spin', title:'360 Swipe', sub:'地板旋扫', seconds:2.36, room:'spin' },
];
const tau=Math.PI*2, up=-Math.PI/2;
const minmax=(v,a,b)=>Math.max(a,Math.min(b,v));
const sstep=v=>{v=minmax(v,0,1);return v*v*(3-2*v);};
export function stuntSector(dx,dy,count=STUNTS.length){
  const slice=tau/count;
  if(Math.hypot(dx,dy)<25)return -1;
  const a=(Math.atan2(dy,dx)-up+tau+slice/2)%tau;
  return Math.floor(a/slice)%count;
}
function polar(a,r){return [130+Math.cos(a)*r,130+Math.sin(a)*r];}
function wedge(center,slice){
  const a=center-slice*.486,b=center+slice*.486;
  return 'M '+polar(a,125)+' A 125 125 0 0 1 '+polar(b,125)+' L '+polar(b,39)+
    ' A 39 39 0 0 0 '+polar(a,39)+' Z';
}
export function stuntWheel(hud,{keyLabels=x=>x,begin,choose,rotated=()=>false,choices=STUNTS,person,finish}){
  const slice=tau/choices.length;
  const doc=hud.ownerDocument, ns='http://www.w3.org/2000/svg';
  const make=(tag,cls,parent)=>{const e=doc.createElement(tag);e.className=cls;parent.append(e);return e;};
  const overlay=make('section','stunt-wheel',hud);
  overlay.hidden=true;
  overlay.setAttribute('aria-label',person?person+' · 同学互动':'动作轮盘');
  if(person)overlay.classList.add('social-wheel');
  const ring=make('div','stunt-ring',overlay);
  const svg=doc.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 260 260');svg.setAttribute('aria-hidden','true');
  ring.append(svg);
  const items=choices.map((m,j)=>{
    const a=up+j*slice;
    const shape=doc.createElementNS(ns,'path');
    shape.setAttribute('d',wedge(a,slice));svg.append(shape);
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
  const trigger=person?null:make('button','stunt-trigger',hud);
  if(trigger){
    trigger.type='button';trigger.textContent='动作';
    trigger.setAttribute('aria-label','按住并拖动选择舞蹈或特技');
  }
  let origin=null, source=null, x=0,y=0,index=-1;
  function update(dx,dy){
    const len=Math.hypot(dx,dy),cap=Math.max(1,len/110);
    x=dx/cap;y=dy/cap;
    cursor.style.left=(50+x/2.6)+'%';cursor.style.top=(50+y/2.6)+'%';
    const next=stuntSector(x,y,choices.length);
    if(next===index&&selection.textContent)return;
    index=next;
    items.forEach(([p,l],i)=>{p.classList.toggle('active',i===index);l.classList.toggle('active',i===index);});
    selection.textContent=index<0?'松开取消':choices[index].title;
  }
  function open(from){
    if(source||!begin())return false;
    source=from;
    overlay.hidden=false;
    hint.textContent=person?person+(from==='key'?keyLabels(' · 移动鼠标选择 · 松开 E 确认'):' · 拖动选择 · 松手确认'):
      from==='key'?keyLabels('移动鼠标选方向 · 松开 X 执行 · Esc 取消'):'拖向动作 · 松手执行 · 回到中心取消';
    update(0,0);
    return true;
  }
  function close(commit=false,from=source){
    if(!source||source!==from)return false;
    const selected=commit?choices[index]:null;
    source=null;origin=null;overlay.hidden=true;update(0,0);
    if(person)overlay.remove();
    finish?.();
    if(selected)choose(selected);
    return true;
  }
  function touchStart(e){
    e.preventDefault();e.stopPropagation();
    if(!open('touch'))return;
    origin={id:e.pointerId,x:e.clientX,y:e.clientY};
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function touchMove(e){
    if(!origin||e.pointerId!==origin.id)return;
    const dx=e.clientX-origin.x,dy=e.clientY-origin.y;
    update(...(rotated()?[dy,-dx]:[dx,dy]));
  }
  function touchEnd(e,commit){
    if(e.pointerId===origin?.id)close(commit,'touch');
  }
  if(trigger){
    trigger.onpointerdown=touchStart;
    trigger.onpointermove=touchMove;
    trigger.onpointerup=e=>touchEnd(e,true);
    trigger.onpointercancel=trigger.onlostpointercapture=e=>touchEnd(e,false);
    trigger.oncontextmenu=e=>e.preventDefault();
  }
  return {
    get visible(){return !!source;}, open,close,touchStart,touchMove,touchEnd,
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
  bounce:[-.61,.61,-.36,.63], shuffle:[-.92,.93,-.36,.70], wave:[-.89,.89,-.36,.36],
  flare:[-1.15,1.20,-1.23,1.16], airflare:[-1.32,1.01,-1.04,1.15],
  mill:[-1.06,1.06,-1.08,1.09], spin:[-1.08,1.04,-.83,1.10],
};
export function stuntRoom(w,p,id){
  const range=clearance[id];if(!range||p.carTop)return false;
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  const spot=(x,z)=>[p.x+c*x+s*z,p.z-s*x+c*z];
  if(!Number.isFinite(p.y))return false;
  const power=!standingIds.has(id), support=power?.55:.32;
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
  const radius=Math.hypot(Math.max(-left,right),Math.max(-back,front));
  const traffic=w.localFootTraffic?.(p.x,p.z,radius+.105)??w.footTraffic;
  for(let i=0,n=Math.ceil((right-left)/.16);i<=n;i++){
    for(let j=0,m=Math.ceil((front-back)/.16);j<=m;j++){
      const [x,z]=spot(mix(left,right,i/n),mix(back,front,j/m));
      if(w.solid(x,z,.105,false,center+.14)||w.solid(x,z,.105,false,center+.98)||
        traffic?.(x,z,center,.105,null,x,z,false))return false;
    }
  }
  return true;
}
const mix=(a,b,t)=>a+(b-a)*t;
const upVector=new T.Vector3(0,1,0);
const tiltEuler=new T.Euler(0,0,0,'YXZ');
const standingIds=new Set(['bounce','shuffle','wave']);
export function stuntPose(id,p){
  p=minmax(p,0,1);
  return standingIds.has(id)?standingPose(id,p):powerPose(id,p);
}
const pointers=['Arm','ForeArm','UpLeg','Leg','Foot'];
const tips=['ForeArm','Hand','Leg','Foot','ToeBase'];
const poses=new WeakMap(), points=new WeakMap();
const pivot=new T.Vector3(), p0=new T.Vector3(),p1=new T.Vector3(),axis=new T.Vector3(),goal=new T.Vector3(),
  target=new T.Vector3(),first=new T.Vector3(),second=new T.Vector3(),mid=new T.Vector3(),
  shifted=new T.Vector3(),pole=new T.Vector3(),contact=new T.Vector3(),
  q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),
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
    side,sign:i*2-1,shoe:new T.Quaternion(),pairs:pointers.map((b,j)=>[get(side+b),get(side+tips[j])]),
    palm:get('dancePalm'+side),palms:surfaces.filter(s=>s.name===side+'Hand'),soles:surfaces.filter(s=>s.name===side+'Foot')
  })), surfaces,head:get('Head')};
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
  const distance=first.length();
  const length=minmax(distance,Math.abs(l-r)+.001,l+r-.002);
  if(distance<.0001)first.subVectors(contact,p0);
  first.normalize();
  const along=(length*length+l*l-r*r)/(2*length);
  mid.copy(poleDir).addScaledVector(first,-poleDir.dot(first));
  if(mid.lengthSq()<.001){mid.subVectors(p1,p0);mid.addScaledVector(first,-mid.dot(first));}
  if(mid.lengthSq()<.0001){mid.set(Math.abs(first.x)<.75?1:0,0,Math.abs(first.x)<.75?0:1);mid.addScaledVector(first,-mid.dot(first));}
  mid.normalize();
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
// Support is solved against the measured palm/sole meshes. Stage points
// stay fixed as the torso turns, rather than travelling with the shoulders.
const stageHeading=new T.Quaternion(),footHeading=new T.Quaternion(),palmWorld=new T.Quaternion(),
  palmBasis=new T.Matrix4(), palmForward=new T.Vector3(),palmAcross=new T.Vector3(),
  fore=new T.Vector3(),anchor=new T.Vector3(),shoulderAt=new T.Vector3();
function palmFlat(r,weight){
  const {palm,pairs,sign}=r, wrist=pairs[1][1];
  if(!palm||!wrist||weight<=0)return;
  wrist.getWorldPosition(palmForward);
  pairs[1][0].getWorldPosition(fore);
  palmForward.sub(fore);palmForward.y=0;
  if(palmForward.lengthSq()<.007)palmForward.set(sign*.65,0,.76).applyQuaternion(stageHeading);
  palmForward.normalize();
  palmAcross.crossVectors(palmForward,upVector).normalize();
  palmBasis.makeBasis(palmAcross,palmForward,upVector);
  palmWorld.setFromRotationMatrix(palmBasis);
  palm.getWorldQuaternion(q0).invert();
  wrist.getWorldQuaternion(q1);
  wrist.parent.getWorldQuaternion(q2).invert();
  wrist.quaternion.slerp(q2.multiply(palmWorld).multiply(q0).multiply(q1),weight);
  wrist.updateWorldMatrix(false,true);
}
function flexWrist(r,amount){
  const {palm,pairs}=r,wrist=pairs[1][1];
  if(!palm||!wrist||Math.abs(amount)<.001)return;
  palm.getWorldQuaternion(q0);
  palmForward.set(0,1,0).applyQuaternion(q0);
  palmAcross.crossVectors(palmForward,upVector);
  if(palmAcross.lengthSq()<.001)return;
  palmAcross.normalize();
  palmWorld.setFromAxisAngle(palmAcross,amount);
  wrist.getWorldQuaternion(q1);
  wrist.parent.getWorldQuaternion(q2).invert();
  wrist.quaternion.copy(q2.multiply(palmWorld).multiply(q1));
  wrist.updateWorldMatrix(false,true);
}
function extendSupport(r,pin,root,weight){
  const [x,z]=pin,[shoulder,elbow]=r.pairs[0],wrist=r.pairs[1][1];
  shoulder.getWorldPosition(shoulderAt);elbow.getWorldPosition(p1);wrist.getWorldPosition(contact);
  const span=shoulderAt.distanceTo(p1)+p1.distanceTo(contact);
  anchor.set(x,0,z).applyQuaternion(stageHeading).add(root.position);
  anchor.sub(shoulderAt);anchor.y=0;
  anchor.clampLength(0,span*.34);
  target.copy(shoulderAt).add(anchor);
  target.y-=Math.sqrt(Math.max(.01,(span*.976)**2-anchor.lengthSq()));
  pole.set(r.sign*.54,.05,-.83).applyQuaternion(stageHeading);
  plant(r.pairs[0],r.pairs[1],target,pole,weight);
  palmFlat(r,weight);
}

function solePlant(r,m,root,height,strength){
  if(!m.feet||m.feetWeight<=.001)return;
  const {side,sign,pairs,shoe}=r, [x,lift,z]=m.feet(sign), [foot]=pairs[4];
  const w=strength*m.feetWeight;
  if(!foot||w<=.001)return;
  const level=()=>{
    foot.parent.getWorldQuaternion(shoeQ).invert().multiply(shoe);
    foot.quaternion.slerp(shoeQ,w);
    foot.updateWorldMatrix(false,true);
  };
  level();
  foot.getWorldPosition(contact);
  const sole=minimumY(r.soles);
  const offset=Number.isFinite(sole)?minmax(contact.y-sole,.04,.16):.095;
  target.set(x,0,z).applyQuaternion(footHeading).add(root.position);
  target.y=height+offset+lift*m.w;
  pole.set(sign*.26,0,1).applyQuaternion(footHeading);
  plant(pairs[2],pairs[3],target,pole,w);
  level();
}
function handPlant(r,pin,root,height,blend,rough){
  const {sign,pairs}=r,[x,z,weight]=pin, w=blend*minmax(weight,0,1);
  if(w<=.002)return;
  const [shoulder,elbow]=pairs[0], wrist=pairs[1][1];
  if(!shoulder||!elbow||!wrist)return;
  shoulder.getWorldPosition(shoulderAt);elbow.getWorldPosition(p1);wrist.getWorldPosition(contact);
  const span=shoulderAt.distanceTo(p1)+p1.distanceTo(contact);
  anchor.set(x,0,z).applyQuaternion(stageHeading).add(root.position);
  // If not yet at floor level, pull towards a reachable shoulder-relative point.
  // After ground alignment use the real palm-to-wrist offset and solve again.
  const currentLow=rough?Infinity:minimumY(r.palms);
  const wristOffset=Number.isFinite(currentLow)?minmax(contact.y-currentLow,.025,.105):.054;
  anchor.y=rough?shoulderAt.y-span*.93:height+wristOffset;
  target.copy(contact).lerp(anchor,rough?.84:1);
  pole.set(sign*.54,rough?-.04:.26,-.83).applyQuaternion(stageHeading);
  plant(pairs[0],pairs[1],target,pole,w*(rough?.90:1));
  palmFlat(r,w*(rough?.78:.96));
}
export function paintStunt(actor,height,yaw,def,p){
  if(!actor?.body||!actor.root)return;
  const {root,body}=actor,rig=skeleton(body),m=stuntPose(def.id,p);
  if(!m||m.w<=0)return;
  const blend=sstep(m.w*1.6), footYaw=m.footYaw??m.yaw;
  root.updateWorldMatrix(true,true);
  const before=blend<1?minimumY(rig.surfaces):height+.003;
  stageHeading.setFromAxisAngle(upVector,yaw);
  footHeading.setFromAxisAngle(upVector,yaw+footYaw);
  if(m.feet&&m.feetWeight>.001){
    for(const {pairs,shoe,sign} of rig.sides){
      pairs[4][0].getWorldQuaternion(shoe);
      const roll=m.shoeRoll?.(sign)??0;
      if(roll){
        goal.set(1,0,0).applyQuaternion(stageHeading);
        shoe.premultiply(footTurn.setFromAxisAngle(goal,roll*m.w));
      }
      shoe.premultiply(footTurn.setFromAxisAngle(upVector,footYaw+(m.shoeTurn?.(sign)??0)*m.w));
    }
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
  // Let the chest counter the pelvis and the gaze lead the arm, instead
  // of twisting every rigid section of the character by the same amount.
  if(m.head)rig.head?.rotateY(m.head*m.w);
  if(rig.head&&def.id==='mill')rig.head.rotateX(.31*m.w*Math.sin(Math.PI*p));
  body.updateWorldMatrix(false,true);
  body.getWorldQuaternion(orient);
  let anyPin=false;
  const pins=[];
  for(const r of rig.sides){
    const {side,sign,pairs}=r, dirs=m.joints(sign);
    for(let i=0;i<4;i++){
      if(!dirs[i])continue;
      goal.fromArray(dirs[i]).normalize();
      if(i<2&&m.chest)goal.applyAxisAngle(upVector,m.chest*m.w);
      aim(...pairs[i],goal.applyQuaternion(orient),m.w);
    }
    const arms=m.armDirs?.(sign);
    if(arms){
      aim(...pairs[0],goal.fromArray(arms[0]).normalize().applyQuaternion(stageHeading),arms[2]);
      aim(...pairs[1],goal.fromArray(arms[1]).normalize().applyQuaternion(stageHeading),arms[2]);
    }
    const legs=m.legDirs?.(sign);
    if(legs){
      aim(...pairs[2],goal.fromArray(legs[0]).normalize().applyQuaternion(stageHeading),legs[2]);
      aim(...pairs[3],goal.fromArray(legs[1]).normalize().applyQuaternion(stageHeading),legs[2]);
    }
    if(dirs[4])flexWrist(r,dirs[4][1]*.86*m.w);
    solePlant(r,m,root,height,blend);
    const pin=m.handPins?.(sign);
    if(pin&&pin[2]>.003){handPlant(r,pin,root,height,blend,true);pins.push([r,pin]);anyPin=true;}
  }
  // Carry the hips over the planted wrist instead of stretching the arm.
  // A weighted anchor avoids a sideways pop at a two-hand transfer.
  if(anyPin&&def.id!=='mill'){
    let x=0,z=0,total=0;
    for(const [r,pin] of pins){
      const w=sstep((pin[2]-.2)/.8)*blend;
      r.pairs[1][1].getWorldPosition(contact);
      anchor.set(pin[0],0,pin[1]).applyQuaternion(stageHeading).add(root.position);
      anchor.sub(contact).applyAxisAngle(upVector,-yaw);
      x+=w*anchor.x;z+=w*anchor.z;total+=w;
    }
    const scale=Math.min(1,.16/Math.max(.001,Math.hypot(x,z)))/Math.max(1,total);
    body.position.x+=x*scale;body.position.z+=z*scale;
    body.updateWorldMatrix(false,true);
  }
  const floorGoal=mix(Math.max(height+.003,Number.isFinite(before)?before:height+.003),
    height+.003+minmax(m.clearance??0,0,.065),blend);
  function settle(){
    const low=minimumY(rig.surfaces);
    if(!Number.isFinite(low))return;
    body.position.y+=floorGoal-low;
    body.updateWorldMatrix(false,true);
  }
  settle();
  // Refine wrist placement once the actual body height is known. A final
  // mesh-based correction prevents clothing, shoes or palms piercing the floor.
  if(anyPin){
    for(const [r,pin] of pins)handPlant(r,pin,root,height,blend,false);
    settle();
    // A high, inverted catch must be carried by a palm, never by the head.
    // Move the reaching wrist under its shoulder only at the limit of its reach.
    const [r,pin]=pins.reduce((a,b)=>b[1][2]>a[1][2]?b:a);
    const headGap=minimumY(rig.surfaces,'Head')-height;
    const protect=def.id==='airflare'&&m.clearance<.028
      ?sstep((.142-headGap)/.117)*sstep((pin[2]-.26)/.53)*blend:0;
    if(protect>.002){extendSupport(r,pin,root,protect);settle();}
    if(def.id==='flare'||def.id==='spin'||def.id==='airflare'){
      const guards=pins.map(([arm,contact])=>{
        const gap=minimumY(arm.palms)-height;
        const phase=def.id!=='spin'?1:sstep((p-.17)/.11)*sstep((.70-p)/.15)*.8;
        return [arm,contact,phase*blend*sstep((gap-.021)/.13)*sstep((contact[2]-.29)/.49)];
      });
      for(const [arm,contact,w] of guards)if(w>.002)extendSupport(arm,contact,root,w);
      settle();
    }
  }
}
const stageColors=[0x6edaff,0xf8c66d,0xc6a2fd,0xffb16c,0x92e1ef,0xcfaaf1,0xffceb5];
const confettiColors=[0xffd06a,0xff6f85,0x71e1ed,0x9f96ff,0xf5f8fd];
const stageTail=1.45;
function stageEffects(scene){
  const group=new T.Group();
  group.name='stunt-stage-fx'; group.visible=false;
  const stage=new T.Group(); stage.name='stunt-stage-light'; group.add(stage);
  // The additive cone and floor wash are local. Changing scene light counts
  // invalidates the shared shader variants for every lit campus material.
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
    warm(renderer,camera){return renderer.compileAsync(group,camera,scene);},
    place(actor,height){group.position.set(actor.root.position.x,height,actor.root.position.z);},
    begin(def){
      const color=stageColors[STUNTS.indexOf(def)]??stageColors[0];
      wash.material.uniforms.color.value.setHex(color);
      beam.material.uniforms.color.value.setHex(color);
      confetti.visible=false;
    },
    during(elapsed){
      group.visible=stage.visible=true;
      const v=sstep(elapsed/.22)*(.91+.09*Math.sin(elapsed*tau*.7));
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
    prepare(actor,renderer,camera){
      if(actor?.body)skeleton(actor.body);
      if(!scene||fx)return;
      fx=stageEffects(scene);
      return fx.warm(renderer,camera);
    },
    start(def){
      stop();active=def;
      if(scene){fx??=stageEffects(scene);fx.begin(def);}
      stopSound=audio.start(def);
    },
    tick(dt){
      if(active){
        const beat=stopSound?.elapsed?.();
        if(Number.isFinite(beat))elapsed=Math.max(elapsed,beat);
        else elapsed+=dt;
        if(elapsed+.0001>=active.seconds){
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
