import { T, clamp } from './kit.js';
import { boardingSpace } from './vehicle-shape.js';

const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mix=T.MathUtils.lerp;

export function chargerEnds(v,outlet) {
  const q=v.root.position,a=v.root.rotation.y,c=Math.cos(a),s=Math.sin(a);
  const car=v.electricCar,side=(outlet.x-q.x)*c-(outlet.z-q.z)*s>=0?1:-1;
  const along=(outlet.z-q.z)*c+(outlet.x-q.x)*s;
  const local=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(v.root.quaternion).add(q);
  return {side,port:local(side*(car?.935:.21),car?.74:.73,car?Math.sign(along)*1.85:.81),
    loose:local(side*.40,.66,1.04)};
}

export function startCharger(w,P,v,outlet,unplug) {
  const q=v.root.position,c=Math.cos(v.root.rotation.y),s=Math.sin(v.root.rotation.y);
  const {side,port,loose}=chargerEnds(v,outlet),gap=boardingSpace(v);
  const point=(u,f)=>{
    const x=q.x+c*u+s*f,z=q.z-s*u+c*f;
    return {x,y:w.bridgeHeight(x,z,q.y),z};
  };
  const walkable=(p,r=.29)=>Math.abs(p.y-q.y)<.5&&!w.solid(p.x,p.z,r,false,p.y)&&
    (w.lake(p.x,p.z)==null||w.deck(p.x,p.z,p.y)!=null)&&
    !w.footTraffic?.(p.x,p.z,p.y,r,null,p.x,p.z,false);
  const from={x:P.x,y:P.y,z:P.z}, pathable=(a,b)=>{
    const steps=Math.max(1,Math.ceil(distance(a,b)/.14));
    for(let i=1;i<=steps;i++){
      const x=mix(a.x,b.x,i/steps),z=mix(a.z,b.z,i/steps);
      if(!walkable({x,z,y:w.bridgeHeight(x,z,a.y)}))return false;
    }
    return true;
  };
  const targets=[
    [side*.24,gap.end+.045],[side*.48,gap.end+.075],
    [side*(gap.side+.06),.69],[0,gap.end+.055],
    [-side*.24,gap.end+.045],[-side*(gap.side+.06),.82],
  ].map(p=>point(...p)).filter(p=>walkable(p)&&distance(p,port)<.93);
  if(!targets.length)return;
  const nodes=[from,...targets];
  for(const u of [-1,1])for(const f of [-1,1]){
    const p=point(u*(gap.side+.14),f*(gap.end+.13));
    if(walkable(p))nodes.push(p);
  }
  const costs=nodes.map((_,i)=>i?Infinity:0),prev=[],used=new Set();
  for(let j=0;j<nodes.length;j++){
    let at=-1;
    for(let i=0;i<nodes.length;i++)if(!used.has(i)&&(at<0||costs[i]<costs[at]))at=i;
    if(at<0||costs[at]>3.65)break;
    used.add(at);
    if(at>0&&at<=targets.length){
      const stance=nodes[at],path=[stance],dist=costs[at];
      while(at)path.unshift(nodes[at=prev[at]]);
      for(let i=1;i<path.length;i++)path[i].length=distance(path[i-1],path[i]);
      return {v,outlet,unplug,port,loose,path,dist,age:0,walk:dist<.035?0:Math.max(.13,dist/4.75),
        yaw:Math.atan2(port.x-stance.x,port.z-stance.z),anchor:q.clone(),vehicleYaw:v.root.rotation.y,
        connector:(unplug?port:loose).clone(),reachPoint:new T.Vector3(),phase:0};
    }
    for(let i=1;i<nodes.length;i++){
      const d=costs[at]+distance(nodes[at],nodes[i]);
      if(!used.has(i)&&d<costs[i]&&pathable(nodes[at],nodes[i])){costs[i]=d;prev[i]=at;}
    }
  }
}

export function stepCharger(w,P,b,dt) {
  b.age+=dt;
  const u=b.walk?ease(b.age/b.walk):1;
  let left=u*b.dist, j=1;
  while(j<b.path.length-1&&left>b.path[j].length) left-=b.path[j++].length;
  const from=b.path[j-1],to=b.path[j],t=to.length?clamp(left/to.length,0,1):1;
  const x=mix(from.x,to.x,t),z=mix(from.z,to.z,t),y=w.bridgeHeight(x,z,from.y);
  if(w.solid(x,z,.29,false,y)||w.footTraffic?.(x,z,y,.29,null,x,z,false))return false;
  Object.assign(P,{x,y,z,vx:0,vz:0,gait:u<.998?3:0});
  const a=clamp((b.age-b.walk)/.83,0,1),grab=ease(a/.26)*(1-ease((a-.70)/.30));
  b.phase=a;
  const yaw=u<.94?Math.atan2(to.x-from.x,to.z-from.z):b.yaw;
  P.yaw+=Math.atan2(Math.sin(yaw-P.yaw),Math.cos(yaw-P.yaw))*(1-Math.exp(-dt*24));
  const insert=ease((a-.28)/.34);
  b.connector.copy(b.unplug?b.port:b.loose).lerp(b.unplug?b.loose:b.port,insert);
  b.reachPoint.copy(b.connector);
  const dx=b.reachPoint.x-x,dz=b.reachPoint.z-z,C=Math.cos(P.yaw),S=Math.sin(P.yaw);
  b.reach={x:dx*C-dz*S,y:b.reachPoint.y-y-.055,z:dx*S+dz*C,weight:grab};
  return true;
}
