// Pose part rectangles once per candidate move. Positive SAT clearance
// means actual part outlines are apart, even when their full AABBs overlap.
export function vehiclePose(v,x,z,yaw) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return vehicleParts(v).map(([u,f,a,b,t])=>[x+c*u+s*f,z-s*u+c*f,a,b,
    t?Math.cos(yaw+t):c,t?Math.sin(yaw+t):s]);
}
export function footprintGap(first,second) {
  let gap=Infinity;
  for(const [x,z,a,b,c,s] of first)for(const [qx,qz,u,v,k,t] of second){
    const dx=qx-x,dz=qz-z,parallel=Math.abs(c*k+s*t),cross=Math.abs(c*t-s*k);
    const d=Math.max(
      Math.abs(dx*c-dz*s)-(a+u*parallel+v*cross),
      Math.abs(dx*s+dz*c)-(b+u*cross+v*parallel),
      Math.abs(dx*k-dz*t)-(u+a*parallel+b*cross),
      Math.abs(dx*t+dz*k)-(v+a*cross+b*parallel),
    );
    gap=Math.min(gap,d);
  }
  return gap;
}

// Shared vehicle-body footprints for traffic and gate movement. Each part is
// [side offset, forward offset, half width, half length, steering angle].
// Keep wheels/handlebars distinct: empty corners are not a solid rectangle.
export const vehicleHulls = {
  cycle:[.35,1.11,1], ev:[.41,1.16,1.2], moto:[.49,1.21,2.3], skate:[.29,.48,.32],
  parcel:[.65,1.42,3], sedan:[1.065,2.32,12], suv:[1.065,2.39,14], truck:[1.19,2.92,22],
};
const partCache=new WeakMap();
export function vehicleParts(v) {
  const kind=v.kind, steer=v.steer||0, turn=Math.max(-.56,Math.min(.56,steer));
  const base=v.base||(kind==='ev'?1.23:kind==='moto'?1.51:1.14);
  const radius=v.r||(kind==='cycle'?.342:kind==='moto'?.337:.276);
  const cached=partCache.get(v);
  if(cached&&cached.kind===kind&&cached.turn===turn&&cached.base===base&&cached.radius===radius)return cached.parts;
  const h=vehicleHulls[kind]||vehicleHulls.cycle,parts=[];
  const center=base/2;
  const put=(u,f,a,b,yaw=0)=>parts.push([u,f,a,b,yaw]);
  const front=(u,f,a,b)=>put(u*Math.cos(turn)+f*Math.sin(turn),center+f*Math.cos(turn)-u*Math.sin(turn),a,b,turn);
  const run=(a,from,to)=>put(0,(from+to)/2,a,(to-from)/2);
  if(kind==='cycle'){
    run(.066,-center,-.20);
    run(.211,-.30,.09); // pedal sweep and central frame
    run(.075,.09,center);
    put(0,-center,.051,radius);
    front(0,0,.051,radius);
    front(0,-.26,.388,.031); // grips
    front(0,.06,.201,.181); // basket
  }else if(kind==='ev'){
    const classic=Math.abs(base-1.23)<.005, basket=Math.abs(base-1.19)<.005;
    run(classic?.295:.218,-.97,-.31); // rear housing and seat
    run(.225,-.31,.48); // footboard
    put(0,-center,.093,radius);
    front(0,0,.093,radius);
    front(0,-.17,classic?.270:basket?.334:.250,.25);
    front(0,-.26,.388,.031);
    for(const side of [-1,1])front(side*.37,-.10,.086,.029); // mirrors, not the whole front
    if(basket)front(0,.10,.252,.19);
    if(Math.abs(base-1.24)<.005)run(.29,-1.116,-.58); // delivery box
    if(Math.abs(base-1.34)<.005)run(.31,-.63,-.39); // rear footrests
  }else if(kind==='moto'){
    run(.292,-1.03,.63); // engine and pipes; rear wing is narrower than grips
    put(0,-center,.108,radius);
    front(0,0,.108,radius);
    front(0,-.29,.376,.084);
    front(0,-.09,.153,.12);
  }else if(kind==='skate'){
    // Deck and wheels; avoid the painted ground shadow.
    put(0,0,.117,.433);
    for(const end of [-1,1])put(0,end*.266,.165,.073);
  }else{
    put(0,0,h[0],h[1]);
  }
  partCache.set(v,{kind,base,radius,turn,parts});
  return parts;
}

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
