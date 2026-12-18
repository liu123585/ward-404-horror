// Distances here are game metres, not traffic engineering advice.
export function laneLoop(radius, north = 19.5, south = 416) {
  const straight=south-north, curve=Math.PI*radius, length=2*(straight+curve);
  const wrap=s=>((s%length)+length)%length;
  function sample(s,out={}) {
    s=wrap(s);
    let x,z,yaw,turning=0;
    if(s<straight){x=-radius;z=north+s;yaw=0;}
    else if((s-=straight)<curve) {
      const a=s/radius;
      x=-radius*Math.cos(a);z=south+radius*Math.sin(a);yaw=a;turning=1;
    } else if((s-=curve)<straight){x=radius;z=south-s;yaw=Math.PI;}
    else {
      const a=(s-straight)/radius;
      x=radius*Math.cos(a);z=north-radius*Math.sin(a);yaw=Math.PI+a;turning=1;
    }
    Object.assign(out,{x,z,yaw,turning,steerDir:1});
    return out;
  }
  return {radius,north,south,length,straight,curve,wrap,sample};
}
export const idleClearance=4.2;
// Cap BOTH desired speed and traveled distance: the latter prevents a fast
// rear vehicle crossing the buffer in a lagged browser frame.
export function followLimit(gap,leaderSpeed,desired) {
  const available=Math.max(0,gap-idleClearance);
  return {step:available,speed:Math.min(desired,Math.max(0,leaderSpeed)+available/1.3)};
}

// These are existing game-road corridors; a candidate is skipped when an
// updated map, bridge, or static prop makes its entire loop unsafe.
const districtCandidates = [
  ['工科西侧干道',[[276.8,547],[291,547],[291.8,777],[278.8,777]],5],
  ['乾园外侧道路',[[293.2,819],[609.8,819],[610.2,1024],[522,1049],[406,1049],[293.2,1048]],6],
  ['嘉园西侧道路',[[-816,527],[-664.6,526],[-664,687],[-805.7,688],[-816,580]],5],
  ['菁园北侧道路',[[-448,1192],[-328.5,1194],[-328.9,1277],[-448,1278]],4],
  ['西环联络路',[[-449.3,820],[-369,821],[-368,853],[-449.1,852]],4],
];
const mix = (a,b,t) => a+(b-a)*t;
export function roundedLoop(keys, radius = 3.25) {
  const nodes=[];
  const M=keys.length;
  for(let i=0;i<M;i++){
    const p=keys[i], before=keys[(i+M-1)%M], after=keys[(i+1)%M];
    const d0=Math.hypot(p[0]-before[0],p[1]-before[1]),d1=Math.hypot(p[0]-after[0],p[1]-after[1]);
    const r=Math.min(radius,d0*.25,d1*.25);
    const a=[mix(p[0],before[0],r/d0),mix(p[1],before[1],r/d0)];
    const b=[mix(p[0],after[0],r/d1),mix(p[1],after[1],r/d1)];
    const turnDir=Math.sign((p[1]-before[1])*(after[0]-p[0])-(p[0]-before[0])*(after[1]-p[1]));
    for(let j=0;j<=12;j++){
      const t=j/12,m=1-t;
      nodes.push({x:m*m*a[0]+2*m*t*p[0]+t*t*b[0],z:m*m*a[1]+2*m*t*p[1]+t*t*b[1],turnDir:j<12?turnDir:0});
    }
  }
  let length=0;
  for(let j=0;j<nodes.length;j++){
    const a=nodes[j],b=nodes[(j+1)%nodes.length];
    a.s=length;a.l=Math.hypot(b.x-a.x,b.z-a.z);
    a.yaw=Math.atan2(b.x-a.x,b.z-a.z);
    length+=a.l;
  }
  const wrap=s=>((s%length)+length)%length;
  function sample(s,out={}){
    s=wrap(s);
    let l=0,r=nodes.length;
    while(l+1<r){const m=(l+r)>>1;if(nodes[m].s<=s)l=m;else r=m;}
    const a=nodes[l],b=nodes[(l+1)%nodes.length],t=(s-a.s)/Math.max(.00001,a.l);
    Object.assign(out,{x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),yaw:a.yaw+
      Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*t*.5,
      turning:+!!a.turnDir,steerDir:a.turnDir||1});
    return out;
  }
  return {length,radius,wrap,sample};
}
function dryGround(w,x,z,y){
  return Number.isFinite(y)&&!w.ramp(x,z)&&!w.parkingAt?.(x,z,y)&&
    (w.lake(x,z)==null||w.deck(x,z,y)!=null)&&!w.solid(x,z,.34,false,y);
}
function footprint(w,x,z,yaw,side,end,condition){
  const c=Math.cos(yaw),s=Math.sin(yaw),y=w.bridgeHeight(x,z);
  for(const [a,b] of [[0,0],[-side,-end],[side,-end],[-side,end],[side,end]]){
    const u=x+c*a+s*b,v=z-s*a+c*b,h=w.bridgeHeight(u,v,y);
    if(!dryGround(w,u,v,h)||Math.abs(h-y)>.4||!condition(u,v))return false;
  }
  return true;
}
export function districtRoadLanes(w,nearParked,limit=3){
  const accepted=[];
  for(const [label,keys,count] of districtCandidates){
    if(accepted.length>=limit)break;
    for(const direction of [1,-1]){
      const lane=roundedLoop(direction>0?keys:keys.slice().reverse());
      const spacing=2, points=[];
      let valid=true;
      for(let k=0,N=Math.ceil(lane.length/spacing);k<N;k++){
        const p=lane.sample(k*lane.length/N);
        if(!footprint(w,p.x,p.z,p.yaw,1.13,2.47,(x,z)=>w.onRoad(x,z,.06))||nearParked(p.x,p.z,3.55)){
          valid=false;break;
        }
        points.push(p);
      }
      // Keep zones separated instead of creating autonomous crossing queues.
      if(!valid||accepted.some(o=>points.some(p=>o.points.some(q=>Math.abs(p.x-q.x)<4.1&&Math.abs(p.z-q.z)<4.1))))continue;
      accepted.push({label,lane,count,points});break;
    }
  }
  return accepted;
}

