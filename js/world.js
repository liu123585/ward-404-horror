import {shellWindows,iceCover,wet} from './campus-light.js';
import { waterHouse } from './jing-water-house.js';
import { splitFarmGroup, splitFarmRoad, farmShell, farmPortal } from './farm-buildings.js';
import { jingNewFootprints, renderJingNewDorm } from './jing-dorm-new.js';
import { campusMonuments } from './campus-monuments.js';
import { qinWaterfowl } from './qin-waterfowl.js';
import { clinicWing } from './campus-detail.js';
import { streets, exterior, wayfinding } from './streets.js';
import { crossings, waterEdges } from './crossings.js';
import { perimeter } from './perimeter.js';
import { restBenches } from './rest-benches.js';
import { shaftBlocked } from './lifts.js';
import { terrain } from './terrain.js';
import { courts } from './courts.js';
import { buildHall, vertical, linkGap } from './halls.js';
import { district } from './district.js';
import { T, box, cyl, rod, put, tile, sign, group, bake, canvas, mat, surface, rnd, clamp } from './kit.js';
import { details } from './details.js';
import { roads, prepareRoadClearance } from './landscape.js';
import { gateway, library, plaza, arch } from './landmarks.js';

// Source file lacks CRS/scale metadata. Fit to the two carriageways at road 342.
// Local +Z points into the campus. Keep this calibration separate from raw OSM.
export const tilt = Math.atan(0.183),
  scale = 2.5;
const co = Math.cos(tilt),
  si = Math.sin(tilt);
export function project([x, z]) {
  x += 7.12;
  z += 324.07;
  return [scale * (co * x - si * z), scale * (si * x + co * z)];
}
const rectangle = ([l,f,r,d]) => [[l,f],[r,f],[r,d],[l,d]];
const bounds = (pts) => [
  Math.min(...pts.map((p) => p[0])),
  Math.min(...pts.map((p) => p[1])),
  Math.max(...pts.map((p) => p[0])),
  Math.max(...pts.map((p) => p[1])),
];
function inside(pts, x, z) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = pts[i],
      [c, d] = pts[j];
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
function segmentDistance(x, z, a, b, c, d) {
  const dx = c - a,
    dz = d - b,
    t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(x - a - t * dx, z - b - t * dz);
}
function facade(brick, dorm, coat, trim) {
  // Keep paint variation independent of world generation and tree placement.
  let seed=72893;
  const grain=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  return canvas(1024, 512, (g, W, H) => {
    const fill = (c, x, y, w, h) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const color=parseInt(coat.slice(1),16);
    // Fine mineral flecks and a soft recess below the projecting floor band.
    const pixels=g.createImageData(W,H),data=pixels.data;
    for(let i=0;i<data.length;i+=4){
      const v=(grain()+grain()-1)*17;
      data[i]=(color>>16)+v;data[i+1]=((color>>8)&255)+v;
      data[i+2]=(color&255)+v;data[i+3]=255;
    }
    g.putImageData(pixels,0,0);
    // Canvas textures are downscaled on touch devices. Keep both window bays.
    g.scale(W/1024,H/512);
    W=1024; H=512;
    const shade=g.createLinearGradient(0,34,0,104);
    shade.addColorStop(0,'#261c1944');
    shade.addColorStop(1,'#261c1900');
    fill(shade,0,34,W,70);
    fill(trim,0,466,W,46);
    const r = brick ? 9 : 64;
    for (let j = 0; j < H; j += r)
      for (let i = -((j / r) % 2) * r; i < W; i += r * 2)
        fill('rgba(20,17,20,' + grain() * (brick ? .115 : .048) + ')', i, j, r * 2 - 1, r - 1);
    fill('#938f89', 0, 0, W, 34);
    fill('#e2dfd5', 0, 0, W, 18);
    for (let x = 0; x < W; x += 512) {
      fill('#282d37', x + 69, 90, 374, 306);
      fill('#e5e4d9', x + 76, 97, 360, 290);
      for (let j = 0; j < 3; j++) {
        const a = x + 85 + j * 116,
          sky = g.createLinearGradient(0, 102, 0, 380);
        sky.addColorStop(0, '#284257');
        sky.addColorStop(0.55, '#7694aa');
        sky.addColorStop(1, '#415564');
        fill(sky, a, 106, 106, 272);
        fill('#c7d0ce', a, 193, 106, 8);
        fill('#ffffff36', a + 1, 201, 9, 177);
      }
      fill('#d7d4c3', x + 55, 389, 401, 19);
      const sill=g.createLinearGradient(0,408,0,451);
      sill.addColorStop(0,'#33292077');
      sill.addColorStop(1,'#33292000');
      fill(sill,x+61,408,397,43);
      fill('#fff8eb99',x+55,389,401,4);
      if (dorm) {
        fill('#606263', x, 274, 512, 12);
        for (let i = 2; i < 510; i += 27) fill('#525457', x + i, 282, 6, 158);
        fill('#e5dcca', x, 430, 512, 59);
      }
    }
  });
}
const walls = [
  [false,false,'#ded3bf','#aa9982'],[false,false,'#c8d0cf','#889a9f'],
  [false,false,'#d5c1ab','#a77e67'],[false,false,'#deded3','#999f90'],
  [true,false,'#b17258','#894f40'],[true,false,'#995747','#75483c'],
  [true,true,'#b6705c','#885446'],[true,true,'#bd8768','#96674e']
].map(args=>shellWindows(new T.MeshLambertMaterial({map:facade(...args),side:T.DoubleSide})));
function wallFor(b){
  const [x,z]=b.pts[0];
  const id=Math.abs(Math.imul(Math.round(x),31)+Math.round(z));
  return walls[/[嘉乾菁]园/.test(b.name)?6+id%2:b.style==='brick'?4+id%2:id%4];
}
function shell(g, b) {
  const { pts, h } = b,
    p = [],
    uv = [],
    n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i],
      [a, d] = pts[(i + 1) % n],
      l = Math.hypot(a - x, d - z);
    if (l < 0.05) continue;
    const u = Math.max(0.5, Math.round(l / 3.8) * 0.5),
      v = b.floors ?? Math.round(h / 3.55);
    p.push(x, 0, z, a, 0, d, a, h, d, x, 0, z, a, h, d, x, h, z);
    uv.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  put(g, geo, wallFor(b), 0, 0, 0);
  const roof = new T.ShapeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))));
  roof.rotateX(-Math.PI / 2);
  put(g, roof, b.roofColor??0x969997, 0, h, 0);
}
// Rounded circuit with constant-width lanes. All offsets (including the map,
// checkpoints, kerbs and pavement) share the same centreline and normals.
// Clockwise in game coordinates from the southern midpoint towards the east.
function paradeLoop(x,z,a,b,r,width){
  const u=a-r, v=b-r, arc=r*Math.PI/2, q=u+arc+v;
  const outline=(t,offset=0)=>{
    const turns=((t%1)+1)%1*4, quadrant=Math.floor(turns)%4;
    let d=(quadrant%2 ? quadrant+1-turns : turns-quadrant)*q, px,pz;
    if(d<u){px=d;pz=b+offset;}
    else if(d<u+arc){
      const theta=(d-u)/r;
      px=u+(r+offset)*Math.sin(theta);
      pz=v+(r+offset)*Math.cos(theta);
    }else{px=a+offset;pz=q-d;}
    return [x+(quadrant<2?px:-px),z+(quadrant===0||quadrant===3?pz:-pz)];
  };
  const path=offset=>Array.from({length:161},(_,i)=>outline(i/160,offset));
  // Signed distance is negative on the island. Avoid a polygon walk per footstep.
  function distance(px,pz){
    const dx=Math.abs(px-x)-u,dz=Math.abs(pz-z)-v;
    return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz))-r;
  }
  return {x,z,a,b,width,outline,path,distance,loop:path(0)};
}

