import {pavement} from './campus-light.js';
import {softGround} from './soil.js';
import { jingNewSuit } from './jing-dorm-new.js';
import { planQianDormLinks } from './qian-dorm-links.js';
import { librarySouthBounds, librarySouthCut } from './library-facade.js';
import { garageSites, parkingLevels } from './parking.js';
import { T, clamp, put, surface, box, group, bake } from './kit.js';
import { forecourt } from './civic.js';
import { eastStadiumBasket,fields,mainStadium } from './athletics.js';
import { courtPads } from './courts.js';
import { jingTennisCompounds } from './jing-tennis.js';
// WGS84 registration from OSM way 953701612. 25 scene units, decimetres.
import { marketLayout } from './market.js';
import { taixue,qinTailLevel } from './crossings.js';

// Keep only the current clean campus terrain. Never cache player edits, snow,
// vehicles or destructive changes. Read concurrently with the model downloads.
const version=new URL(import.meta.url).search;
const terrainKey=new URL('../.kaiyuan-terrain',import.meta.url).href;
const terrainCache='kaiyuan-ground-v1';
const maskSize=2304*2100;
export async function readTerrain(){
  if(!/^[?]v=[a-zA-Z0-9_-]+-[a-f0-9]{12}$/.test(version)||!globalThis.caches)return null;
  try{
    const store=await caches.open(terrainCache);
    const response=await store.match(terrainKey);
    if(response?.headers.get('x-campus')!==version)return null;
    const data=await response.arrayBuffer();
    if(data.byteLength<=maskSize||data.byteLength%4)return null;
    return {shore:new Uint8Array(data.slice(0,maskSize)),levels:new Float32Array(data,maskSize)};
  }catch{return null;}
}
async function saveTerrain(shore,tiles){
  if(!/^[?]v=[a-zA-Z0-9_-]+-[a-f0-9]{12}$/.test(version)||!globalThis.caches)return;
  try{
    const levels=new Float32Array([...tiles.values()].reduce((n,{a})=>n+a.count,0));
    let offset=0;
    for(const {a} of tiles.values())for(let i=0;i<a.count;i++)levels[offset++]=a.getY(i);
    const snapshot=new Blob([shore,levels]);
    const store=await caches.open(terrainCache);
    await store.put(terrainKey,new Response(snapshot,{headers:{'x-campus':version}}));
  }catch{} // Storage quotas and private contexts fall back to recomputing.
}
function shoreField(w,W,H){
  const mask = document.createElement('canvas');
  mask.width = 2304;
  mask.height = 2100;
  const ctx = mask.getContext('2d',{willReadFrequently:true});
  ctx.translate(1152, 320);
  for (const {pts,holes} of w.waters) {
    ctx.beginPath();
    for(const [[a,b],...ring] of [pts,...(holes??[])]) {
      ctx.moveTo(a,b);
      for(const [x,z] of ring)ctx.lineTo(x,z);
      ctx.closePath();
    }
    ctx.fill('evenodd');
  }
  const pixels = ctx.getImageData(0, 0, 2304, 2100).data;
  // Signed bank profile from the same water outline that drives swimming.
  // A two-pass chamfer field also handles diagonal shorelines and islands.
  const shore=new Uint8Array(W*H);
  for(let i=0;i<shore.length;i++)shore[i]=pixels[i*4+3]>127?0:48;
  for(let z=1;z<H-1;z++)for(let x=1,i=z*W+1;x<W-1;x++,i++)
    if(shore[i])shore[i]=Math.min(shore[i],shore[i-1]+4,shore[i-W]+4,shore[i-W-1]+6,shore[i-W+1]+6);
  for(let z=H-2;z>0;z--)for(let x=W-2,i=z*W+W-2;x>0;x--,i--)
    if(shore[i])shore[i]=Math.min(shore[i],shore[i+1]+4,shore[i+W]+4,shore[i+W-1]+6,shore[i+W+1]+6);
  return shore;
}

