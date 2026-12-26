import {railTop} from './handrails.js';
import { farmNorthStairFloor, planFarmNorthStair, renderFarmNorthStair } from './farm-entry-stairs.js';
import { T, cyl, box, group, sign, rod, bake, tile, clamp, canvas, put, glaze } from './kit.js';
import { cabin, slab, upperLevels } from './lifts.js';
import { frontageWalls } from './portals.js';
import { station } from './venues.js';
import { classroomRows, switchback, updateClassDoors } from './school-layout.js';

// The campus names come from the map. Directions are the construction brief;
// widths, floor plans and the reading loop are playable estimates, not a survey.
const cream=0xe5dfd1, stone=0xc6baaa, steel=0x394e59, blue=0x24576c, brass=0xb38051;
const N=0,E=-Math.PI/2,S=Math.PI,W=Math.PI/2;
// World +Z points south. The 2F route follows the supplied topology;
// dimensions and intermediate offsets are fitted to the existing game footprints.
const SKY_HALF=2.85;
const upper=[4,8,12,16,20];
const tJunction={name:'公教1—5 · T字连廊',x:-215,z:708,owner:1,open:['N','S','W'],levels:upper};
const junctions=[tJunction];
const links=[
  {name:'公教2—1',a:[-243,708],b:[tJunction.x-SKY_HALF,708],from:2,endB:tJunction,levels:upper},
  {name:'公教2—4',a:[-317,718],b:[-317,760],from:2,to:4},
  {name:'公教1—3',a:[-151,670],b:[-151,706],from:1,to:3},
  {name:'公教4—5',a:[-277,770],b:[-264,770],from:4,to:5},
  {name:'公教3—5',a:[-151,726],b:[-151,760],from:3,to:5},
  {name:'公教1—5北段',a:[tJunction.x,670],b:[tJunction.x,tJunction.z-SKY_HALF],from:1,endB:tJunction,levels:upper},
  {name:'公教1—5南段',a:[tJunction.x,tJunction.z+SKY_HALF],b:[tJunction.x,760],endA:tJunction,to:5,levels:upper},
].map(l=>({...l,half:SKY_HALF,alongX:l.a[1]===l.b[1],levels:l.levels??[4,8,12,16,20].filter(h=>h<4*Math.min(publicFloorsValue(l.from),publicFloorsValue(l.to)))}));
const publicNumber=q=>+(/^公教([1-5])号楼$/.exec(q.n)?.[1]||0);
function publicFloorsValue(number){return [0,6,6,5,5,6][number];}
const linkIn=(l,x,z,margin=0)=>x>=l.a[0]-(l.alongX?margin:l.half+margin) &&
  z>=l.a[1]-(l.alongX?l.half+margin:margin) && x<=l.b[0]+(l.alongX?margin:l.half+margin) &&
  z<=l.b[1]+(l.alongX?l.half+margin:margin);
const junctionIn=(j,x,z,margin=0)=>Math.abs(x-j.x)<=SKY_HALF+margin&&Math.abs(z-j.z)<=SKY_HALF+margin;
export const linkGap=(x,z)=>links.some(l=>linkIn(l,x,z,.015))||junctions.some(j=>junctionIn(j,x,z,.015));
export const isAcademic=n=>/^(?:公教|工科|文科|农医|农、林、动科学院|医学院|工程试验)/.test(n);

function linkFace(q,l){
  const i=publicNumber(q);
  if(!i||(i!==l.from&&i!==l.to)) return null;
  const [x,z]=i===l.from?l.a:l.b;
  if(l.alongX)return {face:x>q.x?'E':'W',at:z-q.z,half:l.half};
  return {face:z>q.z?'S':'N',at:x-q.x,half:l.half};
}