const teachingOneZ = 660;
export class Campus {
  constructor(scene, d, pois) {
    this.scene = scene;
    this.chunks = [];
    this.blocks = [];
    this.stops = [];
    this.services = [];
    this.jiaMilk = d.pois[3];
    this.pois = pois;
    this.flag = pois.find((p) => p.name.endsWith('-国旗广场'));
    this.tea = pois.find((p) => p.zone === 'tea');
    // Ender HAUST-Kaiyuan M7, local N-S offsets: flag 0, ding +134.59,
    // 公教1 +158.74. Fit between our flag pin and the first teaching hall.
    // Game spacing allows a clear path alongside the stone terrace.
    this.dingZ = Math.round(this.flag.z + (teachingOneZ - this.flag.z) * 134.59 / 158.74);
    this.dingSquare = {a:10.5, b:36, lane:17};
    this.roads = d.roads.map((r) => ({ ...r, w: r.w * scale, pts: r.pts.map(project) }));
    // Ender HAUST-Kaiyuan M7 (sources-v1, CC BY 4.0), game axes aligned
    // along the flag-to-Ding line. Road cross sections at the flag are
    // approx. -75/+91 east-west and -75/+72 north-south. Fit a rounded
    // circuit to those offsets. Corner radii and feeder curves are estimates.
    const {x:fx,z:fz}=this.flag;
    const ring=this.flagRing=paradeLoop(fx+6,fz-2,83,74,40,12);
    ring.walk=2.94; // Keep the south pavement clear of all six M7 treads.
    const {lane}=this.dingSquare;
    const north=ring.north=[[-13,ring.z-ring.b],[13,ring.z-ring.b]];
    const south=ring.south=[[-lane,ring.z+ring.b],[lane,ring.z+ring.b]];
    const west=[ring.x-ring.a,ring.z+31], east=[ring.x+ring.a,ring.z+27];
    ring.ports=[...north,...south,west,east];
    // Rejoin the existing road graph around the new teaching footprints.
    // Retain road IDs for traffic and keep the classroom entrances clear.
    const paths=this.roads, elbow=[-234,688],westWalk=[-373,741];
    paths[291].pts=[...paths[291].pts.slice(0,2),[-53,741],[-54,715],[-164,715],[-174,741],[-234,741],westWalk,[-375,794],[-369,821],...paths[291].pts.slice(-3)];
    paths[294].pts[0]=[-369,821];
    paths[295].pts=[elbow,[-234,634],paths[295].pts.at(-1)];
    paths[297].pts=[elbow,[-234,741]];
    paths[298].pts=[elbow,[-174,688],[-56,689],[-54,715]];
    paths[396].pts=[paths[396].pts[0],[-375,723],westWalk];
    paths[398].pts=[...paths[398].pts.slice(0,5),[-270,686],elbow];
    paths[433].pts=[];
    this.roads.push({w:ring.width,pts:ring.loop,flagLoop:true});
    // Replace old loop legs without renumbering indexed bridge/traffic paths.
    for (const id of [274,275,277,278,279,299,300,375]) this.roads[id].pts=[];
    this.roads[76].pts.splice(-1,1,north[0]);
    this.roads[77].pts[0]=north[1];
    this.roads[68].pts.splice(-2,2,west);
    this.roads[66].pts.push(east);
    this.roads[426].pts.splice(4,2,[92,443],[93,531],[89,561]);
    this.roads[276].pts.shift();
    for(const [i,id] of [374,52].entries()){
      const joint=[south[i][0],this.dingZ-40];
      this.roads[id].pts=[south[i],joint];
      this.roads[57+i].pts=[joint,[joint[0],776]];
    }

    // M7 object group 26. The lower circle meets the west and south
    // sides of the raised flag court. A broad intermediate landing breaks
    // the six arcs. The same overlapping slabs drive rendering and walking.
    const half=22.16, deck=3.66, tread=.37, flight=1.64, bed=9.1, offset=12;
    const beds=[[-offset,-offset],[-offset,offset],[offset,-offset],[offset,offset]];
    const bowl={x:fx-29.95,z:fz+27.08,get radius(){return this.radii[0];},
      radii:[35.88,34.96,34.04,31.63,30.71,29.79],rise:.17,
      apron:38.9,run:.46,steps:6};
    const dropAt=(x,z)=>{
      const u=fx-x,v=z-fz;
      const r=Math.hypot(x-bowl.x,z-bowl.z);
      let count=0;
      for(const edge of bowl.radii)if(r<edge)count++;
      // Two orthogonal straight flights meet in a stepped square corner.
      if(count&&u>=-10&&v>=-14)
        count=Math.min(count,Math.max(0,Math.ceil((Math.max(u,v)-half)/bowl.run)));
      return count*bowl.rise;
    };
    // Group 26: the sandstone shoulders are 3.12 m deep, with four pairs
    // of openings. Use the same footprints for the mesh and ground queries.
    const shoulders=[];
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        shoulders.push([s*20.6,t*13.82,3.12,16.68]);
        shoulders.push([s*12.26,t*20.6,13.56,3.12]);
      }
      shoulders.push([s*20.6,0,3.12,4.82],[0,s*20.6,4.82,3.12]);
    }
    this.flagCourt={shoulders,half,deck,tread,flight,beds,bed,bowl,dropAt,height:(x,z)=>{
      const dx=Math.abs(x-fx), dz=Math.abs(z-fz);
      if(dx>96||dz>84)return null;
      const side=ring.distance(x,z)+ring.width/2;
      if(side>0)return null;
      const d=Math.max(dx,dz),level=this.land(fx,fz);
      if(d<=deck)return level+.78;
      if(d>=19.04&&d<=half&&shoulders.some(([a,b,u,v])=>
        Math.abs(x-fx-a)<=u/2&&Math.abs(z-fz-b)<=v/2))return level+.47;
      if(d<deck+4*tread&&Math.min(dx,dz)<=flight)
        return level+.78-.17*Math.floor((d-deck)/tread);
      if(side>=-ring.walk)return level+.12;
      if(d<=half || (dx<=5&&z<fz) || (dz<=5&&x>fx))return level+.10;
      if(Math.hypot(x-bowl.x,z-bowl.z)<=bowl.apron)return level+.10-dropAt(x,z);
      return level;
    }};
    this.roads[301].pts.shift();
    this.roads[339].pts.push([-lane,625]);
    this.roads[303].pts.unshift([lane,622]);
    this.roads[302].pts.push([lane,this.roads[302].pts.at(-1)[1]]);
    // Tie each gate to the nearest in-game road, rather than ending on a lawn.
    this.roads[25].pts = [[-525,120],[-525,152],[-525,234]];
    this.roads[26].pts.unshift([-525,152]);
    this.roads[5].pts.at(-1)[1] = 1470;
    this.roads[246].pts[0] = [-165,1470];
    this.roads[247].pts = [[-187,1470],[-165,1470],[-140,1470]];
    this.roads[318].pts = [[-140,1526],[-140,1470],[-140,1399]];
    this.roads.push({w:14,pts:[[-1028,935],[-952,935],[-936,941]]});
    // Perimeter carriageways remain on their respective sides of the west gate.
    this.roads[119].pts.splice(-2,2,[-1008,950],[-1002,995],[-932,1027]);
    this.roads[138].pts=[];
    this.roads[139].pts=[];
    this.roads[177].pts=[];
    this.roads[178].pts=[];
    this.roads[0].pts.splice(2,1,[-974,859],[-981,828]);
    this.segments = [];
    for (const r of this.roads)
      for (let i = 1; i < r.pts.length; i++) this.segments.push([...r.pts[i - 1], ...r.pts[i], r.w * 0.5]);
    this.waters = d.waters.map((r) => ({ ...r, pts: r.pts.map(project) }));
    this.buildings = d.buildings.map((b) => ({
      ...b,
      pts: b.pts.map(project),
      // Normalize existing source numbers only (B104/105/125/189/190). Never infer a college from a number.
      name: (b.name === '肿瘤大楼' ? '河南科技大学第一附属医院（开元院区）' : b.name)
        .replace(/^河南科技大学开元会议中心$/, '会议中心')
        .replace(/^浴池$/, '乾园浴池')
        .replace(/^茶水房$/, '菁园热水房')
        .replace(/^工科(\d)$/, '工科$1号楼')
        .replace(/^([菁乾]园\d+)$/, '$1号楼'),
      c: project([b.cx, b.cz]),
    }));
    this.buildings = this.buildings.flatMap(b=>b.name==='农、林、动科学院' ? splitFarmGroup(b) : [b]);
    splitFarmRoad(this.roads,this.segments,this.buildings);
    this.buildings.push(...jingNewFootprints());
    // School campus plan, attachment 5: 工科② is east across the avenue from ①,
    // and north of ④. Two west-facing recesses separate its three wings.
    // The missing contour is registered against roads 234/69/236 (scene units).
    const l=522, r=598, n=619, s=700, spine=581, middle=546;
    const entryHall=[l,n,r,642];
    this.buildings.push({
      name:'工科2号楼', c:[(l+r)/2,(n+642)/2], style:'stone', h:22.4, floors:6,
      floorSource:'campusGuide', heightStatus:'estimate', layoutPending:true, estimated:true,
      entryHall,
      pts:[[l,n],[r,n],[r,s],[l,s],[l,680],[spine,680],[spine,667],
        [middle,667],[middle,654],[spine,654],[spine,642],[l,642]],
      closedWings:[[spine,642,r,680],[middle,654,spine,667],[l,680,r,s]],
    });
    // The small detached mass south of 工科6 is separately outlined on the
    // plan. Its name, height and use are unverified; it is not 工科2.
    const detached=[412,778,454,797];
    this.buildings.push({
      name:'', c:[433,787.5], pts:rectangle(detached), style:'stone', h:10.9,
      heightStatus:'estimate', estimated:true, exteriorOnly:true,
    });
    this.linkGap = linkGap;
    this.routes = [];
    this.props = [];
    this.zones = [];
    this.steps = [];
    this.doors = [];
    this.lifts = [];
    this.shafts = new Map();
    this.running = new Set();
    this.anim = [];

    // Register the north short block and south long block against the same
    // road anchors as the walkthrough. Keep the game's surveyed street clearances.
    const northShort=this.buildings.find(b=>b.name==='嘉园8号楼'&&b.c[1]<315);
    if(northShort)northShort.name='嘉园5号楼';
    this.buildings.push({
      name: northShort?'嘉园8号楼':'嘉园5号楼',
      c: [-684, 428],
      h: 19,
      floors: 6,
      heightStatus: 'estimate',
      pts: [
        [-738, 417],
        [-630, 417],
        [-630, 439],
        [-738, 439],
      ],
      estimatedDorm: true,
    });
    // Procurement locates the group southeast of the sports grounds, not the
    // precise openings or footprints shown in this mock-up.
    for(const [j,z] of [709,731,753].entries()) {
      const x=-846,name='嘉园'+(17+j)+'号楼';
      this.buildings.push({name,c:[x,z],h:22,floors:6,estimatedDorm:true,layoutPending:true,
        heightStatus:'estimate',pts:[[x-26,z-6],[x+26,z-6],[x+26,z+6],[x-26,z+6]]});
    }
  }
  async assemble(d, dem, stage) {
    // The retail frontage replaces the generic blocks that spanned the entire street.
    this.buildings = this.buildings.filter((b) => {
      const [l, f, r, d] = bounds(b.pts);
      return b.name || !(f < 78 && d > -304 && l < -501 + 0.403 * (d - 64) && r > -549 + 0.403 * (f - 64));
    });
    this.tilt = tilt;
    waterEdges(this);
    terrain(this, dem);
    const bridgeStart=this.scene.children.length;
    crossings(this);
    const bridgeRoots=this.scene.children.slice(bridgeStart);
    this.water();
    const structureStart=this.scene.children.length;
    await stage(55, '正在构建校园建筑与连廊…');
    // Site builders append through block(), oriented() and direct polygon
    // pushes. Index the whole new suffix before each placement query.
    this.cells=new Map();
    let indexed=0;
    this.flushBlocks=()=>{
      while(indexed<this.blocks.length){
        const b=this.blocks[indexed++];
        for(let x=Math.floor((b[0]-1)/24);x<=Math.floor((b[2]+1)/24);x++)
          for(let z=Math.floor((b[1]-1)/24);z<=Math.floor((b[3]+1)/24);z++){
            const k=x+128*z;
            if(!this.cells.has(k))this.cells.set(k,[]);
            this.cells.get(k).push(b);
          }
      }
    };
    await this.build(stage);
    await stage(65, '正在连接教学区和生活区…');
    this.jingNewDorm = renderJingNewDorm(this);
    gateway(this);
    await stage(66, '正在构建图书馆…');
    library(this);
    await stage(66.5, '正在铺设广场石材…');
    plaza(this);
    arch(this);
    await stage(67, '正在构建运动场…');
    courts(this);
    await stage(68, '正在布置店铺和场馆…');
    this.shops();
    clinicWing(this);
    details(this);
    await stage(69, '正在布置校门和街区…');
    district(this);
    perimeter(this);
    vertical(this);
    await stage(71, '正在布置校园地标…');
    campusMonuments(this);
    this.structureRoots=this.scene.children.slice(structureStart).concat(bridgeRoots);
    for(const root of this.structureRoots){
      root.traverse(m=>{
        if(!m.isMesh||!m.material?.userData?.board)return;
        m.updateWorldMatrix(true,false);
        const a=m.matrixWorld.elements,x=a[12],y=a[13],z=a[14],width=Math.hypot(a[0],a[2]),h=Math.abs(a[5]);
        if(width<1||h<.28||y-this.land(x,z)<2.4)return;
        this.oriented(x,z,Math.atan2(-a[2],a[0]),width,.24,y+h/2,y-h/2);
      });
    }
    prepareRoadClearance(this);
    await stage(72, '正在铺设道路与林荫绿带…');
    streets(this);
    await stage(79, '正在布置绿化与路标…');
    wayfinding(this);
    roads(this);
    this.flushBlocks();
    this.flushBlocks=null;
    restBenches(this);
    qinWaterfowl(this);
  }
  block(x, z, w, d, top, bottom) {
    this.blocks.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, null, top, bottom]);
  }
  // Keep thin angled rails and curved facades precise: the bounding
  // rectangle is only a spatial index, never the final collision shape.
  oriented(x, z, angle, width, depth, top=null, bottom=null) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const pts = [[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j]) =>
      [x + (c*i*width + s*j*depth)/2, z + (c*j*depth - s*i*width)/2]);
    this.blocks.push([...bounds(pts), pts, top, bottom, {x,z,c,s,a:width/2,b:depth/2}]);
  }
  surfaceAt(x,z,y){
    if(this.parkingAt?.(x,z,y))return 'asphalt';
    if(this.deck(x,z,y)!=null||this.flagCourt.height(x,z)!=null)return 'tile';
    // Stone slabs from librarySouth, gateway and the peony court.
    const garden=this.peonySquare;
    if((x>=-240&&x<=-44&&z>=18.5&&z<=207.5)||
       (Math.abs(x)<=59&&Math.abs(z+19)<=33.5)||
       (garden&&Math.abs(x-garden.x)<garden.a&&Math.abs(z-garden.z)<garden.b))return 'tile';
    if(Math.abs(this.flagRing.distance(x,z))<=this.flagRing.width/2)return 'asphalt';
    return this.pavingAt?.(x,z)??'grass';
  }
  onRoad(x, z, r = 0) {
    if(this.roadClearanceAt?.(x,z))return false;
    // Broad phase for repeated building / planting queries. Farm splits and
    // parking additions change the segment count during assembly.
    const cell=48, segments=this.segments;
    if(this.roadGridSize!==segments.length){
      const grid=this.roadGrid=new Map();
      for(const seg of segments){
        const [a,b,c,d,w]=seg;
        for(let i=Math.floor((Math.min(a,c)-w)/cell);i<=Math.floor((Math.max(a,c)+w)/cell);i++)
          for(let j=Math.floor((Math.min(b,d)-w)/cell);j<=Math.floor((Math.max(b,d)+w)/cell);j++){
            const key=i*65536+j;
            if(!grid.has(key))grid.set(key,[]);
            grid.get(key).push(seg);
          }
      }
      this.roadGridSize=segments.length;
    }
    const reach=Math.max(0,r);
    for(let i=Math.floor((x-reach)/cell);i<=Math.floor((x+reach)/cell);i++)
      for(let j=Math.floor((z-reach)/cell);j<=Math.floor((z+reach)/cell);j++){
        const bucket=this.roadGrid.get(i*65536+j);
        if(!bucket)continue;
        for(const [a,b,c,d,w] of bucket)
          if(x>Math.min(a,c)-w-r && x<Math.max(a,c)+w+r &&
             z>Math.min(b,d)-w-r && z<Math.max(b,d)+w+r &&
             segmentDistance(x,z,a,b,c,d)<w+r)return true;
      }
    return false;
  }
  solid(x, z, r = 0.38, ignoreWater = false, y = -100) {
    const parking = this.parkingAt?.(x,z,y);
    if (parking) return this.parkingBlocked(parking,x,z,r);
    const boDoor=this.boyuan?.frontDoor;
    if(boDoor && !this.masonry?.collapsed(this.boyuan.x,this.boyuan.z) && !this.visitPass && Math.abs(x-boDoor.x)<boDoor.half+.22+r &&
        Math.abs(z-boDoor.z)<.27+r && y<this.boyuan.y+3.52) return true;
    if (shaftBlocked(this,x,z,r,y)) return true;
    if (this.classDoorBlocked?.(x,z,y,r)) return true;
    if (this.below?.({ x, z, y })) return this.marketBlocked(x,z,r);

    if (x < -1030 || x > 900 || z < -303 || z > 1680) return true;
    if(this.masonry?.open(x,z,y,r))return false;
    y+=this.masonry?.offset(x,z)??0;
    this.flushBlocks?.();
    for (const [a, b, c, d, p, top, bottom, oriented, panels] of this.cells && r <= 1
      ? this.cells.get(Math.floor(x / 24) + 128 * Math.floor(z / 24)) || []
      : this.blocks)
      if (
        (top == null || y < top) && (bottom == null || y >= bottom) &&
        x + r > a &&
        x - r < c &&
        z + r > b &&
        z - r < d &&
        (!panels || panels[0].visible || panels[1].visible) &&
        (oriented ?
          Math.abs((x - oriented.x) * oriented.c - (z - oriented.z) * oriented.s) <= oriented.a + r &&
          Math.abs((x - oriented.x) * oriented.s + (z - oriented.z) * oriented.c) <= oriented.b + r :
          !p ||
          inside(p, x, z) ||
          inside(p, x + r, z) ||
          inside(p, x - r, z) ||
          inside(p, x, z + r) ||
          inside(p, x, z - r))
      )
        return true;
    return false;
  }
  water() {
    const map = canvas(512, 512, (g) => {
      g.fillStyle = '#438785';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3300; i++) {
        g.fillStyle = rnd() < 0.5 ? '#defaf63e' : '#124e5e40';
        g.fillRect(rnd() * 512, rnd() * 512, 4 + rnd() * 37, 1 + rnd() * 2);
      }
    });
    // Use the swim polygons (including islands) to paint a shallow margin.
    // This is a colour falloff only, never a second collision or height map.
    const margin=document.createElement('canvas');
    margin.width=1152; margin.height=1050;
    const ctx=margin.getContext('2d');
    ctx.fillStyle='#000';ctx.fillRect(0,0,1152,1050);
    ctx.scale(.5,.5);ctx.translate(1152,320);
    ctx.lineJoin='round';
    for(const water of this.waters){
      ctx.beginPath();
      for(const [first,...points] of [water.pts,...water.holes??[]]){
        if(!first)continue;
        ctx.moveTo(...first);
        for(const point of points)ctx.lineTo(...point);
        ctx.closePath();
      }
      for(const [width,color] of [[13,'#222'],[8,'#555'],[4,'#aaa'],[2,'#eee']]){
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
      }
    }
    const bank=new T.CanvasTexture(margin);
    bank.flipY=false;
    const clock={value:0};
    this.anim.push((x,z,t)=>{clock.value=t});
    const lakeMaterial=new T.MeshPhongMaterial({map,shininess:86,specular:0x8f9999});
    lakeMaterial.onBeforeCompile=shader=>{
      shader.uniforms.uBank={value:bank};
      shader.uniforms.uClock=clock;
      shader.uniforms.uIce=iceCover;
      shader.uniforms.uRain=wet;
      shader.vertexShader='varying vec2 lakeXZ;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n lakeXZ=position.xz;');
      shader.fragmentShader='varying vec2 lakeXZ; uniform sampler2D uBank; uniform float uClock,uIce,uRain;\n'+
        shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 p=lakeXZ*.049;
          float swell=sin(p.x*5.+p.y*12.+uClock)*.027;
          p+=vec2(swell,.017*cos(p.x*14.-uClock)+swell);
          vec2 drift=vec2(.019,.011)*uClock;
          float waveA=texture2D(map,p*vec2(.71,2.02)+drift).g;
          float waveB=texture2D(map,mat2(.58,.82,-.82,.58)*p*vec2(.88,1.42)-drift.yx).g;
          float shoal=texture2D(uBank,(lakeXZ+vec2(1152.,320.))/vec2(2304.,2100.)).r;
          vec3 deep=vec3(.036,.139,.144);
          vec3 reed=vec3(.168,.243,.169);
          diffuseColor.rgb*=mix(deep,reed,shoal)*(.84+.36*(waveA+waveB));
        `).replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          vec3 waves=mat3(viewMatrix)*vec3(waveA-.235,0.,waveB-.235);
          if(uIce>.5){
            vec2 cell=lakeXZ*.46;
            vec2 warp=vec2(sin(cell.y*2.3+sin(cell.x)),cos(cell.x*1.64+cell.y*.36));
            vec2 edge=abs(fract(cell+.068*warp)-.5);
            float seam=smoothstep(.486,.499,max(edge.x,edge.y));
            float frost=texture2D(map,lakeXZ*.09).g;
            float milky=texture2D(map,lakeXZ*.015).g;
            diffuseColor.rgb=mix(vec3(.18,.36,.48),vec3(.74,.86,.92),clamp(.15+milky+.41*shoal+.41*frost,0.,1.));
            diffuseColor.rgb+=vec3(.24)*seam*smoothstep(.14,.36,frost);
            normal=normalize(normal+mat3(viewMatrix)*vec3(.018*warp.x,0.,.018*warp.y));
          }else{
            normal=normalize(normal+(.58+uRain*.94)*waves);
            diffuseColor.rgb*=1.-uRain*.31;
            if(uRain>0.){
              vec2 drop=lakeXZ*1.78;
              float age=fract(uClock*1.86+fract(sin(dot(floor(drop),vec2(12.4,53.7)))*498.2));
              float ring=1.-smoothstep(.008,.035,abs(length(fract(drop)-.5)-age*.49));
              diffuseColor.rgb+=vec3(.18)*uRain*ring*(1.-age);
            }
          }
          float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.52,.63),.65*grazing*grazing);
        `);
    };
    for (const w of this.waters) {
      const points=pts=>pts.map(([x,z])=>new T.Vector2(x,-z));
      const shape=new T.Shape(points(w.pts));
      shape.holes=(w.holes??[]).map(pts=>new T.Path(points(pts)));
      const geom=new T.ShapeGeometry(shape);
      geom.rotateX(-Math.PI / 2);
      const grade=typeof w.level==='function';
      if(grade){
        const a=geom.attributes.position;
        for(let i=0;i<a.count;i++)a.setY(i,w.level(a.getX(i)));
        geom.computeVertexNormals();
      }
      const level=grade?0:w.level??(!w.schematic&&w.pts[0][1]>840?1.6:-1.65);
      let lake=put(this.scene,geom,lakeMaterial,0,level,0);
      lake.userData.waterKY=true;lake.userData.slopeKY=grade;lake.castShadow = false;
    }
  }
  async build(stage) {
    const groups = new Map();
    let last=performance.now(),done=0;
    for (let b of this.buildings) {
      if(performance.now()-last>175){
        await stage(55+Math.floor(9*done/this.buildings.length),
          '正在构建校园建筑　'+done+' / '+this.buildings.length);
        last=performance.now();
      }
      done++;
      if (b.photoDorm) continue; // bespoke east/west elevations; do not overlay generic walls
      const [x, z] = b.c,
        ix = Math.round(x / 190),
        iz = Math.round(z / 190),
        key = ix + ':' + iz;
      if (!groups.has(key)) groups.set(key, group(this.scene));
      const g = group(groups.get(key), 0, b.level, 0);
      if (b.name.includes('医院')) {
        this.block(625, 1080, 142, 34,b.level+(b.h||32));
        continue;
      }
      if(b.name==='菁园热水房'){waterHouse(this,g,b);continue;}
      if(b.farmId) {
        if(b.farmId===2){
          const [l,f,r,d]=bounds(b.pts), cx=(b.pts[3][0]+b.pts[4][0])/2;
          // Clip each broad-phase bound but keep polygon tests in the side yards.
          this.blocks.push([l,f,cx-2.32,d,b.pts,b.level+b.h],[cx+2.32,f,r,d,b.pts,b.level+b.h],
            [cx-2.32,f,cx+2.32,d,b.pts,b.level+b.h,b.level+3.19]);
        }else this.blocks.push([...bounds(b.pts),b.pts,(b.level??0)+(b.h||12)]);
        farmShell(this,g,b);
        continue;
      }
      if(b.entryHall) {
        // Only the north bar contains the existing game labs and lifts.
        // Do not flatten the rest of the E-plan into a playable rectangle.
        for(const rect of b.closedWings) {
          const pts=rectangle(rect);
          shell(g,{...b,pts,roofColor:0xe1dbc9});
          const [l,f,r,d]=rect;
          this.block((l+r)/2,(f+d)/2,r-l,d-f,b.level+b.h,b.level-.65);
        }
        buildHall(this,{...b,rect:b.entryHall});
        continue;
      }
      if (b.name && !b.exteriorOnly && !/医院|茶水|热水房|浴池/.test(b.name)) {
        b.renderRect=b.rect;
        buildHall(this, b);
      }
      else {
        shell(g, b);
        exterior(g, b);
        this.blocks.push([...bounds(b.pts),b.pts,(b.level??0)+(b.h||12)]);
      }
    }
    for (let [k, g] of groups) {
      const [x, z] = k.split(':').map(Number);
      bake(g);
      this.chunks.push([g, x * 190, z * 190, 445]);
    }
    farmPortal(this);
    await this.teaching(stage);
  }
  async teaching(stage) {
    // Ender M7, projected onto the flag–Ding axis. Preserve the existing
    // playable floor plans, with a common south row for the 4–5 walkway.
    const sites = [
      [-286, 708, '公教2号楼', 6],
      [-181, teachingOneZ, '公教1号楼', 6],
      [-320, 770, '公教4号楼', 5, 43, -18],
      [-115, 741, '公教3号楼', 5],
      [-201, 770, '公教5号楼', 6, 63],
    ];
    for(const [x,z,name,floors,a=43,classroomOffset=18] of sites){
      await stage(64, '正在布置'+name+'的教室…');
      const pts = [
        [-a, -10],
        [a, -10],
        [a, 10],
        [-a, 10],
      ].map(([a, b]) => [x + a, z + b]);
      const b = {
        pts, name, c: [x, z], floors, classroomOffset,
        h: floors ? floors * 4 : 21, heightStatus: 'estimate', style: 'brick', estimated: true,
      };
      this.buildings.push(b);
      b.rect = [x - a, z - 10, x + a, z + 10];
      b.level = this.land(x, z);
      buildHall(this, b);
    }
  }
  shops() {
    // Shop pins often lie within a building. Use the closest accessible frontage.
    // No independent AMap result for the Jiayuan shop. Retain its source-map pin.
    const osm = this.jiaMilk;
    const [mx, mz] = project([osm.x, osm.z]);
    this.pois.push({ name: osm.name, x: mx, z: mz, zone: 'jia', type: '05', source: 'OSM' });
    for (const p of this.pois.filter(
      (p) => !p.front && p.zone==='jing' && /^(蜜雪冰城\(科大菁园店|菜鸟驿站)/.test(p.name),
    )) {
      const parcel = !p.name.startsWith('蜜雪');
      const zone = p.name.includes('菜鸟') ? '菁园11号楼' : '菁园12号楼';
      const hall = this.zones.find((q) => q.n === zone);
      const x = hall.x + (zone.includes('11') ? 15 : parcel ? -9.5 : -20),
        z = hall.z - hall.b - 2.56;
      const name = p.name.split('(')[0],
        color = parcel ? '#126fbd' : '#c12326',
        g = group(this.scene);
      p.front = true;

      this.routes.push({ name: zone + ' · ' + name, x, z: z - 8 });
      box(g, 0xe4dcd0, x, -0.12, z, 9, 0.35, 5.8);
      for (let s of [-1, 1]) {
        box(g, 0x243643, x + s * 4.17, 1.6, z - 2.44, 0.12, 3.2, 0.13);
        box(g, 0xfffada, x + s * 2.35, 3.58, z, 2.5, 0.07, 0.17);
      }
      box(g, 0xf9eddb, x, 1.9, z + 2.48, 9, 3.8, 0.12);
      box(g, 0xfff7e7, x, 3.73, z, 9, 0.14, 5);
      for (let s of [-1, 1]) {
        box(g, 0xf9eddb, x + s * 4.45, 1.9, z, 0.16, 3.8, 5);
        this.block(x + s * 4.45, z, 0.16, 5);
      }
      this.block(x, z + 2.48, 9, 0.14);
      if (parcel) {
        box(g, 0x1564b4, x - 1, 1.14, z - 2.96, 5.8, 0.12, 0.84);
        box(g, 0xd9ab6b, x - 2.45, 1.42, z - 2.96, 0.82, 0.42, 0.55);
        box(g, 0xfffaf1, x - 2.45, 1.42, z - 3.25, 0.3, 0.16, 0.035);
        sign(g, '取件台   /   自助扫码', x - 1, 0.71, z - 3.38, 3.3, 0.54, 'white', '#1564b4');
        for (let k = 0; k < 4; k++) {
          box(g, 0x2d4858, x, 0.48 + k * 0.61, z + 1.45, 8, 0.09, 1.2);
          for (let j = -5; j <= 5; j++) {
            box(g, j % 2 ? 0xc1935f : 0xe7b87d, x + j * 0.68, 0.77 + k * 0.61, z + 1.43, 0.61, 0.46, 0.82);
            box(g, 0xfffbf2, x + j * 0.68, 0.76 + k * 0.61, z + 1, 0.32, 0.17, 0.03);
          }
        }
        sign(g, '出示取件码', x, 3, z + 1, 3, 0.48);
      } else {
        box(g, 0xd62933, x - 1, 1.14, z - 2.96, 5.8, 0.12, 0.84);
        for (let j = -3; j <= 0; j++) {
          cyl(g, 0xfffaf1, x + j * 0.54, 1.37, z - 2.97, 0.145, 0.31);
          cyl(g, 0xd82528, x + j * 0.54, 1.37, z - 2.97, 0.15, 0.092);
          cyl(g, 0xe34535, x + j * 0.54, 1.65, z - 2.97, 0.018, 0.27);
        }
        for (let j = 0; j < 3; j++) {
          for (let s of [-1, 1]) box(g, 0x344956, x - 2.75 + j * 2.72 + s, 3.17, z - 0.55, 0.03, 1.01, 0.03);
          box(g, 0xb21825, x - 2.75 + j * 2.72, 2.33, z - 0.55, 2.7, 0.67, 0.09);
          sign(
            g,
            ['冰鲜柠檬水  ¥4', '珍珠奶茶  ¥7', '鲜冰淇淋  ¥2'][j],
            x - 2.75 + j * 2.72,
            2.33,
            z - 0.62,
            2.6,
            0.59,
            '#bc1220',
            '#fff7db',
          );
        }
        sign(g, '蜜雪冰城    ·    取餐口', x - 1, 0.7, z - 3.38, 4.4, 0.57, 'white', '#d62933');
        box(g, 0xaab6bd, x + 2, 1, z + 1.68, 1.55, 2, 1.22);
        sign(g, '制冰机', x + 2, 1.71, z + 1, 1.28, 0.39);
        box(g, 0x303f4a, x + 1, 0.99, z - 2.32, 0.75, 0.57, 0.18);
        cyl(g, 0xf8d53d, x - 4.8, 1, z - 3, 0.69, 0.14).rotation.x = Math.PI / 2;
        sign(g, '柠檬同学', x - 4.8, 0.44, z - 3.1, 1.5, 0.46, 'white', '#d12b33');
        for (let s of [-1, 1])
          cyl(g, 0x312e30, x - 4.8 + s * 0.22, 1.07, z - 3.09, 0.068, 0.08).rotation.x = Math.PI / 2;
      }
      box(g, color, x, 3.54, z - 2.85, 9.4, 1.13, 0.92);
      sign(g, name, x, 3.52, z - 3.33, 7, 1, 'white', color);
      for (let k = 0; k < 18; k++)
        box(g, k % 2 ? 0xfff4df : color, x - 4.25 + k * 0.5, 2.74, z - 3.34, 0.5, 0.08, 1.68).rotation.x =
          -0.22;
      box(g, paleColor, x - 1, 0.57, z - 2.96, 5.8, 1.14, 0.78);
      this.block(x - 1, z - 2.96, 5.8, 0.78);
      this.stops.push({
        x,
        z: z - 4.6,
        name: zone + ' · ' + name,
        shop: parcel ? '取件' : '冰鲜柠檬水',
        price: parcel ? 0 : 4,
        poi: p,
      });
      bake(g);
      g.position.y = this.land(x, z);
      this.chunks.push([g, x, z, 102]);
    }
  }
  update(x, z, t) {
    for (let fn of this.anim) fn(x, z, t);
    for (let [g, a, b, r] of this.chunks) {
      const range = r >= 280 ? r*(this.detailScale||1)+(this.surveyRange||0) : r;
      g.visible =
        (g.userData.floor == null || Math.abs(g.userData.floor - this.eye) < (g.userData.range ?? 4.6)) &&
        Math.abs(a - x) < range && Math.abs(b - z) < range;
    }
  }
}
const paleColor = 0xf5eee5;
