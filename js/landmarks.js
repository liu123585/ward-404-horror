import { pavement } from "./campus-light.js";
import { libraryFacade, librarySouth, libraryNorth } from './library-facade.js';
import { canopy } from './landscape.js';
import {
  T,
  TAU,
  box,
  cyl,
  rod,
  orb,
  tile,
  sign,
  put,
  group,
  bake,
  canvas,
  surface,
  mat,
  rnd,
} from './kit.js';
const pale = 0xede7d9,
  metal = 0x424d55,
  trim = 0x849199,
  stone = 0xc4c5bf,
  glass = 0x38617a;
const roof = 0x5f6465,
  red = 0x964936;
const paving = pavement(new T.MeshLambertMaterial({map:surface('#ccc9c1',128,64,20,true)}),'walk');
const script = 'STXingkai,STKaiti,KaiTi,serif';
// Public front-face reference: provincial campus aerial at 00:01 and the
// Humanities College's gate photo. Stone panel sizes/depths are game estimates.
// Keep facade art separate from the game-only passage and barrier logic.
let gateStone;
function granite(g, x, y, z, w, h, d) {
  gateStone ??= new T.MeshLambertMaterial({map:canvas(256,256,(p,W,H)=>{
    const salt=(a,b)=>((Math.imul(a+17,81281)^Math.imul(b+26,112909))>>>0)%127/127;
    const img=p.createImageData(W,H), rgb=img.data;
    const tones=Array.from({length:64},(_,n)=>Math.round(174+salt(n%8,n>>3)*20));
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const x=i%(W/8),y=j%(H/8),k=(i+j*W)*4;
      const base=tones[Math.floor(i*8/W)+8*Math.floor(j*8/H)];
      const grain=(salt(i*13,j*31)-.5)*11;
      const mix=(x===0?.7:1)*(y===0?.7:1),rim=y===1&&x>0?.21:0;
      rgb[k]=(base*mix+45*(1-mix))*(1-rim)+243*rim+grain;
      rgb[k+1]=((base+7)*mix+52*(1-mix))*(1-rim)+246*rim+grain;
      rgb[k+2]=((base+11)*mix+61*(1-mix))*(1-rim)+243*rim+grain;
      rgb[k+3]=255;
    }
    p.putImageData(img,0,0);
  },true)});
  const geo=new T.BoxGeometry(), uv=geo.attributes.uv, n=geo.attributes.normal, v=geo.attributes.position;
  // Keep the square-faced stone coursing the same size on beams and piers.
  for(let i=0;i<uv.count;i++){
    const u=Math.abs(n.getX(i))>.5 ? v.getZ(i)*d+z : v.getX(i)*w+x;
    const t=Math.abs(n.getY(i))>.5 ? v.getZ(i)*d+z : v.getY(i)*h+y;
    uv.setXY(i,u/8.8,t/8.8);
  }
  return put(g,geo,gateStone,x,y,z,w,h,d);
}
function booth(g, x, z) {
  box(g, metal, x, 1.45, z, 3.2, 2.9, 4);
  box(g, glass, x, 1.82, z, 3.26, 1.46, 4.06);
  for (let s of [-1, 1]) for (let a of [-1, 0, 1]) box(g, trim, x + s * 1.65, 1.7, z + a * 2, 0.09, 2.2, 0.1);
  box(g, 0x253745, x, 3, z, 4, 0.34, 4.8);
  box(g, 0xe5e4dd, x, 3.2, z, 4.15, 0.08, 4.94);
  sign(g, '校 园 安 保', x, 2.95, z - 2.41, 2.35, 0.36);
}
export function gateway(w) {
  const g = group(w.scene);
  g.name='开元北门 · 航拍外装参考';
  tile(g, paving, 0, 0.033, -19, 118, 67, 5);
  for (let i = -6; i <= 6; i++) tile(g, trim, i * 8, 0.036, -20, 0.18, 63);
  // The closing flyover shows three narrow rows of recessed square grilles
  // on each pier. Represent the stone and inset shadows without new colliders.
  const grille = canvas(112,1152,(ctx,W,H)=>{
    ctx.fillStyle='#bfc0b8'; ctx.fillRect(0,0,W,H);
    const cw=W/5, ch=H/48;
    for(let y=0;y<48;y++)for(let x=0;x<5;x++){
      ctx.fillStyle=(x*7+y*3)%11<4?'#68716e':'#58625f';
      ctx.fillRect((x+.19)*cw,(y+.23)*ch,.62*cw,.58*ch);
      ctx.fillStyle='#9a9e96'; ctx.fillRect((x+.19)*cw,(y+.23)*ch,.62*cw,.10*ch);
    }
  });
  const grilleMat=new T.MeshLambertMaterial({map:grille});
  const grilleFace=new T.PlaneGeometry();
  for (let s of [-1, 1]) {
    granite(g, s * 27, 7.55, 0, 14, 15.1, 6);
    w.block(s * 27, 0, 14, 6,15.1,-.5);
    for (let f of [-1, 1]) {
      for(let i=0;i<3;i++){
        const x=s*(23.3+i*3.6);
        // Low-contrast incised reveals rather than an exterior ladder silhouette.
        box(g,0x939b9d,x,7.52,f*3.032,1.28,13.80,.065);
        box(g,0x788187,x-.58,7.52,f*3.074,.12,13.81,.049);
        box(g,0xb4bec0,x+.59,7.52,f*3.071,.105,13.81,.049);
        const face=put(g,grilleFace,grilleMat,x,7.52,f*3.073,1.10,13.54);
        face.rotation.y=f<0?Math.PI:0;
        face.castShadow=false;
      }
      for(let i=0;i<6;i++){
        const x=s*(15.3+i*3.20), y=18.70;
        // Facade-inset square shadow accents flank the gold school name.
        box(g,0x989fa3,x,y,f*3.021,.81,.77,.048);
        box(g,0x677279,x,y+.06,f*3.054,.59,.53,.034);
        box(g,0xafb8ba,x,y-.272,f*3.069,.65,.063,.072);
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (19.74 + i * 1.25),
        h = 14.9 - i * 2.4;
      for (const z of [-1.9, 1.9]) {
        box(g, stone, x, h / 2, z, 0.76, h, 0.76);
        box(g, 0xa29e94, x, 1, z, 1, 2, 1);
        box(g, pale, x, h - 1, z, 1.1, 0.35, 1.1);
        box(g, stone, x + s * 1.1, h - 1.7, z, 3.9, 0.9, 0.62);
        box(g, metal, x + s * 1.1, h - 2.62, z, 2, 0.18, 0.24);
        for (let k = -2; k < 3; k++) box(g, metal, x + s * 1.1 + k * 0.4, h - 2.23, z, 0.085, 0.77, 0.15);
      }
      box(g, stone, x, h - 1, 0, 0.7, 0.7, 5.6);
      w.block(x, 0, 0.9, 5,h,-.5);
    }
    for (let j = 0; j < 11; j++) {
      let x = s * (34.6 + j * 2.5),
        z = -0.5 - j * 1.12;
      const b = group(g, x, 0, z, s * 0.42);
      box(b, stone, 0, 2, 0, 2.6, 4, 0.95);
      box(b, trim, 0, 4, 0, 2.61, 0.2, 1.12);
      for (let y of [1.1, 2.2, 3.3]) box(b, metal, 0, y, -0.49, 0.5, 0.52, 0.06);
      w.block(x, z, 2.55, 1.3,4.1,-.5);
    }
    // Retractable lanes are managed by district.js.
  }
  w.block(0,0,68.3,6.24,21.43,15.015);
  granite(g, 0, 18.2, 0, 68, 6.2, 6);
  box(g, trim, 0, 21.36, 0, 68.3, 0.14, 6.24);
  box(g, 0x848784, 0, 15.085, 0, 40, 0.14, 6.03);
  for (const f of [-1, 1])
    Array.from('河南科技大学').forEach((letter, i) => {
      const x = f * (i - 2.5) * 4.38;
      sign(
        g,
        letter,
        x + 0.065,
        18.14,
        3.05 * f,
        4.2,
        4.15,
        '#584325',
        null,
        f > 0 ? 0 : Math.PI,
        script,
        500,
      );
      sign(g, letter, x, 18.24, 3.12 * f, 4.2, 4.15, '#f2bd48', null, f > 0 ? 0 : Math.PI, script, 500);
    });
  bake(g);
}
// Library floor directory + construction design (see assets/data/haust_verification.json).
// The 23.4 m design height covers five above-ground levels; floor pitch is an estimate.
export const librarySpec = Object.freeze({ floors: 5, height: 23.4, step: 4.6 });
export function library(w) {
  const g = group(w.scene, -142, 0, 113);
  g.name = '开元图书馆 · 外观实拍参考';
  libraryFacade(g, librarySpec);
  librarySouth(w,paving);
  libraryNorth(w,paving);
  // Keep the existing playable footprint and lift/door model intact.
  w.block(-78, 129, 6, 88);
  w.block(-78,77.9,.19,14.4,18.4,4.6);
  w.block(-206, 113, 6, 122);
  w.block(-176.7, 173, 60.6, 6);
  w.block(-107.3, 173, 60.6, 6);
  w.block(-142, 173, 8.8, 6, 93, 3.42);
  // Tangent colliders follow the glass drum instead of occupying the empty
  // four corners of its old 26m square blocker (notably the north-west path).
  const radius=13.50, segments=64;
  for(let i=0;i<segments;i++){
    const a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments;
    const ax=radius*Math.cos(a),az=radius*Math.sin(a);
    const bx=radius*Math.cos(b),bz=radius*Math.sin(b);
    w.oriented(-90+(ax+bx)/2,65+(az+bz)/2,-Math.atan2(bz-az,bx-ax),
      Math.hypot(bx-ax,bz-az)+.10,.18,18.56,-.08);
  }
  bake(g);
}
// Ender, HAUST-Kaiyuan M7 / group 26 (CC BY 4.0). Only layout and
// elevations used. Original procedural tiles, joints, lamp and paving motifs.
// https://github.com/Enderingit/HAUST-Kaiyuan/blob/main/CREDITS.md
function lowerCourt(w,g,level){
  const {bowl:b,half}=w.flagCourt, {x,z}=w.flag;
  const dx=b.x-x,dz=b.z-z, lower=group(g,dx,0,dz);
  const bottom=.1-b.steps*b.rise, n=192;
  const ring=(inner,outer,h,c,angle=0,length=TAU,segments=n)=>{
    const slab=put(lower,new T.RingGeometry(inner,outer,segments,1,angle,length),c,0,h,0);
    slab.rotation.x=-Math.PI/2;
    slab.castShadow=false;
  };
  // Skirt covers the cut in the terrain mesh, including the coarse tile seam.
  ring(b.radius,b.apron,.088,0xd0c5b2);
  for(const [i,r] of b.radii.entries()){
    const h=.1-(i+1)*b.rise, next=b.radii[i+1]??0;
    const wall=new T.CylinderGeometry(r,r,b.rise,n,1,true);
    wall.scale(-1,1,1);wall.computeVertexNormals();
    put(lower,wall,0x8f8374,0,h+b.rise/2,0);
    ring(next,r,h,i===2?0xd6ccbc:i%2?0xc9beb0:0xbfb6ab);
    ring(r,r+.075,h+b.rise+(i===0?-.005:.006),0xeee3ce);
  }
  // M7 group 26: raised stone tree beds interrupt the arc. Keep the
  // straight approaches, west entrance and south stair landing open.
  for(const degrees of [39,82,127,171,214,257]){
    for(let i=-5;i<=5;i++){
      const a=(degrees+i*1.76)*Math.PI/180;
      const u=35.51*Math.cos(a),v=35.51*Math.sin(a);
      if(Math.abs(u)<3.6&&v>0)continue;
      const pot=group(lower,u,0,v,-a);
      box(pot,0xa79887,0,.051,0,3.04,.64,1.17);
      box(pot,0xe7dcca,0,.363,0,3.12,.078,1.17);
      box(pot,i%2?0x526b33:0x5b7237,0,.698,0,2.78,.60,1.145);
      box(pot,0x728840,0,.996,0,2.66,.052,1.125);
      w.oriented(b.x+u,b.z+v,-a,3.08,1.17,level+1.025,level-.31);
    }
  }
  // Crossed straight flights. Each tread is a solid slab extending under the
  // preceding step, so the two perpendicular approaches meet without cracks.
  for(let i=1;i<b.steps;i++){
    const edge=half+i*b.run, h=.1-i*b.rise+.003;
    box(g,i%2?0xbab2a6:0xc8c1b4,(10-edge)/2,(bottom+h)/2,(edge-14)/2,
      10+edge,h-bottom,14+edge);
  }
  // Leave the central bowl as one quiet, continuous stone floor.
  // Leave the northeast quadrant open where the flag terrace cuts across.
  for(const i of [1,2,5,6,8,10]){
    const a=i*TAU/16, u=28.4*Math.cos(a),v=28.4*Math.sin(a);
    const lamp=group(lower,u,bottom,v);
    cyl(lamp,0x554e42,0,.16,0,.36,.32);
    cyl(lamp,0x403c33,0,2.53,0,.072,4.68);
    cyl(lamp,0xf7ebc4,0,4.91,0,.235,.53);
    cyl(lamp,0x4a504f,0,5.23,0,.34,.13);
    w.block(b.x+u,b.z+v,.62,.62,level+4.49,level+bottom-.1);
  }
  w.routes.push({name:'国旗广场 · 西南弧阶',x:b.x,z:b.z+37.4,yaw:Math.PI});
}

function flagSquare(w) {
  const ring=w.flagRing, {width,outline,ports}=ring, {x,z}=w.flag;
  const level=w.land(x,z), g=group(w.scene,x,level,z), curb=width/2;
  g.name='国旗广场 · 升旗台';
  // Emit one indexed ribbon per surface, including the gaps at road mouths.
  const ribbon=(from,to,color,y,keep)=>{
    const positions=[],uv=[],index=[];
    for(let i=0;i<=160;i++){
      for(const offset of [from,to]){
        const [px,pz]=outline(i/160,offset);
        positions.push(px-x,y,pz-z);
        uv.push(.5+(px-x)/140,.5+(pz-z)/140);
      }
      const j=2*i;
      if(i<160&&(!keep||keep(i)))index.push(j,j+1,j+3,j,j+3,j+2);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);geo.computeVertexNormals();
    put(g,geo,color,0,0,0).castShadow=false;
  };
  const clear=i=>{
    const [u,v]=outline((i+.5)/160);
    return ports.every(([a,b])=>Math.hypot(a-u,b-v)>6.9);
  };
  ribbon(curb,curb+1.45,paving,.018);
  ribbon(-curb,curb,surface('#59636b',0,0,22),.065);
  ribbon(curb-.24,curb-.13,0xf0e8d9,.075,clear);
  ribbon(-.066,.066,0xffdb82,.078,i=>i%4<2&&clear(i));
  ribbon(-curb-.4,-curb,0xe0d7c3,.12);
  ribbon(-curb-ring.walk,-curb-.4,paving,.121);
  const {half,deck,tread,flight,beds,bed}=w.flagCourt;
  const marble=0xe5e2d9, redStone=0x793e39, edge=0xa79e90;
  lowerCourt(w,g,level);
  // M7 north and east pedestrian axes, with open sight lines at the crossings.
  const northEnd=ring.z-ring.b+curb+2.7-z, eastEnd=ring.x+ring.a-curb-2.7-x;
  tile(g,paving,0,.10,(northEnd-half)/2,10,-northEnd-half,5);
  tile(g,paving,(eastEnd+half)/2,.10,0,eastEnd-half,10,5);
  for(const side of [-1,1]){
    tile(g,0x917e6b,4.68*side,.109,(northEnd-half)/2,.17,-northEnd-half);
    tile(g,0x917e6b,(eastEnd+half)/2,.109,4.68*side,eastEnd-half,.17);
    for(const d of [33,48,63]){
      const u=7.35*side;
      cyl(g,0xede9df,u,2.92,-d,.115,5.84);
      cyl(g,0x79766b,u,.25,-d,.23,.5);
      orb(g,0xfff1ca,u,6.19,-d,.44,.48,.44);
      w.block(x+u,z-d,.41,.41,level+6.67);
    }
    for(const d of [40.5,55.5]){
      box(g,0x526f38,side*6.06,.46,-d,1.42,.92,12.4);
      box(g,0x608344,side*6.06,.94,-d,1.39,.12,12.35);
      w.block(x+side*6.06,z-d,1.42,12.4,level+1);
    }
  }
  tile(g,paving,0,.10,0,2*half,2*half,5);
  for(const [u,v,width,depth] of w.flagCourt.shoulders){
    box(g,edge,u,.255,v,width,.31,depth);
    box(g,0xc6b59f,u,.44,v,width-.30,.06,depth-.30);
    w.block(x+u,z+v,width,depth,level+.47,level-.10);
  }
  box(g,redStone,0,.41,0,deck*2,.62,deck*2);
  box(g,0x98554d,0,.75,0,deck*2,.06,deck*2);
  for(const [u,v] of beds){
    box(g,edge,u,.16,v,bed,.12,bed);
    box(g,marble,u,.21,v,bed+.04,.02,bed+.04);
    box(g,0x506a35,u,.40,v,bed-.32,.36,bed-.32);
    for(let i=0;i<7;i++)for(let j=0;j<7;j++){
      const h=.16+.012*((i*31+j*17)%5), size=(bed-.34)/7;
      box(g,[0x597838,0x617f40,0x547338][(i*7+j*5+i*j)%3],
        u+(i-3)*size,.56+h/2,v+(j-3)*size,size+.003,h,size+.003);
    }
    w.block(x+u,z+v,bed,bed,level+.77);
  }
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2, side=group(g,0,0,0,angle);
    const barrier=(u,v,a,b,h)=>w.oriented(x+Math.cos(angle)*u+Math.sin(angle)*v,
      z+Math.cos(angle)*v-Math.sin(angle)*u,angle,a,b,level+h);

    for(let k=0;k<4;k++){
      const h=(4-k)*.17;
      box(side,redStone,0,.1+h/2,deck+(k+.5)*tread,2*flight,h,tread);
      box(side,0xbb8171,0,.102+h,deck+(k+.93)*tread,2*flight,.006,.043);
    }
    for(const sign of [-1,1]){
      const start=flight+.11, end=deck-.11, u=sign*(start+end)/2;
      for(const y of [.91,1.77])
        box(side,marble,u,y,end,end-start,.13,.14);
      for(let k=1;k<6;k++)
        box(side,marble,sign*(start+(end-start)*k/6),1.34,end,.105,.78,.105);
      barrier(u,end,end-start+.22,.22,2.11);
      for(const a of sign===1?[start,end]:[-start]){
        box(side,marble,a,1.365,end,.22,1.17,.22);
        box(side,marble,a,1.98,end,.28,.10,.28);
        orb(side,marble,a,2.055,end,.09,.055,.09);
      }
    }
  }
  box(g,0x6a322d,0,1.15,0,1.52,.74,1.52);
  box(g,edge,0,1.55,0,1.62,.06,1.62);
  cyl(g,0xd3dade,0,11.31,0,.21,19.46,24);
  // Twin halyard runs and the two hoist fittings stay fixed on the mast.
  for(const side of [-1,1]){
    rod(g,0x9b9e99,[-.22,2.15,side*.074],[-.22,20.96,side*.074],.014);
    box(g,metal,-.245,2.17,side*.074,.115,.34,.04);
  }
  for(const h of [17.73,20.93])cyl(g,0xafb7bb,0,h,0,.236,.077,24);
  for(const h of [1.62,1.72,1.82])cyl(g,metal,0,h,0,.34-(h-1.62)*.42,.087,24);
  orb(g,0xf3bd59,0,21.125,0,.16,.085,.16);
  w.block(x,z,1.62,1.62,level+21.21);
  bake(g);
  w.chunks.push([g, x, z, 472]);
  const cloth = canvas(900, 600, (ctx, W, H) => {
    ctx.scale(W / 30, H / 20);
    ctx.fillStyle = '#de2910';
    ctx.fillRect(0, 0, 30, 20);
    ctx.fillStyle = '#ffde00';
    for (let [u, v, r] of [
      [5, 5, 3],
      [10, 2, 1],
      [12, 4, 1],
      [12, 7, 1],
      [10, 9, 1],
    ]) {
      const a = r === 3 ? -Math.PI / 2 : Math.atan2(5 - v, 5 - u);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const t = a + (i * Math.PI) / 5,
          k = i % 2 ? r * 0.382 : r;
        ctx.lineTo(u + k * Math.cos(t), v + k * Math.sin(t));
      }
      ctx.fill();
    }
  });
  const geo = new T.PlaneGeometry(4.8, 3.2, 36, 12);
  geo.translate(2.4, -1.6, 0);
  const flag = put(
    w.scene,
    geo,
    new T.MeshLambertMaterial({ map: cloth, side: T.DoubleSide }),
    x + .225,
    level+20.93,
    z,
  );
  // M7 group 26: mast to east, with the hoist fixed against the pole.
  flag.name='国旗广场 · 旗面';
  // Integrate a unit tangent along each row: a deeper fold shortens the
  // projected span instead of stretching the fabric or sliding the hoist.
  const pos=geo.attributes.position, rows=geo.parameters.heightSegments,
    cols=geo.parameters.widthSegments, step=geo.parameters.width/cols;
  let last=null,wind=.47,phase=0;
  w.anim.push((px,pz,t)=>{
    flag.visible=Math.hypot(px-x,pz-z)<480;
    if(!flag.visible){last=null;return;}
    const dt=last===null?0:Math.min(.16,Math.max(0,t-last));
    last=t;
    wind+=((w.flagBreeze??.47)-wind)*(1-Math.exp(-dt*1.45));
    const gust=wind*(.84+.11*Math.sin(t*1.46)+.05*Math.cos(t*3.2));
    phase+=dt*(2.1+5.5*gust);
    for(let j=0;j<=rows;j++){
      const v=j/rows;
      let X=0,Y=-3.2*v,Z=0,k=j*(cols+1);
      pos.setXYZ(k++,X,Y,Z);
      for(let i=0;i<cols;i++){
        const s=(i+.5)/cols, a=phase-8.9*s+.6*v;
        const yaw=(.26+.36*gust)*Math.sin(a)*(.22+.78*s)
          +.15*s*Math.sin(2.3*a-v*2.7)+.075*Math.sin(phase*.33);
        const pitch=-(.06+.38*(1-gust))*s+.11*s*Math.sin(a+.8*v);
        const flat=step*Math.cos(pitch);
        X+=flat*Math.cos(yaw);Y+=step*Math.sin(pitch);Z+=flat*Math.sin(yaw);
        pos.setXYZ(k++,X,Y,Z);
      }
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  });

}
// One draw for all the clipped hedges at Century Square. Bake a rippled
// surface and a fringe of leaves so the silhouette reads at walking height.
function boxwood(g){
  const pos=[],rgb=[],idx=[];
  let seed=0x3316;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const green=new T.Color(0x274328),tips=new T.Color(0x849748),tint=new T.Color();
  const vertex=(x,y,z,t)=>{
    pos.push(x,y,z);tint.copy(green).lerp(tips,Math.min(1,Math.max(.02,t)));
    rgb.push(tint.r,tint.g,tint.b);
  };
  const add=(x,y,z,w,h,d)=>{
    const side=(dx,dz,dx1,dz1,length,top=false)=>{
      const n=Math.ceil(length/.127),r=Math.ceil((top?d:h)/.125);
      for(let j=0;j<=r;j++)for(let i=0;i<=n;i++){
        const u=i/n,v=j/r,t=top?1:v;
        const px=x+dx+(dx1-dx)*u,pz=z+dz+(dz1-dz)*u+(top?d*v:0),py=y+h*(t-.5);
        const tone=.2*t+.41*random()+.12*Math.sin(px*7.12+pz*8.5)+.12*Number(top);
        const k=pos.length/3;
        vertex(px,py+(random()-.46)*.073,pz,tone);
        if(j&&i)idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
      }
      for(let i=0;i<n*r;i++){
        const u=random(),v=random(),t=top?1:v,theta=random()*TAU;
        const px=x+dx+(dx1-dx)*u,pz=z+dz+(dz1-dz)*u+(top?d*v:0),py=y+h*(t-.5);
        const a=.044*Math.sin(theta),b=.044*Math.cos(theta),k=pos.length/3;
        vertex(px-a,py-.044,pz+b,.17*t);
        vertex(px+b,py+.037+random()*.049,pz+a,.36*t+random()*.6);
        vertex(px+a,py-.031,pz-b,random()*.32);
        idx.push(k,k+1,k+2);
      }
    };
    const a=w/2,b=d/2;
    side(-a,-b,a,-b,w,true);
    side(a,-b,-a,-b,w);side(-a,b,a,b,w);
    side(-a,-b,-a,b,d);side(a,b,a,-b,d);
  };
  return {add,finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(idx);geo.computeVertexNormals();
    put(g,geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0);
  }};
}
export function plaza(w) {
  flagSquare(w);
  const z = w.dingZ,
    g = group(w.scene, 0, w.land(0, z), z);
  // Narrow, two-ended median. The five-unit aisle stays open for the
  // spawn, camera, album marker, pedestrians and both flights of stairs.
  const {a,b}=w.dingSquare;
  const shrubs=boxwood(g);
  // Keep the campus placement random stream unchanged.
  const stoneMap=(base,size)=>canvas(256,256,(c,w,h)=>{
    const color=parseInt(base.slice(1),16);
    const pixels=c.createImageData(w,h),rgb=pixels.data;
    for(let i=0;i<rgb.length;i+=4){
      const a=Math.sin(i*.83537)*7+Math.cos(i*.0741)*5;
      rgb[i]=(color>>16)+a;rgb[i+1]=((color>>8)&255)+a;
      rgb[i+2]=(color&255)+a;rgb[i+3]=255;
    }
    c.putImageData(pixels,0,0);
    c.strokeStyle='#38292866';c.lineWidth=1.1;
    for(let i=0;i<w;i+=size)for(let j=0;j<h;j+=64)c.strokeRect(i,j,size,64);
  });
  const stonework=stoneMap('#b5aea2',128);
  const curb=new T.MeshPhongMaterial({map:stonework,specular:0x181713,shininess:17});
  tile(g,paving,0,.067,0,2*a,2*b,4);
  for(const side of [-1,1]){
    tile(g,0x85817a,side*(a-.32),.076,0,.32,2*b);
    tile(g,0xac9675,side*7.7,.078,0,.14,2*b);
    tile(g,0x85817a,0,.076,side*(b-.16),2*a-.96,.32);
    for(const t of [-1,1]){
      tile(g,0x9d8460,0,.08,t*(13.52+side*.18),15.26,.1);
      for(const [offset,length] of [[20.5,6],[30.5,9]]){
        const x=side*4.84, d=t*offset, h=g.position.y;
        box(g,0x827e74,x,.159,d,4.42,.166,length-.06);
        box(g,curb,x,.238,d,4.5,.066,length);
        box(g,0x52683b,x,.28,d,4.18,.09,length-.34);
        box(g,0x2e4927,x+side*1.59,.488,d,.81,.43,length-.45);
        // Clipped low hedges along the outer edges, below eye height.
        shrubs.add(x+side*1.59,.50,d,.88,.48,length-.38);
        for(const end of [-1,1])
          shrubs.add(x-side*.46,.425,d+end*(length/2-.6),3.16,.32,.78);
        w.block(x,z+d,4.5,length,h+.26,h-.1);
        (w.planters??=[]).push({pose:[x,z+d,2.25,length/2,1,0],bottom:h,top:h+.26});
      }
    }
  }
  shrubs.finish();
  // Exterior proportions informed by Ender's HAUST-Kaiyuan M7 rendering.
  // https://github.com/Enderingit/HAUST-Kaiyuan/blob/main/docs/ding.jpg
  // CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
  // Original geometry for gameplay. Heights, reverse face and paving are estimates.
  const deck=2.48, base=g.position.y, half=6.1, depth=4.9;
  const granite=new T.MeshPhongMaterial({map:stoneMap('#985548',64),specular:0x463b3a,shininess:23});
  const bronze=new T.MeshPhongMaterial({color:0x534c40,specular:0x958361,shininess:32});
  const rim=new T.MeshPhongMaterial({color:0x8b795b,specular:0xb6a478,shininess:51});
  const stairStone=0xaaa59f;
  const stepCount=15, tread=.355, rise=deck/stepCount;
  box(g,0x88837e,0,deck/2,0,half*2,deck,depth*2);
  box(g,stairStone,0,deck-.075,0,half*2+.06,.15,depth*2+.06);
  w.steps.push([0,z,half,depth+.01,deck]);
  const post=(x,y,d)=>{
    box(g,pale,x,y+.54,d,.23,1.08,.23);
    for(const [dy,width] of [[.08,.32],[.99,.31],[1.12,.28],[1.2,.22]])
      box(g,pale,x,y+dy,d,width,.084,width);
  };
  for(const s of [-1,1]){
    // A central flight on each approach leaves the sides of the raised terrace vertical.
    for(let i=0;i<stepCount;i++){
      const h=deck-i*rise,d=s*(depth+(i+.5)*tread);
      box(g,stairStone,0,h/2,d,6.36,h,tread+.002);
      box(g,0x6c6864,0,h-.038,d+s*tread/2,6.29,.031,.009);
      box(g,0xc9c3b8,0,h-.009,d+s*tread/2,6.28,.022,.017);
      w.steps.push([0,z+d,3.18,tread/2+.002,h]);
      for(const side of [-1,1]){
        const x=side*3.19;
        box(g,pale,x,(h+.29)/2,d,.23,h+.29,tread+.005);
        w.block(x,z+d,.22,tread+.01,base+h+1.04,base-.1);
        if(i%5===0) post(x,h,d);
        else box(g,pale,x,h+.59,d,.095,.73,.095);
      }
    }
    for(const side of [-1,1]){
      const x=side*3.19, end=s*(depth+stepCount*tread);
      post(x,.08,end);
      box(g,pale,x,deck/2+.94,s*(depth+stepCount*tread/2),.18,.12,Math.hypot(deck,tread*stepCount)).rotation.x=s*Math.atan2(rise,tread);
      const cx=side*4.61;
      box(g,pale,cx,deck+.32,s*depth,2.89,.64,.19);
      box(g,pale,cx,deck+.91,s*depth,2.89,.13,.22);
      for(let k=0;k<6;k++)box(g,pale,side*(3.46+k*.44),deck+.73,s*depth,.11,.35,.11);
      post(side*5.99,deck,s*depth);
      w.block(cx,z+s*depth,2.88,.24,base+deck+1.18,base-.15);
    }
    for(let k=-2;k<=2;k++)post(s*5.99,deck,k*1.96);
    box(g,pale,s*5.99,deck+.32,0,.2,.64,depth*2);
    box(g,pale,s*5.99,deck+.91,0,.22,.13,depth*2);
    for(let k=-11;k<=11;k++)box(g,pale,s*5.99,deck+.72,k*.425,.09,.31,.11);
    w.block(s*5.99,z,.25,depth*2,base+deck+1.18,base-.12);
  }
  // Granite pedestal and joint courses. M7 base 4.64 × 3.84, rim at 5.59.
  const plinth=3.03;
  box(g,granite,0,deck+plinth/2,0,4.64,plinth,3.84);
  w.block(0,z,4.64,3.84,base+9.7,base-.1);
  for(const y of [1.01,2.02]) box(g,0x78483c,0,deck+y,0,4.655,.024,3.855);
  for(const s of [-1,1]){
    const face=group(g,0,deck+plinth/2,s*1.937,s<0?Math.PI:0);
    for(const [r,d,c] of [[1.12,.035,bronze],[1.07,.065,rim],[.85,.095,bronze],[.81,.11,0x5d5345]])
      cyl(face,c,0,0,d,r,.045,48).rotation.x=Math.PI/2;
    box(face,rim,0,.05,.16,.94,.5,.07);
    for(const side of [-1,1]){
      box(face,rim,.34*side,-.35,.16,.105,.35,.07);
      box(face,rim,.36*side,.38,.16,.085,.24,.07);
    }
    box(face,rim,0,.28,.17,1.04,.055,.07);
    for(let k=0;k<6;k++){
      const a=(k-2.5)*.29;
      const glyph=sign(face,'河南科技大学'[k],.955*Math.sin(a),.955*Math.cos(a),.099,.21,.2,'#302b25',null,0,script);
      glyph.rotation.z=-a;
    }
  }
  const foot=deck+plinth;
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=s*1.34,d=t*.96;
    cyl(g,bronze,x,foot+.77,d,.31,1.55,20);
    for(const h of [.12,.57,.69,1.28])cyl(g,rim,x,foot+h,d,.342,.059,20);
    cyl(g,bronze,x,foot+1.23,d,.373,.47,20);
  }
  const bodyY=foot+2.37;
  box(g,bronze,0,bodyY,0,3.84,1.78,2.78);
  for(const h of [-.9,.88])box(g,0x514c43,0,bodyY+h,0,4.06,.16,2.96);
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      box(g,bronze,s*1.63,bodyY+1.23,t*.44,.16,.68,.145);
      for(let j=-1;j<=2;j++)box(g,rim,s*1.94,bodyY+j*.33-.16,t*1.34,.31,.064,.32);
      const d=s*1.423;
      {
        const pts=[[1.84,.68],[1.57,.68],[1.45,.5],[1.45,-.22],[1.26,-.36],[1.28,-.58],[1.52,-.58]];
        for(let i=1;i<pts.length;i++){
          const pos=([u,v])=>[u*t,bodyY+v,d];
          rod(g,rim,pos(pts[i-1]),pos(pts[i]),.031);
        }
      }
    }
    box(g,bronze,s*1.63,bodyY+1.56,0,.17,.15,1.01);
    for(let j=0;j<2;j++){
      const words=['明德博学','日新笃行'][j],angle=s<0?Math.PI:0;
      sign(g,words,0,bodyY+.29-j*.57,s*1.405,2.41,.64,'#201e1a',null,angle,script);
      sign(g,words,.018,bodyY+.303-j*.57,s*1.418,2.41,.64,'#a99a7c',null,angle,script);
    }
  }
  bake(g);
}

