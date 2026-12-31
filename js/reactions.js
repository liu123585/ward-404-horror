import { travelPhase } from './character-gait.js';
import { T, clamp } from './kit.js';
import { cue, tone, speak } from './sound.js';

const startled = ['哎哟！看着点儿！', '小心！慢一点！', '啊！差点撞飞我了！'];
const lines = {
  guard: ['住手！先往后退！', '别再动手了，听见没有？', '请同事过来一趟！'],
  teacher: ['同学，有话好好说！', '你先冷静一下！', '旁边的同学，帮忙叫一下保卫处！'],
  president: ['请停下，有问题可以谈。', '别伤着周围的同学！'],
  cook: ['哎哟！手里还有热菜呢！', '快住手，别把人烫着了！', '快帮我喊个人来！'],
  warden: ['哎！宿舍门口可不能打人！', '我这就叫保安过来！'],
  doctor: ['先停下，别再伤人了！', '麻烦帮忙叫保卫处！'],
  nurse: ['别动手，里面还有病人！', '快帮我叫个人来！'],
  tea: ['哎！你干什么？', '别推了，饮料要洒了！'],
  owner: ['住手！我这儿还做生意呢！', '再动手我就喊人了！'],
  passer: ['哎！你干什么？', '别打了！', '谁能来帮个忙？'],
};
const recentLines=new Map();
const roleOf = p => p.guard ? 'guard' : p.role === 'professor' ? 'teacher' : p.role || 'passer';
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const counterMoves=[
  {name:'快拳',pose:0,time:.34,hit:.105,reach:1.51,force:3.8,wait:.47},
  {name:'横扫拳',pose:1,time:.43,hit:.155,reach:1.68,force:4.35,wait:.57},
  {name:'回旋踢',pose:2,time:.63,hit:.265,reach:2.18,force:6.15,wait:.83},
];

// A swing can find the closest prone target on any side. Upright targets still require a clear front arc.
export function target(actors, P, t, kick, w) {
  let best, score = Infinity;
  for (const a of actors) {
    const p=a.owner, q=a.root.position;
    if (!a.root.visible || !p || p.dead || Math.abs(q.y-P.y)>1.55) continue;
    const dx=q.x-P.x, dz=q.z-P.z, d=Math.hypot(dx,dz), down=p.down>t;
    if (d>(down ? 2.65 : kick ? 2.46 : 2.05)) continue;
    if (!down && dx*Math.sin(P.yaw)+dz*Math.cos(P.yaw) < (kick ? .04 : .22)*d) continue;
    if (d+(down ? 0 : 3)>=score) continue;
    let clear=true;
    for(let i=.18;i<d-.12;i+=.16) {
      if(w.solid(P.x+dx*i/d,P.z+dz*i/d,.04,false,P.y+1.15)) {clear=false;break;}
    }
    if(!clear) continue;
    best=a;
    score=d+(down ? 0 : 3);
  }
  return best;
}

function canStand(w,p,x,z,fromY,fromX=x,fromZ=z) {
  if(w.solid(x,z,.29,false,fromY) || (w.lake(x,z)!=null && w.deck(x,z)==null)) return false;
  if(Math.abs(z+3.6)<.38 && Math.abs(x)<20) return false;
  if(w.footTraffic?.(x,z,fromY,.29,null,fromX,fromZ))return false;
  return p.role || Math.abs(w.bridgeHeight(x,z)-fromY)<.65;
}

// Share health across weapon types, including follow-ups while prone.
export function shotPower(spec){
  return spec.radius ? spec.power : spec.power>=5||spec.name==='霰弹枪'||spec.name==='棒球棍' ? 3 : 2;
}
export function mountedImpact(w,q,t,sx,sz){
  (w.greenImpacts??=greenImpacts(w.scene)).splash(q,t,sx,sz,true);
  cue('impact',.73,1,.08);
}
export function damageActor(p,t,power,head=false) {
  if(p.dead||!p.reaction)return;
  p.health=head?0:Math.max(0,(p.health??5)-power);
  if(p.health>0)return;
  if((p.role||p.guard)&&!head){
    p.down=t+5;p.recover=p.down+1.22;p.health=5;
    return;
  }
  p.dead=true;p.headHit=head;p.diedAt=t;p.down=p.recover=Infinity;
}

