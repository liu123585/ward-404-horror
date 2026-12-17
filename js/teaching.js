import { T, box, group, sign, rod, bake, tile, clamp } from './kit.js';
import { slab, upperLevels } from './lifts.js';
import { frontageWalls } from './portals.js';
import { station } from './venues.js';
import { classroomRows, switchback, updateClassDoors } from './school-layout.js';

// The campus names come from the map. Directions are the construction brief;
// widths, floor plans and the reading loop are playable estimates, not a survey.
const cream=0xe5dfd1, stone=0xc6baaa, steel=0x394e59, blue=0x24576c, brass=0xb38051;
const N=0,E=-Math.PI/2,S=Math.PI,W=Math.PI/2;
const links=[
  {name:'公教2—1',a:[-170,660],b:[-143,660],from:2,to:1},
  {name:'公教2—4',a:[-247,670],b:[-247,710],from:2,to:4},
  {name:'公教1—3',a:[-100,670],b:[-100,714],from:1,to:3},
  {name:'公教4—5',a:[-224,730],b:[-224,783],from:4,to:5},
  {name:'公教3—5',a:[-128,734],b:[-128,783],from:3,to:5},
  {name:'公教2—5',a:[-207,670],b:[-207,783],from:2,to:5,ground:true},
].map(l=>({...l,half:2.85,alongX:l.a[1]===l.b[1],levels:[4,8,12,16,20].filter(h=>h<4*Math.min(publicFloorsValue(l.from),publicFloorsValue(l.to)))}));
const publicNumber=q=>+(/^公教([1-5])号楼$/.exec(q.n)?.[1]||0);
function publicFloorsValue(number){return [0,6,6,5,5,6][number];}
const linkIn=(l,x,z,margin=0)=>x>=l.a[0]-(l.alongX?margin:l.half+margin) &&
  z>=l.a[1]-(l.alongX?l.half+margin:margin) && x<=l.b[0]+(l.alongX?margin:l.half+margin) &&
  z<=l.b[1]+(l.alongX?l.half+margin:margin);
export const linkGap=(x,z)=>links.some(l=>linkIn(l,x,z,.015));
export const isAcademic=n=>/^(?:公教|工科|文科|农医|农、林、动科学院|医学院|工程试验)/.test(n);

function linkFace(q,l){
  const i=publicNumber(q);
  if(i!==l.from&&i!==l.to) return null;
  const [x,z]=i===l.from?l.a:l.b;
  if(l.alongX)return {face:x>q.x?'E':'W',at:z-q.z,half:l.half};
  return {face:z>q.z?'S':'N',at:x-q.x,half:l.half};
}

export function academicWalls(w,g,q,b) {
  if(!q.academic) return;
  const number=publicNumber(q), base=q.y, floors=q.teachLevels??q.lifts[0].levels;
  for(let i=1;i<floors.length;i++) {
    const y=floors[i], local=y-base, pitch=(floors[i+1]??(base+b.h))-y;
    if(pitch<.1) continue;
    const cut=number ? links.filter(l=>l.levels.includes(local)).map(l=>linkFace(q,l)).filter(Boolean) : [];
    for(const face of ['N','S','E','W']){
      const side=face==='E'||face==='W', dir=face==='N'||face==='W'?-1:1, span=side?q.b:q.a;
      let last=-span;
      function wall(end) {
        if(end-last<.02) return;
        const m=(last+end)/2, len=end-last;
        const u=side?dir*q.a:m, v=side?m:dir*q.b, A=side?.20:len, B=side?len:.20;
        schoolFront(w,g,q,number,u,v,A,B,local,pitch);
        w.block(q.x+u,q.z+v,A,B,y+pitch-.33,y-.33);
      }
      for(const d of cut.filter(d=>d.face===face).sort((a,b)=>a.at-b.at)){
        wall(d.at-d.half);
        last=d.at+d.half;
        const u=side?dir*q.a:d.at, v=side?d.at:dir*q.b;
        box(g,stone,u,local+pitch-.22,v,side?.38:d.half*2,.42,side?d.half*2:.38);
        const [du,dv]=side?[dir*.14,0]:[0,dir*.14], yaw={N,E,S,W}[face];
        sign(g,'露天连廊 · '+(i+1)+'F',u+du,local+pitch-.41,v+dv,3.55,.35,'#fff3d2','#2e5358',yaw);
      }
      wall(span);
    }
  }
}

