// Model-space walking half extents and height. Do not turn a car's diagonal
// into a circular air wall (or count the space beside the mirror as a chassis).
const bodies={
  sedan:[1.01,2.28,1.66], suv:[1.01,2.35,1.91], truck:[1.13,2.9,2.84],
  parcel:[.635,1.44,1.33], cycle:[.348,1.083,1.18], ev:[.375,1.146,1.78],
  moto:[.345,1.105,1.18], skate:[.166,.458,.188],
};
const shape=v=>bodies[v.kind]||bodies.cycle, pad=.006;
export function rolledBody(v,roll=(v.tip||v.fallen)?v.root.rotation.z:0){
  const [half,depth,height]=shape(v);
  const lift=Math.sin(roll),cosine=Math.abs(Math.cos(roll));
  const reach=height*.42;
  return {width:half*cosine+reach*Math.abs(lift),depth,shift:-reach*lift,height:height*cosine+half*Math.abs(lift)};
}

export function footGap(v,x,z,vx=v.root.position.x,vz=v.root.position.z,a=v.root.rotation.y) {
  const {width,depth,shift}=rolledBody(v), c=Math.cos(a),s=Math.sin(a),dx=x-vx,dz=z-vz;
  const u=Math.abs(dx*c-dz*s-shift)-width,f=Math.abs(dx*s+dz*c)-depth;
  return Math.hypot(Math.max(0,u),Math.max(0,f))+Math.min(0,Math.max(u,f));
}
function sameLayer(v,footY,carY=v.root.position.y) {
  return footY+.78>carY-.11 && footY<carY+rolledBody(v).height-.04;
}
export function findFootCar(vehicles,x,z,y,r=.3,skip=null,fx=x,fz=z,leave=true) {
  for(const v of vehicles){
    const q=v.root.position;
    if(v===skip||v.flying||Math.abs(q.x-x)>3.4+r||Math.abs(q.z-z)>3.4+r||!sameLayer(v,y)) continue;
    const gap=footGap(v,x,z);
    if(gap>=r+pad) continue;
    // A save or an interrupted boarding animation can leave an overlap.
    // Accept outward motion, never a deeper step through the cabin.
    if(leave&&gap>footGap(v,fx,fz)+.00025) continue;
    return v;
  }
}
export function carBlockedByFoot(v,x,z,y,a,p,r=.3) {
  if(Math.abs(p.x-x)>3.4+r||Math.abs(p.z-z)>3.4+r||!sameLayer(v,p.y,y))return false;
  const gap=footGap(v,p.x,p.z,x,z,a);
  return gap<r+pad&&gap<=footGap(v,p.x,p.z)+.00025;
}
export function boardingSpace(v) {
  const [a,b]=shape(v);
  return {side:a+.34,end:b+.36};
}
function frame(v,x,z){
  const q=v.root.position,a=v.root.rotation.y,c=Math.cos(a),s=Math.sin(a),dx=x-q.x,dz=z-q.z;
  return {u:dx*c-dz*s,f:dx*s+dz*c,map(u,f){return [q.x+c*u+s*f,q.z-s*u+c*f]}};
}
// Walkable panels match the hard surfaces built in vehicles.js. Each row is
// [rear, front, rear height, front height, rear half-width, front half-width].
const roofPanel=(top,rear,r,len)=>[
  [-len/2,rear,.985,.985,.91,.91],
  [rear,r,.98,top,.858,.73],
  [r-.025,.535,top+.071,top+.071,.755,.755],
  [.51,1.25,top,.98,.73,.858],
  [1.24,len/2,.985,.985,.91,.91],
];
const roofModels={
  sedan:{panels:roofPanel(1.55,-1.55,-.96,4.48),hop:1.621},
  suv:{panels:roofPanel(1.8,-1.85,-1.53,4.62),hop:1.871},
  truck:{panels:[[-2.785,.945,2.69,2.69,1.07,1.07],[1.015,2.805,2.64,2.64,1.06,1.06]],hop:2.69},
};
function roofMatrix(v) {
  const {x,y,z,w}=v.root.quaternion;
  return [
    1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w),
    2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w),
    2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y),
  ];
}
function eligibleRoof(v,w){
  const p=v.root.position;
  return roofModels[v.kind]&&!v.tip&&!v.fallen&&!v.flying&&!w.parkingAt?.(p.x,p.z,p.y);
}
export function carTopAt(w,vehicles,x,z,feet,attached=null){
  let best=null;
  for(const v of vehicles){
    const p=v.root.position;
    if(Math.abs(p.x-x)>3.3||Math.abs(p.z-z)>3.3||!eligibleRoof(v,w))continue;
    const matrix=roofMatrix(v);
    const [m00,m01,m02,m10,m11,m12,m20,m21,m22]=matrix;
    const max=feet+(v===attached?.30:.025);
    for(const [rear,front,from,to,backW,frontW] of roofModels[v.kind].panels){
      const slope=(to-from)/(front-rear),base=from-slope*rear;
      const a=m02+m01*slope,b=m22+m21*slope, det=m00*b-m20*a;
      if(Math.abs(det)<.50)continue;
      const dx=x-p.x-m01*base,dz=z-p.z-m21*base;
      const u=(dx*b-dz*a)/det,f=(m00*dz-m20*dx)/det;
      if(f<rear-.004||f>front+.004||Math.abs(u)>backW+(frontW-backW)*(f-rear)/(front-rear)-.028)continue;
      const h=base+slope*f,y=p.y+m10*u+m11*h+m12*f;
      if(y>max||y<feet-3.1||y<=(best?.y??-Infinity))continue;
      best={v,u,h,f,x,y,z};
    }
  }
  return best;
}
export function carryCarTop(w,s){
  const v=s.v;
  if(!eligibleRoof(v,w))return null;
  const a=roofMatrix(v),p=v.root.position;
  return {
    x:p.x+a[0]*s.u+a[1]*s.h+a[2]*s.f,
    y:p.y+a[3]*s.u+a[4]*s.h+a[5]*s.f,
    z:p.z+a[6]*s.u+a[7]*s.h+a[8]*s.f,
  };
}
export function carRoofJump(w,vehicles,P){
  let target, nearest=Infinity;
  for(const v of vehicles){
    const p=v.root.position;
    if(Math.abs(p.x-P.x)>3.8||Math.abs(p.z-P.z)>3.8||Math.abs(P.y-p.y)>.43||
      !eligibleRoof(v,w)||footGap(v,P.x,P.z)>1.25)continue;
    const x=p.x-P.x,z=p.z-P.z,dist=Math.hypot(x,z);
    if(dist>=nearest||(x*Math.sin(P.yaw)+z*Math.cos(P.yaw)<dist*.18&&footGap(v,P.x,P.z)>.56))continue;
    nearest=dist;
    target=p.y+roofModels[v.kind].hop-P.y;
  }
  // Boost only the deliberately nearby roof hop, leaving the normal jump alone.
  return target>0?Math.max(5.6,Math.sqrt(24.8*(target+.79))):5.6;
}
export function separateFoot(vehicles,x,z,y,r=.3,allow=()=>true,skip=null) {
  const v=findFootCar(vehicles,x,z,y,r-.006,skip,x,z,false);
  if(!v) return;
  const p=frame(v,x,z),{width:a,depth:b,shift}=rolledBody(v),q=r+.031;
  const face=[[a+q+shift,p.f],[-a-q+shift,p.f],[p.u,b+q],[p.u,-b-q]];
  face.sort((i,j)=>Math.hypot(i[0]-p.u,i[1]-p.f)-Math.hypot(j[0]-p.u,j[1]-p.f));
  for(const [u,f] of face) {
    const [nx,nz]=p.map(u,f);
    if(!allow(nx,nz)||findFootCar(vehicles,nx,nz,y,r,skip,nx,nz,false)) continue;
    return [nx,nz];
  }
}