export function react(w,a,t,sx,sz,speed,crash,notify,distance=0) {
  const p=a.owner, q=a.root.position, wasDown=p.down>t;
  if(p.dead || p.reaction?.crash || (crash && (wasDown || p.recover>t))) return false;
  if(wasDown&&p.reaction){
    mountedImpact(w,q,t,sx,sz);
    p.down=Math.max(p.down,t+1.06);
    p.recover=p.down+.36;
    return true;
  }
  const role=roleOf(p), group=crash ? startled : lines[role] || lines.passer;
  // Guards and nearby civilian walkers may return a hit. They do not initiate fights.
  // A second hit before recovery can also provoke a passer who originally backed off.
  const repeated=!!p.reaction && !p.reaction.crash && t-p.reaction.age<2.5;
  const marker=Number.isFinite(p.k)?p.k:1;
  const counter=!crash && (role==='guard' || (role==='passer' && (marker%3!==0||repeated)));
  const run=!crash && !counter && !p.role && !p.guard;
  const normal=p.reaction?.home || {x:q.x,y:q.y,z:q.z};
  const force=crash ? clamp(speed*.022,0,.24) : 0;
  let x=q.x, z=q.z;
  for(let i=.11;i<=force;i+=.11) {
    const u=q.x+sx*i,v=q.z+sz*i;
    if(!canStand(w,p,u,v,normal.y,x,z)) break;
    x=u; z=v;
  }
  if(distance<44)(w.greenImpacts??=greenImpacts(w.scene)).splash(q,t,sx,sz,crash);
  p.reaction = { home:normal, x,y:normal.y,z, fromX:q.x,fromZ:q.z, age:t,
    ground:wasDown, run, counter, crash, yaw:Math.atan2(sx,sz), startYaw:a.root.rotation.y, notify, swings:0, next:0, strike:-10 };
  p.impact=wasDown ? t-.33 : t;
  p.down=t+(crash ? 1.65+Math.min(.85,speed*.04) : wasDown ? 1.06 : counter ? .75 : 1.95);
  p.recover=p.down+(crash?1.22:.36);
  p.fallPose=null;
  p.talk=p.dodge=p.flee=p.photoUntil=p.punch=0;
  const choices=group===lines.passer?[...lines.passer,'同学，有话好好说！','你先冷静一下！','快帮我叫个人来！','旁边的同学，帮忙叫一下保卫处！']:group;
  const key=crash?'impact':role;
  const index=recentLines.get(key)??Math.floor(Math.random()*choices.length);
  const line=choices[index%choices.length];
  recentLines.set(key,(index+1)%choices.length);
  notify(p.name+'：'+line,1.85);
  speak(line,p.k ?? 0);
  cue(crash?'personCrash':(wasDown||speed>3)?'kickHit':'impact',
    (crash?.84:.73)*Math.max(0,1-distance/27)**1.55, crash?Math.min(1.1,.89+speed*.014):1,.08);
  return true;
}

function walk(w,p,r,x,z,pace,dt) {
  const d=Math.hypot(x-r.x,z-r.z);
  if (d<.015) return false;
  let moved=false;
  for(let left=Math.min(pace*dt,d); left>.0001; left-=.12) {
    const s=Math.min(left,.12)/Math.max(.001,Math.hypot(x-r.x,z-r.z));
    const a=r.x+(x-r.x)*s,b=r.z+(z-r.z)*s;
    if(!canStand(w,p,a,b,r.y,r.x,r.z)) break;
    r.x=a; r.z=b; moved=true;
    if (!p.role) r.y=w.bridgeHeight(a,b)+.051;
  }
  return moved;
}

