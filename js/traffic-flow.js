import { footprintGap } from './vehicle-shape.js';

// Test the whole rotated parking envelope, including its pull-out path.
// Point samples at the corners miss narrow landscaped strips.
export function clearOfBeds(w,x,z,yaw,side,end,y=w.bridgeHeight(x,z)){
  if(!w.planters?.length)return true;
  let pose;
  for(const bed of w.planters){
    if(bed.source?.visible===false||bed.top<=y-.38||bed.bottom>=y+1.9)continue;
    const [u,v,a,b]=bed.pose, reach=a+b+side+end+.6;
    if(Math.abs(x-u)>reach||Math.abs(z-v)>reach)continue;
    pose??=[[x,z,side+.27,end+.27,Math.cos(yaw),Math.sin(yaw)]];
    if(footprintGap(pose,[bed.pose])<=0)return false;
  }
  return true;
}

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
  if(!clearOfBeds(w,x,z,yaw,side,end,y))return false;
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
const curbAnchors=w=>[
  ['北门内大路',14,109,0],['图书馆东侧大路',-12,168,0],['太学桥北侧大路',12,216,0],
  ['国旗广场以南',-w.dingSquare.lane,w.dingZ-w.dingSquare.b+5,0],
  ['公教北侧大路',-360,226,Math.PI/2],['嘉园大路',-449,469,0],['嘉园南侧大路',-664,776,0],
  ['工科南段大路',293,850,0],['乾园大路',610,946,0],
  ['菁园北侧大路',-369,1194,Math.PI/2],['菁园南侧大路',-379,1407,0],['南段大路',-165,1354,0],
];
// Check the entire rotated stall, including the spaces between corner probes.
export function clearOfTrunks(w,x,z,yaw,width,length){
  const c=Math.cos(yaw),s=Math.sin(yaw),y=w.bridgeHeight(x,z);
  for(const tree of w.streetTrees?.values?.()||[]){
    const dx=tree.x-x,dz=tree.z-z;
    if(!tree.visible||Math.abs(dx)>5||Math.abs(dz)>5||tree.y>y+2.4||tree.y+8<y)continue;
    if(Math.abs(dx*c-dz*s)<width+.66&&Math.abs(dx*s+dz*c)<length+.66)return false;
  }
  return true;
}