export function publicApproaches(w,g,q){
  for (const d of q.entries.filter(d=>d.stair)) {
    const {x,z,u,v,dx,dz,yaw,half}=d, y=q.y;
    const apron=group(g,u,0,v,yaw);
    const h=.48, levels=4, run=2.6, landing=.56;
    for(let j=0;j<levels;j++){
      const height=(j+1)*h/levels, step=run/levels;
      box(apron,stone,0,height/2,-landing-run+(j+.5)*step,2*half,height,step+.012);
      box(apron,brass,0,height+.008,-landing-run+j*step+.08,2*half-.15,.015,.052);
      box(apron,stone,0,height/2,landing+run-(j+.5)*step,2*half,height,step+.012);
    }
    box(apron,cream,0,h/2,0,2*half,h,2*landing);
    for(const d of [-1,1]) {
      rod(apron,steel,[d*half,.92,-landing-run],[d*half,1.4,-landing],.051);
      rod(apron,steel,[d*half,1.4,-landing],[d*half,1.4,landing],.051);
      for(const k of [-2.5,-.58,.58,2.5]) box(apron,steel,d*half,.56+(Math.abs(k)<1?.23:0),k,.08,1.1,.08);
      const u2=x+d*(dz!==0?half:0),v2=z+d*(dx!==0?half:0);
      w.block(u2,v2,dx?2*(landing+run):.12,dz?2*(landing+run):.12,y+1.45,y-.3);
    }
    (w.academicStairs??=[]).push({x,z,y,dx,dz,half,run,landing,levels,h});
  }
}
export function approachFloor(w,p,x,z){
  for(const a of w.academicStairs??[]) {
    const {dx,dz,half,run,landing,levels,h,y}=a;
    if(p.y>y+1.7 || Math.abs(dx*(z-a.z)-dz*(x-a.x))>half) continue;
    const t=Math.abs(dx*(x-a.x)+dz*(z-a.z));
    if(t>run+landing) continue;
    const i=Math.min(levels,Math.max(1,Math.ceil((run+landing-t)/(run/levels))));
    return y+h*i/levels;
  }
}

export function preparation(w,q) {
  q.academic=isAcademic(q.n);
  if(publicNumber(q)!==4) return;
  q.atrium={u:14,v:0,a:6.1,b:4.4};
  q.openings=Array.from({length:Math.max(1,publicFloorsValue(4)-1)},(_,i)=>({x:q.x+14,z:q.z,a:6.1,depth:4.4,top:4*(i+1)}));
}

