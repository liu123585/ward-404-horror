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

// Spatial quick reject before exact oriented vehicle-part tests. The
// player/NPC pose is checked at each movement substep; legal distances away
// from the visible rim and other levels do not become air walls.
export function planterContact(planters,v,x,z,y,yaw,fromX=x,fromZ=z,fromYaw=null) {
  if(!planters?.length||v.flying)return;
  let moving, previous, height;
  for(const planter of planters) {
    if(planter.source?.visible===false)continue;
    const {pose,bottom,top}=planter;
    const [px,pz,a,b,c,s]=pose;
    if(y+.02>=top||Math.abs(x-px)>a+b+3.3||Math.abs(z-pz)>a+b+3.3)continue;
    height??=rolledBody(v).height;
    if(y+height-.03<=bottom)continue;
    moving??=vehiclePose(v,x,z,yaw);
    const obstacle=[pose],gap=footprintGap(moving,obstacle);
    if(gap>.001)continue;
    if(fromYaw!=null){
      previous??=vehiclePose(v,fromX,fromZ,fromYaw);
      // Let a vehicle left intersecting by an old save back out.
      const old=footprintGap(previous,obstacle);
      if(gap>old+1e-7)continue;
      // Along a long rim the overlap can stay constant until the end.
      // Permit tangential translation only, never deeper entry or rotation.
      if(old<=0 && gap>=old-1e-9 && yaw===fromYaw && (x!==fromX||z!==fromZ)){
        const dx=x-fromX,dz=z-fromZ;
        const u=(fromX-px)*c-(fromZ-pz)*s,f=(fromX-px)*s+(fromZ-pz)*c;
        const alongSide=Math.abs(u)>=a && Math.abs(dx*c-dz*s)<1e-9;
        const alongEnd=Math.abs(f)>=b && Math.abs(dx*s+dz*c)<1e-9;
        if(alongSide||alongEnd)continue;
      }
    }
    const u=(fromX-px)*c-(fromZ-pz)*s, f=(fromX-px)*s+(fromZ-pz)*c;
    const side=Math.abs(u)-a>Math.abs(f)-b, sign=Math.sign(side?u:f)||1;
    const sideU=side?sign*a:Math.min(a,Math.max(-a,u));
    const sideF=side?Math.min(b,Math.max(-b,f)):sign*b;
    return {planter,x:px+c*sideU+s*sideF,z:pz-s*sideU+c*sideF,
      y:Math.min(top-.065,Math.max(bottom+.10,y+.27)),
      nx:sign*(side?c:s),nz:sign*(side?-s:c)};
  }
}