export function roadsideParking(w,nearCar,limit=12) {
  const out=[];
  for(const [label,x,z,yaw] of curbAnchors(w)){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let chosen;
    for(const slide of [0,10,-10,19,-19]) for(const side of [1,-1]) for(const d of [6.4,8.1,10.2,12.8]){
      if(chosen)break;
      const u=x+s*slide+c*d*side,v=z+c*slide-s*d*side, y=w.bridgeHeight(u,v),a=side>0?yaw:yaw+Math.PI;
      if((Math.abs(u)<w.dingSquare.a+2 && Math.abs(v-w.dingZ)<w.dingSquare.b+3)||
        w.gates.some(([gx,gz])=>Math.hypot(gx-u,gz-v)<17)||
        w.zones.some(q=>Math.abs(u-q.x)<q.a+4.4&&Math.abs(v-q.z)<q.b+4.4)||
        w.sheds.some(([sx,sz,,,,row])=>Math.abs(u-sx)<(row?.length??12)*.5+3.7&&Math.abs(v-sz)<7.0)||
        w.chargeBays?.some(b=>Math.hypot(u-b.x,v-b.z)<5.2)||
        w.inApproach(u,v)||nearCar(u,v,6.2)||out.some(p=>Math.hypot(u-p.x,v-p.z)<13))continue;
      if(!clearOfTrunks(w,u,v,a,1.22,2.7)||!footprint(w,u,v,a,1.22,2.7,(x,z)=>w.lake(x,z)==null&&!w.onRoad(x,z,.25)))continue;
      const px=u+c*side*2.05,pz=v-s*side*2.05,h=w.bridgeHeight(px,pz);
      if(!clearOfBeds(w,px,pz,a,.36,.36,h)||w.treeAt?.(px,h+.5,pz)||w.lake(px,pz)!=null||!dryGround(w,px,pz,h)||Math.abs(h-y)>.26||w.onRoad(px,pz,.16)||nearCar(px,pz,3.2))continue;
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

// Ambient lanes follow the same >=7 m asphalt selection as landscape.js.
// The source contains hundreds of rendered pedestrian paths; do not turn
// those into streets merely because a car's center would fit on them.
const streetBin=64, minAsphalt=7, samplePitch=.5, openLook=8;
const streetKey=(x,z)=>Math.floor(x/streetBin)+':'+Math.floor(z/streetBin);
const angleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
function openPath(nodes, id, label, radius=4.3) {
  let length=0;
  const spans=[];
  for(let i=1;i<nodes.length;i++){
    const [x,z]=nodes[i-1], [u,v]=nodes[i], l=Math.hypot(u-x,v-z);
    if(l<.015)continue;
    spans.push({x,z,u,v,l,s:length,a:Math.atan2(u-x,v-z)});length+=l;
  }
  if(!spans.length)return null;
  const wrap=s=>Math.max(0,Math.min(length,s));
  function sample(s,out={}){
    s=wrap(s);
    let l=0,r=spans.length;
    while(l+1<r){const m=(l+r)>>1;if(spans[m].s<=s)l=m;else r=m;}
    const a=spans[l], b=spans[l+1];
    const t=(s-a.s)/a.l, bend=b?angleDelta(a.a,b.a):0;
    const before=l?angleDelta(spans[l-1].a,a.a):0;
    const steer=bend+before;
    return Object.assign(out,{x:mix(a.x,a.u,t),z:mix(a.z,a.v,t),
      yaw:a.a+(.5*t)*bend-(.5*(1-t))*before,turning:+(Math.abs(steer)>.12),steerDir:Math.sign(steer)||1});
  }
  return {id,label,length,radius,wrap,sample,local:true,vehicles:[],checked:new Map(),starts:[]};
}
function offsetPath(raw,offset){
  const pts=raw.filter(([x,z],i)=>!i||Math.hypot(x-raw[i-1][0],z-raw[i-1][1])>.035);
  if(pts.length<2)return [];
  const yaw=pts.slice(1).map(([x,z],i)=>Math.atan2(x-pts[i][0],z-pts[i][1]));
  const centers=pts.map(([x,z],i)=>{
    const a=yaw[Math.max(0,i-1)], b=yaw[Math.min(i,yaw.length-1)];
    const turn=angleDelta(a,b),d=offset/Math.max(.72,Math.cos(turn*.5)),c=a+turn*.5;
    return [x-d*Math.cos(c),z+d*Math.sin(c)];
  });
  const result=[centers[0]];
  for(let i=1;i<centers.length-1;i++){
    const [x,z]=centers[i], [a,b]=centers[i-1], [u,v]=centers[i+1];
    const p=Math.hypot(x-a,z-b),q=Math.hypot(u-x,v-z),cut=Math.min(5.6,.36*p,.36*q);
    if(cut<.16){result.push([x,z]);continue;}
    for(let j=0;j<=6;j++){
      const t=j/6, m=1-t;
      result.push([x+cut*(m*m*(a-x)/p+t*t*(u-x)/q),z+cut*(m*m*(b-z)/p+t*t*(v-z)/q)]);
    }
  }
  result.push(centers[centers.length-1]);
  return result;
}
export function localStreetNetwork(w,envelopes) {
  const bins=new Map(), built=new Map();
  const roads=w.roads??[];
  const endpointAttempts=new WeakMap();
  for(let id=0;id<roads.length;id++){
    const {w:width,pts,guideOnly,flagLoop}=roads[id];
    if(width<minAsphalt||guideOnly||id===81)continue; // 81 is the stepped footbridge
    const special=flagLoop||id===78||id===79; // rendered separately (ring and twin vehicle bridge)
    const half=width*.5-.06;
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z,d=dx*dx+dz*dz;
      const mx=(x+u)*.5,mz=(z+v)*.5;
      if(d<.0144||(!special&&(Math.abs(mx)>1060||mz>1770||mz< -200||
         (mz<76&&Math.abs(mx+525-.403*(mz-64))<19))))continue;
      const box=[Math.min(x,u)-half*1.23,Math.min(z,v)-half*1.23,Math.max(x,u)+half*1.23,Math.max(z,v)+half*1.23];
      const len=Math.sqrt(d),extra=.65*half;
      const edge={id,x,z,ux:dx/len,uz:dz/len,len,half,extra,box};
      for(let a=Math.floor(box[0]/streetBin);a<=Math.floor(box[2]/streetBin);a++)
        for(let b=Math.floor(box[1]/streetBin);b<=Math.floor(box[3]/streetBin);b++){
          const k=a+':'+b;
          if(!bins.has(k))bins.set(k,[]);
          bins.get(k).push(edge);
        }
    }
  }
  const near=(x,z,r)=>{
    const ids=new Set();
    for(let a=Math.floor((x-r)/streetBin);a<=Math.floor((x+r)/streetBin);a++)
      for(let b=Math.floor((z-r)/streetBin);b<=Math.floor((z+r)/streetBin);b++)
        for(const e of bins.get(a+':'+b)??[]) if(!ids.has(e.id)&&e.box[0]<x+r&&e.box[1]<z+r&&e.box[2]>x-r&&e.box[3]>z-r)ids.add(e.id);
    return ids;
  };
  function paved(x,z){
    if(w.roadClearanceAt?.(x,z))return false;
    return (bins.get(streetKey(x,z))??[]).some(({x:u,z:v,ux,uz,len,half,extra,box})=>{
      if(x<box[0]||z<box[1]||x>box[2]||z>box[3])return false;
      const dx=x-u,dz=z-v,along=dx*ux+dz*uz;
      return along> -extra&&along<len+extra&&Math.abs(dx*uz-dz*ux)<half;
    });
  }
  function routePair(id){
    if(built.has(id))return built.get(id);
    const {name,w:width,pts}=roads[id];
    const offset=Math.min(2.12,width*.25);
    const result=[openPath(offsetPath(pts,offset),id,name),openPath(offsetPath(pts.slice().reverse(),offset),id,name)].filter(Boolean);
    for(const route of result){
      route.width=width;
      route.closed=pts.length>3&&Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<.04;
      for(let s=5;s<route.length-4;s+=7){
        const p=route.sample(s); p.s=s;
        route.starts.push(p);
      }
    }
    built.set(id,result);
    return result;
  }
  // Explicit approach lines across the gate apron, which isn't a road polygon.
  // Keep the full body sweep, terrain checks and the moving barrier test.
  const passages=[];
  for(const door of w.doors){
    const north=door.gate[0]===0,small=door.gate[0]===-525;
    if(!north&&!small||door.kind==='walk'||small&&door.kind==='car')continue;
    const {cx:x,cz:z}=door,dir=door.dir||Math.sign(-525-x);
    if(north&&door.kind==='cycle'&&!(x===-13.52||x===13.52))continue;
    const nodes=north&&door.car
      ? [[x,-69],[x,-7],[x,6.4],[x,7],[x*1.15,10],[x*1.65,15],[x*2.08,22],[x*2.12,25],[x*2.12,85]]
      : [[x,z-61],[x,z-8],[x,z+8],[x,z+73]];
    if(dir<0)nodes.reverse();
    const route=openPath(nodes,-100-passages.length,door.gate[3]+' · '+door.kind);
    route.door=door;route.width=door.width;
    passages.push(route);
  }
  function clear(p,kind,door){
    const {x,z,yaw}=p,c=Math.cos(yaw),s=Math.sin(yaw),y=w.bridgeHeight(x,z);
    if(!Number.isFinite(y)||w.parkingAt?.(x,z,y))return false;
    // Sample the actual hull, including its middle and bumper edges.
    // Short narrow hulls use fewer probes; the end of a truck is not a sedan.
    const [side,end]=envelopes[kind], aN=side>.68?2:1, bN=Math.ceil(end/.60);
    for(let i=0;i<=aN;i++)for(let j=0;j<=bN;j++){
      const a=side*(2*i/aN-1),b=end*(2*j/bN-1);
      const u=x+c*a+s*b,v=z-s*a+c*b,h=w.bridgeHeight(u,v,y);
      if((!door&&!paved(u,v))||Math.abs(h-y)>.48||w.ramp(u,v,h)||
         (w.lake(u,v)!=null&&w.deck(u,v,h)==null)||w.solid(u,v,door ? .14 : .62,false,h))return false;
    }
    return true;
  }
  function safe(route,s,kind){
    if(s<0||s>route.length)return false;
    const i=Math.floor(s/samplePitch);
    if(!route.checked.has(kind))route.checked.set(kind,new Map());
    const checked=route.checked.get(kind);
    // Adjacent samples bound the swept clearance: each longitudinal row
    // is tested every half metre, with overlapping collision probes.
    for(let j=i;j<=i+1;j++){
      if(!checked.has(j))checked.set(j,clear(route.sample(j*samplePitch),kind,route.door));
      if(!checked.get(j))return false;
    }
    return true;
  }
  function ahead(route,s,kind,max=openLook){
    let d=0;
    for(;d<=max+.001;d+=samplePitch) if(!safe(route,s+d,kind))break;
    return d>=max?max:Math.max(0,d-samplePitch);
  }
  function curve(a,b,id,label){
    const d=Math.hypot(a.x-b.x,a.z-b.z);
    const l=Math.min(9,d*.48),ax=a.x+Math.sin(a.yaw)*l,az=a.z+Math.cos(a.yaw)*l,
      bx=b.x-Math.sin(b.yaw)*l,bz=b.z-Math.cos(b.yaw)*l;
    const pts=Array.from({length:15},(_,i)=>{
      const t=i/14,m=1-t;
      return [m**3*a.x+3*m*m*t*ax+3*m*t*t*bx+t**3*b.x,
        m**3*a.z+3*m*m*t*az+3*m*t*t*bz+t**3*b.z];
    });
    return openPath(pts,id,label,4);
  }
  function link(route,s,kind,variant=0){
    if(route.into)return;
    let cache=endpointAttempts.get(route);
    if(!cache)endpointAttempts.set(route,cache=new Map());
    const key=kind+':'+variant+':'+Math.round(s/samplePitch);
    if(cache.has(key)){const v=cache.get(key);return v?.at>=s-.001?v:null;}
    const from=route.sample(s),fx=Math.sin(from.yaw),fz=Math.cos(from.yaw),choices=[];
    for(const id of near(from.x,from.z,26))for(const dest of routePair(id)){
      if((dest===route&&!route.closed)||(kind==='truck'&&dest.width<9.7))continue;
      for(const p of dest.starts){
        const dx=p.x-from.x,dz=p.z-from.z,d=Math.hypot(dx,dz);
        if(d<4.5||d>24||dx*fx+dz*fz<d*.19||
           dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)<d*.14||
           Math.abs(angleDelta(from.yaw,p.yaw))>2.12)continue;
        const random=(Math.imul(dest.id*73+Math.round(p.s),19349663)^Math.imul(variant,83492791))>>>0;
        choices.push({dest,p,score:d+Math.abs(angleDelta(from.yaw,p.yaw))*3.5+(random%37)*.19});
      }
    }
    choices.sort((a,b)=>a.score-b.score);
    for(const {dest,p} of choices.slice(0,8)){
      if(ahead(dest,p.s,kind,8)<8)continue;
      const join=curve(from,p,dest.id,dest.label);
      if(!join||ahead(join,0,kind,Math.ceil(join.length*2)*.5-.5)<join.length-.56||
         !safe(join,join.length,kind))continue;
      join.into={route:dest,s:p.s};
      const result={at:s,route:join,s:0};
      cache.set(key,result);
      return result;
    }
    cache.set(key,null);
  }
  function candidates(x,z,r){
    return [...near(x,z,r)].flatMap(id=>routePair(id).flatMap(route=>
      route.starts.filter(p=>Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r).map(p=>({route,p}))));
  }
  return {candidates,ahead,safe,link,paved,clear,passages};
}

// Smooth lateral yielding follows the original road station. No lane
// teleports: the offset and its slope are zero at both ends of the pass.
export function trafficOffsetPose(route,s,pass){
  const p=route.sample(s,{}),u=s-pass.start,down=pass.length-u;
  const smooth=t=>t*t*(3-2*t);
  const t=Math.max(0,Math.min(1,Math.min(u,down)/pass.ramp));
  const offset=pass.side*smooth(t), slope=pass.side*(u<down?1:-1)*6*t*(1-t)/pass.ramp;
  return {...p,x:p.x+Math.cos(p.yaw)*offset,z:p.z-Math.sin(p.yaw)*offset,
    yaw:p.yaw+Math.atan(slope),sideSlope:slope};
}
// Per-driver timing and preference vary without drawing random values every frame.
export function jamTiming(seed,episode){
  const n=((Math.imul((seed|0)+13,1103515245)^Math.imul(episode+7,1597334677))>>>0)%997;
  return {horn:1.2+(n%17)*.096,act:4.35+(n%24)*.12,
    repeat:4.95+(n%26)*.16,preferYield:n%4===0,side:n%2?1:-1};
}

// Allocate the swept crossing to one lane at a time. Re-evaluate every
// physics step so a turning or departing vehicle releases the lane promptly.
export function negotiateCrossings(vehicles,hulls,boarding){
  const cars=[];
  for(const v of vehicles){
    const st=v.traffic;
    if(!st)continue;
    st.crossLimit=Infinity;st.crossLeader=null;
    if(v===boarding||st.bypass||v.wrecked||v.tip||v.fallen)continue;
    const [w,l]=hulls[v.kind],yaw=v.root.rotation.y;
    cars.push({v,st,w,l,p:v.root.position,s:Math.sin(yaw),c:Math.cos(yaw)});
  }
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
    const a=cars[i],b=cars[j];
    if(a.st.route===b.st.route||Math.abs(a.p.y-b.p.y)>1.4)continue;
    const dx=b.p.x-a.p.x,dz=b.p.z-a.p.z;
    if(Math.abs(dx)>32||Math.abs(dz)>32)continue;
    const det=a.s*b.c-a.c*b.s,k=Math.abs(det);
    if(k<.46)continue;
    const x=(dx*b.c-dz*b.s)/det,z=(dx*a.c-dz*a.s)/det;
    const dot=Math.abs(a.s*b.s+a.c*b.c);
    const lenA=a.l+(b.w+dot*a.w+.12)/k,lenB=b.l+(a.w+dot*b.w+.12)/k;
    const ga=x-lenA,gb=z-lenB;
    if(x< -lenA||z< -lenB||ga>15||gb>15)continue;
    // Already inside wins. Otherwise retain the first decision while the
    // same pair approaches. Use immutable vehicle order to break a tie.
    const first=ga<0||gb<0?ga<=gb:
      a.st.lastCross===b.st?false:b.st.lastCross===a.st?true:
      ga/Math.max(2,a.st.now)<=gb/Math.max(2,b.st.now);
    const wait=first?b:a,lead=first?a:b,gap=first?gb:ga;
    if(gap-.85<wait.st.crossLimit){
      wait.st.crossLimit=gap-.85;
      wait.st.crossLeader=lead.v;
    }
  }
  for(const {st} of cars)st.lastCross=st.crossLeader?.traffic;
}