const publicStairs={1:21,2:25,3:13,4:-13,5:15};
const skins=[0x9c5b42,0x996753,0xa48468,0x785e54,0xa36150];
const schoolGlass=new T.MeshLambertMaterial({color:0x78aabc,transparent:true,opacity:.37,side:T.DoubleSide,depthWrite:false});
const glassShine=new T.MeshLambertMaterial({color:0xe2f4fb,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false});
function schoolFront(_w,g,_q,index,u,v,A,B,base=0,height=3.6) {
  const wall=skins[index-1]??0xbabfb0, side=A<B, len=side?B:A;
  const plane=side?A:B, sill=.90, head=height-.61, mid=(sill+head)/2;
  const span=(c,x,lo,hi,wide,depth=plane)=>{
    box(g,c,u+(side?0:x),base+(lo+hi)/2,v+(side?x:0),side?depth:wide,hi-lo,side?wide:depth);
  };
  if(len<2.55||height<2.6){span(wall,0,0,height,len);return;}
  span(wall,0,0,sill,len);
  span(wall,0,head,height,len);
  const step=3.65,count=Math.max(1,Math.floor((len+.4)/step)), pitch=(len-.24)/count, window=Math.min(2.76,pitch-.37);
  let last=-len/2;
  for(let k=0;k<count;k++){
    const x=(k+.5)*pitch-(len-.24)/2, a=x-window/2,b=x+window/2;
    span(wall,(last+a)/2,sill,head,a-last);
    span(steel,x,sill,sill+.072,window,.23);
    span(steel,x,head-.072,head,window,.23);
    for(const s of [-1,0,1])span(steel,x+s*(window/2-.044),sill,head,.073,.225);
    span(schoolGlass,x,sill+.073,head-.073,window-.14,.035);
    // Thin translucent streaks read from either side without becoming spill walls.
    span(glassShine,x-.63,mid+.24,Math.min(head-.09,mid+.50),.48,.044);
    last=b;
  }
  span(wall,(last+len/2)/2,sill,head,len/2-last);
}
function classroomClearance(q,face,i){
  const ranges=[], d=face==='N'?-1:1, plant=publicNumber(q);
  const near=q.n==='农医教学楼'?q.b-5.3:plant?3.15:Math.max(3.65,q.b-8);
  if(i===0) for(const e of q.entries??[]){
    if(e.face===face)ranges.push([e.at-e.half-.74,e.at+e.half+.74]);
    const reach=plant?5.1:7.2;
    if(e.face==='E' && d*e.at+e.half>=near-.44)ranges.push([q.a-reach,q.a]);
    if(e.face==='W' && d*e.at+e.half>=near-.44)ranges.push([-q.a,-q.a+reach]);
  }
  if(plant && i>0)for(const l of links) {
    const f=linkFace(q,l);
    if(f?.face===face)ranges.push([f.at-f.half-.49,f.at+f.half+.49]);
  }
  for(const [u,v,f] of toiletPlan(q)) if(v*d+2.57>near) {
    // Side-facing rooms need a real corridor at the open doorway, not just
    // the restroom's wall footprint carved out of the classroom row.
    ranges.push([u-(f==='W'?5.13:3.34),u+(f==='E'?5.13:3.34)]);
  }
  if(plant&&face==='S')ranges.push([q.stair.a-3.15,q.stair.c+.90]);
  if(q.atrium)ranges.push([q.atrium.u-q.atrium.a-.7,q.atrium.u+q.atrium.a+.7]);
  for(const L of q.lifts??[]){
    const v=L.z-q.z,u=L.x-q.x;
    if(v*d+L.depth+.24>=near)ranges.push([u-L.a-1,u+L.a+1]);
  }
  return ranges;
}
export function buildPublic(w,b,entrance){
  if(!/^公教[1-5]号楼$/.test(b.name))return false;
  const [l,f,r,d]=b.rect,q={x:(l+r)/2,z:(f+d)/2,a:(r-l)/2,b:(d-f)/2,y:b.level,n:b.name};
  preparation(w,q);
  const number=publicNumber(q), {x,z,a,b:h,y,n}=q;
  const g=group(w.scene,x,y,z);
  q.teachLevels=Array.from({length:b.floors},(_,i)=>y+i*4);
  q.levels=q.teachLevels.length;q.step=4;
  q.heightAt=()=>4;
  w.zones.push(q);
  switchback(w,g,q,publicStairs[number]??17);
  tile(g,0xd3cbb9,0,.022,0,2*a,2*h);
  box(g,stone,0,-.29,0,2*a,.59,2*h);
  frontageWalls(w,g,q,entrance,(u,v,A,B)=>schoolFront(w,g,q,number,u,v,A,B));
  publicApproaches(w,g,q);
  academicWalls(w,g,q,b);
  for(let i=0;i<q.levels;i++){
    const o=i*4;
    if(i)slab(g,q,cream,-a,-h,a,h,o);
    for(let p=-a+3;p<a-2;p+=6.4) {
      box(g,0xfff4d9,p,o+3.46,0,3.7,.076,.178);
      box(g,skins[number-1],p,o+.048,1.08,3.9,.033,.11);
    }
    for(const side of [-1,1]) sign(g,(i+1)+'F · '+n,side*(a-4.4),o+2.19,-1.09,3.88,.57,'#fff4d3','#3b6369',0);
  }
  box(g,0xd4c7b0,0,b.h,0,2*a+.63,.327,2*h+.68);
  for(const s of [-1,1]){
    box(g,skins[number-1],0,b.h-.57,s*h,2*a+.99,.27,.53);
    if(number%2===0)box(g,skins[number-1],s*(a-.5),b.h+.42,0,1.27,.9,2*h+.49);
  }
  publicAtrium(w,g,q);
  academicToilets(w,g,q);
  classroomRows(w,g,q,(face,i)=>classroomClearance(q,face,i));
  w.chunks.push([bake(g),x,z,386]);
  return true;
}

