import { T, group, bake, box, sign, clamp, put, canvas } from './kit.js';

// Taixue's game geometry, not survey dimensions. Separate decks and one shared
// longitudinal profile; no slab or walkable collider across the central water.
const start=236, end=300, center=12.3, width=13.6, inside=center-width/2;
const rise=2.25, base=.045;
const crown=z=>base+rise*Math.sin(Math.PI*clamp((z-start)/(end-start),0,1))**2;
const dz=1;
function height(z) {
  const k=Math.floor(z/dz)*dz;
  return T.MathUtils.lerp(crown(k),crown(k+dz),(z-k)/dz);
}
export const taixue={
  start,end,center,width,inside,
  height,
  deck(x,z) {return z>=start && z<=end && Math.abs(Math.abs(x)-center)<=width/2+1e-5 ? height(z) : null;},
  area(x,z,pad=0) {return z>=start-pad && z<=end+pad && Math.abs(x)<=center+width/2+pad;}
};
function taixueGeometry(w) {
  const g=group(w.scene);
  g.name='太学桥 · 独立东西双幅';
  // Lane markings, asphalt and paving are one surface, not stacked planes.
  const marking=canvas(424,1536,(ctx,W,H)=>{
    ctx.scale(W/width,H/(end-start));
    const fill=(color,u,v,a,b)=>{ctx.fillStyle=color;ctx.fillRect(u,v,a,b);};
    fill('#c2b8a5',0,0,width,end-start);
    fill('#58636a',1.52,0,width-3.04,end-start);
    for(const u of [1.68,width-1.79]) fill('#f4eddf',u,0,.11,end-start);
    for(let v=2;v<end-start-4;v+=7) fill('#ffde86',width/2-.07,v,.14,3.4);
    for(let v=1;v<end-start;v+=2) {
      fill('#a49c8e',0,v,1.51,.028);
      fill('#a49c8e',width-1.51,v,1.51,.028);
    }
  });
  for (const s of [-1,1]) {
    const x=s*center, lane=group(g,x,0,0);
    const outerRail=s*(width/2-.16), innerRail=-s*(width/2-.18);
    lane.name=s<0?'太学桥 · 西幅':'太学桥 · 东幅';
    const top=new T.PlaneGeometry(width,end-start,1,(end-start)/dz);
    top.rotateX(-Math.PI/2); top.translate(0,0,(start+end)/2);
    const verts=top.attributes.position;
    for(let i=0;i<verts.count;i++) verts.setY(i,height(verts.getZ(i)));
    top.computeVertexNormals();
    put(lane,top,marking,0,0,0);
    for(let z=start;z<end;z+=dz){
      const h=height(z), next=height(z+dz), slope=Math.atan2(h-next,dz);
      const mid=(h+next)/2, len=Math.hypot(next-h,dz);
      // The supporting shell stays entirely within this lane.
      box(lane,0x938e82,0,mid-.33,z+dz/2,width-.024,.57,len+.015).rotation.x=slope;
      box(lane,0xddcfba,-s*(width/2-.08),mid+.068,z+dz/2,.145,.14,len+.013).rotation.x=slope;
      for(const rail of [outerRail,innerRail])for(const a of [.41,1.1])
        box(lane,0xd1c8bb,rail,mid+a,z+dz/2,.18,.14,len+.015).rotation.x=slope;
      // The game collider follows the elevation of this railing, ending at
      // the approaches and leaving the water underneath completely navigable.
      w.block(x+innerRail,z+dz/2,.31,dz,Math.max(h,next)+1.39,Math.min(h,next)-.18);
    }
    const postCount=Math.ceil((end-start)/2.67);
    for(let i=0;i<=postCount;i++){
      const z=start+i*(end-start)/postCount, h=height(z);
      for(const rail of [outerRail,innerRail]){
        box(lane,0xe4dacb,rail,h+.65,z,.28,1.30,.31);
        box(lane,0xeee4d5,rail,h+1.28,z,.34,.12,.34);
      }
    }
    for(const z of [248,262,278,292])for(const u of [-3.65,3.65]){
      const ground=w.land(x+u,z)-.32, top=height(z)-.49;
      if(top>ground) box(lane,0x8c857b,u,(top+ground)/2,z,1.22,top-ground,1.8);
    }
    sign(lane,'太学桥',outerRail-s*.13,height(268)+.73,268,3.15,.59,'#fff0c6','#867460',-s*Math.PI/2);
    w.block(x+outerRail,(start+end)/2,.31,end-start);
    bake(lane);
  }
  w.chunks.push([g,0,(start+end)/2,520]);
}