export function academicWalls(w,g,q,b,frontStyle) {
  if(!q.academic) return;
  const number=publicNumber(q), base=q.y, floors=q.teachLevels??q.lifts[0].levels;
  for(let i=1;i<floors.length;i++) {
    const y=floors[i], local=y-base, pitch=(floors[i+1]??(base+b.h))-y;
    if(pitch<.1) continue;
    const cut=number ? links.filter(l=>l.levels.includes(local)).map(l=>linkFace(q,l)).filter(Boolean) : [];
    if(q.farmNorthStair){
      cut.push(q.towerDoor);
      if(i===1)cut.push({face:'N',at:0,half:q.farmNorthStair.doorHalf});
    }
    for(const face of ['N','S','E','W']){
      const side=face==='E'||face==='W', dir=face==='N'||face==='W'?-1:1, span=side?q.b:q.a;
      let last=-span;
      function wall(end) {
        if(end-last<.02) return;
        const m=(last+end)/2, len=end-last;
        const u=side?dir*q.a:m, v=side?m:dir*q.b, A=side?.20:len, B=side?len:.20;
        const draw=(x,z,wide,depth)=>schoolFront(w,g,q,number,x,z,wide,depth,local,pitch);
        if(!frontStyle?.(u,v,A,B,draw,local,pitch))draw(u,v,A,B);
        w.block(q.x+u,q.z+v,A,B,y+pitch-.33,y-.33);
      }
      for(const d of cut.filter(d=>d.face===face).sort((a,b)=>a.at-b.at)){
        wall(d.at-d.half);
        last=d.at+d.half;
        const u=side?dir*q.a:d.at, v=side?d.at:dir*q.b;
        box(g,stone,u,local+pitch-.22,v,side?.38:d.half*2,.42,side?d.half*2:.38);
        const [du,dv]=side?[dir*.14,0]:[0,dir*.14], yaw={N,E,S,W}[face];
        if(q.farmNorthStair)continue;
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
  const q=w.farmTeaching, tower=q?.tower;
  if(tower&&Math.abs(x-tower.entry)<1.95&&z<tower.front&&z>=tower.front-1.56&&p.y<q.y+2){
    return tower.foot+(q.y-tower.foot)*Math.ceil((z-tower.front+1.56)/.39)/4;
  }
  if(tower&&x>=tower.left&&x<=tower.right&&z>=tower.front&&z<=tower.north+.1){
    if(tower.lift.inside({x,z}))return tower.lift.y;
    return tower.lift.levels[tower.lift.index(p.y)];
  }
  const farmStair=farmNorthStairFloor(w,p,x,z);
  if(farmStair!=null)return farmStair;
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
/*
 * Teaching exteriors: visual survey only. The building rectangles, door cuts,
 * stairs, floor levels and bridge collision still come from the game layout.
 * Public reference: zjc.haust.edu.cn/xyfg.htm (MG6833.jpg and IMG9214.JPG).
 * Arts 2: rw.haust.edu.cn/info/1150/3713.htm. Engineering 3 bears its own
 * number in rw.haust.edu.cn/info/1150/3682.htm. Farm: campus gallery nyzt1.jpg
 * and the 2025 student media overview, sohu.com/a/938321844_121124031.
 * Photographs are references, never in-game textures. Unseen faces and all
 * widths/counts are visual estimates, including the other public blocks.
 */
const skins=[0xb4775c,0xb9876c,0xb48266,0x986b58,0xaf7c64];
const masonryProfiles={
  public:{panels:'clay',wall:0xb6856e,band:0xdfd9ca,frame:0x606b71,core:0x65666a,spacing:3.55,size:.65,hSill:.88,recess:.18},
  farm:{panels:'gray',wall:0xc3c6c3,band:0xd6d7d1,frame:0x385359,core:0x286066,spacing:2.8,size:.59,hSill:.84,recess:.16},
  artsRed:{panels:'russet',wall:0x994f40,band:0xd3d1c6,frame:0x485759,core:0x493f3c,spacing:3.72,size:.66,hSill:.83,recess:.265},
  art:{panels:'orange',wall:0xbe7350,band:0xe4ddd0,frame:0x738183,core:0x665d62,spacing:3.9,size:.69,hSill:.78,recess:.20},
  eng:{panels:'tile',wall:0xd4d0c1,band:0xe5e1d5,frame:0x46555b,core:0x3a6876,spacing:3.32,size:.71,hSill:.89,recess:.18},
};
const palette={
  russet:['#a45645','#886b60',.25,.072,18],
  clay:['#b18a75','#a3806f',.25,.068,14],
  orange:['#bd7953','#9d745e',.25,.070,15],
  gray:['#c6c9c6','#a6aaa7',.58,.255,9],
  tile:['#d2cfc4','#b6b3ae',.54,.31,10],
  paver:['#b3a58f','#867d72',.20,.10,11],
};
const media=new Map(), facadePlane=new T.PlaneGeometry();
function courseMaterials(key){
  if(media.has(key)) return media.get(key);
  const [tone,mortar,jointW,jointH,grain]=palette[key], brick=key==='russet'||key==='clay'||key==='orange'||key==='paver', across=8, tall=16;
  let state=33949+key.length*33;
  const noise=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const map=canvas(256,256,(ctx,W,H)=>{
    ctx.fillStyle=mortar;ctx.fillRect(0,0,W,H);
    for(let j=0;j<tall;j++){
      const shift=brick&&j%2?.5:0;
      for(let k=-1;k<=across;k++){
        const x=(k+shift)*W/across,y=j*H/tall,dx=W/across,dy=H/tall;
        ctx.fillStyle=tone;ctx.fillRect(x+1,y+1,dx-1,dy-1);
        ctx.fillStyle='rgba(39,31,25,'+String(.03+noise()*.13)+')';
        ctx.fillRect(x+1,y+1,dx-1,dy-1);
        ctx.fillStyle='rgba(255,246,225,.12)';ctx.fillRect(x+1,y+1,dx-2,1);
      }
    }
    const p=ctx.getImageData(0,0,W,H);
    for(let i=0;i<p.data.length;i+=4){
      const n=(noise()-.5)*grain;
      p.data[i]+=n;p.data[i+1]+=n;p.data[i+2]+=n;
    }
    ctx.putImageData(p,0,0);
  });
  const m={material:new T.MeshLambertMaterial({map,name:'Original procedural masonry · '+key}),w:across*jointW,h:tall*jointH};
  media.set(key,m);
  return m;
}
function academicSkin(q){
  if(publicNumber(q))return masonryProfiles.public;
  if(q.n==='农医教学楼'||q.n==='农、林、动科学院'||q.n==='医学院')return masonryProfiles.farm;
  if(q.n==='文科一号楼')return masonryProfiles.artsRed;
  if(q.n==='文科二号楼')return masonryProfiles.art;
  if(/^工科[1-9]号楼$/.test(q.n))return masonryProfiles.eng;
  return null;
}
export const academicFacadeEnabled=q=>!!academicSkin(q);
export function academicGroundWall(w,g,q,u,v,A,B){
  schoolFront(w,g,q,publicNumber(q),u,v,A,B,0,3.72);
}
const farmWingSkin={...masonryProfiles.farm,spacing:4.58,size:.46,hSill:.55,recess:.265};
function schoolFront(_w,g,q,index,u,v,A,B,base=0,height=3.6) {
  const skin=q.courts?farmWingSkin:academicSkin(q);
  if(!skin)return pendingSchoolFront(_w,g,q,index,u,v,A,B,base,height);
  const side=A<B,len=side?B:A;
  const s=Math.sign(side?u:v)||1, along=side?v:u, origin=side?u:v;
  function pos(x,off) {return side?[u+s*off,v+x]:[u+x,v+s*off];}
  const span=(c,x,lo,hi,wide,depth=.20,off=0)=>{
    if(wide<.012||hi-lo<.012)return;
    const [X,Z]=pos(x,off);
    return box(g,c,X,base+(lo+hi)/2,Z,side?depth:wide,hi-lo,side?wide:depth);
  };
  function finish(c,x,lo,hi,wide,off=.098){
    if(wide<.012||hi-lo<.012)return;
    const [X,Z]=pos(x,off),shape=facadePlane.clone(),UV=shape.getAttribute('uv');
    // Continue the courses across floors and across doorway/skywalk cuts.
    // Reverse the horizontal UV on the two faces whose plane yaw reverses X/Z.
    const faceSign=side?-s:s;
    for(let i=0;i<UV.count;i++)UV.setXY(i,(along+x+(UV.getX(i)-.5)*wide*faceSign)/c.w,(base+lo+UV.getY(i)*(hi-lo))/c.h);
    put(g,shape,c.material,X,base+(lo+hi)/2,Z,wide,hi-lo,1).rotation.y=side?s*Math.PI/2:s>0?0:Math.PI;
  }
  const course=courseMaterials(skin.panels), tone=index?skins[index-1]:skin.wall;
  function wall(x,lo,hi,wide){span(tone,x,lo,hi,wide,.22,-.015);finish(course,x,lo,hi,wide);}
  const shortEnd=side&&Math.abs(origin)>0;
  // Arts 2 end view has a striking pair of orange panels and pale floor
  // bands. Engineering 3's short end reads as ribbon windows instead of fins.
  const artEnd=q.n==='文科二号楼'&&shortEnd;
  const ribbon=q.n==='工科3号楼'&&shortEnd;
  const topFarm=q.n==='农医教学楼'&&base+height>23&& !side;
  const engGround=q.n==='工科3号楼'&&base===0&&!side;
  const bottom=engGround?.64:skin.hSill+(base===0?.06:0),head=height-(engGround?.41:.58);
  if(len<2.05||head-bottom<.65){wall(0,0,height,len);return;}
  const band=skin.band, line=skin.core,frame=skin.frame, shadow=0x485357;
  wall(0,0,bottom,len);wall(0,head,height,len);
  if(base>0&&!artEnd) {
    span(band,0,.055,.224,len,.13,.132);
    span(line,0,.029,.067,len,.08,.126);
  } else if(!base) {
    const plinth=engGround?0x8c8e86:band;
    span(plinth,0,.06,.55,len,.14,.128);
    if(engGround)finish(courseMaterials('gray'),0,.07,.54,len,.200);
  }
  const margin=ribbon?Math.max(.31,len*.1):.16, avail=len-2*margin;
  const count=ribbon?1:Math.max(1,Math.round(avail/skin.spacing)),pitch=avail/count;
  const typical=Math.min(pitch-.34,ribbon?pitch-.34:pitch*(topFarm?.89:engGround?.87:skin.size));
  // Distinct geometry for the photographed Arts 2 end-facing proportions:
  // stacked wide glazing and a thin light shaft split two large brick piers.
  const slots=artEnd&&len>8 ? [[-.32*len,.21*len],[.048*len,.12*len]] :
    Array.from({length:count},(_,i)=>[-avail/2+(i+.5)*pitch,typical]);
  if(slots[0][1]<.55){wall(0,bottom,head,len);return;}
  let edge=-len/2;
  for(const [i,[t,wide]] of slots.entries()){
    const a=t-wide/2,b=t+wide/2;
    wall((edge+a)/2,bottom,head,a-edge);
    const lo=topFarm?head-.95:ribbon?head-1.17:bottom,hi=ribbon?head-.23:head;
    if(lo>bottom+.012)wall(t,bottom,lo,wide);
    if(hi<head-.012)wall(t,hi,head,wide);
    const R=skin.recess, rim=artEnd?.115:.075, returnDepth=.22+R;
    // Four faces surrounding an opening catch sunlight; the pane sits behind
    // the masonry rather than being a blue decal pasted on a solid wall.
    span(shadow,t,lo,lo+rim,wide,returnDepth,.08-R/2);
    span(band,t,hi-rim,hi,wide,returnDepth,.08-R/2);
    for(const k of [-1,1])span(frame,t+k*(wide-rim)/2,lo,hi,rim,returnDepth,.08-R/2);
    const [X,Z]=pos(t,-R+.045), WW=wide-2*rim,HH=Math.max(.20,hi-lo-2*rim);
    // Jambs remain actual geometry. One pane and only the necessary
    // inner mullions avoid backing every opening with a duplicate frame.
    glaze(g,X,base+(lo+hi)/2,Z,side?.04:WW,HH,side?WW:.04,{frame:false});
    const div=ribbon?Math.max(2,Math.round(WW/1.14)):topFarm?3:2;
    for(let j=1;j<div;j++){
      span(frame,t+(j/div-.5)*WW,lo+rim,hi-rim,.054,.065,-R+.045);
    }
    if(!ribbon && HH>1.05)span(frame,t,lo+.71*HH,lo+.71*HH+.054,WW,.054,-R+.044);
    span(band,t,lo-.088,lo+.018,wide+.14,artEnd&&i===0?.61:.37,artEnd&&i===0?.21:.145);
    if(artEnd && i===1){
      for(const k of [-1,1])span(band,t+k*(wide/2+.12),0,height,.24,.16,.125);
    }
    if(skin===masonryProfiles.eng&&!side&&i%2===1&&base>.1) {
      span(band,b+.14,lo-.045,hi+.022,.17,.23,.157);
    }
    if(q.courts&&!topFarm&&pitch>3.8){
      for(const k of [-1,1])span(0xe2e1d8,t+k*(wide/2+.095),lo-.1,hi+.18,.18,.49,.196);
      span(0x39595e,t+wide/2+.53,lo,hi,.35,.12,.118);
      span(0xabb6b1,t+wide/2+.53,lo+.73,lo+.79,.39,.13,.185);
    }
    if(topFarm)span(0x35646b,t,lo-.20,lo-.105,wide+.18,.18,.14);
    edge=b;
  }
  wall((edge+len/2)/2,bottom,head,len/2-edge);
}

export function academicExterior(_w,g,q,b){
  const skin=academicSkin(q); if(!skin)return;
  const {a,b:d}=q,H=b.h,profile=skin===masonryProfiles.public;
  for(const s of [-1,1]){
    box(g,skin.band,0,H-.51,s*d,2*a+.52,.345,.68);
    box(g,skin.core,0,H-.718,s*d,2*a+.5,.047,.57);
    box(g,skin.band,s*a,H-.51,0,.68,.345,2*d+.52);
    box(g,skin.core,s*a,H-.718,0,.57,.047,2*d+.5);
    if(q.n==='农医教学楼') {
      // Set the blue-green strip inside a light stone header; photography
      // supports this contrast but not exact façade/window dimensions.
      box(g,0x486e71,0,H-1.11,s*d,2*a-.9,.21,.23);
    }
    if(profile||skin===masonryProfiles.art) {
      const rim=profile?.27:.33;
      for(const t of [-1,1]) {
        box(g,skin.wall,s*(a-.38),H/2,t*d,rim,H-.55,.24);
        box(g,skin.wall,s*a,H/2,t*(d-.38),.24,H-.55,rim);
      }
    }
  }
  // Keep every piece above entry heads or behind its door's jamb. Trim does
  // not make a new hitbox and never extends into the doorway opening.
  for(const e of q.entries??[]){
    const w=e.half*2-.03,x=e.u+e.dx*.18,z=e.v+e.dz*.18;
    box(g,skin.band,x,3.92,z,e.side?.72:w+.42,.24,e.side?w+.42:.72);
    box(g,skin.core,x,3.78,z,e.side?.63:w+.23,.064,e.side?w+.23:.63);
    if(/^文科[一二]号楼$/.test(q.n)&&e.face==='E'&&H>9){
      // Fit the granite piers and blue transom above the existing playable doorway.
      const top=Math.min(H-.85,14.45), dy=top-4.52, cols=6;
      const port=group(g,e.u,4.52,e.v,-Math.PI/2);
      for(const s of [-1,1]){
        box(port,0xbcbdb8,s*(w/2+.26),dy/2,-.42,.53,dy,.92);
        box(port,0xe5e2d8,s*(w/2+.45),dy/2,-.93,.09,dy,.15);
      }
      box(port,0xc5c3bd,0,dy,-.5,w+1.3,.31,1.19);
      for(let i=0;i<cols;i++){
        const u=(i+.5-cols/2)*w/cols;
        box(port,[0x416879,0x375c6b,0x476e7d][i%3],u,dy/2,-.46,w/cols,dy,.15);
        box(port,0x829398,u-w/cols/2,dy/2,-.59,.07,dy,.16);
      }
      for(let j=0;j<dy;j+=2.05)box(port,0xa4afb0,0,j,-.59,w,.076,.13);
    }
    if(q.n==='文科一号楼'&&e.half>=4) {
      // Source photo validates the shape/material of one large public lobby
      // edge. This attaches to its existing game entrance, not a survey.
      const ox=e.u+e.dx*.47,oz=e.v+e.dz*.47;
      box(g,0xbec1be,ox,4.035,oz,e.side?1.19:w+1.09,.43,e.side?w+1.09:1.19);
      box(g,0x416575,ox,4.348,oz,e.side?.22:w+.63,.18,e.side?w+.63:.22);
      box(g,0xdadbd2,ox,4.463,oz,e.side?.46:w+.80,.058,e.side?w+.80:.46);
    }
  }
}
const schoolGlass=new T.MeshLambertMaterial({color:0x78aabc,transparent:true,opacity:.37,side:T.DoubleSide,depthWrite:false});
const glassShine=new T.MeshLambertMaterial({color:0xe2f4fb,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false});
function pendingSchoolFront(_w,g,_q,index,u,v,A,B,base=0,height=3.6) {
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
  if(face==='N'&&q.towerDoor){
    ranges.push([-37,-25]);
    if(i===1)ranges.push([-6,6]);
  }
  if(i===0) for(const e of q.entries??[]){
    if(e.face===face)ranges.push([e.at-e.half-.74,e.at+e.half+.74]);
    const reach=plant?5.1:7.2;
    if(e.face==='E' && d*e.at+e.half>=near-.44)ranges.push([q.a-reach,q.a]);
    if(e.face==='W' && d*e.at+e.half>=near-.44)ranges.push([-q.a,-q.a+reach]);
  }
  if(plant && i>0)for(const l of links) {
    if(!l.levels.includes(i*4)) continue;
    const f=linkFace(q,l);
    if(f?.face===face){
      // The north portal of building 4 faces the atrium. Keep a level
      // turning apron and a west bypass instead of opening its fall barrier.
      const apron=plant===4&&face==='N' ? q.atrium.u-q.atrium.a-4.65 : f.at;
      ranges.push([Math.min(apron,f.at-f.half)-.62,f.at+f.half+.62]);
    }
  }
  for(const [u,v,f] of toiletPlan(q,i)) if(v*d+2.57>near) {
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
  academicExterior(w,g,q,b);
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
  w.block(x+u,z+v,a,b,Y+1.156,Y-.32);
  railTop(w,x+u,z+v,alongX?Math.PI/2:0,width,long,Y+1.18,'公教中庭');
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
  w.routes.push({name:'公教4号楼 · 中庭栏杆 2F',x:q.x+u,y:q.y+4,z:q.z+v-b-1.7,yaw:0});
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
  wall(-1.94,-.46,1.08,.55,.979,0xc0cbcb);
  for(const u of [-2.286,-1.458])box(room,0xe9eeea,u,1.028,-.46,.136,.092,.55);
  for(const v of [-.683,-.236])box(room,0xe9eeea,-1.872,1.028,v,.695,.092,.105);
  box(room,0xb5d0d0,-1.872,1.007,-.46,.705,.035,.35);
  cyl(room,steel,-1.861,1.028,-.48,.05,.009,10);
  box(room,0x7f9fab,-2.43,1.62,-.47,.055,.87,.86);
  box(room,steel,-2.28,1.108,-.41,.19,.16,.038);
  rod(room,steel,[-2.28,1.287,-.41],[-1.64,1.287,-.41],.031);
  rod(room,steel,[-1.64,1.287,-.41],[-1.64,1.226,-.41],.033);
  const [outX,outZ]=pos(0,-D-1.12), [inX,inZ]=pos(0,-.82), [fx,fz]=pos(0,.67), [wx,wz]=pos(-.96,-.67);
  const meta={site:q.n,floor:i+1,radius:1.1};
  station(w,fx,y,fz,sex+'卫生间 · 冲水','flush',meta);
  const [standX,standZ]=pos(-1.045,-.41), [tapX,tapZ]=pos(-1.64,-.41);
  station(w,wx,y,wz,sex+'卫生间 · 洗手台','wash',{...meta,wash:
    {standX,standZ,x:tapX,z:tapZ,spoutH:1.226,basinH:1.025,yaw:yaw-Math.PI/2}});
  const name=q.n+' '+(i+1)+'F · '+wing+sex+'卫生间';
  w.routes.push({name,x:outX,y,z:outZ,yaw});
  (w.academicToilets??=[]).push({name,site:q.n,sex,face,wing,floor:i+1,x,z,y,outX,outZ,inX,inZ,wx,wz,fx,fz,yaw});
}

function toiletPlan(q,floor=0){
  const n=publicNumber(q);
  const U=-q.a+4.55, V=Math.min(q.b-2.7,5.8);
  let layout=[[U,V,'E','男'],[U,-V,'E','女']];
  // Match 1's western pair and inward doors to 2 relative to each footprint.
  // Keep the paired western toilets; at skywalk level clear
  // the new connector throat as well as the existing south approach.
  if(n===1||n===2){
    const west=U+(n===2?(floor?13.60:11.90):floor?10.85:2.60);
    layout=[[west,V,'E','男'],[west,-V,'E','女']];
  }
  if(n===3) layout=[[U+8.75,V,'E','男'],[U+8.75,-V,'E','女']];
  if(n===4) layout=[[q.a-15.70,V,'W','男'],[q.a-15.70,-V,'W','女']];
  if(n===5) {
    layout=[
      [q.a-(floor?28:17),-5.55,'N','男','东侧'],[q.a-(floor?21.7:10.7),-5.55,'N','女','东侧'],
      [U+2.45,5.55,'N','男','西侧'],[U+8.65,-5.55,'N','女','西侧'],
    ];
  }
  if(!n && q.n!=='农医教学楼') layout=[[U+3.5,V,'N','男'],[U+9.85,V,'N','女']];
  return layout;
}
export function academicToilets(w,g,q){
  if(!q.academic || !(q.teachLevels??q.lifts?.[0]?.levels)?.length)return;
  const floors=q.teachLevels??q.lifts[0].levels;
  for(let i=0;i<floors.length;i++){
    const G=group(w.scene,q.x,q.y,q.z);
    for(const a of toiletPlan(q,i)) toilet(w,G,q,i,...a);
    G.userData.floor=floors[i];
    G.userData.range=Math.min(4.8, q.step*1.10);
    w.chunks.push([bake(G),q.x,q.z,126]);
  }
}


const linkSpan=(l,x,z)=>clamp((l.alongX?x-l.a[0]:z-l.a[1])/(l.alongX?l.b[0]-l.a[0]:l.b[1]-l.a[1]),0,1);
function linkLevel(l,x,z,h){
  return l.base+h+(l.targetBase-l.base)*linkSpan(l,x,z);
}
export function academicBridgeFloor(w,p,x,z){
  for(const j of w.academicJunctions??[])for(const h of j.levels){
    const y=j.base+h;
    if(junctionIn(j,x,z,.047)&&p.y>=y-.36&&p.y<=y+1.52)return y;
  }
  for(const l of w.academicLinks??[]){
    if(!linkIn(l,x,z,.10))continue;
    for(const level of l.levels){
      const y=linkLevel(l,x,z,level);
      if(p.y>=y-.36&&p.y<=y+1.52)return y;
    }
  }
}

// Deck top, rail tubes, rail posts and collision contours share the same grade.
// Wall apertures remain at their respective building floor levels.
function gradedWalk(w,g,l,h,len,rise) {
  const {alongX,half}=l, width=half*2;
  const x=g.position.x,z=g.position.z,base=g.position.y;
  const slope=rise/len,angle=Math.atan(slope),diag=1/Math.cos(angle);
  const point=(a,b,c)=>alongX?[a,h+rise/2+a*slope+c,b]:[b,h+rise/2+a*slope+c,a];
  const beam=(c,b,offset,long,thick,wide)=>{
    const M=box(g,c,...point(0,b,offset),alongX?long*diag:wide,thick,alongX?wide:long*diag);
    if(alongX)M.rotation.z=angle;else M.rotation.x=-angle;
    return M;
  };
  beam(stone,0,-.16,len+.065,.32,width);
  beam(0xd9ceb9,0,.012,len+.035,.020,width-.27);
  for(const side of [-1,1]){
    const edge=side*(half-.075), rail=side*half;
    // The official public-teaching photo supports exposed concrete fascias,
    // shadowed soffits and fine horizontal steel infill, not a surveyed link.
    // The T routes still have precisely their existing deck and rail bounds.
    beam(0xb3b3a7,edge,-.235,len,.48,.32);
    beam(0x949a95,edge,-.46,len,.055,.27);
    beam(0xd0cdc0,edge,.008,len,.036,.31);
    for(const offset of [.28,.46,.64,.82,.98])
      beam(0x596465,rail,offset,len,.022,.031);
    rod(g,0x414e51,point(-len/2,rail,1.12),point(len/2,rail,1.12),.041);
    // Repeat the photo's paired visual rhythm without changing the posts'
    // effective collision envelope or filling the open gallery.
    const bays=Math.ceil(len/2.35), bay=len/bays;
    for(let j=0;j<bays;j++){
      const start=-len/2+j*bay;
      for(const [k,wide] of [[.08,.057],[bay*.52,.028]])
        box(g,0x526062,...point(start+k,rail,.572),wide,1.106,.042);
    }
    const sections=Math.ceil(len/.8),run=len/sections;
    const guardTop=1.147;
    for(let i=0;i<sections;i++){
      const a=-len/2+(i+.5)*run,[u,y,v]=point(a,rail,0),edgeRise=Math.abs(slope)*run/2;
      railTop(w,x+u,z+v,alongX?Math.PI/2:0,.12,run,base+y+edgeRise+1.177,'公教连廊');
      w.block(x+u,z+v,alongX?run+.008:.12,alongX?.12:run+.008,base+y+edgeRise+guardTop,base+y-edgeRise-.15);
    }
    // Neutral mineral frame on links that already have stacked decks.
    // Keep details outside the guard line and don't create a ground pillar,
    // extra floor, or solid roof where one has not been confirmed.
    if(l.levels.length>1){
      const edgeFrame=side*(half+.25);
      const bays=Math.max(2,Math.ceil(len/9.4));
      for(let j=0;j<=bays;j++){
        const a=Math.max(-len/2+.38,Math.min(len/2-.38,len*(j/bays-.5)));
        if(l.levels.includes(h+4)){
          box(g,0xadada3,...point(a,edgeFrame,1.74),alongX?.55:.39,3.9,alongX?.39:.55);
          box(g,0xa1a49b,...point(a,edgeFrame,-.235),alongX?.65:.45,.43,alongX?.45:.65);
        }else{
          box(g,0xadada3,...point(a,edgeFrame,1.73),alongX?.55:.39,3.46,alongX?.39:.55);
        }
      }
      if(h===l.levels.at(-1)){
        beam(0xb1b1a7,edgeFrame,3.46,len,.47,.43);
        beam(0x969e98,edgeFrame,3.209,len,.038,.39);
      }
    }
  }
}

// Procurement GC2023-0017 specifies 200×100 pavers and stone
// framing matching the other plaza. The finished extent, colors, tree-pit
// and bollard positions are not known: show only a small, non-solid paving
// sample at each existing game entrance rather than inventing a surveyed plaza.
function publicPavingSamples(w,zones){
  const p=courseMaterials('paver');
  for(const [number,side] of [[3,1],[4,-1]]){
    const q=zones.get(number), entry=q?.entries?.find(e=>e.dx===side);
    if(!entry)continue;
    const width=4.72, depth=Math.max(7.6,2*entry.half+.72);
    const near=entry.x+side*.42,x=near+side*width*.5,z=entry.z;
    let clear=true;
    for(let i=0;i<=10&&clear;i++)for(let j=0;j<=16;j++){
      const px=near+side*i*width/10,pz=z+(j/16-.5)*depth,py=w.land(px,pz);
      if(w.onRoad(px,pz,.48)||w.lake(px,pz)!=null||w.solid(px,pz,.12,false,py)){
        clear=false;break;
      }
    }
    if(!clear)continue;
    const root=group(w.scene);root.name=q.n+' · 透水砖入口铺装（示意）';
    const surface=tile(root,p.material,x,.047,z,width,depth,p.w);
    // 8×16 brick repeat is 1.6 m on each axis for the 200×100 pavers.
    surface.receiveShadow=true;
    const frame=0x8f9087, edge=.14;
    for(const s of [-1,1]){
      tile(root,frame,x+s*(width*.5-edge*.5),.051,z,edge,depth);
      tile(root,frame,x,.051,z+s*(depth*.5-edge*.5),width-edge*2,edge);
    }
    w.drape(bake(root));w.chunks.push([root,x,z,128]);
  }
}

// The two middle doors face each other but are offset. Cross the road
// perpendicular to traffic, then follow the south pavement to building 5.
function groundWalk(w,zones){
  const a=zones.get(2).entries.find(e=>e.face==='S');
  const b=zones.get(5).entries.find(e=>e.face==='N');
  const z=b.z-10, x=(a.x+b.x)/2;
  const path=w.academicWalk=[[a.x,a.z],[a.x,z],[b.x,z],[b.x,b.z]];
  const g=group(w.scene,x,w.land(x,z),z), half=2.35;
  // End each run at the shared corner cap. Leave door thresholds clear.
  const slab=(u,v,width,depth)=>{
    box(g,0xc9bdab,u-x,.026,v-z,width,.052,depth);
  };
  for(const [u,v] of path.slice(1,-1))slab(u,v,2*half,2*half);
  slab(x,z,b.x-a.x-2*half,2*half);
  for(const [u,start,end] of [[a.x,a.z+1.6,z-half],[b.x,z+half,b.z-1.6]]){
    const n=Math.ceil(end-start),step=(end-start)/n;
    for(let j=0;j<n;j++){
      const v=start+(j+.5)*step;
      if(!w.onRoad(u,v,step/2))slab(u,v,2*half,step);
    }
  }
  for(const side of [-1,1]){
    box(g,0x937853,0,.055,side*(half-.17),b.x-a.x-2*half,.008,.10);
  }
  // Two-sided wayfinding off the clear lane, with no sign over the road.
  const pole=group(g,0,0,half+.5);
  cyl(pole,steel,0,1.21,0,.065,2.42);
  box(pole,steel,0,2.26,0,5.6,.62,.10);
  sign(pole,'公教2  ←    中路    →  公教5',0,2.26,.061,5.48,.53,'#fff5d3','#276366',0);
  sign(pole,'公教5  ←    中路    →  公教2',0,2.26,-.061,5.48,.53,'#fff5d3','#276366',Math.PI);
  w.block(x,z+half+.5,.16,.16,g.position.y+2.55);
  w.routes.push({name:'公教2—5 · 一楼通中路',x,y:g.position.y,z,yaw:Math.PI/2});
  w.chunks.push([bake(g),x,z,215]);
}
export function academicBridges(w) {
  const zones=new Map(w.zones.map(q=>[publicNumber(q),q]).filter(([i])=>i));
  w.academicLinks=[];
  w.academicJunctions=[];
  updateClassDoors(w);
  for(const j of junctions)for(const h of j.levels){
    const {x,z}=j, base=zones.get(j.owner).y, g=group(w.scene,x,base,z);
    const width=2*SKY_HALF;
    box(g,stone,0,h-.16,0,width+.04,.32,width+.04);
    box(g,0xd9ceb9,0,h+.012,0,width-.04,.020,width-.04);
    for(const face of ['N','E','S','W']){
      if(j.open.includes(face))continue;
      const alongX=face==='N'||face==='S', edge=face==='N'||face==='W'?-SKY_HALF:SKY_HALF;
      const u=alongX?0:edge, v=alongX?edge:0;
      const point=(p,y)=>alongX?[p,y,v]:[u,y,p];
      for(const [lift,radius] of [[1.12,.045],[.24,.029]])
        rod(g,steel,point(-SKY_HALF,h+lift),point(SKY_HALF,h+lift),radius);
      for(let p=-SKY_HALF+.12;p<SKY_HALF;p+=.71)
        box(g,steel,...point(p,h+.67),.049,1.01,.049);
      w.block(x+u,z+v,alongX?width+.035:.12,alongX?.12:width+.035,base+h+1.43,base+h-.15);
    }
    if(j===tJunction)sign(g,'公教2 ←  │  公教1 ↑  公教5 ↓',SKY_HALF-.11,h+.90,0,4.55,.39,'#fff3d2','#2e5a60',-Math.PI/2);
    if(h===4)w.academicJunctions.push({...j,base});
    w.routes.push({name:j.name+' · '+(h/4+1)+'F',x,y:base+h,z,yaw:0});
    w.chunks.push([bake(g),x,z,215]);
  }
  for(const l of links) {
    const q=zones.get(l.from), t=zones.get(l.to), base=(q??zones.get(l.endA.owner)).y, targetBase=(t??zones.get(l.endB.owner)).y;
    const [ax,az]=l.a,[bx,bz]=l.b,x=(ax+bx)/2,z=(az+bz)/2,len=Math.hypot(bx-ax,bz-az);
    const g=group(w.scene,x,base,z);
    for(const h of l.levels) {
      const rise=targetBase-base;
      gradedWalk(w,g,l,h,len,rise);
      const yaw=l.alongX?Math.PI/2:0;
      const trail={name:l.name+' · '+(h/4+1)+'F露天连廊',x,y:base+h+rise/2,z,yaw};
      w.routes.push(trail);
      // A low navigation plate on the handrail leaves sky and walkway clear.
      sign(g,l.name+' · ↑ '+(h/4+1)+'F',
        l.alongX?0:l.half-.105,h+rise/2+.9,l.alongX?-l.half+.12:0,3.19,.38,'#fff3d2','#2e5a60',l.alongX?0:-Math.PI/2);
    }
    if(l.levels.length)w.academicLinks.push({...l,base,targetBase,fromZone:q,toZone:t});
    w.chunks.push([bake(g),x,z,215]);
  }
  groundWalk(w,zones);
  publicPavingSamples(w,zones);
}

// Adapt the supplied walk-through's two separate routes to the existing north
// frontage. The west shaft has no exterior door. All six stops face the lobby.
function farmTower(w,pad,q){
  const {x,y,z,b}=q, north=z-b, left=-35.65,right=-25.85,front=-7.4;
  const g=group(pad,0,0,-b), u=q.towerDoor.at, steel=0x48555d, rim=0xb6b5ad;
  const lift=cabin(w,q,-33.95,-b-1.85,q.lifts[0].levels,true);
  lift.name=q.n+' · 北塔玻璃电梯';
  q.tower={left:x+left,right:x+right,front:north+front,north,lift,entry:x+u,foot:w.land(x+u,north+front-1.56)};
  for(let j=0;j<4;j++){
    const top=(q.tower.foot-y)*(3-j)/4;
    box(g,rim,u,top-.55,front-1.56+.39*(j+.5),3.9,1.1,.392);
  }
  box(g,rim,-30.75,-.59,front,9.8,1.18,.32);
  const wall=(cx,cz,width,depth,base,height,color)=>{
    box(g,color,cx,base+height/2,cz,width,height,depth);
    w.block(x+cx,north+cz,width,depth,y+base+height,y+base-.31);
  };
  wall(right,-3.7,.2,7.4,0,24,rim);
  wall(left,-5.36,.21,4.1,0,24,rim);
  for(const [lo,hi] of [[left,u-1.48],[u+1.48,right]]){
    wall((lo+hi)/2,front,hi-lo,.26,0,24,0x9c9d98);
    for(let j=1;j<32;j++)box(g,0x818681,(lo+hi)/2,j*.75,front-.14,hi-lo,.017,.026);
  }
  wall(u,front,2.96,.22,2.93,21.07,steel);
  for(const s of [-1,1]){
    box(g,steel,u+s*1.47,1.48,front,.12,2.96,.49);
    box(g,rim,u+s*1.57,13.52,front-.28,.14,20.96,.38);
    box(g,steel,left,12,-1.85+s*1.56,.23,24,.16);
  }
  box(g,steel,u,3.08,front-.88,4.42,.18,2.1);
  sign(g,'一层入口  ·  玻璃电梯',u,3.42,front-.24,3.78,.57,'#f6edda','#374953');
  sign(g,'电梯  →',u,3.21,-.22,2.59,.53,'#fff','#24515b');
  box(g,0xbfbfb8,-30.75,24.21,-3.7,10.39,.44,7.98);
  for(let j=0;j<5;j++)sign(g,'农医教学楼'[j],-33.39,21.16-j*1.92,front-.19,1.64,1.64,'#f9db9d',null);
  for(let i=0;i<6;i++){
    const h=i*4;
    // Solid floor only in front of and beside the open shaft.
    box(g,0xd8d7ca,-30.75,h-.119,-5.405,9.8,.25,3.99);
    box(g,0xd8d7ca,-29.115,h-.119,-1.705,6.53,.25,3.41);
    box(g,0xfef0c1,u,h+3.69,-4.95,1.8,.075,.48);
    box(g,steel,left,h+.09,-1.85,.23,.18,3.26);
    if(i>0)for(const s of [-1,1]){
      box(g,0x477080,u+s*.69,h+2.09,front-.145,1.29,2.89,.068);
      box(g,0x899da2,u+s*.69,h+2.62,front-.195,1.3,.073,.05);
    }
    if(i>0)box(g,steel,u,h+2,front-.185,.066,3.98,.079);
    sign(g,(i+1)+'F',-31.93,h+1.53,-2.31,1,.61,'#fff','#22525b',Math.PI/2);
  }
  w.routes.push({name:q.n+' · 北塔一层门',x:x+u,y:q.tower.foot,z:north+front-1.65,yaw:0},
    {name:lift.name,x:lift.x,y,z:lift.z-3.07,yaw:0});
}

// East frontage fitted to the playable road. Only build the circular segment
// outside the wall, so no cylinder or collision leaks into ground-floor rooms.
function farmEastFront(w,pad,q){
  const door=q.entries.find(e=>e.name==='东南门'), at=door.at;
  const R=9.65,inset=5.71,cz=at-11.79,edge=q.a;
  const shell=group(pad,edge-inset,0,cz);
  const pale=0xe4e1d7, metal=0x445759, cap=0xc6ccc8;
  function segment(radius,base,top,color){
    const limit=Math.acos(inset/radius);
    const pts=Array.from({length:33},(_,j)=>{
      const t=limit*(j/16-1);
      return new T.Vector2(radius*Math.cos(t),radius*Math.sin(t));
    });
    const geo=new T.ExtrudeGeometry(new T.Shape(pts),{depth:top-base,bevelEnabled:false});
    put(shell,geo,color,0,top,0).rotation.x=Math.PI/2;
    const outline=pts.map(p=>[q.x+edge-inset+p.x,q.z+cz+p.y]);
    const half=pts[32].y;
    w.blocks.push([q.x+edge,q.z+cz-half,q.x+edge+radius-inset,q.z+cz+half,outline,q.y+top]);
  }
  segment(R+.57,-.35,.16,0xaaa99e);
  segment(R+.29,.16,.32,cap);
  // M7 east drum: stone cap 5.67–5.95, top rail 6.92. Preserve the road clearance.
  segment(R,.32,5.67,pale);
  segment(R+.04,4.40,4.71,metal);
  segment(R+.28,5.67,5.95,0xc9baa8);
  const pitch=2*Math.acos(inset/R)/16;
  const point=(i,h)=>[R*Math.cos((i-8)*pitch),h,R*Math.sin((i-8)*pitch)];
  for(let j=0;j<=16;j++){
    rod(shell,metal,point(j,5.95),point(j,6.92),.039);
    if(j<16)for(const h of [6.24,6.89])rod(shell,metal,point(j,h),point(j+1,h),.038);
  }
  w.routes.push({name:q.n+' · 东门弧窗',x:q.x+edge+8.6,z:q.z+cz,yaw:-Math.PI/2});
  for(let j=0;j<16;j++){
    const t=(j-7.5)*pitch;
    const bay=group(shell,R*Math.cos(t),0,R*Math.sin(t),Math.PI/2-t);
    box(bay,metal,0,2.31,.016,.72,3.02,.08);
    box(bay,0x1c454f,0,2.31,.065,.61,2.88,.03);
    glaze(bay,0,2.31,.092,.60,2.87,.06,{frame:false});
    box(bay,cap,0,.839,.074,.79,.075,.23);
    box(bay,metal,0,2.96,.11,.62,.041,.05);
  }
  // The existing entrance provides the sensor, sliding doors and threshold.
  const g=group(pad,edge,0,at,Math.PI/2);
  for(const s of [-1,1]){
    box(g,pale,3*s,1.93,.29,.44,3.86,.75);
    box(g,metal,3*s,.21,.33,.46,.42,.77);
  }
  box(g,0x50666a,0,3.68,1.48,6.26,.11,2.65);
  for(let k=-2;k<=2;k++){
    box(g,cap,k*1.49,3.59,1.48,.09,.095,2.68);
    rod(g,metal,[k*1.49,4.86,.23],[k*1.49,4.05,2.6],.036);
  }
  box(g,metal,0,3.78,2.87,6.34,.37,.11);
  box(g,0xf4d8a4,0,3.56,2.85,6.22,.04,.09);
  box(g,0x566665,0,13.98,.39,2.53,18.8,.33);
  for(const s of [-1,1])box(g,brass,s*1.23,13.98,.58,.045,18.8,.05);
  for(let j=0;j<5;j++)sign(g,q.n[j],0,21.35-j*3.54,.61,1.61,1.61,'#ffdf9e',null,0);
}

// Fit two open courts to the existing six-storey circulation. The stair and
// classroom axes are game constraints, not claims about the actual interior.
function farmWings(w,g,q){
  const {x,y,z,a,b}=q,white=0xe6e3da,edge=0x85908e,frame=0x374e53;
  const north=group(g,0,0,-b);
  // Distinct 31.4 m centre with a deep, two-storey glazed recess.
  for(const s of [-1,1]){
    box(north,white,s*12.45,14.08,-.97,6.5,19.84,1.97);
    box(north,edge,s*9.29,8.38,-1.02,.18,8.58,2.12);
    for(let j=1;j<26;j++)box(north,0xb6b8b2,s*12.45,4+j*.75,-1.969,6.47,.019,.035);
    for(let i=0;i<4;i++){
      const h=6+4*i;
      box(north,frame,s*11.64,h,-2,1.2,2.94,.12);
      glaze(north,s*11.64,h,-2.09,1.03,2.77,.08,{frame:false});
    }
    box(north,frame,s*7.27,8.27,-.44,3.75,8.44,.15);
    glaze(north,s*7.27,8.27,-.56,3.69,8.38,.09,{divisions:3});
    w.block(x+s*12.45,z-b-.98,6.5,2,y+24,y+3.66);
    w.block(x+s*7.27,z-b-.46,3.76,.21,y+12.5,y+3.8);
  }
  box(north,frame,0,10.24,-.51,10.9,4.46,.16);
  glaze(north,0,10.24,-.64,10.9,4.46,.11,{divisions:8});
  for(const [lo,hi] of [[12.45,13.79],[17.05,18.88],[20.65,24.03]])
    box(north,white,0,(lo+hi)/2,-1.02,18.5,hi-lo,2.04);
  for(const [lo,hi] of [[13.79,17.05],[18.88,20.65]]){
    box(north,frame,0,(lo+hi)/2,-1.61,18.54,hi-lo,.15);
    glaze(north,0,(lo+hi)/2,-1.74,18.48,hi-lo,.12,{divisions:13});
  }
  box(north,white,0,24.16,6.5,31.63,.29,17.47);
  // The lift still stops at six levels. The tall cap is a non-occupiable crown.
  box(north,0xbabbb4,-30.75,29.69,-3.66,9.75,11.18,7.42);
  box(north,white,-30.75,35.43,-3.66,10.21,.32,7.94);
  box(north,frame,-28.95,29.78,-7.42,2.82,11.02,.14);
  for(let i=0;i<20;i++)box(north,edge,-28.95,24.7+i*.51,-7.54,2.84,.086,.18);
  w.block(x-30.75,z-b-3.66,9.75,7.42,y+35.59,y+24);
  // Through courts, side galleries and a central bridge on the upper floors.
  for(const c of q.courts){
    const u=c.x-x,v=c.z-z;
    for(const s of [-1,1]){
      for(let j=-3;j<=3;j++){
        box(g,white,u+s*c.a,12,v+j*5.94,.46,24,.47);
        w.block(c.x+s*c.a,c.z+j*5.94,.46,.47,y+24);
      }
      for(let j=-2;j<=2;j++){
        box(g,white,u+j*5.82,12,v+s*c.depth,.48,24,.48);
        w.block(c.x+j*5.82,c.z+s*c.depth,.48,.48,y+24);
      }
      for(const level of [8,12,16,20,24]){
        guard(w,g,x,z,level,u+s*c.a,v,2*c.depth,.13,false);
        guard(w,g,x,z,level,u,v+s*c.depth,2*c.a,.13,true);
      }
    }
    tile(g,0xb9b9ae,u,.044,v,2*c.a,2*c.depth);
    for(const k of [-1,1]){
      box(g,0xb4afa2,u,.31,v+k*8,10,.53,2.6);
      box(g,0x607948,u,.65,v+k*8,9.57,.36,2.19);
      w.block(x+u,z+v+k*8,10,2.6,y+.83,y-.2);
    }
  }
  slab(g,{x,z,openings:q.openings},white,-a-.22,-b-.22,a+.22,b+.22,24);
  for(const s of [-1,1]){
    const width=a-35;
    box(g,white,s*(a-width/2),24.73,0,width,1.48,2*b+.54);
    box(g,edge,s*(a-width/2),25.55,0,width+.41,.16,2*b+.8);
    for(let i=0;i<7;i++){
      const v=-b+6.9+i*10;
      box(g,frame,s*(a-8.6),25.78,v,5,.32,5.92);
      for(let j=-1;j<=1;j++)box(g,0x628089,s*(a-8.6)+1.58*j,25.98,v,1.49,.12,5.76);
    }
  }
}

export function buildFarm(w,b,entrance,detail){
  if(b.name!=='农医教学楼') return false;
  const [l,f,r,d]=b.rect,q={x:(l+r)/2,z:(f+d)/2,a:(r-l)/2,b:(d-f)/2,y:b.level,n:b.name,academic:true};
  const {x,z,a,b:h,y,n}=q,pad=group(w.scene,x,y,z);
  const sx=4.45, low=-13, high=16, rise=4, run=high-low;
  const hole={x,z:z-2.5,a:a-17.7,depth:18.5,top:4};
  q.courts=[-1,1].map(s=>({x:x+s*20,z:z-2.5,a:13.92,depth:18.5}));
  q.openings=[hole,...q.courts.flatMap(c=>[8,12,16,20,24].map(top=>({...c,top})))];
  q.singleLift={u:a-4.7,v:-h+6.6};
  b.floors=6;b.h=24;
  w.zones.push(q); w.farmTeaching=q;
  w.farmNorthStair=q.farmNorthStair=planFarmNorthStair(w,q);
  q.towerDoor={at:-28.95,half:1.65,face:'N'};
  q.passageDoors=[q.towerDoor];
  tile(pad,0xd7d3c6,0,.021,0,2*a,2*h);
  box(pad,stone,0,-.28,0,2*a,.55,2*h);
  frontageWalls(w,pad,q,entrance,(u,v,A,B)=>schoolFront(w,pad,q,0,u,v,A,B));
  upperLevels(w,b,pad,q,false,0xc6c5b7);
  academicWalls(w,pad,q,b);
  farmTower(w,pad,q);
  farmEastFront(w,pad,q);
  box(pad,stone,0,1.99,-h,10.5,3.98,.22);
  box(pad,0x293f4a,0,7.36,-h-.04,10.58,.48,.2);
  farmWings(w,pad,q);
  academicExterior(w,pad,q,b);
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
    if(q.courts.some(c=>Math.abs(X-c.x)<c.a&&Math.abs(Z-c.z)<c.depth))return y;
    return liftFloor(p);
  };
  q.teachLevels=q.lifts[0].levels;
  academicToilets(w,pad,q);
  classroomRows(w,pad,q,(face,i)=>classroomClearance(q,face,i));
  w.routes.push({name:n+' · 中央大楼梯',x,y,z:z+low-4.6,yaw:0});
  renderFarmNorthStair(w,q.farmNorthStair);
  w.chunks.push([bake(pad),x,z,320]);
  return true;
}