function guard(w,g,x,z,y,u,v,long,width,alongX) {
  const a=alongX?long:width, b=alongX?width:long;
  box(g,steel,u,y+1.12,v,a,.09,b);
  box(g,steel,u,y+.24,v,a,.055,b);
  for(let p=-long/2+.17;p<long/2;p+=.71) box(g,steel,u+(alongX?p:0),y+.67,v+(alongX?0:p),.049,1.01,.049);
  const Y=g.position.y+y;
  w.block(x+u,z+v,a,b,Y+1.18,Y-.32);
}
export function publicAtrium(w,g,q){
  if(!q.atrium)return;
  const {u,v,a,b}=q.atrium;
  for(const local of (q.teachLevels??[q.y+4,q.y+8,q.y+12]).slice(1).map(y=>y-q.y)){
    for(const side of [-1,1]){
      guard(w,g,q.x,q.z,local,u,v+side*b,2*a+.12,.13,true);
      guard(w,g,q.x,q.z,local,u+side*a,v,2*b,.13,false);
    }
    sign(g,'公教4 · 中庭挑空',u,local+1.48,v+b+.15,5.7,.62,'#ffefcd','#34545c',0);
  }
  tile(g,0xb3aa9d,u,.04,v,2*a,2*b);
  for(const x of [-3.8,3.8])box(g,brass,u+x,.195,v,2.6,.33,.84);
  w.routes.push({name:'公教4号楼 · 中庭栏杆 2F',x:q.x+u,y:q.y+4,z:q.z-v-b-1.7,yaw:0});
}

function toilet(w,g,q,i,u,v,face,sex,wing='') {
  const y=(q.teachLevels??q.lifts[0].levels)[i], yy=y-q.y, yaw={N,E,S,W}[face];
  const c=Math.cos(yaw),s=Math.sin(yaw), L=2.52,D=2.36;
  const x=q.x+u,z=q.z+v, room=group(g,u,yy,v,yaw);
  const pos=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
  const marker=sex==='男'?'#266583':'#774066';
  const wall=(u,v,wid,dep,h=3.14,color=cream)=>{
    box(room,color,u,h/2,v,wid,h,dep);
    const [X,Z]=pos(u,v), turn=face==='E'||face==='W';
    w.block(X,Z,turn?dep:wid,turn?wid:dep,y+h,y-.29);
  };
  for(let d of [-1,1]){
    wall(d*L,0,.15,2*D);
    wall(d*1.69,-D,1.66,.18);
    box(room,stone,d*L,.46,0,.17,.94,2*D);
  }
  wall(0,D,2*L,.15);
  box(room,cream,0,2.94,-D,1.7,.40,.18);
  tile(room,0xc1c4bc,0,.034,0,2*L,2*D,1.6);
  sign(room,sex+'卫生间  '+(i+1)+'F',0,2.47,-D-.13,1.66,.44,'#fff',marker);
  sign(room,sex+'卫生间',0,2.48,-D+.12,1.55,.39,'#fff',marker,0);
  box(room,0xffedcc,0,3.02,-.28,1.86,.085,.23);
  for(let j=0;j<3;j++){
    const u=(j-1)*1.47;
    box(room,0xf4f1e9,u,.25,1.85,.57,.48,.52);
    box(room,0x77949d,u,.5,1.79,.54,.057,.44);
    wall(u-.72,1.53,.068,1.54,1.92,0x557479);
  }
  wall(-1.94,-.46,1.08,.55,1.04,0xc0cbcb);
  box(room,0xe9eeea,-1.94,1.03,-.46,1.03,.085,.55);
  box(room,0x7f9fab,-2.43,1.62,-.47,.055,.87,.86);
  box(room,steel,-2.28,1.09,-.41,.19,.12,.038);
  const [outX,outZ]=pos(0,-D-1.12), [inX,inZ]=pos(0,-.82), [fx,fz]=pos(0,.67), [wx,wz]=pos(-1.46,-1.05);
  const meta={site:q.n,floor:i+1,radius:1.1};
  station(w,fx,y,fz,sex+'卫生间 · 冲水','flush',meta);
  station(w,wx,y,wz,sex+'卫生间 · 洗手台','wash',meta);
  const name=q.n+' '+(i+1)+'F · '+wing+sex+'卫生间';
  w.routes.push({name,x:outX,y,z:outZ,yaw});
  (w.academicToilets??=[]).push({name,site:q.n,sex,face,wing,floor:i+1,x,z,y,outX,outZ,inX,inZ,wx,wz,fx,fz,yaw});
}

