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
