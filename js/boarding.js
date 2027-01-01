import { boardingSpace } from './vehicle-shape.js';
import { T, clamp } from './kit.js';
import { cue, bell } from './sound.js';
const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
const mix = T.MathUtils.lerp;
const angle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
// Vehicle +X is the left (driver's) door. A straight-on approach defaults to driving.
export function passengerSide(P, v) {
  const q = v.root.position, yaw = v.root.rotation.y;
  return !!v.passengerDoor && (P.x - q.x) * Math.cos(yaw) - (P.z - q.z) * Math.sin(yaw) < -0.16;
}
export function startBoarding(P, v, exit, w, passenger = exit ? !!P.passenger : passengerSide(P, v)) {
  if(v.tank)passenger=false;
  const q=v.root.position,yaw=v.root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw);
  const truck=v.kind==='truck',gap=boardingSpace(v),side=passenger?-1:1;
  const from={x:P.x,y:P.y,z:P.z,yaw:P.yaw};
  const convert=(a,b)=>{
    const x=q.x+c*a+s*b,z=q.z+c*b-s*a;
    return {x,z,y:w.bridgeHeight(x,z,q.y)};
  };
  const walkable=(x,z,y,skip)=>{
    return !w.solid(x,z,.3,false,y)&&
      (w.lake(x,z)==null||w.deck(x,z,y)!=null)&&
      !w.footTraffic?.(x,z,y,.3,skip,x,z,false);
  };
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function clear(a,b,skip) {
    const n=Math.max(1,Math.ceil(dist(a,b)/.12));
    let py=a.y;
    for(let j=1;j<=n;j++){
      const t=j/n,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),y=w.bridgeHeight(x,z,q.y);
      if(Math.abs(y-py)>.34||!walkable(x,z,y,skip))return false;
      py=y;
    }
    return true;
  }
  function pathTo(goal) {
    if(clear(from,goal,null)) return [from,goal];
    // Visibility graph outside the chassis. Corner segments may run alongside
    // a parked car, but never diagonally through it or through a neighbouring one.
    const nodes=[from,goal];
    for(const a of [-1,1])for(const b of [-1,1]) {
      const p=convert(a*(gap.side+.064),b*(gap.end+.064));
      if(walkable(p.x,p.z,p.y,null))nodes.push(p);
    }
    const cost=nodes.map((_,i)=>i?Infinity:0),used=new Set(),prev=[];
    for(let step=0;step<nodes.length;step++){
      let at=-1;
      for(let i=0;i<nodes.length;i++)if(!used.has(i)&&(at<0||cost[i]<cost[at]))at=i;
      if(at<0||!Number.isFinite(cost[at]))return;
      if(at===1){
        const list=[goal];
        while(at!==0){at=prev[at];list.unshift(nodes[at]);}
        return list;
      }
      used.add(at);
      for(let i=1;i<nodes.length;i++){
        const d=cost[at]+dist(nodes[at],nodes[i]);
        if(used.has(i)||d>=cost[i]||!clear(nodes[at],nodes[i],null))continue;
        cost[i]=d;prev[i]=at;
      }
    }
  }
  let foot,path,finalSide=side,hinge;
  const footZ=truck?1.72:v.open?-.24:-.16,footX=Math.max(gap.side,truck?1.69:v.open ? .61:1.42);
  const candidates=[[side*footX,footZ,side]];
  if(v.open||exit||v.tank)candidates.push([-side*footX,footZ,-side]);
  if(v.open)candidates.push([0,gap.end,side],[0,-gap.end,side]);
  for(const [x,z,direction] of candidates){
    const p=convert(x,z);
    if(!walkable(p.x,p.z,p.y,v)||Math.abs(q.y-p.y)>.62)continue;
    const center={x:q.x,y:q.y-.055,z:q.z};
    if(!clear(center,p,v))continue;
    const route=exit?[from,p]:pathTo(p);
    if(!route)continue;
    foot=p;path=route;finalSide=direction;
    hinge=direction<0?v.passengerDoor:v.door;
    break;
  }
  if(!path)return null;
  let total=0;
  for(let i=1;i<path.length;i++) {
    path[i].len=dist(path[i],path[i-1]);
    total+=path[i].len;
  }
  return {v,passenger,side:finalSide,hinge,exit,from,foot,path,dist:total,yaw,age:0,
    approach:exit?0:Math.max(.11,total/5.6),duration:v.tank?1.72:v.open?(exit ? .55 : .445):.82,
    seat:exit?1:0,walk:0,door:0};
}
export function advanceBoarding(P, b, dt) {
  const { v, foot, from, yaw, exit, approach, duration } = b,
    q = v.root.position;
  b.age += dt;
  const u = approach ? ease(b.age / approach) : 1;
  const a = clamp((b.age - approach) / duration, 0, 1),
    phase = exit ? 1 - a : a;
  const seat = (b.seat = v.open ? ease((phase - 0.05) / 0.92) : ease((phase - 0.27) / 0.48));
  b.walk = Math.sin(u * Math.PI);
  b.stride = u * b.dist * 4.7;
  b.swing = Math.sin(Math.PI * seat);
  b.bend = v.open ? b.swing : Math.sin(Math.PI * seat) * 0.86;
  if (b.hinge) {
    const open = ease(phase / 0.29) * (1 - ease((phase - 0.73) / 0.27));
    if (open > 0.04 && !b.opened) {
      cue('unlatch',.68,1.14);
      b.opened = true;
    }
    if (open < 0.035 && b.opened && !b.closed) {
      cue('shut',.76,.88);
      b.closed = true;
    }
    b.hinge.rotation.y = -b.side * open * 1.16;
    b.door = open;
  }
  let remaining = u * b.dist,
    i = 1;
  while (i < b.path.length - 1 && remaining > b.path[i].len) remaining -= b.path[i++].len;
  const p = b.path[i - 1],
    n = b.path[i],
    f = n.len ? remaining / n.len : 1;
  P.x = mix(mix(p.x, n.x, f), q.x, seat);
  P.z = mix(mix(p.z, n.z, f), q.z, seat);
  P.y = mix(mix(p.y, n.y, f), q.y - 0.055, seat);
  if(v.tank){
    const c=Math.cos(yaw),s=Math.sin(yaw),climb=ease(phase/.55),cross=ease((phase-.18)/.47),sink=ease((phase-.64)/.36);
    const lateral=b.side*(1.69-1.69*cross),along=1.72;
    const edge=u<1?0:1;
    if(edge){
      P.x=mix(q.x+c*lateral+s*along,q.x,sink);
      P.z=mix(q.z-s*lateral+c*along,q.z,sink);
      P.y=mix(foot.y,q.y+1.31,climb)-sink*1.365;
    }
    b.seat=sink;b.swing=Math.sin(Math.PI*climb);b.bend=.72*b.swing;
    v.tank.lid.rotation.x=-1.32*ease((phase-.24)/.29)*(1-ease((phase-.84)/.16));
  }
  const walkYaw = Math.atan2(n.x - p.x, n.z - p.z);
  const entryYaw = yaw - b.side * (v.open ? 0.24 : 1.27) * (1 - seat);
  const goal = angle(walkYaw, entryYaw, ease((u - 0.68) / 0.32));
  P.yaw = exit ? entryYaw : angle(P.yaw, goal, 1 - Math.exp(-dt * 28));
  if (v.open && a >= 0.95 && !b.closed) {
    bell(!exit);
    b.closed = true;
  }
  return a >= 1;
}
export function boardingPose(actor, P, b, t) {
  const { v, seat, swing } = b;
  if(v.tank){
    actor.root.visible=seat<.85;
    actor.root.position.set(P.x,P.y,P.z);
    actor.root.rotation.set(-.25*swing,P.yaw,0,'YXZ');
    actor.pose(b.stride+7*swing,seat>.35,b.walk>.01||swing>.01,{boarding:b,vehicle:seat>.35?v:null},t);
    return;
  }
  const x = v.open ? 0 : b.side * 0.385,
    z = v.open ? (v.kind==='skate'?0:v.kind === 'parcel' ? 0.01 : -0.215) : v.kind === 'truck' ? 1.96 : 0.04;
  const y = v.open ? 0 : v.kind === 'truck' ? 0.48 : v.kind === 'suv' ? -0.025 : -0.205;
  const s = Math.sin(b.yaw),
    c = Math.cos(b.yaw);
  actor.root.rotation.set(0, P.yaw, 0, 'YXZ');
  actor.root.position.set(
    P.x + seat * (x * c + z * s),
    P.y + 0.055 + seat * y + swing * (v.open ? 0.086 : v.kind === 'truck' ? 0.16 : -0.07),
    P.z + seat * (z * c - x * s),
  );
  actor.pose(b.stride, seat > 0.6, b.walk > 0.01, { boarding: b, vehicle: seat > 0.001 ? v : null }, t);
}