function toiletPlan(q){
  const n=publicNumber(q);
  const U=-q.a+4.55, V=Math.min(q.b-2.7,5.8);
  let layout=[[U,V,'E','男'],[U,-V,'E','女']];
  if(n===1) layout=[[U,4.6,'E','男'],[U,-2.7,'E','女']];
  if(n===2) layout=[[U+2.6,V,'E','男'],[U+2.6,-V,'E','女']];
  if(n===4) layout=[[q.a-6.0,V,'W','男'],[q.a-6.0,-V,'W','女']];
  if(n===5) {
    layout=[
      [q.a-17,-5.55,'N','男','东侧'],[q.a-10.7,-5.55,'N','女','东侧'],
      [U+2.45,-5.55,'S','男','西侧'],[U+8.65,-5.55,'N','女','西侧'],
    ];
  }
  if(!n && q.n!=='农医教学楼') layout=[[U+3.5,V,'N','男'],[U+9.85,V,'N','女']];
  return layout;
}
export function academicToilets(w,g,q){
  if(!q.academic || !(q.teachLevels??q.lifts?.[0]?.levels)?.length)return;
  const floors=q.teachLevels??q.lifts[0].levels, layout=toiletPlan(q);
  for(let i=0;i<floors.length;i++){
    const G=group(w.scene,q.x,q.y,q.z);
    for(const a of layout) toilet(w,G,q,i,...a);
    G.userData.floor=floors[i];
    G.userData.range=Math.min(4.8, q.step*1.10);
    w.chunks.push([bake(G),q.x,q.z,126]);
  }
}

export function academicBridgeFloor(w,p,x,z){
  for(const l of w.academicLinks??[]){
    if(!linkIn(l,x,z,.085)) continue;
    for(const level of l.levels){
      const y=l.base+level;
      if(p.y>=y-.35 && p.y<=y+1.52) return y;
    }
  }
}

export function academicBridges(w) {
  w.academicLinks=[];
  updateClassDoors(w);
  for(const l of links) {
    const q=w.zones.find(q=>publicNumber(q)===l.from), t=w.zones.find(q=>publicNumber(q)===l.to);
    const [ax,az]=l.a,[bx,bz]=l.b,x=(ax+bx)/2,z=(az+bz)/2, base=q.y, len=Math.hypot(bx-ax,bz-az);
    const g=group(w.scene,x,base,z);
    for(const h of l.levels) {
      const width=l.half*2;
      box(g,stone,0,h-.16,0,l.alongX?len+.035:width,.32,l.alongX?width:len+.035);
      box(g,0xd9ceb9,0,h+.014,0,l.alongX?len-.057:width-.27,.024,l.alongX?width-.27:len-.057);
      for(const s of [-1,1]){
        const u=l.alongX?0:s*l.half,v=l.alongX?s*l.half:0;
        guard(w,g,x,z,h,u,v,len,.16,l.alongX);
      }
      const yaw=l.alongX?Math.PI/2:0;
      const trail={name:l.name+' · '+(h/4+1)+'F露天连廊',x,y:base+h,z,yaw};
      w.routes.push(trail);
      // A low navigation plate on the handrail leaves sky and walkway clear.
      sign(g,l.name+' · ↑ '+(h/4+1)+'F',
        l.alongX?0:l.half-.105,h+.9,l.alongX?-l.half+.12:0,3.19,.38,'#fff3d2','#2e5a60',l.alongX?0:-Math.PI/2);
    }
    if(l.ground){
      for(let z=az+2;z<bz-1;z+=2.5) if(!w.onRoad(x,z,2.2)) {
        const y=w.land(x,z)-base;
        box(g,0xbcb4a3,0,y+.028,z-(az+bz)/2,5.1,.055,2.55);
      }
      sign(g,'公教2 ←  一楼通中路  → 公教5',0,w.land(x,z)-base+2.4,0,7.6,.63,'#fff5d3','#276366',Math.PI/2);
      w.routes.push({name:'公教2—5 · 一楼通中路',x,y:w.land(x,z),z,yaw:0});
    }
    w.academicLinks.push({...l,base,fromZone:q,toZone:t});
    w.chunks.push([bake(g),x,z,215]);
  }
}