// One easy-to-find, ready-to-drive game car per roadside stop. These are not
// claimed campus parking locations. Search only outside the driving pavement
// and leave the action/approach on the curb side.
const curbAnchors=[
  ['北门内大路',14,109,0],['图书馆东侧大路',-12,168,0],['太学桥北侧大路',12,216,0],
  ['国旗广场以南',-36,584,0],
  ['公教北侧大路',-360,226,Math.PI/2],['嘉园大路',-449,469,0],['嘉园南侧大路',-664,776,0],
  ['工科南段大路',293,850,0],['乾园大路',610,946,0],
  ['菁园北侧大路',-369,1194,Math.PI/2],['菁园南侧大路',-379,1407,0],['南段大路',-165,1354,0],
];
export function roadsideParking(w,nearCar,limit=12) {
  const out=[];
  for(const [label,x,z,yaw] of curbAnchors){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let chosen;
    for(const slide of [0,10,-10,19,-19]) for(const side of [1,-1]) for(const d of [6.4,8.1,10.2,12.8]){
      if(chosen)break;
      const u=x+s*slide+c*d*side,v=z+c*slide-s*d*side, y=w.bridgeHeight(u,v),a=side>0?yaw:yaw+Math.PI;
      if(w.gates.some(([gx,gz])=>Math.hypot(gx-u,gz-v)<17)||
        w.zones.some(q=>Math.abs(u-q.x)<q.a+4.4&&Math.abs(v-q.z)<q.b+4.4)||
        w.sheds.some(([sx,sz,,,,row])=>Math.abs(u-sx)<(row?.length??12)*.5+3.7&&Math.abs(v-sz)<7.0)||
        w.chargeBays?.some(b=>Math.hypot(u-b.x,v-b.z)<5.2)||
        w.inApproach(u,v)||nearCar(u,v,6.2)||out.some(p=>Math.hypot(u-p.x,v-p.z)<13))continue;
      if(!footprint(w,u,v,a,1.22,2.7,(x,z)=>w.lake(x,z)==null&&!w.onRoad(x,z,.25)))continue;
      const px=u+c*side*2.05,pz=v-s*side*2.05,h=w.bridgeHeight(px,pz);
      if(w.lake(px,pz)!=null||!dryGround(w,px,pz,h)||Math.abs(h-y)>.26||w.onRoad(px,pz,.16)||nearCar(px,pz,3.2))continue;
      // At least one open, gradual escape from the curb to traversable road.
      let merge=false;
      for(const dir of [1,-1]){
        let good=true;
        for(let j=1;j<=13;j++){
          const t=j/13, along=10*t*dir, inwards=d*t*t;
          if(!footprint(w,u+s*along-c*side*inwards,v+c*along+s*side*inwards,
            a+Math.atan2(-inwards,Math.abs(along))*(side*dir),1.15,2.45,()=>true)){
            good=false;break;
          }
        }
        if(good&&w.onRoad(x+s*(slide+10*dir),z+c*(slide+10*dir))){merge=true;break;}
      }
      if(merge)chosen={label,x:u,y,z:v,yaw:a,px,pz,py:h};
    }
    if(chosen)out.push(chosen);
    if(out.length>=limit)break;
  }
  return out;
}