// Road indexes are zero-based in haust_real_map.json. A road/water
// intersection is evidence for a crossing, not a survey of the bridge or name.
// The last five use existing short road links; the missing shoreline in those
// sectors is ONLY a playable schematic. Do not treat these as surveyed pins.
const links = [
  // road, approach, landing, width, surface
  [73, [-403,377.45], [-371,376.8], 11, 'road'],
  [75, [-405,273], [-368,272.7], 9, 'road'],
  [105, [-416,546.2], [-371,546.3], 9, 'road'],
  [335, [-302.6,231], [-297.4,264.4], 5, 'stone'],
  [426, [60.4,244], [67.7,319], 5, 'stone'],
  [80, [182,445.8], [249,445.5], 5.4, 'wood'],
  [16, [824.4,397], [818.1,442], 11, 'road'],
  [145, [-699,957], [-703,995], 9, 'road'],
  [143, [-453,916], [-453.4,948], 20, 'road', true],
  [157, [-223,893], [-224,913], 4.7, 'stone', true],
  [155, [-115,893], [-115,911], 4.7, 'wood', true],
  [61, [10,895], [10,934], 20, 'road', true],
  [65, [111,899], [123,935], 5, 'wood', true],
];

export function waterEdges(w) {
  // W3 is an open centreline inside W4. Closing its endpoints with a 400m
  // diagonal falsely flooded a road and the medical campus in the old mesh.
  w.waters = w.waters.filter(({pts}) => Math.hypot(pts[0][0]-pts.at(-1)[0], pts[0][1]-pts.at(-1)[1]) < 0.1);
  // The source shoreline cuts through the reported centre opening at z 284.2.
  // Bow that game's bank gently into the report's visible-water range; no other lake is edited.
  for (const water of w.waters) {
    const pts=water.pts;
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1], [u,v]=pts[i];
      if(x*u>=0 || Math.min(Math.abs(x),Math.abs(u))<21 || z<278 || v<278 || z>285 || v>285) continue;
      const range=[-22,-15,-7,0,7,15,22];
      if(x>u) range.reverse();
      pts.splice(i,0,...range.map(a=>[a,z+(v-z)*(a-x)/(u-x)+9.4*(1-(a/22)**2)**2]));
      break;
    }
  }
  const inlet = (pts) => w.waters.push({ pts, schematic: true });
  inlet([[-463.55,927.39],[-421,923],[-398,932],[-424,944],[-463.55,938.93]]);
  inlet([[-249,902],[-227,898],[-198,899],[-181,895],[-138,899],[-105,898],
    [-98,902],[-119,905],[-146,916],[-186,909],[-221,906],[-244,909]]);
  inlet([[-13,914],[-5,903],[30,900],[48,905],[48,917],[27,925],[-6,924]]);
  inlet([[90,914],[106,909],[124,910],[142,913],[139,923],[105,925]]);
}

