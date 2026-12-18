import * as T from '../vendor/three.module.min.js';

// Original procedural stage moves. P and the collision body never leave
// their actual ground position just because the presentation moves in the air.
export const STUNTS = [
  { id:'bounce', title:'节奏律动', seconds:3.42, room:.69 },
  { id:'shuffle', title:'交叉步', seconds:3.65, room:.78 },
  { id:'wave', title:'手臂波浪', seconds:3.30, room:.81 },
  { id:'flare', title:'托马斯', seconds:3.62, room:1.22 },
  { id:'airflare', title:'A飞', sub:'大回环', seconds:2.47, room:1.22 },
  { id:'mill', title:'风车', seconds:3.56, room:1.23 },
  { id:'spin', title:'360°转身', seconds:1.81, room:.85 },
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
export function stuntRoom(w,p,room){
  const clear=(x,z)=>{
    const h=w.bridgeHeight(x,z,p.y);
    return Number.isFinite(h)&&Math.abs(h-p.y)<.32&&
      (w.lake(x,z)==null||w.deck(x,z,p.y)!=null)&&
      !w.ramp?.(x,z,p.y)&&!w.solid(x,z,.28,false,h)&&
      !w.footTraffic?.(x,z,h,.28,null,x,z,false);
  };
  if(!clear(p.x,p.z))return false;
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    if(!clear(p.x+Math.cos(a)*room,p.z+Math.sin(a)*room))return false;
  }
  return true;
}
const unit=(x,y,z)=>[x,y,z];
// Four directions per side: upper arm, forearm, thigh, shin. Original
// pose is blended at entrance and exit, with different weight and rhythm.
export function stuntPose(id,p){
  p=minmax(p,0,1);
  const w=sstep(p*6)*sstep((1-p)*6), phase=tau*p;
  const a=phase*(id==='wave'?2:3);
  const pulse=Math.sin(a), shift=Math.cos(a);
  let pitch=0,roll=0,yaw=0,hop=0,drop=0,sway=0,joints;
  if(id==='bounce'){
    sway=.12*pulse*w;pitch=.085*w;roll=.155*pulse*w;
    drop=.10*(.5+.5*Math.cos(a*2))*w;
    joints=s=>[unit(.52*s,-.63+.55*Math.max(0,s*pulse),.28),unit(.13*s,.26+.43*s*pulse,.65),
      unit(s*.23,-.98,.20*s*shift),unit(s*.08,-1,-.4*s*pulse)];
  } else if(id==='shuffle'){
    sway=.18*pulse*w;yaw=.30*shift*w;roll=-.13*pulse*w;
    hop=.11*Math.abs(Math.sin(a*2))*w;
    joints=s=>[unit(s*.81,-.5,.29*s*shift),unit(s*.48,-.26,-.64*s*shift),
      unit(s*.30+.56*pulse,-.88,.62*s*shift),unit(-.31*pulse,-.96,-.60*s*shift)];
  } else if(id==='wave'){
    roll=.22*pulse*w;yaw=.30*pulse*w;
    drop=.05*w;
    joints=s=>[unit(.86*s,.66*Math.sin(a+s*.74),.19),unit(.87*s,.89*Math.sin(a+s*1.18),.22),
      unit(.15*s,-1,.21*s*shift),unit(0,-1,-.22*s*shift)];
  } else if(id==='flare'){
    const t=phase*1.87;
    pitch=(-.81+.21*Math.cos(t))*w; roll=.48*Math.sin(t)*w;
    yaw=tau*2*sstep((p-.08)/.84);
    joints=s=>[unit(.67*s,-.65,-.18+.48*s*Math.sin(t)),unit(.36*s,-.8,-.43),
      unit(.94*s,-.28+.54*s*Math.sin(t),.40*Math.cos(t)),unit(.9*s,-.32+.45*s*Math.sin(t),.36*Math.cos(t))];
  } else if(id==='airflare'){
    const transfer=tau*2*sstep((p-.13)/.74), balance=Math.sin(transfer);
    roll=-transfer; pitch=(.22+.76*Math.sin(Math.PI*p))*w;
    yaw=tau*sstep((p-.11)/.78);hop=(.16+.62*balance*balance)*Math.sin(Math.PI*p)**1.6*w;
    joints=s=>{
      const plant=.5+.5*s*Math.cos(transfer);
      return [unit((.98-.52*plant)*s,-.03-.87*plant,.34+.39*plant),
        unit((.78-.53*plant)*s,-.14-.79*plant,.42+.37*plant),
        unit(.92*s,-.61,.48*s*balance),unit(.72*s,-.65,.49*s*balance)];
    };
  } else if(id==='mill'){
    const t=phase*1.92;
    pitch=(-1.36+.31*Math.cos(t))*w;roll=.73*Math.sin(t)*w;
    yaw=-tau*2*sstep((p-.07)/.86);drop=.07*w;
    joints=s=>[unit(.57*s,-.45,.64),unit(.28*s,-.32,.87),
      unit(.91*s,-.43+.47*s*Math.cos(t),.26*Math.sin(t)),unit(.98*s,-.31+.36*s*Math.cos(t),.33*Math.sin(t))];
  } else {
    yaw=tau*sstep((p-.15)/.68);pitch=.23*Math.sin(phase)*w;roll=.23*pulse*w;
    hop=.54*Math.sin(Math.PI*p)**1.75;
    joints=s=>[unit(.68*s,.02,.64),unit(-.67*s,.36,.43),
      unit(.18*s,-.73,.67),unit(.11*s,-.68,-.61)];
  }
  return {w,pitch,roll,yaw,hop,drop,sway,joints};
}
const pointers=['Arm','ForeArm','UpLeg','Leg'];
const tips=['ForeArm','Hand','Leg','Foot'];
const supports=['Head','Neck','Spine2','Hips','RightHand','LeftHand','RightLeg','LeftLeg','RightFoot','LeftFoot','RightToeBase','LeftToeBase'];
const poses=new WeakMap();
const pivot=new T.Vector3(), p0=new T.Vector3(),p1=new T.Vector3(),axis=new T.Vector3(),goal=new T.Vector3(),
  q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion();
