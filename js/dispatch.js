import {T,box,sign,rod} from './kit.js';
import {vehicle,animate} from './vehicles.js';

const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function cruiser(scene,index){
  const heavy=index>=2,kind=heavy?'suv':'sedan';
  const v=vehicle(scene,kind,heavy?0x23302f:0xe8edf1);
  const g=v.root,h=heavy?1.912:1.665;
  const lamps=[];
  box(g,0x1b232c,0,h,0,1.24,.062,.24);
  for(const side of [-1,1]){
    const color=side>0?0x126aff:0xff1235;
    const lens=new T.MeshBasicMaterial({color,toneMapped:false});
    box(g,lens,.4*side,h+.08,0,.43,.1,.21);
    box(g,lens,.28*side,.71,heavy?2.34:2.28,.19,.051,.032);
    lamps.push({lens,color});
    box(g,heavy?0x505e4b:0x143d70,side*.933,.71,.27,.03,.32,2.25);
    sign(g,heavy?'武警 · 增援':'警 察  00'+(index+1),side*.951,.72,.32,1.12,.25,'#ffffff',heavy?'#344238':'#143d70',side*Math.PI/2);
    rod(g,0x202427,[side*.52,h,-.36],[side*.55,h+.38,-.49],.012);
    if(heavy)box(g,0x1a2328,side*.7,h-.03,-.16,.065,.09,1.41);
  }
  const z=heavy?2.414:2.342;
  for(const s of [-1,1]){
    rod(g,0x303a43,[.41*s,.4,z],[.41*s,.883,z-.046],.032);
    rod(g,0x303a43,[.41*s,.46,z],[.75*s,.46,z-.024],.027);
  }
  for(const y of [.46,.8])rod(g,0x303a43,[-.414,y,z],[.414,y,z],.024);
  box(g,0xe4edf1,0,h+.075,0,.36,.086,.21);
  g.visible=false;
  return {v,lamps,kind,wait:0};
}

// Dispatch on the same checked lane geometry as ordinary campus traffic.
export function dispatch(w,P){
  const units=[];
  const {streets,list}=w.patrolNetwork;
  const occupied=(u,a)=>units.some(b=>b!==u&&b.v.root.visible&&distance(a,b.v.root.position)<5.4)||
    list.some(b=>b.root.visible&&distance(a,b.root.position)<(b.narrow?2.1:4.8)&&Math.abs(b.root.position.y-a.y)<2);
  function enter(u){
    const options=[];
    for(const {route,p} of streets.candidates(P.x,P.z,136)){
      const d=distance(P,p);
      if(d<31||d>130||route.door||route.length-p.s<15)continue;
      const toward=(P.x-p.x)*Math.sin(p.yaw)+(P.z-p.z)*Math.cos(p.yaw);
      if(toward<10)continue;
      options.push({route,p,rank:d-.54*toward+Math.abs(d-53)*.36});
    }
    for(const {route,p} of options.sort((a,b)=>a.rank-b.rank).slice(0,35)){
      const a=route.sample(p.s);
      const y=w.bridgeHeight(a.x,a.z)+.055;
      if(occupied(u,{...a,y})||streets.ahead(route,p.s,u.kind,13)<13)continue;
      const root=u.v.root;
      u.deployed=null;u.route=route;u.s=p.s;u.stop=0;u.speed=8;u.travel=0;
      root.position.set(a.x,y,a.z);root.rotation.y=a.yaw;root.visible=true;
      return;
    }
    u.wait=1.6;
  }
  function tick(dt,t,stars,age){
    const count=[0,0,1,2,3,4][stars];
    if(units.length<count)units.push(cruiser(w.scene,units.length));
    for(const [i,u] of units.entries()){
      const {v,kind,lamps}=u,root=v.root,p=root.position;
      if(i>=count){root.visible=false;u.wait=0;continue}
      if(!root.visible){
        u.wait-=dt;
        if(u.wait<=0&&age>i*.66)enter(u);
        if(!root.visible)continue;
      }
      lamps.forEach(({lens,color},j)=>lens.color.setHex((Math.floor(t*7+i)+j)%2?color:0x202533));
      const d=distance(P,p),along=(P.x-p.x)*Math.sin(root.rotation.y)+(P.z-p.z)*Math.cos(root.rotation.y);
      if(d>155||(u.stop>3&&d>45)){root.visible=false;u.wait=.65;continue}
      const goal=Math.min(12+stars*1.8,Math.max(0,(along-5)*1.5));
      u.speed=T.MathUtils.damp(u.speed,goal,6,dt);
      const step=Math.min(dt*u.speed,Math.max(0,along-4.8),u.route.length-u.s);
      if(step>.003&&streets.safe(u.route,u.s+step,kind)){
        const a=u.route.sample(u.s+step),y=w.bridgeHeight(a.x,a.z)+.055;
        if(!occupied(u,{...a,y})&&Math.abs(y-p.y)<.48){
          u.s+=step;u.travel+=step;u.stop=0;
          p.set(a.x,y,a.z);root.rotation.y=a.yaw;animate(v,step);continue;
        }
      }
      u.stop+=dt;u.speed=0;
    }
  }
  function clear(){for(const u of units){u.v.root.visible=false;u.wait=0}}
  return {tick,clear,units};
}