// Follow the actual body position rather than snapping to a scripted waypoint.
// A later parked car can push the body out or send an approaching NPC around a corner.
export function steerPedestrian(w,vehicles,actor,owner,x,z,y,dt,{anchor=false,r=.3}={}) {
  const p=actor.root.position,mapped=actor.footOwner===owner;
  actor.footOwner=owner;
  const px=mapped?p.x:x,pz=mapped?p.z:z,py=mapped?p.y-.051:y;
  const allow=(a,b)=>!w.solid(a,b,r,false,py)&&(w.lake(a,b)==null||w.deck(a,b)!=null)
    && Math.abs(w.bridgeHeight(a,b,py)-w.bridgeHeight(px,pz,py))<.38;
  const escape=separateFoot(vehicles,px,pz,py,r,allow);
  if(escape) {
    actor.footDetour=null;
    return {x:escape[0],z:escape[1],moved:true,pushed:true};
  }
  const d=Math.hypot(x-px,z-pz);
  if(!mapped||d<.009) return {x:px,z:pz,moved:false};
  const step=Math.min(1,(anchor?1.78:2.35)*Math.max(0,Math.min(dt,.12))/d);
  let target=[px+(x-px)*step,pz+(z-pz)*step];
  const lane=findFootCar(vehicles,...target,py,r,null,px,pz);
  if(!lane&&allow(...target)){
    actor.footDetour=null;
    return {x:target[0],z:target[1],moved:true};
  }
  if(!lane)return{x:px,z:pz,moved:false};
  const f=frame(lane,px,pz),aim=frame(lane,x,z),{width,depth:len,shift}=rolledBody(lane),margin=r+.105;
  const front=(Math.abs(f.f)-len)>(Math.abs(f.u-shift)-width);
  const near=front ? Math.sign(f.f||1) : Math.sign((f.u-shift)||1);
  const lock=actor.footDetour;
  const slide=lock?.car===lane&&lock.front===front&&lock.near===near
    ? lock.slide : Math.sign((front?aim.u:aim.f)||(owner.k%2?1:-1));
  for(const side of [slide,-slide]){
    const corner=front ? f.map(shift+side*(width+margin),near*(len+margin)) : f.map(shift+near*(width+margin),side*(len+margin));
    const d=Math.hypot(corner[0]-px,corner[1]-pz);
    if(d<.031)continue;
    const t=Math.min(1,1.84*Math.min(dt,.12)/d);
    target=[px+(corner[0]-px)*t,pz+(corner[1]-pz)*t];
    if(allow(...target)&&!findFootCar(vehicles,...target,py,r,null,px,pz)){
      actor.footDetour={car:lane,front,near,slide:side};
      return {x:target[0],z:target[1],moved:true};
    }
  }
  return{x:px,z:pz,moved:false};
}