function span(w, [road, a, b, width, style, schematic], id) {
  const [x, z] = a, length = Math.hypot(b[0]-x, b[1]-z);
  const yaw = Math.atan2(b[0]-x, b[1]-z), c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (u, v) => [x + c*u + s*v, z - s*u + c*v];
  const half = width / 2, rail = half - 0.16;
  const isRoad = style === 'road', wood = style === 'wood';
  const count = Math.ceil(length / (wood ? 0.56 : 1.1)), step = length / count;
  const heights = [];
  // Smooth envelope over both banks. The end samples are the actual ground
  // triangles, not an assumed lake height. The renderer uses the same knots.
  for (let i = 0; i <= count; i++) {
    const v = i * step, [px,pz] = at(0,v), lake = w.lake(px,pz);
    heights.push(Math.max(w.land(px,pz) + 0.055,
      lake === null ? -Infinity : lake + 0.6, w.land(...at(-rail,v)), w.land(...at(rail,v))));
  }
  const rise = 0.19 * step;
  for (let i = 1; i <= count; i++) heights[i] = Math.max(heights[i], heights[i-1]-rise);
  for (let i = count-1; i >= 0; i--) heights[i] = Math.max(heights[i], heights[i+1]-rise);
  const h0 = w.land(x,z) + 0.055, h1 = w.land(...b) + 0.055;
  for (let i = 0; i <= count; i++)
    heights[i] = Math.min(h0 + rise*i, h1 + rise*(count-i),
      heights[i] + (wood ? 0.4 : 0.22) * Math.sin(i * Math.PI / count));
  const profile = (v) => {
    const t = clamp(v / step, 0, count), k = Math.min(count-1, Math.floor(t));
    return heights[k] + (t-k) * (heights[k+1]-heights[k]);
  };
  const coords = (px,pz) => [(px-x)*c - (pz-z)*s, (px-x)*s + (pz-z)*c];
  const low = Math.min(x,b[0])-half-3, high = Math.max(x,b[0])+half+3;
  const front = Math.min(z,b[1])-half-3, back = Math.max(z,b[1])+half+3;
  const within = (px,pz,pad=0) => {
    if (px<low || px>high || pz<front || pz>back) return false;
    const [u,v] = coords(px,pz);
    return v>=-pad && v<=length+pad && Math.abs(u)<=half+pad;
  };
  const g = group(w.scene,x,0,z,yaw);
  const edge = wood ? 0x784b32 : 0xe4d9bf, base = wood ? 0x513827 : 0x67777b;
  for (let i = 0; i < count; i++) {
    const mid = (i+0.5)*step, y = profile(mid), diff = heights[i+1]-heights[i];
    const slope = -Math.atan2(diff,step), run = Math.hypot(step,diff);
    const top = isRoad ? 0x5d6770 : wood ? (i%2 ? 0xa87247 : 0xb9885c) : (i%2 ? 0xbdb8aa : 0xc7c3b6);
    box(g, top, 0, y-0.115, mid, width, 0.23, run+0.012).rotation.x = slope;
    if (isRoad && i%6 < 3) box(g,0xffdd88,0,y+0.009,mid,0.12,0.016,run).rotation.x = slope;
    for (const side of [-1,1]) {
      const u = side * rail;
      box(g, base, u, y-0.14, mid, 0.31, 0.43, run+0.02).rotation.x = slope;
      if (isRoad) box(g,edge,side*(rail-0.57),y+0.056,mid,0.97,0.11,run+0.01).rotation.x = slope;
      for (const h of [0.48,1.08])
        box(g,edge,u,y+h,mid,0.12,0.1,run+0.012).rotation.x = slope;
    }
  }
  for (const side of [-1,1]) {
    const u = side * rail, n = Math.ceil(length/2.05);
    w.oriented(...at(u,length/2),yaw,0.26,length);
    for (let i = 0; i <= n; i++) {
      const v = length*i/n, y = profile(v);
      box(g,base,u,y+0.56,v,0.19,1.19,0.19);
      box(g,edge,u,y+1.19,v,0.24,0.09,0.24);
      if (i % 5 === 0 || i === n) {
        const bed = w.land(...at(u*0.8,v))-0.3;
        if (bed < y-0.24) box(g,base,u*0.8,(bed+y-0.21)/2,v,0.42,y-0.21-bed,0.55);
      }
    }
    // One short flight above each bank's side strip, clear central riding lane.
    if (!isRoad) for (const end of [0,1]) for (let i = 0; i < 4; i++) {
      const v = end ? length-(i+0.5)*0.55 : (i+0.5)*0.55;
      box(g,edge,side*(rail-0.51),profile(v)+0.037,v,0.79,0.125,0.55);
    }
  }
  const label = (schematic ? '示意桥 ' : '跨水点 ') + String(id).padStart(2,'0') + ' · 待核实';
  for (const end of [0,1]) {
    const v = end ? length-1.15 : 1.15, u = end ? rail : -rail;
    const plank = group(g,u,profile(v)+0.79,v,end ? -Math.PI/2 : Math.PI/2);
    box(plank,base,0,0,0,2.8,0.52,0.16);
    sign(plank,label,0,0,0.1,2.76,0.48,'#fcebc8','#283f49',0);
  }
  const [cx,cz] = at(0,length/2);
  bake(g);
  w.chunks.push([g,cx,cz,340]);
  w.routes.push({name:label,x,z,yaw});
  return {a,b,width,road,at,coords,length,within,profile,schematic:!!schematic};
}

export function crossings(w) {
  const old = w.deck;
  taixueGeometry(w);
  const built = links.map((link,i) => span(w,link,i+4));
  w.bridges = [
    {a:[-center,start],b:[-center,end],width,road:79,
      carriageways:[-center,center].map(x=>({a:[x,start],b:[x,end],width}))},
    {a:[-401.82,684.52],b:[-373.1,684.52],width:4.9,road:81},
    {a:[151,520],b:[187,520],width:5,road:null},
    ...built,
  ];
  w.deck = (x,z,y) => {
    const v = old(x,z,y);
    if (v != null) return v;
    for (const b of built) if (b.within(x,z)) return b.profile(b.coords(x,z)[1]);
    return null;
  };
  w.bridgeClearance = (x,z) => taixue.area(x,z,2.8) || built.some(b=>b.within(x,z,2.8)) || old(x,z) != null;
  // Names confirmed separately from their placement. No assumed name on a
  // specific bridge. This register is intentionally not a navigation pin.
  const g = group(w.scene, -21.5,w.land(-21.5,228),228);
  for (const s of [-1,1]) box(g,0x364b51,s*1.48,1.29,0,0.09,2.58,0.1);
  box(g,0x354e4e,0,1.65,0,4.5,2.23,0.18);
  for (const [i,title] of ['开元桥梁导览  /  太学桥 ↑','琴湖桥 · 致远楼东南，桥位待核实','金水桥 · 桥位待核实','明湖桥 · 实址及编号待核实','示意桥与浅色水面非实测'].entries())
    sign(g,title,0,2.48-i*0.41,-0.1,4.42,0.36,i ? '#fff7d7':'#f7cf72','#354e4e');
  bake(g);
  w.block(-21.5,228,4.5,0.18);
  w.chunks.push([g,-21.5,228,155]);
  w.routes.push({name:'桥名导览 · 琴湖桥、金水桥、明湖桥待核实',x:-21.5,z:224});
}
