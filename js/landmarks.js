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
        for(let y=1.22;y<14.0;y+=1.10)
          box(g,0x858e91,x,y,f*3.07,1.18,.041,.037);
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
  g.name='国旗广场 · 圆形环道示意';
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
  const island=cyl(g,0x9eaa82,0,.035,0,inner-.06,.135,128);
  island.castShadow=false;
  annulus(inner-.4,inner-.045,0xe0d7c3,.12);
  annulus(inner-3.35,inner-.41,paving,.121);
  const lawn=cyl(g,0x708b4e,0,.075,0,inner-3.36,.09,128);
  lawn.castShadow=false;
  cyl(g,0x9b9582,0,.08,0,9.2,.19,96);
  annulus(7.65,9.15,0xe0d8be,.18);
  annulus(3.3,7.64,0xccc0a9,.177);
  sign(g,'国旗广场   ·   环道示意',0,.85,-19,5.8,.62,'#fff5d3','#3c5f57');
  box(g, stone, 0, .18, 0, 4.4, .36, 4.4);
  box(g, 0x9c4434, 0, .49, 0, 3.7, .38, 3.7);
  box(g, 0xb9c6cf, 0, 2, 0, .38, 3, .38);
  cyl(g, 0xd3dade, 0, 16, 0, 0.137, 26.2, 16);
  orb(g, 0xf3bd59, 0, 29.25, 0, 0.26, 0.26, 0.26);
  w.block(x, z, 4.4, 4.4);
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
  const geo = new T.PlaneGeometry(9, 6, 36, 12);
  geo.translate(4.5, -3, 0);
  const flag = put(
    w.scene,
    geo,
    new T.MeshLambertMaterial({ map: cloth, side: T.DoubleSide }),
    x - 0.13,
    level+28.8,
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
// Owner ground reference: east of the Ding monument, across its eastern
// north/south road, and north of Boyuan across the east/west road. This is
// a separate paved square, not the Qin Lake peony garden and its missions.
function peonySquare(w){
  const x=91,z=w.dingZ+7,a=16,b=11,p=group(w.scene);
  p.name='牡丹广场 · 大鼎东侧';
  const pavingMesh=tile(p,paving,x,.045,z,2*a,2*b,2.7);
  pavingMesh.castShadow=false;
  for(const s of [-1,1]){
    tile(p,0xb39d86,x+s*(a-.68),.054,z,.38,2*b-.88,3);
    tile(p,0xb39d86,x,.054,z+s*(b-.62),2*a-.88,.38,3);
    for(const t of [-1,1]){
      const u=x+s*(a-1.65),v=z+t*(b-2.13);
      if(w.onRoad(u,v,1.3)||w.lake(u,v)!=null)continue;
      const y=w.land(u,v);
      box(p,0xbdb7a7,u,y+.11,v,2.9,.25,2.3);
      box(p,0x617447,u,y+.25,v,2.66,.12,2.08);
      for(let j=0;j<7;j++)orb(p,j%2?0xbf506d:0xe0bdaf,u+(j%4-1.5)*.54,y+.4,v+(j>3?.42:-.39),.22,.25,.25);
      w.block(u,v,2.88,2.3,y+.38,y-.10);
    }
  }
  const grade=group(w.scene);
  for(const mesh of p.children.filter(m=>m.geometry?.type==='PlaneGeometry')) grade.add(mesh);
  w.drape(bake(grade));
  const post=x+a-3, front=z-b+.9, h=w.land(post,front);
  box(p,0x8c8e76,post,h+.7,front,.18,1.4,.18);
  sign(p,'牡丹广场',post,h+1.54,front-.092,3.32,.72,'#fff0ce','#476357');
  sign(p,'牡丹广场',post,h+1.54,front+.092,3.32,.72,'#fff0ce','#476357',0);
  w.block(post,front,.18,.18,h+1.65,h-.15);
  w.chunks.push([bake(p),x,z,210],[grade,x,z,245]);
  w.peonySquare={x,z,a,b};
  w.routes.push({name:'牡丹广场 · 大鼎东侧',x,y:w.land(x,z),z,yaw:0});
}
export function plaza(w) {
  flagSquare(w);
  peonySquare(w);
  const z = w.dingZ,
    g = group(w.scene, 0, w.land(0, z), z);
  tile(g, paving, 0, .067, 0, 58, 58, 4);
  for (const s of [-1,1]) {
    for (const k of [15,26,27.5]) {
      tile(g, 0x9d8460, s*k, .08, 0, .26, 2*k);
      tile(g, 0x9d8460, 0, .08, s*k, 2*k, .26);
    }
    for (const t of [-1,1]) {
      box(g, 0xada599, s*24, .23, t*24, 4, .46, 4);
      box(g, 0x48673a, s*24, .53, t*24, 3.6, .52, 3.6);
      w.block(s*24,z+t*24,4,4);
    }
  }
  const jade = 0x37473f,
    patina = 0x657361;
  for (let k = 0; k < 11; k++) box(g, pale, 0, 0.15 + k * 0.25, 0, 23 - k * 0.86, 0.27, 22 - k * 0.86);
  for (let s of [-1, 1])
    for (let i = 0; i <= 10; i++) {
      let y = 0.14 + i * 0.25,
        z = s * (10.9 - i * 0.43);
      for (let a of [-1, 1]) {
        box(g, pale, a * 4, y + 0.51, z, 0.34, 1.09, 0.35);
        box(g, pale, a * 4, y + 1.09, z, 0.44, 0.15, 0.45);
        box(g, pale, a * (10.9 - i * 0.43), y + 0.46, z, 0.44, 0.99, 0.48);
      }
    }
  box(g, 0x923f31, 0, 4.46, 0, 9.9, 3.6, 8);
  for (let s of [-1, 1]) {
    cyl(g, jade, 0, 4.44, s * 4.08, 1.52, 0.2, 48).rotation.x = Math.PI / 2;
    sign(g, '鼎', 0, 4.5, s * 4.22, 2.6, 2.6, '#b5ab86', null, s === 1 ? 0 : Math.PI, script);
    for (let f of [-1, 1]) {
      cyl(g, jade, s * 3.4, 7.66, f * 2.16, 0.52, 3.2);
      for (let i = 0; i < 3; i++) cyl(g, patina, s * 3.4, 8 + i * 0.35, f * 2.16, 0.64, 0.16);
      box(g, jade, s * 3.6, 13.57, f * 1.55, 0.56, 2, 0.45);
    }
    box(g, jade, s * 3.6, 14.5, 0, 0.56, 0.46, 3.55);
  }
  box(g, jade, 0, 10.85, 0, 9.2, 3.9, 6);
  for (let y of [9.1, 12.2, 12.7]) box(g, patina, 0, y, 0, 9.72, 0.21, 6.45);
  for (let a of [-4.6, 4.6]) for (let y = 9.4; y < 12.5; y += 0.68) box(g, jade, a, y, 0, 0.75, 0.35, 6.7);
  for (let s of [-1, 1])
    for (let j = 0; j < 2; j++)
      sign(
        g,
        ['明德博学', '日新笃行'][j],
        0,
        11.46 - j * 1.42,
        3.06 * s,
        7.1,
        1.6,
        '#b9b38f',
        null,
        s < 0 ? Math.PI : 0,
        script,
      );
  w.block(0, z, 10, 8);
  for (let i = 10; i >= 0; i--) w.steps.push([0, z, 11.5 - i * 0.43, 11 - i * 0.43, 0.285 + i * 0.25]);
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