export function planterImpact(hit,speed,yaw) {
  if(!Number.isFinite(speed))return 0;
  const normal=-speed*(Math.sin(yaw)*hit.nx+Math.cos(yaw)*hit.nz);
  return normal>=.85?normal:0;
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
const shape=v=>v.tank?[1.19,2.71,1.3]:bodies[v.kind]||bodies.cycle, pad=.006;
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
export function findFootCar(vehicles,x,z,y,r=.3,skip=null,fx=x,fz=z,leave=true,overHood=false) {
  for(const v of vehicles){
    const q=v.root.position;
    if(v===skip||v.flying||Math.abs(q.x-x)>3.4+r||Math.abs(q.z-z)>3.4+r||!sameLayer(v,y)) continue;
    const gap=footGap(v,x,z);
    if(gap>=r+pad||(overHood&&hoodClearsFoot(v,x,z,y,r))) continue;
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
const tankDeck=[[-2.69,2.54,1.3,1.3,1.18,1.18],[-1.4,.9,2.09,2.09,.88,.88]];
const roofModels={
  sedan:{panels:roofPanel(1.55,-1.55,-.96,4.48),hood:true},
  suv:{panels:roofPanel(1.8,-1.85,-1.53,4.62),hood:true},
  truck:{panels:[[-2.785,.945,2.69,2.69,1.07,1.07],[1.015,2.805,2.64,2.64,1.06,1.06]]},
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
// The full-height cabin box must not extend in front of the windshield.
// While jumping, feet can cross the bumper's radius before their center is
// inside carTopAt's actual surface footprint, but not through the windshield.
function hoodClearsFoot(v,x,z,feet,r){
  if(!roofModels[v.kind]?.hood||v.tip||v.fallen)return false;
  const {u,f}=frame(v,x,z),[frontStart,frontEnd,h]=roofModels[v.kind].panels.at(-1);
  if(f<frontStart+r)return false;
  const m=roofMatrix(v),y=v.root.position.y+m[3]*u+m[4]*h+m[5]*Math.min(f,frontEnd);
  return feet>=y-.004;
}
export function carTopAt(w,vehicles,x,z,feet,attached=null){
  let best=null;
  for(const v of vehicles){
    const p=v.root.position;
    if(Math.abs(p.x-x)>3.3||Math.abs(p.z-z)>3.3||!eligibleRoof(v,w))continue;
    const matrix=roofMatrix(v);
    const [m00,m01,m02,m10,m11,m12,m20,m21,m22]=matrix;
    const max=feet+(v===attached?.30:.025);
    for(const [rear,front,from,to,backW,frontW] of v.tank?tankDeck:roofModels[v.kind].panels){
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
  let rise,nearest=Infinity;
  for(const v of vehicles){
    const p=v.root.position;
    if(v.tank&&Math.abs(P.y-p.y)<.35&&footGap(v,P.x,P.z)<1.1)return 6.65;
    if(!roofModels[v.kind]?.hood||Math.abs(p.x-P.x)>3.8||Math.abs(p.z-P.z)>3.8||
      Math.abs(P.y-p.y)>.43||!eligibleRoof(v,w))continue;
    const local=frame(v,P.x,P.z);
    if(local.f<1.12)continue;
    const [,last,hoodY]=roofModels[v.kind].panels.at(-1);
    const u=Math.max(-.83,Math.min(.83,local.u)),
      f=Math.max(1.31,Math.min(last-.08,local.f));
    const m=roofMatrix(v),
      x=p.x+m[0]*u+m[1]*hoodY+m[2]*f,z=p.z+m[6]*u+m[7]*hoodY+m[8]*f;
    const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);
    if(d>=nearest||d>1.02||dx*Math.sin(P.yaw)+dz*Math.cos(P.yaw)<d*.18)continue;
    // Aim for just above the visible front panel, never the cabin-roof height.
    // The walk/jump from an already mounted hood remains available.
    nearest=d;
    rise=p.y+m[3]*u+m[4]*hoodY+m[5]*f-P.y;
  }
  return rise>0?Math.sqrt(24.8*(rise+.13)):5.6;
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

// SAT normal from the struck vehicle toward the moving one. On an angled
// contact it is a face normal rather than the line between the two centres.
export function vehicleContactNormal(x,z,yaw,shape,qx,qz,otherYaw,other) {
  const c=Math.cos(yaw),s=Math.sin(yaw),k=Math.cos(otherYaw),t=Math.sin(otherYaw);
  const dx=x-qx,dz=z-qz;
  const axes=[[c,-s],[s,c],[k,-t],[t,k]];
  const span=(axis,a,b,u,v)=>a*Math.abs(axis[0]*u-axis[1]*v)+b*Math.abs(axis[0]*v+axis[1]*u);
  let gap=-Infinity,nx=0,nz=0;
  for(const axis of axes){
    const dot=axis[0]*dx+axis[1]*dz;
    const g=Math.abs(dot)-span(axis,...shape.slice(0,2),c,s)-span(axis,...other.slice(0,2),k,t);
    if(g>gap){gap=g;const dir=dot<0?-1:1;nx=axis[0]*dir;nz=axis[1]*dir;}
  }
  return {nx,nz};
}

// Return a bounded recoil only after a genuine closing contact, not from
// touching, rolling apart, or the longitudinal steering of a tangential hit.
export function vehicleRebound(hit,speed,yaw,otherSpeed=0,otherYaw=0) {
  const {nx,nz}=hit, vx=Math.sin(yaw)*speed,vz=Math.cos(yaw)*speed;
  const rivalX=Math.sin(otherYaw)*otherSpeed,rivalZ=Math.cos(otherYaw)*otherSpeed;
  const closing=(rivalX-vx)*nx+(rivalZ-vz)*nz;
  if(!Number.isFinite(closing)||closing<.85)return null;
  const bounce=Math.min(7.5,closing*(.26+.13*Math.exp(-closing/9)));
  const vn=vx*nx+vz*nz;
  const tx=(vx-vn*nx)*.88,tz=(vz-vn*nz)*.88;
  return {x:nx*bounce+tx,z:nz*bounce+tz,closing,bounce};
}