export function terrain(w, raw) {
  const grid = new Float32Array(raw.length);
  for (let i = 0; i < grid.length; i++) {
    let sum = 0;
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++)
        sum +=
          raw[clamp((i % 93) + x, 0, 92) + 93 * clamp(Math.floor(i / 93) + z, 0, 90)] *
          (3 - Math.abs(x)) *
          (3 - Math.abs(z));
    grid[i] = sum / 810 - 150;
  }
  const base = (x, z) => {
    let u = clamp((x + 1150) / 25, 0, 91.99),
      v = clamp((z + 400) / 25, 0, 89.99),
      j = Math.floor(u) + 93 * Math.floor(v);
    u %= 1;
    v %= 1;
    return (grid[j] * (1 - u) + grid[j + 1] * u) * (1 - v) + (grid[j + 93] * (1 - u) + grid[j + 94] * u) * v;
  };
  const pads = [],
    add = (x, z, a, b, y = base(x, z)) => pads.push({ x, z, a, b, y });
  for (let b of w.buildings) {
    const xs = b.pts.map((p) => p[0]),
      zs = b.pts.map((p) => p[1]),
      a = Math.min(...xs),
      c = Math.max(...xs),
      f = b.name === '工科6号楼' ? 710 : b.name === '医学院' ? 1044 : Math.min(...zs),
      d = b.name === '工科1号楼' ? 689 : Math.max(...zs);
    b.rect = [a, f, c, d];
    b.level = base((a + c) / 2, (f + d) / 2);
    add((a + c) / 2, (f + d) / 2, (c - a) / 2 + 2, (d - f) / 2 + 2, b.level);
    pads.at(-1).building = b;
    if (/园\d/.test(b.name)) {
      const apron = pads.at(-1);
      apron.z -= 3.5;
      apron.b += 3.5;
    }
  }
  w.qianDormLinks=planQianDormLinks(w);
  for (const l of w.qianDormLinks) {
    // Flatten just the footprint and east threshold; leave the west court open.
    add(l.x+2,l.z,l.half+4,l.depth/2+.3,l.north.level);
    pads.at(-1).connector=true;
  }
  add(jingNewSuit.x-1,jingNewSuit.z,40.5,30.7); // continuous courtyard and approach grade
  const hall = w.buildings.find(b => b.name === '会议中心');
  w.conference = forecourt(hall, w.tilt);
  add(w.conference.px, w.conference.pz, 25, 25, hall.level);
  for(const p of jingTennisCompounds)add(p.x,p.z,p.a+.22,p.b+.22);
  for (const p of [...courtPads,...fields]) {
    if(p.jingGroup)continue;
    if(p===eastStadiumBasket) add(p.x,p.z,p.a+.25,p.b+.35,base(mainStadium.x,mainStadium.z));
    else add(p.x,p.z,p.a+2,p.b+2);
  }
  const gym=w.buildings.find(b=>b.name==='体育馆');
  add(gym.c[0],gym.rect[1]-7,31,10,gym.level);
  add((gym.rect[0]+gym.rect[2])/2,gym.rect[3]+36,17,13);
  add(0, 0, 64, 54, 0);
  add(-142, 113, 99, 96, 0);
  // The library, lift, gateway and bridge are authored at absolute Y=0.
  // The adjoining conference forecourt may merge into this cluster.
  pads.at(-1).fixed = true;
  add(w.flagRing.x,w.flagRing.z,w.flagRing.a+9,w.flagRing.b+9,0);
  add(0, w.dingZ, 43, 40, 1);
  add(544, 920, 65, 20);
  // Leave an aisle to the surveyed east roadway, outside the building pad.
  const office=w.buildings.find(b=>b.name==='致远楼');
  if(office) add(office.rect[2]+9,office.c[1],10,18,office.level);
  add(0, 268, 21, 33, 0);
  add(-388, 684, 20, 5, 0);
  add(169, 520, 23, 5, 0);
  add(-214, 721, 153, 86, 1);
  add(-525, 90, 43, 69, 0);
  // Keep both oblique carriageways of the small gate junction coplanar.
  add(-513, 89, 104, 56, 0);
  for (let z = 64; z > -320; z -= 32) add(-525 + 0.403 * (z - 64), z, 33, 21, 0);
  // Level only the new mouth and its first stretch; the west lawn and
  // existing road keep their natural grade over the sealed B1 roof.
  const west=garageSites[0];
  add(west.x-12,west.z,17,5.2,base(west.x,west.z));
  w.gates = [
    [0, 0, 0, '开元北门'],
    [-525, 120, 0, '小北门'],
    [-984, 935, Math.PI / 2, '西门'],
    [-140, 1500, Math.PI, '南门'],
  ];
  for (let [x, z] of w.gates.slice(2)) add(x, z, 32, 32);
  // Pads with overlapping foundations share one datum, leaving separate hillsides independent.
  const sets = pads.map((p) => [p]);
  for (let i = 0; i < sets.length; i++) {
    const cluster = sets[i];
    for (let j = i + 1; j < sets.length; j++) {
      if (
        cluster.some((p) =>
          sets[j].some((q) => Math.abs(p.x - q.x) < p.a + q.a && Math.abs(p.z - q.z) < p.b + q.b),
        )
      ) {
        cluster.push(...sets.splice(j, 1)[0]);
        j = i;
      }
    }
    const anchor = cluster.find(p => p.fixed) || cluster.find((p) => !p.building&&!p.connector) || cluster.find((p) => p.building?.name);
    const y = anchor?.y ?? cluster.reduce((n, p) => n + p.y, 0) / cluster.length;
    for (const p of cluster) {
      p.y = y;
      if (p.building) p.building.level = y;
    }
  }
  // A single shared courtyard grade across Jingyuan 1–16. Use the median
  // existing grade, not the coarse DEM sample under each roof. Blend the
  // outside shoulders only, leaving the water, sports grounds and roads beyond.
  const jingPads=pads.filter(p=>/^菁园\d+号楼$/.test(p.building?.name)||
    Math.abs(p.x-jingNewSuit.x)<2&&Math.abs(p.z-jingNewSuit.z)<2);
  const grades=jingPads.map(p=>p.y).sort((a,b)=>a-b);
  const jingY=grades[Math.floor(grades.length/2)]??2.1;
  for(const p of jingPads){
    p.y=jingY;
    if(p.building)p.building.level=jingY;
  }
  const buckets = new Map(),
    key = (x, z) => Math.floor(x / 64) + Math.floor(z / 64) * 100;
  for (let p of pads)
    for (let i = Math.floor((p.x - p.a - 19) / 64); i <= Math.floor((p.x + p.a + 19) / 64); i++)
      for (let j = Math.floor((p.z - p.b - 19) / 64); j <= Math.floor((p.z + p.b + 19) / 64); j++) {
        let k = i + j * 100;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(p);
      }
  const W=2304,H=2100;
  const snapshot=w.initialGround;
  w.initialGround=null;
  const shore=snapshot?.shore??shoreField(w,W,H);
  const wet=(x,z)=>x>=-1152&&x<1152&&z>=-320&&z<1780&&
    shore[Math.floor(x+1152)+Math.floor(z+320)*W]===0;
  function bank(x,z){
    const u=x+1151.5,v=z+319.5,i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i>=W-1||j>=H-1)return 12;
    const a=u-i,b=v-j,k=i+j*W;
    return ((1-b)*((1-a)*shore[k]+a*shore[k+1])+b*((1-a)*shore[k+W]+a*shore[k+W+1]))*.25;
  }
  // Schematic pockets do not share the southwest canal's elevation.
  // Keep their waterline below local approach grades, including the south bank.
  const waterLevel = (x, z) => z>840&&x<-465 ? x<-466&&z>924&&z<941?qinTailLevel(x):x>=-466&&z>924&&z<941?-1.65:1.6 : -1.65;
  w.lake = (x, z) => (wet(x, z) ? waterLevel(x, z) : null);
  const smooth = (t) => t * t * (3 - 2 * t);
  // Blend both dry bridge mouths into their surrounding road grades. Match
  // the exact deck datum at the seams instead of hard-cutting the old bank pad.
  const bridgeDatum=taixue.height(taixue.start);
  function bridgeApproach(x,z) {
    return clamp(Math.min((25-Math.abs(x))/5, (z-taixue.start+14)/10,
      (taixue.end+15-z)/10),0,1);
  }
  w.land = (x, z) => {
    let h = base(x, z),
      blend = 0,
      weight = 0,
      datum = 0;
    for (let p of buckets.get(key(x, z)) || []) {
      const v = 1 - Math.max(0, Math.abs(x - p.x) - p.a, Math.abs(z - p.z) - p.b) / 18;
      if (v >= 1) {
        h = p.y;
        blend = 1;
        break;
      }
      if (v > 0) {
        const k = (v * v) / (1 - v);
        weight += k;
        datum += p.y * k;
        blend = Math.max(blend, v);
      }
    }
    if (blend < 1 && weight) h = T.MathUtils.lerp(h, datum / weight, smooth(blend));
    if (wet(x, z)) {
      let n = 0;
      for (let d of [2, 4, 6]) if (wet(x + d, z) && wet(x - d, z) && wet(x, z + d) && wet(x, z - d)) n++;
      return w.lake(x, z) - 0.28 - 0.57 * n - (n===3?3.6:0);
    }
    const margin=Math.min(x+670,-198-x,z-1278,1463-z);
    if(margin>=0)return jingY;
    if(margin>-28)h=T.MathUtils.lerp(h,jingY,smooth(1+margin/28));
    if (Math.abs(z - 684.52) < 3 && Math.abs(x + 387.46) < 20) return 0;
    if (Math.abs(z - 520) < 3 && x >= 147 && x <= 191) return 0;
    const approach=bridgeApproach(x,z);
    if (approach===1) return bridgeDatum;
    if(blend<1&&z>228&&z<1050){
      const d=bank(x,z);
      if(d<12){
        const limit=waterLevel(x,z)+.34;
        const fade=smooth(clamp((d-.8)/11.2,0,1));
        h=T.MathUtils.lerp(limit,h,1-(1-fade)*(1-smooth(blend)));
      }
    }
    return approach>0 ? T.MathUtils.lerp(h,bridgeDatum,smooth(approach)) : h;
  };
  // Local grade corrections on roads 69, 114, and 163. Apply before
  // constructing terrain tiles so wheels, footsteps and pavement agree.
  const dips=[[604,1027],[520,1072],[474,216]];
  const originalGrade=w.land;
  // Blend the west teaching road into its bridge mouth, keeping the deck datum.
  const levelWalk=(x,z)=>{
    if(x< -397||x> -31||z<622||z>832||wet(x,z))return 0;
    return smooth(clamp(Math.min((x+397)/20,(-31-x)/21,(z-622)/14,(832-z)/28),0,1));
  };
  w.land=(x,z)=>{
    let y=originalGrade(x,z);
    const t=levelWalk(x,z);
    if(t>0){
      const d=Math.hypot(Math.max(0,x+374),Math.max(0,Math.abs(z-684.52)-2.6));
      y=T.MathUtils.lerp(y,smooth(clamp(d/14,0,1)),t*smooth(clamp((832-z)/40,0,1)));
    }
    if(office&&Math.abs(x-office.c[0])<94&&z>790&&z<924&&!wet(x,z)&&bank(x,z)>7){
      const fade=clamp(Math.min((94-Math.abs(x-office.c[0]))/39,(z-790)/42,(924-z)/24,(bank(x,z)-7)/11),0,1);
      y=T.MathUtils.lerp(y,office.level,smooth(fade));
    }
    for(const [u,v] of dips){
      const d2=(x-u)**2+(z-v)**2;
      if(d2>=64)continue;
      if(wet(x,z)||bridgeApproach(x,z)>0)return y;
      let sum=0,count=0;
      for(const [dx,dz] of [[-3,0],[3,0],[0,-3],[0,3]]){
        if(wet(x+dx,z+dz))continue;
        sum+=originalGrade(x+dx,z+dz);count++;
      }
      if(count)return y+Math.min(.18,Math.max(0,sum/count-y))*smooth(1-d2/64);
    }
    return y;
  };
  marketLayout(w);
  parkingLevels(w);
  w.deck = (x,z,y=Infinity) => {
    const tai=taixue.deck(x,z);
    const water=tai==null ? null : w.lake(x,z);
    if (tai!=null && (water==null || y>=water+.45)) return tai;
    return Math.abs(z - 684.52) < 2.47 && Math.abs(x + 387.46) < 14.36
        ? 2.75 * (1 - ((x + 387.46) / 14.36) ** 2)
        : Math.abs(z - 520) < 2.5 && x >= 151 && x <= 187
          ? Math.sin(((x - 151) * Math.PI) / 36) * 0.62
          : null;
  };
  w.bridgeHeight = (x, z, y) => w.flagCourt.height(x,z) ?? w.parkingAt(x,z,y)?.floor ?? w.deck(x, z, y) ?? w.conference.floor(x, z) ?? (w.land(x, z) + w.ramp(x, z, y));
  w.drape = (g) => {
    g.traverse((m) => {
      if (!m.isMesh) return;
      let a = m.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        let x = a.getX(i),
          z = a.getZ(i);
        a.setY(
          i,
          a.getY(i) + w.land(x, z) + w.ramp(x, z),
        );
      }
      m.geometry.computeVertexNormals();
    });
  };
  const grass = pavement(new T.MeshLambertMaterial({map:surface('#83a45b',0,0,47)}),'grass');
  let offset=0;
  const tiles = new Map(), tileKey = (i, j) => i + 32 * j;
  for (let x = -1152; x < 1152; x += 128)
    for (let z = -384; z < 1792; z += 128) {
      let fine = w.waters.some((b) =>
        b.pts.some(([u, v]) => Math.abs(x + 64 - u) < 150 && Math.abs(z + 64 - v) < 150),
      );
      const garage =
        w.market.flights.some(({rect:[l,f,r,d]})=>x<r&&x+128>l&&z<d&&z+128>f) ||
        w.parkingDecks.some(d=>{const [u,v]=d.local(x+64,z+64);return Math.abs(u)<71&&v>-67&&v<d.front+67;});
      const civic = (Math.abs(x+64-w.conference.px)<=92 && Math.abs(z+64-w.conference.pz)<=92) ||
        (Math.abs(x+64-w.conference.x)<=w.conference.radius+67 && Math.abs(z+64-w.conference.z)<=w.conference.radius+67);
      const bowl=w.flagCourt.bowl;
      const lower=Math.abs(x+64-bowl.x)<104&&Math.abs(z+64-bowl.z)<104;
      const plaza = lower || civic || taixue.area(x+64,z+64,65);
      const libraryCut = x<librarySouthBounds.r && x+128>librarySouthBounds.l && z<librarySouthBounds.s && z+128>librarySouthBounds.n;
      const bankWalk=x===128&&z===256; // road 372 crosses the shoreline grid diagonally
      let n = bankWalk || garage || plaza || libraryCut ? 128 : fine ? 64 : 32,
        geo = new T.PlaneGeometry(128, 128, n, n);
      geo.rotateX(-Math.PI / 2);
      let a = geo.attributes.position,
        uv = geo.attributes.uv;
      for (let i = 0; i < a.count; i++) {
        let u = x + 64 + a.getX(i),
          v = z + 64 + a.getZ(i);
        const saved=snapshot?.levels[offset++];
        a.setY(i, Number.isFinite(saved)?saved:w.land(u,v)-.09);
        uv.setXY(i, u / 6, v / 6);
      }
      if (garage || libraryCut || civic || lower) {
        const indices = [],
          src = geo.index.array;
        for (let j = 0; j < src.length; j += 3) {
          const u = x + 64 + (a.getX(src[j]) + a.getX(src[j + 1]) + a.getX(src[j + 2])) / 3;
          const v = z + 64 + (a.getZ(src[j]) + a.getZ(src[j + 1]) + a.getZ(src[j + 2])) / 3;
          if(lower && (u-bowl.x)**2+(v-bowl.z)**2 < (bowl.radius+1.25)**2)continue;
          if (!librarySouthCut(u,v) && (!civic || !w.conference.cutout(u,v)) && (!garage || (!w.entry(u, v) && !w.garageCut(u,v))))
            indices.push(src[j], src[j + 1], src[j + 2]);
        }
        geo.setIndex(indices);
      }
      tiles.set(tileKey(x / 128, z / 128), { n, a, geo });
      let m = put(w.scene, geo, grass, x + 64, 0, z + 64);
      tiles.get(tileKey(x/128,z/128)).mesh=m;
      m.castShadow = false;
      w.chunks.push([m, x + 64, z + 64, 530]);
    }
  if(!snapshot)void saveTerrain(shore,tiles);
  // Match fine border vertices to the visible coarse edge at each LOD change.
  for (const [id, { n, a, geo }] of tiles) {
    for (const [side, start, stride] of [
      [-1, 0, n + 1], [1, n, n + 1], [-32, 0, 1], [32, n * (n + 1), 1],
    ]) {
      const other = tiles.get(id + side);
      if (!other || other.n >= n) continue;
      const step = n / other.n;
      for (let i = 1; i < n; i++) {
        const t = i % step;
        if (!t) continue;
        const j = start + (i - t) * stride;
        a.setY(j + t * stride, T.MathUtils.lerp(a.getY(j), a.getY(j + step * stride), t / step));
      }
    }
    geo.computeVertexNormals();
  }
  // The lake mask and shore bands are discrete. Query the same two triangles
  // drawn by PlaneGeometry, not the raw mask at each physics substep.
  const rawLand = w.land;
  w.land = (x, z) => {
    const i = Math.floor(x / 128), j = Math.floor(z / 128);
    const tile = tiles.get(tileKey(i, j));
    if (!tile) return rawLand(x, z);
    const { n, a } = tile;
    const u = (x / 128 - i) * n, v = (z / 128 - j) * n;
    const col = Math.min(n - 1, Math.floor(u)), row = Math.min(n - 1, Math.floor(v));
    const s = u - col, t = v - row, k = row * (n + 1) + col;
    const right = a.getY(k + 1), down = a.getY(k + n + 1);
    return 0.09 + (s + t <= 1
      ? a.getY(k) * (1 - s - t) + right * s + down * t
      : a.getY(k + n + 2) * (s + t - 1) + right * (1 - t) + down * (1 - s));
  };
  softGround(w,tiles,tileKey);
  const g = group(w.scene);
  for (let i = 0; i < 90; i++) {
    let x = 151 + i * 0.4,
      y = w.deck(x, 520);
    box(g, i % 2 ? 0xac794c : 0xbb8957, x, y - 0.08, 520, 0.39, 0.18, 5);
    for (let s of [-1, 1]) {
      box(g, 0x734732, x, y + 1, 520 + s * 2.34, 0.42, 0.11, 0.12);
      if (i % 5 === 0) box(g, 0x583e2e, x, y + 0.38, 520 + s * 2.34, 0.15, 1.3, 0.15);
    }
  }
  for (let s of [-1, 1]) w.block(169, 520 + s * 2.34, 36, 0.15);
  bake(g);
}