// Footbridge at the mapped crossing, distinct from the north road bridge.
export function arch(w) {
  const [a, b] = w.roads[81].pts,
    x = (a[0] + b[0]) * 0.5,
    z = (a[1] + b[1]) * 0.5;
  const r = (b[0] - a[0]) * 0.5,
    deck = group(w.scene, x, 0, z);
  const h = (t) => 0.057 + 2.75 * Math.max(0, 1 - (t * t) / (r * r));

  for (let i = -24; i < 24; i++) {
    const u = (i * r) / 24,
      v = ((i + 1) * r) / 24,
      mid = (u + v) * 0.5,
      y = h(mid);
    const angle = Math.atan2(h(v) - h(u), v - u);
    box(
      deck,
      i % 2 ? 0xd5d4cc : 0xc9c6b8,
      mid,
      y - 0.13,
      0,
      (v - u) / Math.cos(angle) + 0.012,
      0.26,
      4.9,
    ).rotation.z = angle;
    for (let s of [-1, 1]) {
      const height = y + 0.1 - 2.06 * Math.sqrt(Math.max(0, 1 - (mid * mid) / 35));
      box(deck, 0x939999, mid, y - height / 2 - 0.1, s * 2.31, v - u + 0.01, height, 0.32);
      box(deck, pale, mid, y + 0.83, s * 2.27, (v - u) / Math.cos(angle) + 0.025, 0.14, 0.18).rotation.z =
        angle;
      box(deck, stone, mid, y + 0.26, s * 2.27, (v - u) / Math.cos(angle) + 0.015, 0.52, 0.18).rotation.z =
        angle;
      if (i % 3 === 0) {
        box(deck, pale, u, h(u) + 0.55, s * 2.27, 0.27, 1.1, 0.27);
        orb(deck, pale, u, h(u) + 1.18, s * 2.27, 0.15, 0.16, 0.15);
        w.block(x + u + 0.87, z + s * 2.27, 1.82, 0.24);
      }
    }
  }
  bake(deck);
  w.chunks.push([deck, x, z, 370]);
}
