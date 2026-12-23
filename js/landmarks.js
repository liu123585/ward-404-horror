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
const paving = surface('#ccc9c1', 128, 64, 20, true);
const script = 'STXingkai,STKaiti,KaiTi,serif';
// Public front-face reference: provincial campus aerial at 00:01 and the
// Humanities College's gate photo. Stone panel sizes/depths are game estimates.
// Keep facade art separate from the game-only passage and barrier logic.
let gateStone;
function granite(g, x, y, z, w, h, d) {
  gateStone ??= new T.MeshLambertMaterial({map:canvas(256,256,(p,W,H)=>{
    const salt=(a,b)=>((Math.imul(a+17,81281)^Math.imul(b+26,112909))>>>0)%127/127;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const u=i*W/8,v=j*H/8,K=Math.round(174+salt(i,j)*20);
      p.fillStyle=`rgb(${K},${K+7},${K+11})`;p.fillRect(u,v,W/8,H/8);
      p.fillStyle='rgba(45,52,61,.30)';
      p.fillRect(u,v,W/8,Math.max(1,H/256));
      p.fillRect(u,v,Math.max(1,W/256),H/8);
      p.fillStyle='rgba(243,246,243,.21)';
      p.fillRect(u+1,v+1,W/8-1,1);
    }
    const img=p.getImageData(0,0,W,H);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++)for(let k=0;k<3;k++)
      img.data[(i+j*W)*4+k]+=(salt(i*13,j*31)-.5)*11;
    p.putImageData(img,0,0);
  })});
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
    w.block(s * 27, 0, 14, 6);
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
      w.block(x, 0, 0.9, 5);
    }
    for (let j = 0; j < 11; j++) {
      let x = s * (34.6 + j * 2.5),
        z = -0.5 - j * 1.12;
      const b = group(g, x, 0, z, s * 0.42);
      box(b, stone, 0, 2, 0, 2.6, 4, 0.95);
      box(b, trim, 0, 4, 0, 2.61, 0.2, 1.12);
      for (let y of [1.1, 2.2, 3.3]) box(b, metal, 0, y, -0.49, 0.5, 0.52, 0.06);
      w.block(x, z, 2.55, 1.3);
    }
    // Retractable lanes are managed by district.js.
  }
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
function flagSquare(w) {
  const { x,z,radius,width,inner,outer,north,south }=w.flagRing;
  const level=w.land(x,z), g=group(w.scene,x,level,z);
  g.name='国旗广场 · 升旗台';
  const annulus=(a,b,color,y,angle=0,length=2*Math.PI)=>{
    const mesh=put(g,new T.RingGeometry(a,b,Math.max(1,Math.ceil(128*length/(2*Math.PI))),1,angle,length),
      color,0,y,0);
    mesh.rotation.x=-Math.PI/2;
    mesh.castShadow=false;
    return mesh;
  };
  // Four connecting road arms meet a single asphalt surface rather than
  // protruding strips of sidewalk and planters in the ring.
  annulus(outer,outer+1.45,paving,.018);
  annulus(inner,outer,surface('#59636b',0,0,22),.065);
  const ports=[...north,...south].map(([u,v])=>Math.atan2(z-v,u-x));
  const close=(a,b,gap)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<gap;
  for(let i=0;i<132;i++){
    const a=i*2*Math.PI/132, len=2*Math.PI/132+.0003;
    if(!ports.some(b=>close(a+len/2,b,.205))) annulus(outer-.24,outer-.13,0xf0e8d9,.075,a,len);
    if(i%4<2&&!ports.some(b=>close(a+len/2,b,.17)))
      annulus(radius-.066,radius+.066,0xffdb82,.078,a,len);
  }
  const {half,deck,tread,flight,beds,bed}=w.flagCourt;
  const marble=0xe5e2d9, redStone=0x793e39, edge=0xa79e90;
  cyl(g,0x708b4e,0,.04,0,inner-.06,.11,128).castShadow=false;
  annulus(inner-.4,inner-.045,0xe0d7c3,.12);
  annulus(inner-3.35,inner-.41,paving,.121);
  box(g,paving,0,.05,0,2*half,.10,2*half);
  box(g,redStone,0,.41,0,deck*2,.62,deck*2);
  box(g,0x98554d,0,.75,0,deck*2,.06,deck*2);
  for(const [u,v] of beds){
    box(g,edge,u,.245,v,bed,.29,bed);
    box(g,marble,u,.42,v,bed+.04,.06,bed+.04);
    box(g,0x506a35,u,.548,v,bed-.32,.35,bed-.32);
    for(let i=0;i<7;i++)for(let j=0;j<7;j++){
      const h=.16+.033*((i*31+j*17)%5);
      box(g,[0x597838,0x617f40,0x547338][(i*7+j*5+i*j)%3],
        u+(i-3)*1.74,.7+h/2,v+(j-3)*1.74,1.751,h,1.751);
    }
    w.block(x+u,z+v,bed,bed,level+1);
  }
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2, side=group(g,0,0,0,angle);
    const barrier=(u,v,a,b,h)=>w.oriented(x+Math.cos(angle)*u+Math.sin(angle)*v,
      z+Math.cos(angle)*v-Math.sin(angle)*u,angle,a,b,level+h);
    // Keep a continuous opening opposite every flight.
    for(const [u,len] of [[0,4.8],[-12.55,14],[12.55,14]]){
      box(side,edge,u,.29,20.65,len-.14,.38,.68);
      box(side,marble,u,.53,20.65,len,.10,.82);
      barrier(u,20.65,len,.82,.58);
    }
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
  cyl(g,0xd3dade,0,11.32,0,.105,19.48,24);
  orb(g,0xf3bd59,0,21.10,0,.11,.11,.11);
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
    x - 0.13,
    level+20.86,
    z,
  );
  flag.rotation.y = Math.PI;
  const pos = geo.attributes.position,
    rest = pos.array.slice();
  w.anim.push((px, pz, t) => {
    flag.visible = Math.hypot(px - x, pz - z) < 480;
    if (!flag.visible) return;
    for (let i = 0; i < pos.count; i++) {
      const u = rest[i * 3],
        v = rest[i * 3 + 1],
        a = u * 1.38 - t * 4.1 + v * 0.15;
      pos.setXYZ(
        i,
        u * 0.96,
        v + u * (Math.cos(a) * 0.023 - 0.048),
        u * (0.13 * Math.sin(a) + 0.036 * Math.sin(2.3 * a)),
      );
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
}
export function plaza(w) {
  flagSquare(w);
  const z = w.dingZ,
    g = group(w.scene, 0, w.land(0, z), z);
  // Narrow, two-ended median. The five-unit aisle stays open for the
  // spawn, camera, album marker, pedestrians and both flights of stairs.
  const {a,b}=w.dingSquare;
  tile(g,paving,0,.067,0,2*a,2*b,4);
  for(const side of [-1,1]){
    tile(g,0x85817a,side*(a-.32),.076,0,.32,2*b);
    tile(g,0xac9675,side*7.7,.078,0,.14,2*b);
    tile(g,0x85817a,0,.076,side*(b-.16),2*a-.96,.32);
    for(const t of [-1,1]){
      tile(g,0x9d8460,0,.08,t*(13.52+side*.18),15.26,.1);
      for(const [offset,length] of [[20.5,6],[30.5,9]]){
        const x=side*4.84, d=t*offset, h=g.position.y;
        box(g,0xb7b3a7,x,.151,d,4.5,.22,length);
        box(g,0x677c44,x,.28,d,4.18,.09,length-.34);
        // Clipped low hedges along the outer edges, below eye height.
        box(g,0x425f35,x+side*1.59,.50,d,.88,.48,length-.38);
        for(const end of [-1,1])
          box(g,0x536f3a,x-side*.46,.425,d+end*(length/2-.6),3.16,.32,.78);
        w.block(x,z+d,4.5,length,h+.26,h-.1);
        (w.planters??=[]).push({pose:[x,z+d,2.25,length/2,1,0],bottom:h,top:h+.26});
      }
    }
  }
  // Exterior proportions informed by Ender's HAUST-Kaiyuan M7 rendering.
  // https://github.com/Enderingit/HAUST-Kaiyuan/blob/main/docs/ding.jpg
  // CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
  // Original geometry for gameplay. Heights, reverse face and paving are estimates.
  const deck=2.48, base=g.position.y, half=6.1, depth=4.9;
  const granite=0x985548, bronze=0x423e37, rim=0x756855;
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
