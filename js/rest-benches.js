import { T, bake, box, group, tile } from './kit.js';
import { station } from './venues.js';

const WIDTH=2.76, DEPTH=.65, TOP=1.00, CLEAR=39, LIMIT=76;
const excludedStreet=/关林路|学府街|开元大道|瀛洲路|龙和|龙翔|周山大道/;
const extent=(q,x,z,pad=0)=>q&&Math.abs(x-q.x)<q.a+pad&&Math.abs(z-q.z)<q.b+pad;
const near=(a,x,z,r)=>Math.hypot(a[0]-x,a[1]-z)<r;
const insideCampus=(x,z)=>{
  if(z<26||z>1451||x<-966||x>741||(z>1240&&x<-786))return false;
  if(z>1061&&x>54||z>1031&&x>305||z>1371&&Math.abs(x+140)<36)return false;
  return true;
};

function template(style) {
  const m=new T.Group(), stone=style==='stone', park=style==='park';
  const iron=park?0x355e50:0x38484c, slat=park?0x99704c:0x9e5f3b, trim=0xb4aa94;
  for(const s of [-1,1]){
    if(stone){
      box(m,trim,s*.99,.235,0,.34,.47,.58);
      box(m,0x958d80,s*.99,.047,0,.43,.086,.63);
    } else {
      box(m,iron,s*1.012,.248,.015,.115,.50,.52);
      box(m,iron,s*1.012,.66,-.285,.063,.65,.066);
      box(m,iron,s*1.012,.663,-.01,.072,.063,.59);
    }
  }
  for(let j=0;j<5;j++)box(m,stone?0xc3b6a0:slat,0,.47,j*.118-.226,WIDTH,.075,.102);
  if(!stone)for(let j=0;j<3;j++)box(m,slat,0,.686+j*.127,-.268,WIDTH,.112,.095);
  const pad=tile(m,stone?0xc5bdb0:0xb4aea1,0,.024,.54,3.29,2.09,2);
  pad.castShadow=false;
  return bake(m);
}

// Spatial index for dry route checks. Segments are the existing collision map,
// and checks cover the complete bench plus the standing/exit area.
function roadwayTest(w) {
  const size=42,cells=new Map(), id=(x,z)=>x+2048*z;
  for(const [a,b,c,d,W] of w.segments){
    const edge=W+4, r=[a,b,c,d,W,c-a,d-b];
    for(let i=Math.floor((Math.min(a,c)-edge)/size);i<=Math.floor((Math.max(a,c)+edge)/size);i++)
      for(let j=Math.floor((Math.min(b,d)-edge)/size);j<=Math.floor((Math.max(b,d)+edge)/size);j++){
        const k=id(i,j); if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r);
      }
  }
  return (x,z,margin)=>{
    for(const [a,b,,,W,u,v] of cells.get(id(Math.floor(x/size),Math.floor(z/size)))??[]){
      const f=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
      if(Math.hypot(x-a-f*u,z-b-f*v)<W+margin)return true;
    }
    return false;
  };
}
function pushToSpatialCells(w,b) {
  if(!w.cells)return;  // A preview can assemble collision buckets afterwards.
  for(let i=Math.floor((b[0]-1)/24);i<=Math.floor((b[2]+1)/24);i++)
    for(let j=Math.floor((b[1]-1)/24);j<=Math.floor((b[3]+1)/24);j++){
      const k=i+j*128;if(!w.cells.has(k))w.cells.set(k,[]);w.cells.get(k).push(b);
    }
}

// Outdoor timber benches built by details.js used to be render-only.
// Their back rests are on local +Z (opposite the newer park benches).
function registerDetailSeats(w) {
  const usable=[], blocked=(x,z,y,r=.32)=>w.lake(x,z)!=null||w.solid(x,z,r,false,y)||
    w.steps.some(([a,b,wide,depth,h])=>h>.33&&Math.abs(x-a)<wide+r&&Math.abs(z-b)<depth+r);
  const seen=new Set();
  for(const [x,z,angle=0,scale=1,y=0] of w.ambientBenches??[]){
    const key=x.toFixed(3)+':'+z.toFixed(3);
    if(seen.has(key))continue;
    seen.add(key);
    const yaw=angle+Math.PI, s=Math.sin(yaw), c=Math.cos(yaw);
    const at=(u,v)=>{
      const xx=x+scale*(c*u+s*v),zz=z+scale*(-s*u+c*v);
      return {x:xx,z:zz,y:w.land(xx,zz),yaw};
    };
    const seats=[];
    for(const u of [-.65,0,.65]){
      const chair=at(u,.01);
      if(w.solid(chair.x,chair.z,.16,false,y+.19))continue;
      const ends=u ? [at(Math.sign(u)*1.53,.27),at(Math.sign(u)*1.55,.81)] : [];
      const candidates=[at(u,.85),at(u,1.17),...ends]
        .filter(p=>Math.abs(p.y-y)<.25&&!blocked(p.x,p.z,p.y));
      if(!candidates.length)continue;
      const p=candidates[0];
      seats.push(station(w,p.x,p.y,p.z,'木长椅 · 坐下休息','parkBench',{
        poseY:y+.026,chairX:chair.x,chairZ:chair.z,yaw,site:'校园木长椅',
        radius:1.30,detailBench:{x,z,c,s,scale},standOptions:candidates,
      }));
    }
    if(!seats.length)continue;
    // Backrest posts and seat share a single thin rectangle, not the wide
    // interactive apron. The bench does not create an invisible wall on grass.
    const rail=at(0,-.038);
    w.oriented(rail.x,rail.z,yaw,2.18*scale,.632*scale,y+1.01*scale,y-.20);
    pushToSpatialCells(w,w.blocks.at(-1));
    usable.push({x,z,y,yaw,seats,block:w.blocks.at(-1),batch:w.detailMeshes,slot:w.ambientBenches.findIndex(p=>p[0]===x&&p[1]===z)});
  }
  w.detailBenchSeats=usable;
}

