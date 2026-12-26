import { isSouthGate, southClosure } from './south-closure.js';
import { parking } from './parking.js';
import { qianCharging } from './qian-charging.js';
import { jingCharging, fillBays } from './jing-charging.js';
import { T, canvas, group, box, sign, cyl, bake, instances, tile } from './kit.js';
import { station } from './venues.js';
import { cue } from './sound.js';
import { vehicleParts, rolledBody } from './vehicle-shape.js';
const metal = 0x344956,
  pale = 0xe7e4db,
  orange = 0xf8b632,
  glass = new T.MeshLambertMaterial({ color: 0x82c5de, transparent: true, opacity: 0.28, depthWrite: false });
import { markets } from './market.js';

// The university documents separate pedestrian and motor access (notice 64119).
// Lane dimensions are gameplay clearances in the existing opening, not a site survey.
const laneName = { walk:'步行通道', cycle:'非机动车道', car:'机动车道' };
const northZ = -3.6;
// A drawn avatar icon, not a camera feed. Only the simulated lane state drives it.
function avatarPanel(arm, side, offset=1.06) {
  const map=canvas(128,152,(ctx,W,H)=>{
    ctx.fillStyle='#112137'; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle=ctx.fillStyle='#ffffff'; ctx.lineWidth=6;
    ctx.beginPath(); ctx.arc(64,59,23,0,2*Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(64,118,35,Math.PI,2*Math.PI); ctx.fill();
    for(const sx of [1,-1]) for(const sy of [1,-1]) {
      ctx.beginPath(); ctx.moveTo(64+sx*31,76+sy*62);
      ctx.lineTo(64+sx*51,76+sy*62); ctx.lineTo(64+sx*51,76+sy*42); ctx.stroke();
    }
  });
  const panel=new T.MeshBasicMaterial({map,color:0x8ddbff});
  for(const face of [-1,1]) {
    const screen=new T.Mesh(new T.PlaneGeometry(.20,.24),panel);
    screen.position.set(side*offset,1.54,face*.612);
    screen.rotation.y=face<0 ? Math.PI:0;
    arm.add(screen);
  }
  return panel;
}
// Geometry is game scale and based on the supplied reference views. Negative
// X is west; positive Z is into the campus. Only the four west walk/cycle lanes are at the outer row.
const northFastZ=-13.4, northInnerZ=-1.05, northFoldZ=-2.5, northSplit=8.44;
const northBooth=7.66, outside=20.2;
export const northLanes=Object.freeze([
  [-18.56,1.45,'walk',1,northFastZ],[-16.25,1.45,'walk',1,northFastZ],
  [-13.52,2.06,'cycle',1,northFastZ],[-10.78,2.06,'cycle',1,northFastZ],
  [-4.63,4.52,'car',1,northInnerZ],[4.63,4.52,'car',-1,northInnerZ],
  [10.78,2.06,'cycle',-1,northInnerZ],[13.52,2.06,'cycle',-1,northInnerZ],
].map(Object.freeze));

function northLaneFurniture(g,block) {
  const nickel=0xc3c8ca, steel=0x7e8889, dark=0x303b3e, green=0x47976b;
  const x0=-2.36,x1=2.36,n=8;
  box(g,0xaead9f,0,.041,northFoldZ,x1-x0+.12,.078,.91);
  for(let j=0;j<n;j++){
    const a=x0+j*(x1-x0)/n,b=x0+(j+1)*(x1-x0)/n;
    box(g,nickel,a,.85,northFoldZ,.070,1.25,.14);
    for(const z of [-.11,.11]) for(const s of [-1,1]){
      const q=box(g,steel,(a+b)/2,.86,northFoldZ+z,Math.hypot(b-a,.96),.048,.054);
      q.rotation.z=s*Math.atan2(.96,b-a);
    }
    cyl(g,dark,a,.14,northFoldZ,.082,.12).rotation.x=Math.PI/2;
  }
  for(const e of [x0,x1])box(g,dark,e,.77,northFoldZ,.14,1.53,.28);
  box(g,nickel,0,1.458,northFoldZ,x1-x0,.078,.17);
  block(0,northFoldZ,x1-x0+.10,.51);

  function rail(a,b,z,along=false) {
    const L=b-a;
    if(L<.035)return;
    const at=(u)=>along?[z,u]:[u,z];
    const M=(a+b)/2,[X,Z]=at(M);
    const dim=h=>along?[h,L]:[L,h];
    for(const y of [.24,.81,1.06]){
      const [w,d]=dim(.084);box(g,nickel,X,y,Z,w,.056,d);
    }
    for(let k=.11;k<L;k+=.42){
      const [x,z1]=at(a+k);
      box(g,steel,x,.62,z1,.055,1.02,.072);
    }
    const [w,d]=dim(.14);block(X,Z,w,d,1.11);
  }
  let prev=-outside;
  for(const [x,w,kind,dir,z] of northLanes){
    if(dir!==1 || kind==='car')continue;
    rail(prev,x-w/2,z);prev=x+w/2;
  }
  rail(prev,-northSplit,northFastZ);
  rail(northFastZ,northInnerZ,-northSplit,true);
  rail(northFastZ,.3,-outside,true);
  const [inX,inW]=northLanes[4], [outX,outW]=northLanes[5];
  rail(-northSplit,inX-inW/2,northInnerZ);
  prev=outX+outW/2;
  for(const [x,w,kind,dir,z] of northLanes){
    if(dir!==-1 || kind==='car')continue;
    rail(prev,x-w/2,z);prev=x+w/2;
  }
  rail(prev,outside,northInnerZ);
  rail(northInnerZ,.3,outside,true);
  const caseList=[];
  function machine(x,z,width,kind) {
    const h=kind==='walk'?1.025:1.11,L=kind==='walk'?1.68:1.35;
    const near=caseList.find(q=>Math.abs(q.x-x)<.16 && Math.abs(q.z-z)<.03);
    if(near)return;
    caseList.push({x,z});
    block(x,z,width+.025,L+.027,kind==='walk'?1.69:1.15);
    box(g,0x899497,x,.065,z,width+.03,.099,L+.027);
    box(g,nickel,x,h*.49,z,width,h-.077,L);
    box(g,steel,x,h*.49,z-L/2,width*.89,h-.104,.035);
    box(g,dark,x,h-.054,z,width+.019,.073,L+.018);
    box(g,green,x,h-.04,z-L/2-.014,width*.86,.021,.027);
    box(g,green,x,h-.04,z+L/2+.014,width*.86,.021,.027);
    for(const f of [-1,1]){
      box(g,dark,x,h*.45,z+f*(L*.5+.021),width*.36,.20,.026);
      box(g,green,x,h*.43,z+f*(L*.5+.035),width*.21,.032,.025);
    }
  }
  for(const [x,w,k,,z] of northLanes) {
    if(k==='car')continue;
    const a=k==='walk'?.77:.36;
    for(const side of [-1,1])machine(x+side*(w/2+a/2),z,a,k);
  }
}

const wingMaterial=new T.MeshPhongMaterial({color:0xa8cad0,transparent:true,opacity:.63,
  side:T.DoubleSide,shininess:56,depthWrite:false});
function slidingWing(arm,side,width) {
  // Curved tapered wing, with both pivots outside the passage. Slide the
  // whole leaf horizontally during opening, rather than rotating/scaling it.
  const leaf=group(arm,side*width/2,.715,0), reach=width/2-.022;
  const q=new T.Shape();
  q.moveTo(0,-.30);
  q.lineTo(0,.305);
  q.bezierCurveTo(reach*.46,.26,reach*.75,.15,reach,.044);
  q.quadraticCurveTo(reach+.008,-.023,reach-.042,-.067);
  q.bezierCurveTo(reach*.65,-.15,reach*.31,-.236,0,-.30);
  const m=new T.Mesh(new T.ShapeGeometry(q,24),wingMaterial);
  m.scale.x=-side;
  m.castShadow=false;
  leaf.add(m);
  return leaf;
}
function swingPanel(arm,side,width) {
  // Wide horizontal rectangular sheet, raised above the pavement. The leaf
  // remains rigid when it pivots about the inside edge of its cabinet.
  const leaf=group(arm,side*width/2,.733,0), reach=width/2-.027;
  const nickel=0xb8c2c1;
  const board=box(leaf,0x939c9d,-side*reach*.5,0,0,reach-.05,.456,.036);
  board.castShadow=false;
  for(const y of [-.255,.255])box(leaf,nickel,-side*reach*.5,y,0,reach,.042,.058);
  box(leaf,nickel,-side*(reach-.025),0,0,.041,.47,.058);
  box(leaf,0x69787c,-side*.027,0,0,.065,.59,.084);
  box(leaf,0xadbbba,-side*reach*.48,.18,-.023,reach*.85,.021,.019);
  return leaf;
}
function lanes(w, g, y, side, block, loc, gate) {
  const [gx,gz,a] = gate, co=Math.cos(a), si=Math.sin(a);
  const silver = 0xacb9c3, blue = 0x195aa2, green = 0x047864;
  // Existing booth footprint: low panels, glazing, window rails and a projecting fascia.
  const u = side * (gx===0?northBooth:11.8);
  box(g, silver, u, .56, -1.05, 3.3, .9, .09);
  box(g, metal, u, 1.03, -1.11, 3.42, .06, .19);
  box(g, silver, u, 3.21, 1, 4.14, .08, 4.96);
  for (let sign of [-1,1]) {
    box(g, silver, u+sign*1.63,.56,1,.09,.91,4.1);
    box(g, metal, u+sign*.57,1.94,-1.06,.05,1.86,.07);
    box(g, metal, u+sign*1.65,1.94,1,.06,1.86,.07);
  }
  if(gx===0 && side<0)northLaneFurniture(g,block);
  if(gx!==0) {
    const end = 14, start = 10.21, mid=(start+end)/2;
    for(let i=start;i<end;i+=.52) box(g,silver,side*i,.59,northZ,.055,1.13,.07);
    for(const h of [.16,.91,1.14]) {
      box(g,metal,side*mid,h,northZ,end-start,.065,.08);
      box(g,metal,side*end,h,northZ/2,.08,.065,-northZ);
    }
    block(side*mid,northZ,end-start,.14);
    block(side*end,northZ/2,.14,-northZ);
    for (const [offset, width] of [[0,.4],[2.06,.52],[5.23,.54],[10.05,.42]]) {
      if (offset === 0 && side < 0) continue;
      const x = side*offset;
      box(g, silver, x,.58,northZ,width,1.12,1.52);
      box(g, metal, x,1.17,northZ,width+.018,.08,1.54);
      block(x, northZ, width, 1.52);
      for (const face of [-1,1]) {
        box(g, green, x,1.08,northZ+face*.77,width*.8,.065,.022);
        if (offset >= 5) continue;
        box(g, metal, x,1.36,northZ+face*.51,.072,.42,.08);
        box(g, 0x112137, x,1.56,northZ+face*.55,.24,.34,.09);
        if (gx!==0 || offset!==2.06) box(g, 0x83e6fd, x,1.53,northZ+face*.60,.19,.22,.025);
      }
    }
  }
  const plan=gx===0 ? northLanes.filter(d=>d[0]*side>0) : [[side*1,1.6,'walk',0,northZ],[side*3.64,2.64,'cycle',0,northZ],[side*7.67,4.34,'car',0,northZ]];
  for (const [cx,width,kind,dir,depth] of plan) {
    const car = kind==='car';
    const [X,Z]=loc(cx,depth);
    const arm = group(w.scene,X,y,Z,a), leaves=[];
    const avatar=gx===0 && kind==='walk' ? avatarPanel(arm,side,width/2+.09) : null;
    for(const face of [-1,1]) {
      const label=sign(g,dir ? ((dir===1?'入校':'出校')+' · '+({walk:'步行',cycle:'骑车',car:'汽车'})[kind]) : laneName[kind],cx,.074,depth+face*2.3,width*.95,car ? .73 : .53,
        'white',car ? '#195aa2' : '#047864',face>0 ? 0 : Math.PI);
      label.rotation.x=face>0 ? -Math.PI/2 : Math.PI/2;
    }
    if(car) {
      const pivot=group(arm,-side*width/2,1.03,0);
      box(pivot,pale,side*width/2,0,0,width,.13,.095);
      for(let n=.25;n<width;n+=.56) box(pivot,0xc63630,side*n,0,0,.24,.14,.105);
      leaves.push(bake(pivot));
    } else if(dir) {
      for (const t of [-1,1]) leaves.push(kind==='walk'?slidingWing(arm,t,width):swingPanel(arm,t,width));
    } else {
      const half=width/2-.025;
      for (let s of [-1,1]) {
        const leaf=group(arm,s*width/2,.67,0);
        box(leaf,glass,-s*half/2,0,0,half,.77,.07);
        for(const h of [-.36,.36]) box(leaf,silver,-s*half/2,h,0,half,.048,.075);
        box(leaf,kind==='cycle' ? blue : green,-s*half/2,.11,0,half,.093,.085);
        box(leaf,silver,-s*half,0,0,.03,.76,.08);
        leaves.push(bake(leaf));
      }
    }
    if(avatar&&cx===-16.25)w.routes.push({name:'开元北门 · 步行闸机',x:X,z:Z-2.3,y,yaw:a});
    w.doors.push({cx:X,cz:Z,kind,width,arm,leaves,s:side,car,si,co,gate,avatar,dir,open:0});
  }
}
function requiredLane(p, vehicle) {
  return !p.ride ? 'walk' : vehicle?.narrow && vehicle.kind!=='moto' ? 'cycle' : 'car';
}
// Narrow gates use the same wheel/frame/handlebar footprint as road vehicles.
const walkParts=[[0,0,.30,.30,0]];
function gateParts(p,vehicle,x,z,cx,cz,angle) {
  const co=Math.cos(angle),si=Math.sin(angle);
  const u=(x-cx)*co-(z-cz)*si,v=(x-cx)*si+(z-cz)*co;
  const yaw=p.ride?p.yaw-angle:0,c=Math.cos(yaw),s=Math.sin(yaw);
  const parts=p.ride&&vehicle?vehicleParts(vehicle):walkParts;
  return parts.map(([a,b,w,l,t])=>[u+a*c+b*s,v-a*s+b*c,w,l,yaw+t]);
}
function gateGap(a,b) {
  const [x,z,w,l,t]=a,[X,Z,W,L,T]=b,dx=x-X,dz=z-Z;
  const u=Math.abs(Math.cos(t-T)),v=Math.abs(Math.sin(t-T));
  return Math.max(
    Math.abs(dx*Math.cos(T)-dz*Math.sin(T))-W-w*u-l*v,
    Math.abs(dx*Math.sin(T)+dz*Math.cos(T))-L-w*v-l*u,
    Math.abs(dx*Math.cos(t)-dz*Math.sin(t))-w-W*u-L*v,
    Math.abs(dx*Math.sin(t)+dz*Math.cos(t))-l-W*v-L*u);
}
function gateLeaves(d,p,vehicle) {
  const w=d.width,ground=d.arm.position.y;
  if(d.car){
    const leaf=d.leaves[0],t=leaf.rotation.z,up=Math.abs(Math.sin(t));
    if(!p.ride&&up<1e-4&&p.y>=ground+1.03+(d.boomHalf??.070)-.002)return [];
    const height=p.ride&&vehicle?Math.max(vehicle.narrow?1.77:0,rolledBody(vehicle,0).height):1.76;
    const span=up>.001?Math.min(w,(p.y-ground+height-1.03+.072)/up):w;
    if(span<=0)return [];
    const reach=Math.cos(t)*span;
    return [[leaf.position.x+d.s*reach/2,0,reach/2+.025,.062,0]];
  }
  if(p.y>=ground+1.04)return [];
  const reach=w/2-(d.dir?(d.kind==='walk'?.022:.027):.025);
  return d.leaves.map((leaf,i)=>{
    const span=reach*leaf.scale.x,yaw=leaf.rotation.y,offset=(i?-.5:.5)*span;
    return [leaf.position.x+offset*Math.cos(yaw),leaf.position.z-offset*Math.sin(yaw),span/2+.014,.047,yaw];
  });
}
function blocksGate(parts,old,bar) {
  return parts.some((part,i)=>{
    const gap=gateGap(part,bar);
    // If a door has closed on an already overlapping bike, let it retreat.
    return gap<-.003&&gap<=gateGap(old[i],bar)+.0002;
  });
}
export function gatePassage(w,p,x,z,vehicle) {
  const lane=requiredLane(p,vehicle);
  for(const d of w.doors) {
    if(Math.abs(x-d.cx)>d.width/2+4||Math.abs(z-d.cz)>d.width/2+4||
       p.y<d.arm.position.y-1.8||p.y>d.arm.position.y+2.85) continue;
    if(d.avatar&&!p.ride&&p.air&&p.y>=d.arm.position.y+1.04)continue;
    const a=d.gate[2],parts=gateParts(p,vehicle,x,z,d.cx,d.cz,a);
    const old=gateParts(p,vehicle,p.x,p.z,d.cx,d.cz,a);
    const v=(x-d.cx)*d.si+(z-d.cz)*d.co,prev=(p.x-d.cx)*d.si+(p.z-d.cz)*d.co;
    const against=d.dir&&(v-prev)*d.dir<-.0001&&prev*d.dir>=-.002;
    // Only the aperture enforces access. Lane dividers, railings and posts
    // are solid where each is drawn, not along a continuous imaginary plane.
    const onClosedBoom=!p.ride&&d.car&&Math.abs(d.leaves[0].rotation.z)<1e-4&&
      p.y>=d.arm.position.y+1.03+(d.boomHalf??.070)-.002;
    if(!onClosedBoom&&(d.kind!==lane||against)&&blocksGate(parts,old,[0,0,d.width/2,.049,0])) return false;
    if(gateLeaves(d,p,vehicle).some(leaf=>blocksGate(parts,old,leaf)))return false;
  }
  const shut=w.southClosedGate;
  if(shut&&!p.flying&&p.y<shut.y+2.82&&Math.hypot(x-shut.x,z-shut.z)<19){
    const parts=gateParts(p,vehicle,x,z,shut.x,shut.z,shut.yaw);
    const old=gateParts(p,vehicle,p.x,p.z,shut.x,shut.z,shut.yaw);
    for(const u of [-1,0,1]){
      const bar=u?[u*11,0,3,.245,0]:[0,0,7.31,.13,0];
      if(blocksGate(parts,old,bar))return false;
    }
  }
  return true;
}
function updateLane(d,p,vehicle,dt,notify) {
  const dx=Math.abs((p.x-d.cx)*d.co-(p.z-d.cz)*d.si);
  const along=(p.x-d.cx)*d.si+(p.z-d.cz)*d.co, dz=Math.abs(along);
  d.arm.visible=dx<155 && dz<155;
  if(!d.arm.visible && d.open===0) return;
  const aligned=dx<d.width*.5, wanted=requiredLane(p,vehicle);
  const going= !d.dir || along*d.dir<.04 || (d.open>.06 && along*d.dir<({walk:.9,cycle:2.15,car:4.05})[d.kind]);
  const approach=Math.max(({walk:3,cycle:6,car:11})[d.kind],Math.abs(p.speed||0)*.37+2.7);
  const traffic=(d.hold??0)>0;
  d.hold=Math.max(0,(d.hold??0)-dt);
  const vault=d.avatar&&!p.ride&&(p.air||p.windup>0);
  const near=!vault && aligned && going && wanted===d.kind && dz<(d.avatar?1.55:approach);
  const wrong=!vault && aligned && (!going || wanted!==d.kind) && dz<(p.ride?5:2.5);
  if (wrong && !d.warned) notify(!going ? (along>0?'出校请走东侧':'入校请走西侧') : '请走'+laneName[wanted],1.6);
  d.warned=wrong;
  if (near && !d.open) {
    cue('card',.59,1,.19);
    cue('gateOpen',d.car?.71:.46,1,.13);
    notify(d.avatar ? '北门 · 模拟人脸识别通过，步行放行' : laneName[d.kind]+' · 放行',1.2);
  }
  const before=d.open;
  d.open=T.MathUtils.clamp(before+dt*((near||traffic)?3.6:-1.8),0,1);
  if (d.open===before) return;
  if(!d.open&&before>0&&dz<16&&dx<7) cue('gateClose',d.car?.60:.36,1,.15);
  if(d.avatar) d.avatar.color.setHex(d.open>.94 ? 0x61ff9b : d.open>0 ? 0xffcd67 : 0x8ddbff);
  const u=d.open*d.open*(3-2*d.open);
  if(d.car) d.leaves[0].rotation.z=d.s*u*1.55;
  else d.leaves.forEach((leaf,i)=>{
    const side=i?1:-1;
    if(d.dir && d.kind==='walk') leaf.position.x=side*(d.width*.5+(d.width*.5-.022)*u);
    else if(d.dir && d.kind==='cycle') leaf.rotation.y=side*d.dir*Math.PI*.5*u;
    else if(d.kind==='cycle') leaf.scale.x=1-.98*u;
    else leaf.rotation.y=(i?1:-1)*1.55*u;
  });
}

// Fictional views of the running scene. No camera device, URL or recording.
// Refresh just one small target per tick and only while a player is seated.
export function watchCampus(w,renderer,p,camera,time) {
  const seat=p.seat;
  if(seat?.kind!=='monitor') return;
  const feeds=w.feeds??= {
    viewpoints:[[0,7,16,0,0,75],[-46,11,24,-102,2,87],[0,10,w.dingZ-34,0,3,w.dingZ]],
    lens:new T.PerspectiveCamera(57,1.64,.3,275),
    buffers:w.displays.map(()=>new T.WebGLRenderTarget(400,244)),
    last:-1,count:0,
  };
  const {lens,viewpoints,buffers}=feeds;
  if(time-feeds.last>.16||feeds.count<3) {
    const i=feeds.count++%3,[x,y,z,tx,ty,tz]=viewpoints[i];
    const old=renderer.getRenderTarget(), flags=w.chunks.map(([m])=>m.visible);
    const auto=renderer.shadowMap.autoUpdate;
    try {
      lens.position.set(x,y,z); lens.lookAt(tx,ty,tz);
      renderer.shadowMap.autoUpdate=false;
      for(const m of w.displays) m.visible=false;
      for(const [g,u,v,r] of w.chunks)
        g.visible=g.userData.floor==null && Math.abs(u-x)<r && Math.abs(v-z)<r;
      renderer.setRenderTarget(buffers[i]);
      renderer.render(w.scene,lens);
      w.displays[i].map=buffers[i].texture;
      feeds.last=time;
    } finally {
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate=auto;
      w.chunks.forEach(([m],j)=>m.visible=flags[j]);
      for(const m of w.displays) m.visible=true;
    }
  }
  const c=Math.cos(seat.yaw),s=Math.sin(seat.yaw);
  const offset=p.channel===0 ? 0 : (2-p.channel)*.86;
  const near=p.channel===0?0.28:0.94;
  camera.position.set(p.x+c*offset+s*near,seat.y+1.46,p.z-s*offset+c*near);
  camera.rotation.set(-.025,seat.yaw+Math.PI,0,'YXZ');
}

export function district(w) {
  const monitor = canvas(512, 256, (ctx, W, H) => {
    ctx.fillStyle = '#a5cde1';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#668055';
    ctx.fillRect(0, 100, W, 156);
    ctx.fillStyle = '#7d8789';
    ctx.beginPath();
    ctx.moveTo(237, 100);
    ctx.lineTo(276, 100);
    ctx.lineTo(451, H);
    ctx.lineTo(61, H);
    ctx.fill();
    for (let i = 0; i < 9; i++)
      for (let s of [-1, 1]) {
        let x = 256 + s * (32 + i * 26),
          y = 100 + i * 14;
        ctx.fillStyle = '#675448';
        ctx.fillRect(x, y - 50, 6, 50);
        ctx.fillStyle = '#416839';
        ctx.beginPath();
        ctx.arc(x, y - 47, 13 + 3 * i, 0, 6.29);
        ctx.fill();
      }
    ctx.fillStyle = 'white';
    ctx.font = 'bold 25px monospace';
    ctx.fillText('开元北门   ·   校园画面', 14, 34);
  });
  const displays=w.displays=Array.from({length:3},()=>new T.MeshBasicMaterial({map:monitor}));
  w.booths=[];

  for (const gate of w.gates) {
    if(isSouthGate(gate)){southClosure(w,gate);continue;}
    const [x,z,a,name] = gate;
    const y = w.land(x, z),
      g = group(w.scene, x, y, z, a),
      co = Math.cos(a),
      si = Math.sin(a);
    const loc = (u, v) => [x + u * co + v * si, z - u * si + v * co];
    function block(u, v, A, B, height) {
      w.block(...loc(u, v), Math.abs(co) * A + Math.abs(si) * B, Math.abs(si) * A + Math.abs(co) * B, height==null?undefined:y+height);
    }
    if (x) {
      box(g, 0xbebcba, 0, 4.9, 0, 30, 0.58, 4);
      for(const face of [-1,1]) {
        sign(g, '河南科技大学 · ' + name, 0, 4.89, face*2.04, 12, .56, '#ffdf87', '#39484b', face<0?Math.PI:0);
        box(g,0x806e56,0,5.24,face*1.97,30,.12,.19);
      }
      for (let s of [-1, 1]) {
        box(g, metal, s * 14, 2.39, 0, 1, 4.8, 3);
        block(s * 14, 0, 1, 3);
      }
    }
    for (let s of [-1, 1]) {
      const u = s * (x===0&&z===0?northBooth:11.8);
      box(g, metal, u, 3, 1, 4, 0.34, 4.8);
      box(g, pale, u, 0.08, 1, 3.3, 0.16, 4);
      sign(g, '校园安保', u, 3, -1.41, 2.4, 0.33);
      for (let j of [-1, 1]) {
        box(g, glass, u + j * 1.62, 1.5, 1, 0.07, 3, 4);
        block(u + j * 1.62, 1, 0.07, 4);
        for (let k of [-1, 1]) box(g, metal, u + j * 1.6, 1.5, 1 + k * 2, 0.11, 3, 0.11);
      }
      box(g, glass, u, 1.5, -1, 3.2, 3, 0.08);
      block(u, -1, 3.2, 0.1);
      box(g, 0x996a46, u, 0.91, 0.29, 2.85, 0.12, 0.93);
      block(u,.29,2.85,.93);
      const [cx,cz]=loc(u,1.7), [tx,tz]=loc(u,2.52), [gx,gz]=loc(u+.99,3.52);
      const booth=station(w,tx,y,tz,name+' · 坐下查看校园画面','monitor',
        {site:name,chairX:cx,chairZ:cz,yaw:a+Math.PI,radius:1.35,gx,gz});
      w.booths.push(booth);
      if(s>0) w.routes.push({name:name+' · 门卫室',x:tx,y,z:tz,yaw:booth.yaw});
      for (let j of [-1, 1]) {
        box(g, metal, u + j * 1.25, 0.48, 0.28, 0.08, 0.96, 0.74);
        box(g, metal, u + j * 1.1, 2.96, 2.8, 0.06, 0.2, 0.06);
      }
      box(g, metal, u, 0.99, 0.61, 0.68, 0.04, 0.21);
      for (let j = -5; j <= 5; j++) box(g, 0x87949a, u + j * 0.055, 1.016, 0.61, 0.042, 0.01, 0.17);
      box(g, metal, u, 0.52, 1.7, 0.62, 0.12, 0.58);
      box(g, metal, u, 0.83, 1.98, 0.62, 0.66, 0.09);
      cyl(g, metal, u, 0.28, 1.7, 0.07, 0.56);
      box(g, 0x235581, u + 0.92, 0.99, 0.6, 0.51, 0.035, 0.49);
      for (let j = 0; j < 7; j++) box(g, 0x647486, u + 0.92, 1.029, 0.44 + j * 0.05, 0.38, 0.005, 0.006);
      box(g, pale, u + 0.92, 1, 0.6, 0.45, 0.05, 0.45);
      box(g, 0xd34833, u - 0.8, 1, 0.62, 0.17, 0.1, 0.18);
      for (let j = -1; j <= 1; j++) {
        box(g, metal, u + j * 0.86, 1.43, 0.2, 0.81, 0.56, 0.12);
        box(g, displays[j+1], u + j * 0.86, 1.43, 0.27, 0.74, 0.45, 0.02);
      }
      sign(g, '来访登记   ·   值班制度', u, 2.42, -0.9, 2.7, 0.45, '#27537a', '#ecf1e5', 0);
      lanes(w,g,y,s,block,loc,gate);
    }
    bake(g);
    w.chunks.push([g, x, z, 290]);
  }
  markets(w);
  const shed = new T.Group(),
    sites = [], shortSites = [];
  box(shed, 0x9c9b93, 0, -0.12, 0, 13.2, 0.32, 4.65);
  for (let i = -6; i <= 6; i += 3) box(shed, metal, i, 2.49, 0, 0.075, 0.08, 4.65).rotation.x = 0.1;
  box(shed, 0x49738b, 0, 2.65, 0, 13, 0.16, 4.8).rotation.x = 0.1;
  sign(shed, '电动自行车充电区   ·   有序停放', 0, 2.81, -2.42, 10, 0.46);
  for (let i = -6; i <= 6; i++) {
    box(shed, pale, i, 0.059, 0, 0.07, 0.035, 4);
    if (i % 2 === 0) {
      box(shed, metal, i, 1.27, 1.8, 0.13, 2.54, 0.13);
      box(shed, 0x62ffb2, i, 1.42, 1.52, 0.26, 0.045, 0.03);
      for (let k = 0; k < 6; k++)
        box(
          shed,
          metal,
          i + 0.22 + 0.105 * Math.cos((k * Math.PI) / 3),
          0.87 + Math.sin((k * Math.PI) / 3) * 0.22,
          1.55,
          0.04,
          0.235,
          0.045,
        ).rotation.z = ((k * Math.PI) / 3) * 0.65;
      box(shed, 0x5b9682, i, 1.24, 1.65, 0.48, 0.55, 0.22);
      for (let s of [-1, 1]) box(shed, 0x222627, i + s * 0.1, 1.21, 1.52, 0.12, 0.16, 0.06);
    }
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++)
      box(shed, i % 2 ? 0xe3bb48 : pale, 7 + i * 0.49, 0.25 + j * 0.42, 0, 0.47, 0.4, 0.65);
  sign(shed, '快递柜', 8, 2.3, -0.36, 2.45, 0.4);
  sign(shed, '社区公告栏', -8, 1.7, 0, 3, 0.83);
  for (let i = 0; i < 4; i++)
    box(shed, [0x416db9, 0x52886e, 0xa94536, metal][i], -9 + i * 0.69, 0.48, -0.5, 0.65, 0.96, 0.67);
  box(shed, metal, -8, 2.34, 0, 3.4, 0.12, 2);
  bake(shed);
  for (const q of w.zones) {
    if (!/园\d/.test(q.n)) continue;
    // User confirmed the four Jingyuan e-bike sites, all on the north side.
    // This same list controls the visible shed, parked EVs, and live outlets.
    if (q.n.startsWith('菁园')) {
      if (/^菁园(?:1|4|8|12)号楼$/.test(q.n)) {
        const row=jingCharging(w,q);
        if(row) sites.push(row);
      }
      continue;
    }
    if (q.n.startsWith('乾园')) {
      const row=qianCharging(w,q);
      if(row) sites.push(row);
      continue;
    }
    const longer=jingCharging(w,q);
    if(longer){sites.push(longer);continue;}
    const x = q.x + q.a - 11, z = q.z - q.b - 6;
    const site=[x,z,0,1,w.land(x,z)];
    sites.push(site);
    shortSites.push(site);
  }
  for(const site of sites)if(site[5])fillBays(w,site);
  w.sheds = sites;
  instances(w.scene, shed, shortSites);
  parking(w);
  const h = group(w.scene, 625, w.land(625, 1080), 1080);
  for (let i = -1; i <= 1; i++) {
    let H = i ? 36 : 56;
    box(h, pale, i * 48, H / 2, 0, 46, H, 34);
    for (let j = 4; j < H; j += 3.8) box(h, 0x46728a, i * 48, j, 0, 46.4, 2, 34.4);
  }
  sign(h, '河南科技大学第一附属医院（开元院区）', 0, 58, -17.3, 77, 4, '#cf3434', '#fff');
  bake(h);
  w.chunks.push([h, 625, 1080, 510]);
}
export function gates(w, p, dt, notify, vehicle) {
  for (const d of w.doors) updateLane(d,p,vehicle,dt,notify);
}

// Deyuan is a separate family compound, not one of the four campus street gates.
// The school notice confirms paired pedestrian machines. The game dimensions,
// lane layout and placement on the mapped approach are illustrative.
export function deyuanAccess(w,gate,half) {
  const [x,z,a,name]=gate,y=w.land(x,z),co=Math.cos(a),si=Math.sin(a);
  const g=group(w.scene,x,y,z,a), loc=(u,v)=>[x+co*u+si*v,z-si*u+co*v];
  const walled=(u,span,depth)=>w.oriented(...loc(u,0),a,span,depth,y+1.52,y-.45);
  const forecourt=group(w.scene,x,0,z,a);
  tile(forecourt,0xa9a9a0,0,.056,0,half*2+.34,8.8,2);
  tile(forecourt,0x565d61,2.76,.067,0,3.92,8.7,2);
  w.drape(bake(forecourt));w.chunks.push([forecourt,x,z,250]);
  const plan=[[-4.38,1.42,'walk',-1],[-2.7,1.46,'walk',1],[-.65,2.25,'cycle',0],[2.76,3.92,'car',0]];
  let edge=-half;
  for(const [u,width,kind,dir] of plan){
    const left=u-width/2,right=u+width/2,gap=left-edge;
    if(gap>.04){
      const center=(left+edge)/2;
      box(g,metal,center,.57,0,gap,1.14,1.12);
      box(g,pale,center,1.14,0,gap+.012,.08,1.14);
      walled(center,gap,1.14);
    }
    edge=right;
    const [cx,cz]=loc(u,0),arm=group(w.scene,cx,y,cz,a),car=kind==='car',leaves=[];
    if(car){
      const boom=group(arm,-width/2,1.03,0);
      box(boom,pale,width/2,0,0,width,.105,.095);
      for(let v=.24;v<width;v+=.53)box(boom,0xae3a2b,v,0,0,.24,.111,.103);
      leaves.push(bake(boom));
    }else for(const side of [-1,1])leaves.push(kind==='walk'?slidingWing(arm,side,width):swingPanel(arm,side,width));
    for(const side of [-1,1]){
      const text=kind==='walk'?(dir>0?'往家属院':'往校区'):laneName[kind];
      const mark=sign(g,text,u,.076,side*1.68,width*.93,.47,'white','#2f5c65',side>0?0:Math.PI);
      mark.rotation.x=side>0?-Math.PI/2:Math.PI/2;
    }
    w.doors.push({cx,cz,kind,width,arm,leaves,s:1,car,si,co,gate,dir,open:0,boomHalf:.0555});
  }
  if(edge<half){
    box(g,metal,(edge+half)/2,.57,0,half-edge,1.14,1.12);
    walled((edge+half)/2,half-edge,1.14);
  }
  box(g,0x5b6460,0,3.79,0,half*2+.17,.22,.38);
  for(const u of [-half,half]){box(g,metal,u,1.87,0,.25,3.77,.27);walled(u,.25,.28);}
  for(const side of [-1,1])sign(g,'德园西门 · 家属院',0,3.51,side*.208,6.2,.61,
    '#f8eee2','#325259',side>0?0:Math.PI);
  w.chunks.push([bake(g),x,z,320]);
  for(const side of [-1,1]){
    const [X,Z]=loc(-.65,side*4.6);
    w.routes.push({name:name+(side<0?' · 校区侧（示意）':' · 家属院侧（示意）'),x:X,z:Z,y:w.land(X,Z),yaw:a+(side<0?0:Math.PI)});
  }
  w.deyuanGate=gate;
  w.gates.push(gate);
}
