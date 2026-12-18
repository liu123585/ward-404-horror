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
    return Number.isFinite(h)&&Math.abs(h-p.y)<.085&&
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
const mix=(a,b,t)=>a+(b-a)*t;
const upVector=new T.Vector3(0,1,0);
const tiltEuler=new T.Euler(0,0,0,'YXZ');
export function stuntPose(id,p){
  p=minmax(p,0,1);
  const power=id==='flare'||id==='airflare'||id==='mill';
  const w=sstep(p*(power?6:8))*sstep((1-p)*(power?6:8));
  const t=power?minmax((p-.15)/.70,0,1):p;
  const a=t*tau*(id==='wave'?2:3), pulse=Math.sin(a);
  let pitch=0,roll=0,yaw=0,sway=0,drop=0,axial=0,joints,feet,brace;
  if(id==='bounce'){
    const beat=Math.cos(a*2);
    sway=.055*pulse*w;pitch=.11*w;roll=.075*pulse*w;
    drop=(.075+.045*beat)*w;
    joints=s=>[unit(.44*s,-.65+.31*s*pulse,.38),unit(-.24*s,.30+.34*s*pulse,.87)];
    feet=s=>[s*.175,0,.025*s];
  } else if(id==='shuffle'){
    sway=.11*pulse*w; yaw=.22*pulse*w; roll=-.07*pulse*w;
    drop=.085*w;
    const stride=sstep(.5+.5*Math.sin(a));
    joints=s=>[unit(s*.58,-.74,-.60*s*pulse),unit(-s*.16,.28,.80)];
    feet=s=>{
      const progress=s<0?stride:1-stride;
      return [s*mix(.23,-.035,progress),.095*Math.max(0,s*Math.cos(a))**2,mix(-.15,.19,progress)];
    };
  } else if(id==='wave'){
    roll=.085*pulse*w;yaw=.14*pulse*w;drop=.045*w;
    joints=s=>[unit(.96*s,.60*Math.sin(a+s*.86),.14),unit(.91*s,.94*Math.sin(a+s*1.55),.15)];
    feet=s=>[s*.17,0,0];
  } else if(id==='flare'){
    const cycle=t*tau*2, stroke=Math.sin(cycle), lead=Math.cos(cycle);
    pitch=(-1.08+.14*lead)*w;roll=.21*stroke*w;
    yaw=cycle;drop=.07*w;
    brace=s=>sstep(.5+.62*s*stroke);
    joints=s=>[unit(.77*s,-.27,-.40+.24*s*lead),unit(.64*s,-.43,-.46),
      unit(.79*s,-.21+.58*s*lead,.46+.30*s*stroke),unit(.88*s,-.14+.65*s*lead,.31+.25*s*stroke)];
  } else if(id==='airflare'){
    // Continuous supported cartwheel transfer: extended split over alternating palms.
    const sweep=t*tau+.98*w;
    roll=-sweep;pitch=(-.32+.15*Math.sin(sweep))*w;
    yaw=t*tau;axial=.15*Math.sin(sweep)*w;
    brace=s=>sstep(.5+.73*s*Math.sin(sweep));
    joints=s=>[unit(.97*s,.48,.12),unit(.93*s,.30,.08),
      unit(.86*s,-.40,.36+.22*s*Math.cos(sweep)),unit(.85*s,-.52,.26)];
  } else if(id==='mill'){
    const cycle=t*tau*2, stroke=Math.sin(cycle);
    pitch=(-1.48+.06*stroke)*w;yaw=-cycle;axial=-cycle;
    drop=.06*w;
    // A bracing sweep on the front quarter keeps the face off the floor.
    brace=s=>sstep((-.47-Math.cos(cycle))*3)*sstep(.5+.7*s*stroke)*.84;
    joints=s=>[unit(.36*s,-.61,.76),unit(-.46*s,.26,.77),
      unit(.84*s,-.46,.68*Math.cos(cycle)+.35),unit(.92*s,-.24,.67*Math.cos(cycle)+.24)];
  } else {
    // A planted heel-toe pivot rather than an airborne jump spin.
    const turn=sstep((p-.14)/.72);
    yaw=tau*turn;pitch=.10*w;roll=.075*Math.sin(turn*tau)*w;drop=.075*w;
    joints=s=>[unit(.48*s,-.12,.73),unit(-.62*s,.40,.51)];
    feet=s=>s<0?[mix(-.108,0,w),0,0]:[.24,.12*Math.sin(Math.PI*turn)**2,.14*Math.sin(turn*tau)];
  }
  return {w,pitch,roll,yaw,axial,drop,sway,joints,feet,brace,mill:id==='mill',stroke:Math.sin(t*tau*2)};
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
  if(m.feet){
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
  body.position.y-=m.drop;
  body.quaternion.copy(tilt).multiply(baseQ);
  body.updateWorldMatrix(false,true);
  body.getWorldQuaternion(orient);
  facing.setFromAxisAngle(upVector,yaw+m.yaw);
  for(const {side,sign,pairs,shoe} of rig.sides){
    const dirs=m.joints(sign);
    dirs.forEach((d,i)=>aim(...pairs[i],goal.fromArray(d).normalize().applyQuaternion(orient),m.w));
    if(m.mill){
      const scissor=sign*m.stroke;
      aim(...pairs[2],goal.set(sign*.75,.32+.22*scissor,.79-.19*scissor).normalize().applyQuaternion(facing),m.w);
      aim(...pairs[3],goal.set(sign*.82,.30+.22*scissor,.63-.18*scissor).normalize().applyQuaternion(facing),m.w);
    }
    if(m.feet){
      const [x,lift,z]=m.feet(sign);
      const [foot]=pairs[4];
      const level=()=>{
        foot.parent.getWorldQuaternion(shoeQ).invert().multiply(shoe);
        foot.quaternion.slerp(shoeQ,blend);
        foot.updateWorldMatrix(false,true);
      };
      level();
      foot.getWorldPosition(contact);
      const sole=minimumY(rig.surfaces,side+'Foot');
      const offset=Number.isFinite(sole)?contact.y-sole:.09;
      target.set(x,0,z).applyQuaternion(facing).add(root.position);
      target.y=height+offset+lift*m.w;
      pole.set(sign*.18,0,1).applyQuaternion(facing);
      plant(pairs[2],pairs[3],target,pole,blend);
      level();
    }
    if(m.brace){
      const strength=m.brace(sign)*m.w;
      if(strength>.001){
        const [shoulder,elbow]=pairs[0];
        shoulder.getWorldPosition(p0);elbow.getWorldPosition(p1);pairs[1][1].getWorldPosition(contact);
        const span=p0.distanceTo(p1)+p1.distanceTo(contact);
        target.set(sign*.13,-span*.92,.11).applyQuaternion(facing).add(p0);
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