// Shared by walkers and fixed service NPCs. Stations return to the same anchor after a reaction.
// The actor pool reuses its meshes. Only clone materials for the fade interval.
function fadeOut(a,f){
  if(!a.fadeParts){
    a.fadeParts=[];
    a.root.traverse(m=>{
      if(!m.isMesh||!m.material)return;
      const original=m.material;
      const copies=[].concat(original).map(src=>{
        const copy=src.clone();copy.transparent=true;copy.depthWrite=false;return copy;
      });
      a.fadeParts.push({m,original,copies});
      m.material=Array.isArray(original)?copies:copies[0];
    });
  }
  for(const {m,original,copies} of a.fadeParts){
    copies.forEach((c,i)=>c.opacity=(Array.isArray(original)?original[i]:original).opacity*(1-f));
    if(f>=1){m.material=original;copies.forEach(c=>c.dispose());}
  }
  if(f>=1)a.fadeParts=null;
}
export function reactionPose(w,a,P,t,dt) {
  const p=a.owner,r=p.reaction;
  if(!r) return false;
  const root=a.root, age=t-r.age;
  if(p.dead){
    p.diedAt??=t;
    const fade=clamp((t-p.diedAt-2.6)/2.1,0,1);
    if(fade>0)fadeOut(a,fade);
    if(fade>=1){p.reaction=null;root.visible=false;return true;}
  }
  if(r.crash){
    // A prone character should stay on the ground, even if a vehicle stops
    // above them. Never use the standing pedestrian separation impulse here.
    if(!p.dead&&w.footTraffic?.(r.x,r.z,r.y,.24,null,r.x,r.z,false)){
      p.down=Math.max(p.down,t+.5);
      p.recover=p.down+1.22;
    }
  }
  const down=p.down>t;
  const dir=Math.atan2(P.x-r.x,P.z-r.z);
  let yaw=dir, moving=false, x=r.x,z=r.z, lift=0;
  const prevX=r.x,prevZ=r.z;
  p.punch=0;
  p.fallPose=null;
  let pitch=0;
  if(r.crash && t<=p.recover) {
    const ease=v=>{const n=clamp(v,0,1);return n*n*(3-2*n);};
    const slide=1-clamp(age/.54,0,1);
    x+=(r.fromX-x)*slide**3;
    z+=(r.fromZ-z)*slide**3;
    const rise=p.dead ? 0 : (t-p.down)/(p.recover-p.down);
    const drop=ease(age/.47), press=ease(rise/.45), stand=ease((rise-.34)/.66);
    const flat=drop*(1-press), kneel=press*(1-stand);
    p.fallPose={flat,kneel,brace:ease(age/.25)*(1-ease((rise-.15)/.56))};
    const turn=r.yaw-r.startYaw;
    yaw=r.startYaw+Math.atan2(Math.sin(turn),Math.cos(turn))*ease(age/.35);
    pitch=1.54*flat+.72*kneel;
    lift=.112*flat+(r.blastLift||0)*4*slide*(1-slide);
    p.fallPose.pitch=pitch; p.fallPose.height=lift+.051;
  } else if(down) {
    yaw=r.startYaw;
    const u=1-clamp(age/(r.ground ? .14 : .32),0,1);
    x+=(r.fromX-x)*u*u;
    z+=(r.fromZ-z)*u*u;
    lift=.21+Math.sin((1-u)*Math.PI)*(r.ground ? .11 : .27);
  } else if(t>p.recover) {
    const elapsed=t-p.recover;
    if(r.counter && elapsed<5.2 && !P.flying && !P.ride && !P.board &&
        distance(P,r)<9 && Math.abs(P.y-r.y)<1.2) {
      const prev=r.move, active=prev && t-r.strike<prev.time;
      const chosen=counterMoves[r.swings%counterMoves.length];
      if(!active && distance(P,r)>chosen.reach-.21)
        moving=walk(w,p,r,P.x,P.z,p.guard?5.05:4.25,dt);
      if(!active && distance(P,r)<chosen.reach && t>=r.next && r.swings<5) {
        r.move=chosen;
        r.next=t+chosen.wait; r.strike=t; r.connected=false; r.swings++;
        cue('swing');
      }
      const move=r.move,phase=t-r.strike;
      if(move && phase>=0 && phase<move.time) {
        const aim=Math.atan2(P.x-r.x,P.z-r.z);
        yaw=aim;
        p.combo=move.pose;
        p.punch=Math.sin(Math.PI*phase/move.time);
        if(!r.connected && phase>=move.hit) {
          r.connected=true;
          const dx=P.x-r.x,dz=P.z-r.z,d=Math.hypot(dx,dz);
          let clear=d<move.reach+.09;
          for(let i=.18;clear&&i<d-.09;i+=.16)
            if(w.solid(r.x+dx*i/d,r.z+dz*i/d,.08,false,P.y+1))clear=false;
          if(clear){
            const guard=p.guard?1.14:1;
            P.shove={x:Math.sin(aim)*move.force*guard,z:Math.cos(aim)*move.force*guard,
              until:t+(move.pose===2?.25:.17)};
            if(r.swings<=3) r.notify?.(p.name+' 还手：'+move.name,1.25);
            cue('impact');
            tone(142,68,0,.13,.13);
          }
        }
      }
    } else if(r.run && elapsed<2.9) {
      p.flee=p.recover+2.9;
      yaw+=Math.PI;
      moving=walk(w,p,r,r.x+Math.sin(yaw)*2,r.z+Math.cos(yaw)*2,3.9,dt);
    } else if((p.role || p.guard) && distance(r,r.home)>.08 && elapsed<7) {
      yaw=Math.atan2(r.home.x-r.x,r.home.z-r.z);
      moving=walk(w,p,r,r.home.x,r.home.z,2.4,dt);
    } else {
      if(!p.role && !p.guard) {
        // Resume the walk from the actual landing point instead of snapping back.
        const way=r.crash?Math.hypot(p.dx,p.dz):0;
        const dx=way?p.dx:0,dz=way?p.dz:0;
        Object.assign(p,{x:r.x+dx,z:r.z+dz,dx,dz});
        if(way)p.pause=t+p.k*1.51*way/1.31;
      }
      p.reaction=null;
      p.flee=p.punch=0;
      root.rotation.x=root.rotation.z=0;
      if(p.role) root.position.set(p.x,p.y+.055,p.z);
      return false;
    }
    x=r.x;z=r.z;
  }
  p.gait=moving?(r.run?3.9:3.6):0;
  root.visible=true;
  const clear=!down&&!p.dead&&!(r.crash&&t<=p.recover)&&w.separateFoot?.(x,z,r.y,.29,(u,v)=>canStand(w,p,u,v,r.y,x,z));
  if(clear){x=clear[0];z=clear[1];r.x=x;r.z=z;}
  root.position.set(x,r.y+lift,z);
  root.rotation.set(pitch,yaw,down && !r.crash ? Math.min(1.43,(p.down-t)*5.5,(t-p.impact)*7) : 0,'YXZ');
  if(r.crash && moving) {
    p.groundLift=.051;
    a.gaitPhase=travelPhase(a.gaitPhase||0,Math.hypot(x-prevX,z-prevZ),p.gait);
    a.pose(a.gaitPhase,false,true,p,t);
  } else a.pose(t*12,false,moving,p,t);
  return true;
}