// These are game furnishings along the already-built outdoor network, not a
// claim about exact real-world furniture positions.
export function restBenches(w) {
  const roadAt=roadwayTest(w), pending=[], benches=[], meshBins=new Map(), nearbyLight=w.scene.userData.streetLights??[];
  const courts=[...w.fields,...w.stadiumBasketCourts??[],...Object.values(w.courts??{})];
  const route=(x,z,yaw,style,priority=0)=>{if(insideCampus(x,z))pending.push({x,z,yaw,style,priority});};
  const shorePoint=(x,z,nx,nz)=>{
    for(const s of [-1,1]){
      if(w.lake(x+s*nx*2.5,z+s*nz*2.5)!=null)continue;
      if(w.lake(x-s*nx*2.5,z-s*nz*2.5)==null)continue;
      for(const d of [8,9.6,11.3])route(x+s*nx*d,z+s*nz*d,Math.atan2(-s*nx,-s*nz),'park',4);
    }
  };
  for(const lake of w.waters)for(let j=1;j<lake.pts.length;j++){
    const [x,z]=lake.pts[j-1],[u,v]=lake.pts[j], dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
    if(L<10)continue;
    const n=Math.max(1,Math.round(L/42));
    for(let i=0;i<n;i++)shorePoint(x+(i+.5)*dx/n,z+(i+.5)*dz/n,-dz/L,dx/L);
  }
  const ring=w.flagRing;
  for(let k=0;k<8;k++){
    const [x,z]=ring.outline(k/8,ring.width/2+6.7);
    const [u,v]=ring.outline(k/8);
    route(x,z,Math.atan2(u-x,v-z),'stone',5);
  }
  for(const side of [-1,1])for(const z of [-15,15])
    route(side*(w.dingSquare.a-1.5),w.dingZ+z,-side*Math.PI/2,'stone',5);
  for(const q of w.zones.filter(q=>/餐厅$|图书馆$/.test(q.n))){
    for(const s of [-1,1]){
      route(q.x+s*(q.a+7.2),q.z-Math.min(13,q.b*.55),s*Math.PI/2,'wood',3);
      route(q.x+s*q.a*.63,q.z-q.b-7.1,Math.PI,'stone',3);
    }
  }
  for(const r of w.roads){
    if(r.flagLoop||r.guideOnly||r.w<4.4||r.w>13||excludedStreet.test(r.name??''))continue;
    for(let j=1;j<r.pts.length;j++){
      const [x,z]=r.pts[j-1],[u,v]=r.pts[j], dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
      if(L<15)continue;
      const nx=-dz/L,nz=dx/L, n=Math.max(1,Math.round(L/44));
      for(let i=0;i<n;i++)for(const s of [-1,1]){
        const t=(i+.5)/n;
        for(const setback of [4.6,6.2])route(x+dx*t+s*nx*(r.w*.5+setback),z+dz*t+s*nz*(r.w*.5+setback),
          Math.atan2(-s*nx,-s*nz),'wood',1);
      }
    }
  }

  const blocked=(x,z,margin=.23)=>{
    const y=w.land(x,z);
    if(!insideCampus(x,z)||w.lake(x,z)!=null||roadAt(x,z,margin+.42)||
      w.roadClearanceAt?.(x,z)||w.bridgeClearance?.(x,z)||w.inApproach?.(x,z)||w.linkGap?.(x,z)||
      Math.abs(w.ramp?.(x,z,y)??0)>.11||w.conference?.floor(x,z)!=null) return true;
    if(w.zones.some(q=>extent(q,x,z,2.1))||courts.some(q=>extent(q,x,z,1.7))||
      w.jingWestBasketPad?.contains(x,z,1.2)||w.pairPaths?.some(p=>p.contains?.(x,z))||
      w.market?.flights?.some(({rect:[l,f,r,d]})=>x>l-2.8&&x<r+2.8&&z>f-2.8&&z<d+2.8)||
      w.gates.some(g=>near(g,x,z,22))||w.garageVerge?.(x,z,12))return true;
    if(w.steps.some(([a,b,W,D,h])=>h>.04&&Math.abs(x-a)<W+margin&&Math.abs(z-b)<D+margin)||
      nearbyLight.some(g=>near(g,x,z,margin+.52))||
      w.ambientBenches?.some(g=>near(g,x,z,margin+1.65))||
      w.services.some(s=>s.kind!=='parkBench'&&Math.abs(y-s.y)<1.1&&Math.hypot(x-s.x,z-s.z)<s.radius+margin+.34))return true;
    return w.solid(x,z,margin,false,y)||w.solid(x,z,margin,false,y+.8);
  };
  const choices=new Map();
  for(const b of pending){
    const id=Math.floor((b.x+36)/145)+':'+Math.floor((b.z+48)/138);
    if(!choices.has(id))choices.set(id,[]);
    choices.get(id).push(b);
  }
  const select=(b)=>{
    const {x,z,yaw,style}=b,s=Math.sin(yaw),c=Math.cos(yaw),y=w.land(x,z);
    if(benches.some(q=>Math.hypot(q.x-x,q.z-z)<(b.garden?4.65:CLEAR)))return false;
    const pos=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    const pts=[
      ...[-1.63,-.85,0,.85,1.63].flatMap(u=>[-.54,0,.45,1.58].map(v=>pos(u,v))),
      ...[-.83,0,.83].map(u=>pos(u,1.15)),
    ];
    if(pts.some(([u,v])=>Math.abs(w.land(u,v)-y)>.205||blocked(u,v,.36)))return false;
    const deckY=y+(b.garden?.048:.018), height=style==='stone'?.51:TOP;
    w.oriented(x,z,yaw,WIDTH+.058,DEPTH+.058,deckY+height,deckY-.25);
    pushToSpatialCells(w,w.blocks.at(-1));
    const seats=[];
    for(const u of [-.84,0,.84]){
      const [xx,zz]=pos(u,1.15), [chairX,chairZ]=pos(u,.020);
      seats.push(station(w,xx,w.land(xx,zz),zz,b.garden?'牡丹广场 · 长椅休息':'长凳 · 坐下休息','parkBench',{
        poseY:deckY,chairX,chairZ,yaw,site:'校园长凳',radius:.90,
      }));
    }
    const id=style+':'+Math.floor(x/135)+':'+Math.floor(z/135);
    if(!meshBins.has(id))meshBins.set(id,{style,x,z,items:[]});
    const items=meshBins.get(id).items;
    const bench={x,y:deckY,z,yaw,style,seats,block:w.blocks.at(-1),slot:items.length};
    items.push([x,deckY,z,yaw,bench]);
    benches.push(bench);
    return true;
  };
  if(w.peonySquare){
    const {x,z}=w.peonySquare;
    for(const s of [-1,1])for(const u of [-11,-6,6,11])
      select({x:x+u,z:z+s*4.85,yaw:s>0?Math.PI:0,style:'park',garden:true});
    const first=benches[0]?.seats[1];
    if(first)w.routes.push({name:'牡丹园 · 花圃长椅',x:first.x,y:first.y,z:first.z,yaw:first.yaw+Math.PI});
  }
  const bins=[...choices.values()].sort((a,b)=>Math.max(...b.map(q=>q.priority))-Math.max(...a.map(q=>q.priority)));
  for(const options of bins){
    options.sort((a,b)=>b.priority-a.priority);
    if(benches.length>=LIMIT)break;
    options.some(select);
  }
  const shapes=new Map();
  for(const {style,x,z,items} of meshBins.values()){
    if(!shapes.has(style))shapes.set(style,template(style));
    const g=group(w.scene,x,0,z);g.name='校园长凳 · 可坐';
    for(const m of shapes.get(style).children){
      const ii=new T.InstancedMesh(m.geometry,m.material,items.length);
      ii.castShadow=m.castShadow; ii.receiveShadow=true;
      items.forEach(([u,y,v,a],i)=>{
        const mat=new T.Matrix4().makeRotationY(a);mat.setPosition(u-x,y,v-z);ii.setMatrixAt(i,mat);
      });
      g.add(ii);
    }
    for(const item of items)item[4].batch=g.children;
    w.chunks.push([g,x,z,267]);
  }
  w.restBenches=benches;
  registerDetailSeats(w);
}