export function buildFarm(w,b,entrance,detail){
  if(b.name!=='农医教学楼') return false;
  const [l,f,r,d]=b.rect,q={x:(l+r)/2,z:(f+d)/2,a:(r-l)/2,b:(d-f)/2,y:b.level,n:b.name,academic:true};
  const {x,z,a,b:h,y,n}=q,pad=group(w.scene,x,y,z);
  const sx=4.45, low=-13, high=16, rise=4, run=high-low;
  const hole={x,z:z-2.5,a:a-17.7,depth:18.5,top:4};
  q.openings=[hole];q.singleLift={u:a-4.7,v:-h+6.6};
  b.floors=6;b.h=24;
  w.zones.push(q); w.farmTeaching=q;
  tile(pad,0xd7d3c6,0,.021,0,2*a,2*h);
  box(pad,stone,0,-.28,0,2*a,.55,2*h);
  frontageWalls(w,pad,q,entrance,(u,v,A,B)=>schoolFront(w,pad,q,0,u,v,A,B));
  upperLevels(w,b,pad,q,false,0xc6c5b7);
  academicWalls(w,pad,q,b);
  box(pad,cream,0,24,0,2*a+.72,.34,2*h+.72);
  for(let i=0;i<28;i++){
    const t=(i+1)/28, j=low+run*(i+.5)/28;
    box(pad,stone,0,rise*t/2,j,2*sx,rise*t,run/28+.016);
    box(pad,brass,0,rise*t+.011,j-run/56+.049,2*sx-.2,.016,.08);
  }
  for(const s of [-1,1]) {
    rod(pad,steel,[s*sx,1.1,low],[s*sx,5.1,high],.059);
    for(let j=0;j<14;j++) box(pad,steel,s*sx, .58+rise*j/14,low+run*j/14,.073,1.12,.073);
    // Rail collision is vertically bound to the sloping stair, not the full lobby.
    for(let j=0;j<14;j++) w.block(x+s*sx,z+low+run*(j+.5)/14,.13,run/14+.062,y+rise*(j+.5)/14+1.17,y+rise*j/14-.27);
    guard(w,pad,x,z,4,s*hole.a,-2.5,37.0,.14,false);
    const wing=(hole.a-sx)/2;
    guard(w,pad,x,z,4,s*(sx+wing),high,2*wing,.14,true);
    const u=13.9*s,v=high+5.0;
    box(pad,0x9c6745,u,4.66,v,3.25,1.32,1.03);
    box(pad,cream,u,5.34,v,3.55,.09,1.13);
    for(let k=0;k<5;k++)box(pad,[blue,0x78834b,0xa35d4b][k%3],u+(k-2)*.33,5.53,v,.28,.32,.38);
    w.block(x+u,z+v,3.55,1.16,y+5.45,y+3.66);
    station(w,x+u,y+4,z+v-1.18,'农医2F · 连廊背书／自习','study',{site:n,floor:2,radius:1.6});
  }
  guard(w,pad,x,z,4,0,-21,2*hole.a,.14,true);
  sign(pad,'农医教学楼   ·   中央大楼梯 ↑ 2F',0,3.35,low-2.4,9.8,.88,'#fff3d6','#235361');
  sign(pad,'二楼背书长廊   ·   游戏布局示意',0,6.56,high+5.55,10.1,.79,'#fff3d6','#235361');
  sign(pad,'6F  智慧教学中心 · 据校方通知',0,22.13,-h+.24,8.8,.62,'#fff3d6','#235361',0);
  const points=[['北',0,-h+7],['西',-a+12,0],['东',a-12,0],['南',0,high+4]];
  for(const [name,u,v] of points){
    const yaw=name==='南'?Math.PI:name==='西'?Math.PI/2:name==='东'?-Math.PI/2:0;
    sign(pad,name+'廊 · 2F',u,6.32,v+(u===0?(v<0?-2:2):0),4.6,.62,'#fff3d6','#32646a',v<0?0:Math.PI);
    w.routes.push({name:n+' · 2F'+name+'廊（布局示意）',x:x+u,y:y+4,z:z+v,yaw});
  }
  const liftFloor=q.floorAt;
  q.floorAt=(p,X,Z)=>{
    const u=X-x,v=Z-z;
    if(Math.abs(u)<sx && v>=low-.03 && v<=high+.035 && p.y<y+4.61) {
      const stairs=y+rise*clamp((v-low)/run,0,1);
      if(p.y>stairs-1.15) return stairs;
    }
    if(Math.abs(u)<hole.a && v>-21 && v<high && p.y<y+6.1) return y;
    return liftFloor(p);
  };
  q.teachLevels=q.lifts[0].levels;
  academicToilets(w,pad,q);
  classroomRows(w,pad,q,(face,i)=>classroomClearance(q,face,i));
  w.routes.push({name:n+' · 中央大楼梯',x,y,z:z+low-4.6,yaw:0});
  w.chunks.push([bake(pad),x,z,320]);
  return true;
}