// Reuse a bounded set of droplets and contact patches across the whole crowd.
function greenImpacts(scene){
  const bead=new T.SphereGeometry(1,7,5), drops=[],patches=[];
  function take(pool,limit,color){
    let m=pool.find(o=>!o.visible);
    if(!m&&pool.length>=limit){m=pool.shift();pool.push(m);}
    if(!m){
      m=new T.Mesh(bead,new T.MeshLambertMaterial({color,transparent:true,depthWrite:false}));
      m.material.emissive.setHex(pool===drops?0x187a26:0x073919);m.velocity=new T.Vector3();pool.push(m);scene.add(m);
    }
    m.visible=true;m.material.opacity=.96;return m;
  }
  function splash(q,t,sx,sz,crash){
    const ground=q.y+.018;
    for(let i=0;i<(crash?34:21);i++){
      const d=take(drops,132,0x68ff57);
      d.position.set(q.x,q.y+(crash?.9:1.22),q.z);
      const angle=i*2.4+t,spread=.48+Math.random()*1.74;
      d.velocity.set(.65*sx+Math.cos(angle)*spread,.6+Math.random()*2.2,.65*sz+Math.sin(angle)*spread);
      (d.origin??=new T.Vector3()).copy(d.position);d.base=ground;d.start=t;d.radius=.03+Math.random()*.056;
    }
    const m=take(patches,40,0x2fc950);
    m.position.set(q.x+.21*sx,ground,q.z+.21*sz);
    m.rotation.y=Math.atan2(sx,sz);m.start=t+.19;m.radius=crash?.61:.4;
    for(let i=0;i<5;i++){
      const spot=take(patches,40,0x2fc950),a=i*2.4+t,r=.38+Math.random()*.44;
      spot.position.set(q.x+r*Math.sin(a),ground+.003,q.z+r*Math.cos(a));
      spot.rotation.y=a;spot.start=t+.28+i*.037;spot.radius=.055+Math.random()*.106;
    }
  }
  function tick(t){
    for(const d of drops)if(d.visible){
      const a=t-d.start,v=d.velocity;
      if(a>1.03||d.position.y<=d.base){d.visible=false;continue;}
      const r=d.radius*(1-.48*a);
      d.scale.set(r,r,r*1.8);d.lookAt(d.position.x+v.x,d.position.y+v.y-9.8*a,d.position.z+v.z);d.material.opacity=Math.min(1,3*(1.03-a));
      d.position.copy(d.origin).addScaledVector(v,a);d.position.y-=4.9*a*a;
    }
    for(const m of patches)if(m.visible){
      const a=t-m.start;
      if(a>=7){m.visible=false;continue;}
      const r=m.radius*T.MathUtils.smoothstep(a,0,.62);
      m.scale.set(r*.69,.005,r*1.22);
      m.material.opacity=.84*(1-T.MathUtils.smoothstep(a,3,7));
    }
  }
  return {splash,tick};
}