function skeleton(body){
  if(poses.has(body))return poses.get(body);
  const get=name=>body.getObjectByName(name);
  const q={sides:['Right','Left'].map((side,i)=>({sign:i*2-1,pairs:pointers.map((b,j)=>[get(side+b),get(side+tips[j])])})),
    support:supports.map(get).filter(Boolean)};
  poses.set(body,q);return q;
}
function aim(bone,child,direction,weight,orient){
  if(!bone?.parent||!child)return;
  child.getWorldPosition(p1);bone.getWorldPosition(p0);
  axis.subVectors(p1,p0);
  if(axis.lengthSq()<.0000001)return;
  goal.fromArray(direction).normalize().applyQuaternion(orient);
  q0.setFromUnitVectors(axis.normalize(),goal);
  bone.getWorldQuaternion(q1).premultiply(q0);
  bone.parent.getWorldQuaternion(q2).invert();
  bone.quaternion.slerp(q1.premultiply(q2),weight);
  bone.updateWorldMatrix(false,true);
}
export function paintStunt(actor,height,yaw,def,p){
  if(!actor?.body||!actor.root)return;
  const m=stuntPose(def.id,p), {root,body}=actor, rig=skeleton(body);
  // Rotate about hips, then keep the lowest limb/shoulder above the floor.
  // Vertical travel is cosmetic, so the player cannot bypass road barriers.
  root.rotation.set(m.pitch,yaw+m.yaw,m.roll,'YXZ');
  // The ordinary feet decal follows the avatar's root. Suppress it while
  // the floor moves tilt that root so it never appears as a floating wall.
  if(Math.abs(m.pitch)>.26||Math.abs(m.roll)>.32||m.hop>.08){
    const shade=root.children.find(o=>o.isMesh&&o.rotation.x< -1.54&&o.material?.transparent);
    if(shade)shade.visible=false;
  }
  pivot.set(m.sway,.88-m.drop,0).add(p0.set(0,-.88,0).applyQuaternion(root.quaternion));
  root.position.add(pivot);
  for(const {sign,pairs} of rig.sides){
    const directions=m.joints(sign);
    pairs.forEach(([b,e],i)=>aim(b,e,directions[i],m.w,root.quaternion));
  }
  let floor=Infinity;
  for(const b of rig.support){
    b.getWorldPosition(p0);
    const inset=b.name==='Head'?.115:b.name==='Hips'?.13:b.name.endsWith('ToeBase')?.034:.055;
    floor=Math.min(floor,p0.y-inset);
  }
  if(Number.isFinite(floor))root.position.y+=Math.max(0,height+.014-floor);
  root.position.y+=m.hop;
}
export function playerStunts(audio){
  let active=null,elapsed=0,stopSound=null;
  function stop(){stopSound?.();stopSound=null;active=null;elapsed=0;}
  return {
    get active(){return active;},stop,
    start(def){stop();active=def;stopSound=audio.start(def);},
    tick(dt){
      if(!active)return;
      elapsed+=dt;
      if(elapsed>=active.seconds){
        const done=active;stop();stopSound=audio.finish(done);
      }
    },
    paint(actor,ground,yaw){if(active)paintStunt(actor,ground,yaw,active,elapsed/active.seconds);},
  };
}
