import {pavement,snowCover,windPower} from './campus-light.js';
import { qianRoadLots } from './qian-dorm-links.js';
import { clearJingNewPorches } from './jing-dorm-new.js';
import { T, TAU, box, cyl, rod, tile, put, group, bake, canvas, surface, instances, rnd, asset } from './kit.js';
const pending = [];
function tex(name) {
  const texture=new T.Texture();
  const url=asset('./assets/textures/'+name+'.jpg');
  pending.push((async()=>{
    const response=await (window.takeStartup||fetch)(url);
    const src=URL.createObjectURL(await response.blob());
    try{
      const image=new Image();
      image.src=src;
      await image.decode();
      texture.image=image;
      texture.needsUpdate=true;
    }finally{URL.revokeObjectURL(src)}
  })());
  return texture;
}
const bark = tex('plane-bark'),
  white = 0xd7d6cb,
  leaf = tex('Diffuse'),
  alpha = tex('Alpha');
export const treesReady = Promise.all(pending);
leaf.colorSpace = bark.colorSpace = T.SRGBColorSpace;
const clock = { value: 0 };
export function canopy() {
  let m = new T.MeshLambertMaterial({
    map: leaf,
    alphaMap: alpha,
    side: T.DoubleSide,
    alphaTest: 0.29,
    alphaToCoverage: true,
    color: 0xc8e39a,
  });
  m.onBeforeCompile = leafProgram;
  return m;
}
function leafProgram(s){
    Object.assign(s.uniforms,{wind:clock,snowCover,windPower});
    s.fragmentShader='uniform float snowCover;\n'+s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <alphamap_fragment>',
      `vec2 q = vAlphaMapUv - 0.5;
      vec2 foliageUv = fract(2.9 * vAlphaMapUv);
      float detail = texture2D(alphaMap, foliageUv).g;
      float edge = length(q) + .035*sin(q.x*46.)*cos(q.y*39.);
      diffuseColor.a *= detail * (1. - smoothstep(.35,.495,edge));
      diffuseColor.rgb *= vec3(.76,1.01,.85) * (0.8 + .35 * detail);
      float dust=smoothstep(.34,.87,detail*.58+vAlphaMapUv.y*.53);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.78,.86),dust*snowCover);`,
    );
    s.vertexShader =
      'uniform float wind,windPower;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.x+=sin(wind*1.6+instanceMatrix[3].x+position.y*.63)*(.011+.028*windPower)*position.y;',
      );
}
function tree() {
  const g = new T.Group();
  cyl(g, white, 0, 0.56, 0, 0.266, 1.64, 8);
  cyl(g, bark, 0, 2.45, 0, 0.24, 2.2, 8);
  for (let k = 0; k < 6; k++) {
    const a = k * 2.4,
      r = 1.8 + k * 0.125,
      x = r * Math.sin(a),
      z = r * Math.cos(a);
    rod(g, bark, [0, 2.4 + k * 0.24, 0], [x * 0.72, 5 + k * 0.36, z * 0.72], 0.136);
    rod(g, bark, [x * 0.72, 5 + k * 0.36, z * 0.72], [x, 6.8 + k * 0.36, z], 0.078);
  }
  // Split lateral boughs and low, clustered grass share the existing near-tree instance batch.
  for(let i=0;i<12;i++){
    const k=i%6,a=k*2.4,d=1.8+k*.125,side=i<6?1:-1;
    const x=d*Math.sin(a),z=d*Math.cos(a);
    rod(g,bark,[x*.62,4.65+k*.36,z*.62],[x*.89+side*.75*Math.cos(a),5.22+k*.36,z*.89-side*.75*Math.sin(a)],.055);
    rod(g,bark,[0,.31,0],[.53*Math.sin(a+i),.006,.53*Math.cos(a+i)],.062);
  }
  // Smaller shoots and narrow whitewash chips break up the uniform trunks.
  for(let j=0;j<7;j++){
    const a=j*2.396,c=Math.cos(a),s=Math.sin(a);
    box(g,0xe1decf,.247*c,1.37+.034*(j%3),.247*s,.088,.115,.027).rotation.y=Math.PI/2-a;
    rod(g,bark,[.17*c,.31,.17*s],[.37*c,.046,.37*s],.048);
  }
  const blades=[],indices=[];
  for(let i=0;i<36;i++){
    const a=i*2.399,r=.29+(i%7)*.056,x=r*Math.cos(a),z=r*Math.sin(a),h=.085+.019*(i%6);
    for(let j=0;j<2;j++){
      const dx=Math.cos(a+2*j),dz=Math.sin(a+2*j),k=blades.length/3;
      blades.push(x-dz*.022,-.012,z+dx*.022,x+dz*.022,-.012,z-dx*.022,x+dx*.113,h,z+dz*.113);
      indices.push(k,k+1,k+2);
    }
  }
  const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  grass.setIndex(indices);grass.computeVertexNormals();put(g,grass,0x748742,0,0,0);
  const leaves = canopy();
  for (let i = 0; i < 5; i++) {
    let a = i * 2.4,
      x = i === 4 ? 0 : Math.sin(a) * 2.05,
      z = i === 4 ? 0 : Math.cos(a) * 2.05;
    for (let j = 0; j < 3; j++) {
      const m = put(g, new T.PlaneGeometry(), leaves, x, i === 4 ? 9.25 : 6.85 + i * 0.26, z, 7.14, 6.2);
      m.rotation.set(j === 2 ? -1.27 : 0.18, a + j * 1.57, (i * 3 + j) * 2.4, 'YXZ');
    }
  }
  return bake(g);
}
function lamp() {
  const g = new T.Group(),
    c = 0xd3d7ce;
  cyl(g, 0x40515b, 0, 0.25, 0, 0.18, 0.94);
  for (let f of [-1, 1]) {
    let last = [f * 0.09, 0, 0];
    for (let i = 0; i < 8; i++) {
      let a = (i / 7) * 1.29,
        pt = [(3.2 + f * 0.12) * (1 - Math.cos(a)) + f * 0.09, 5.2 + (3.2 + f * 0.12) * Math.sin(a), 0];
      rod(g, c, last, pt, 0.056);
      last = pt;
    }
  }
  box(g, 0x566574, 2.48, 8.26, 0, 1.4, 0.15, 0.49);
  box(g, 0xfff6da, 2.5, 8.18, 0, 1.12, 0.055, 0.38);
  // Bolt-down base, inspection cover, reflector bands and lamp cooling ribs.
  cyl(g,0x26363a,0,.062,0,.294,.125,10);
  for(const s of [-1,1])for(const t of [-1,1])
    cyl(g,0xa2a7a2,s*.161,.146,t*.161,.036,.045,6);
  box(g,0x243339,0,.435,-.175,.166,.369,.026);
  box(g,0x69777b,0,.435,-.193,.14,.336,.013);
  for(const h of [.64,.70])cyl(g,0xe0ae54,0,h,0,.185,.036,12);
  for(let j=-3;j<=3;j++)box(g,0x37434b,2.5+j*.153,8.356,0,.051,.052,.387);
  for(const side of [-1,1])box(g,0x313e44,2.5,8.18,side*.208,1.28,.069,.043);
  return bake(g);
}
export function foliage(w, treeSites, lightSites) {
  const t = tree(), l = lamp();
  const geo = new T.PlaneGeometry();
  const leaves = canopy();
  const willow = new T.Group();
  cyl(willow, bark, 0, 1.85, 0, 0.28, 4.3, 8);
  for (let i = 0; i < 12; i++) {
    let a = i * 2.4,
      x = 3 * Math.sin(a),
      z = 3 * Math.cos(a);
    rod(willow, bark, [0, 2.6, 0], [x * 0.56, 5.32, z * 0.56], 0.128);
    for (let s of [-1, 1]) {
      const u = x + s * 0.23 * z,
        v = z - s * 0.23 * x;
      rod(willow, bark, [x * 0.56, 5.32, z * 0.56], [u, 5.9, v], 0.071);
      rod(willow, bark, [u, 5.9, v], [u * 1.08, 4.35, v * 1.08], 0.029);
    }
    put(willow, geo, leaves, x * 0.65, 6, z * 0.65, 4, 3).rotation.y = a;
    for (let j = 0; j < 3; j++) put(willow, geo, leaves, x + j * 0.4, 4, z, 1.35, 5.6).rotation.y = a + j;
  }
  bake(willow);
  // Batched volumetric crowns remain legible from the overhead reference shots.
  const crown = new T.IcosahedronGeometry(1, 1);
  const pts=crown.attributes.position;
  for(let i=0;i<pts.count;i++){
    const x=pts.getX(i),y=pts.getY(i),z=pts.getZ(i);
    const r=1+.14*Math.sin(x*11+y*7)*Math.cos(9*z-x*3);
    pts.setXYZ(i,x*r,y*r,z*r);
  }
  crown.computeVertexNormals();
  const lowTree = (lakeEdge) => {
    const low = new T.Group();
    cyl(low, white, 0, .68, 0, .24, 1.42, 5);
    cyl(low, 0x655448, 0, lakeEdge ? 2.55 : 3.15, 0, .22, lakeEdge ? 4.4 : 5.4, 5);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, r = i === 4 ? 0 : lakeEdge ? 2.1 : 1.65;
      const p = put(low, crown, [0x426e43,0x375d36,0x68883e,0x507036,0x81a84a][i],
        Math.sin(a)*r, lakeEdge ? 4.65+(i===4?1.15:0) : 7.25+(i===4?1.75:0),
        Math.cos(a)*r, 2.95, lakeEdge ? 2.2 : 2.8, 2.65);
      if(i<4)rod(low,0x574034,[0,3.2,0],[Math.sin(a)*r, lakeEdge?4.7:6.48,Math.cos(a)*r],.105);
      p.rotation.y = a;
      p.castShadow = true;
    }
    return bake(low);
  };
  const farStreet = lowTree(false), farWillow = lowTree(true);
  w.anim.push((x, z, t) => (clock.value = t));
  const chunks = new Map();
  const add = (id, site) => {
    let [x, z] = site,
      k = Math.floor(x / 115) + ':' + Math.floor(z / 115);
    if (!chunks.has(k)) chunks.set(k, [[], [], []]);
    site[4] = w.land(x, z);
    chunks.get(k)[id].push(site);
  };
  const trees=w.streetTrees=new Map(), grid=new Map(), hidden=new T.Matrix4().makeScale(0,0,0);
  const keyAt=(x,z)=>Math.floor(x/4)+1024*Math.floor(z/4);
  w.treeAt=(x,y,z)=>{
    const k=keyAt(x,z);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const row=grid.get(k+i+j*1024);
      if(row)for(const tree of row)if(tree.visible&&y>=tree.y-.25&&y<tree.y+8&&Math.abs(tree.x-x)<.26&&Math.abs(tree.z-z)<.26)return tree;
    }
  };
  for (const [x, z,block] of treeSites) {
    const id=x.toFixed(3)+':'+z.toFixed(3),key=keyAt(x,z);
    const tree={x,z,id,y:w.land(x,z),visible:true,hp:4,remove(){
      if(!this.visible)return;
      this.visible=false;
      for(const m of this.meshes){m.setMatrixAt(this.index,hidden);m.instanceMatrix.needsUpdate=true;}
    }};
    block[8]=[tree,tree];
    trees.set(id,tree);
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push(tree);
    add(
      [
        [12, 0],
        [-12, 0],
        [0, 12],
        [0, -12],
      ].some(([u, v]) => w.lake(x + u, z + v) != null)
        ? 2
        : 0,
      [x, z, rnd() * TAU, (Math.abs(x) < 23 && z > 32 ? 1.16 : 0.82) + rnd() * 0.39],
    );
  }
  // Share the live pole and trunk state with walking, driving and destruction.
  const poles=new Map(),cell=(x,z)=>Math.floor(x/8)+512*Math.floor(z/8);
  function post(x,y,z,r,source){
    const obj={pose:[x,z,r,r,1,0],bottom:y-.22,top:y+8,source};
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const id=cell(x,z)+i+j*512;
      if(!poles.has(id))poles.set(id,[]);
      poles.get(id).push(obj);
    }
  }
  for(const tree of trees.values())post(tree.x,tree.y,tree.z,.23,tree);
  for (const p of lightSites){
    add(1,p);
    const [x,z,,scale=1,y]=p;
    const pole={get visible(){return !p.broken}};
    w.block(x,z,.4*scale,.4*scale,y+8.4*scale,y-.22);
    w.blocks.at(-1)[8]=[pole,pole];
    post(x,y,z,.2*scale,pole);
  }
  w.postsNear=(x,z)=>poles.get(cell(x,z));
  w.scene.userData.streetLights = lightSites;
  for (const [key, sites] of chunks) {
    const [x, z] = key.split(':').map(Number),
      g = group(w.scene);
    const far = group(w.scene);
    sites.forEach((ls,i)=>{
      if(!ls.length)return;
      const n=g.children.length,f=far.children.length;
      instances(g,[t,l,willow][i],ls);
      for(const m of g.children.slice(n)){
        if(m.material.onBeforeCompile!==leafProgram)continue;
        // Match the wind and the cutout in both passes. The plain alpha map
        // alone gives the leaves a different silhouette in the depth pass.
        const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,alphaMap:alpha,alphaTest:.29,side:T.DoubleSide});
        depth.onBeforeCompile=leafProgram;
        m.customDepthMaterial=depth;
      }
      if(i===1){
        const batch=g.children.slice(n);
        ls.forEach((p,slot)=>{p.batch=batch;p.slot=slot});
        return;
      }
      instances(far,i===2?farWillow:farStreet,ls);
      const meshes=g.children.slice(n).concat(far.children.slice(f));
      ls.forEach(([x,z],index)=>Object.assign(trees.get(x.toFixed(3)+':'+z.toFixed(3)),{meshes,index}));
    });
    w.anim.push((u, v) => {
      const d = Math.hypot(u - x * 115 - 57.5, v - z * 115 - 57.5);
      const survey = w.surveyRange || 0;
      // Keep the same rows visible across a flyover; only the mesh detail changes.
      // At altitude render the crown as a volume, not two edge-on billboards.
      const detail = survey < 135 ? 195 : 0;
      g.visible = d < detail;
      far.visible = d >= detail && d < 425 + Math.min(survey, 1800);
    });
  }
}

const roadGap=.24;
const area=(p)=>p.reduce((n,v,i)=>n+v[0]*p[(i+1)%p.length][1]-v[1]*p[(i+1)%p.length][0],0);
const boxPts=(l,f,r,d)=>[[l,f],[r,f],[r,d],[l,d]];
const bounds2=p => p.reduce(([l,f,r,d],[x,z])=>[Math.min(l,x),Math.min(f,z),Math.max(r,x),Math.max(d,z)],
  [Infinity,Infinity,-Infinity,-Infinity]);
const overlaps=(a,b)=>a[0]<b[2]+1e-5&&a[2]>b[0]-1e-5&&a[1]<b[3]+1e-5&&a[3]>b[1]-1e-5;
const isIn=(x,z,p)=>p.every(([a,b],i)=>{
  const [c,d]=p[(i+1)%p.length];
  return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-7;
});

// Register only ground-level building volumes. Elevated links are not lots;
// the roadway below an open connection is deliberately untouched.
export function prepareRoadClearance(w) {
  const cells=new Map(), solids=w.roadLots=[], cell=48, key=(a,b)=>a+':'+b;
  const add=(pts,name)=>{
    const clean=pts.filter(([x,z],i)=>i===0 || Math.hypot(x-pts[i-1][0],z-pts[i-1][1])>1e-4);
    if(clean.length>2&&Math.hypot(clean[0][0]-clean.at(-1)[0],clean[0][1]-clean.at(-1)[1])<1e-4)clean.pop();
    const signed=area(clean);
    if(clean.length<3||Math.abs(signed)<1e-6)return;
    const p=signed>0?clean:[...clean].reverse(),rect=bounds2(p);
    const lot={p,rect,name};solids.push(lot);
    for(let i=Math.floor(rect[0]/cell);i<=Math.floor(rect[2]/cell);i++)for(let j=Math.floor(rect[1]/cell);j<=Math.floor(rect[3]/cell);j++){
      const k=key(i,j); if(!cells.has(k))cells.set(k,[]); cells.get(k).push(lot);
    }
  };
  function footprint(points,name) {
    // The original shells may be concave. Split them into convex triangles
    // and add a slim apron at their exterior edges, not the whole AABB.
    const p=points.filter(([x,z],i)=>i===0||Math.hypot(x-points[i-1][0],z-points[i-1][1])>1e-4);
    if(p.length>2&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<1e-4)p.pop();
    if(p.length<3)return;
    for(const t of T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[]))add(t.map(i=>p[i]),name);
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[a,b]=p[(i+1)%p.length],d=Math.hypot(a-x,b-z)||1;
      const u=roadGap*(b-z)/d,v=roadGap*(x-a)/d;
      add([[x+u,z+v],[a+u,b+v],[a-u,b-v],[x-u,z-v]],name);
      add(boxPts(x-roadGap,z-roadGap,x+roadGap,z+roadGap),name);
    }
  }
  const names=new Set();
  for(const q of w.zones){
    if(q===w.courts?.court)continue; // uncovered outdoor courts are not buildings
    names.add(q.n);
    if(q.n==='致远楼'){
      const yaw=Math.PI+23*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
      footprint([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
        [q.x+c*u*q.a+s*v*q.b,q.z-s*u*q.a+c*v*q.b]),q.n);
      continue;
    }
    if(q.n==='会议中心') {
      const r=q.a+roadGap;
      add(Array.from({length:54},(_,i)=>{
        const angle=i*2*Math.PI/54;
        return [q.x+r*Math.cos(angle),q.z+r*Math.sin(angle)];
      }),q.n);
    } else add(boxPts(q.x-q.a-roadGap,q.z-q.b-roadGap,q.x+q.a+roadGap,q.z+q.b+roadGap),q.n);
  }
  for(const b of w.buildings){
    if(names.has(b.name)&&!b.entryHall)continue; // 工科2 north hall is only part of its footprint
    if(b.name.includes('第一附属医院')) add(boxPts(554-roadGap,1063-roadGap,696+roadGap,1097+roadGap),b.name);
    else footprint(b.pts,b.name||'未命名建筑');
  }
  for(const [l,f,r,d,n] of qianRoadLots(w))
    add(boxPts(l-roadGap,f-roadGap,r+roadGap,d+roadGap),n);
  // A market staircase can meet a road edge. Remove only the open footprint,
  // rather than drawing asphalt across the steps or moving the source road.
  for (const {rect:[l,f,r,d]} of w.market.flights)
    add(boxPts(l-.10,f-.10,r+.10,d+.10),'乾园地下街 · 楼梯开口');
  if(w.farmPortalStair) {
    const [l,f,r,d]=w.farmPortalStair.rect;
    add(boxPts(l-.12,f-.12,r+.12,d+.12),'农科1／3号楼 · 前庭大阶梯');
  }
  w.roadClearanceAt=(x,z)=>(cells.get(key(Math.floor(x/cell),Math.floor(z/cell)))??[])
    .some(({rect,p})=>x>=rect[0]&&x<=rect[2]&&z>=rect[1]&&z<=rect[3]&&isIn(x,z,p));
  w.roadCandidates=rect=>{
    const hits=new Set();
    for(let i=Math.floor(rect[0]/cell);i<=Math.floor(rect[2]/cell);i++)for(let j=Math.floor(rect[1]/cell);j<=Math.floor(rect[3]/cell);j++)
      for(const lot of cells.get(key(i,j))??[])if(overlaps(rect,lot.rect))hits.add(lot);
    return [...hits];
  };
}
function trimPlane(w,g,col,x,y,z,width,depth,repeat,angle=0,kind) {
  const c=Math.cos(angle),s=Math.sin(angle),a=width/2,b=depth/2;
  const quad=boxPts(-a,-b,a,b).map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);
  const lots=w.roadCandidates(bounds2(quad));
  function intact(){
    if(kind)w.recordPaving(quad,kind);
    return tile(g,col,x,y,z,width,depth,repeat,angle);
  }
  if(!lots.length)return intact();
  let pieces=[quad],wasCut=false;
  for(const {p,rect} of lots){
    const next=[];
    for(const piece of pieces){
      if(!overlaps(bounds2(piece),rect)){next.push(piece);continue;}
      let inside=piece;const outside=[];
      for(let i=0;i<p.length&&inside.length>=3;i++){
        const [a,b]=p[i],[c,d]=p[(i+1)%p.length];
        // Vertices are stored as float32; reserve a sub-millimetre buffer so
        // a long oblique edge cannot round back into its building apron.
        const buffer=.00025*Math.hypot(c-a,d-b);
        const evaluate=([x,z])=>(c-a)*(z-b)-(d-b)*(x-a)+buffer;
        const positive=[],negative=[];
        for(let j=0;j<inside.length;j++){
          const v=inside[j],u=inside[(j+1)%inside.length],q=evaluate(v),r=evaluate(u);
          (q>=0?positive:negative).push(v);
          if((q>=0)!=(r>=0)){
            const t=q/(q-r),at=[v[0]+t*(u[0]-v[0]),v[1]+t*(u[1]-v[1])];
            positive.push(at);negative.push(at);
          }
        }
        if(negative.length>=3&&Math.abs(area(negative))>1e-7)outside.push(negative);
        inside=positive;
      }
      if(inside.length>=3&&Math.abs(area(inside))>1e-6){next.push(...outside);wasCut=true;}
      else next.push(piece);
    }
    pieces=next;
    if(!pieces.length)break;
  }
  if(!wasCut)return intact();
  if(kind)for(const polygon of pieces)w.recordPaving(polygon,kind);
  w.croppedRoadSurfaces++;
  if(!pieces.length)return;
  const pos=[],uv=[],normals=[];
  const sq=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
  function vert([a,b]){
    pos.push(a,y,b);normals.push(0,1,0);
    const u=(a-x)*c-(b-z)*s,v=(a-x)*s+(b-z)*c;
    uv.push((u+width/2)/repeat,(depth/2-v)/repeat);
  }
  function tri(a,b,c){
    const p=sq(a,b),q=sq(b,c),r=sq(c,a);
    if(Math.max(p,q,r)>22.5){
      if(q>p&&q>=r)return tri(b,c,a);
      if(r>p&&r>=q)return tri(c,a,b);
      const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      tri(a,m,c);tri(m,b,c);return;
    }
    if(area([a,b,c])>0){vert(a);vert(c);vert(b);}else{vert(a);vert(b);vert(c);}
  }
  for(const piece of pieces)for(let j=1;j<piece.length-1;j++)tri(piece[0],piece[j],piece[j+1]);
  const m=new T.BufferGeometry();
  for(const [k,v,n] of [['position',pos,3],['normal',normals,3],['uv',uv,2]])
    m.setAttribute(k,new T.Float32BufferAttribute(v,n));
  const out=put(g,m,col,0,0,0);
  out.castShadow=false;
  return out;
}

// Refine only triangles where a flat chord misses the terrain by over 2 cm.
// Operate after batching so UVs and the building cutouts stay in world space.
function fitRoad(w,m) {
  const geo=m.geometry,{position:p,uv}=geo.attributes;
  const pos=[],tex=[],height=(x,z)=>w.land(x,z)+w.ramp(x,z);
  const read=i=>[p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i)];
  // The terrain uses 1, 2 or 4 m cells with diagonals on x+z=constant.
  // Cut a stubborn facet along those planes instead of chasing a crease
  // indefinitely by halving its edges. Preserve the original road UVs.
  function followFaces(a,b,c){
    let faces=[[a,b,c]];
    for(const axis of [v=>v[0],v=>v[2],v=>v[0]+v[2]]){
      const values=[axis(a),axis(b),axis(c)];
      for(let k=Math.floor(Math.min(...values))+1;k<Math.max(...values);k++){
        const next=[];
        for(const poly of faces){
          const low=[],high=[];
          for(let j=0;j<poly.length;j++){
            const u=poly[j],v=poly[(j+1)%poly.length];
            const f=axis(u)-k,g=axis(v)-k;
            if(f<=0)low.push(u);
            if(f>=0)high.push(u);
            if(f*g<0){
              const point=u.map((q,i)=>q+(v[i]-q)*f/(f-g));
              point[1]=height(point[0],point[2])+lift;
              low.push(point);high.push(point);
            }
          }
          if(low.length>=3)next.push(low);
          if(high.length>=3)next.push(high);
        }
        faces=next;
      }
    }
    for(const poly of faces)for(let j=2;j<poly.length;j++){
      const [u,v,d]=[poly[0],poly[j-1],poly[j]];
      if(Math.abs((v[0]-u[0])*(d[2]-u[2])-(v[2]-u[2])*(d[0]-u[0]))<1e-9)continue;
      for(const p of [u,v,d]){pos.push(p[0],p[1],p[2]);tex.push(p[3],p[4])}
    }
  }
  function split(a,b,c,depth){
    // Reserve extra splits for large residuals at steep banks. Keep a hard
    // limit where a garage threshold is a discontinuity, not a smooth slope.
    if(depth<11){
      const tolerance=depth<4 ? .02:.045;
      const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
      const error=Math.abs((a[1]+b[1]+c[1])/3-height(x,z)-lift);
      let best=tolerance,pair;
      for(const [u,v,d] of [[a,b,c],[b,c,a],[c,a,b]]){
        const X=(u[0]+v[0])/2,Z=(u[2]+v[2])/2,Y=height(X,Z)+lift;
        const e=Math.abs((u[1]+v[1])/2-Y);
        if(e>best){best=e;pair=[u,v,d,[X,Y,Z,(u[3]+v[3])/2,(u[4]+v[4])/2]]}
      }
      if(depth>=5&&(pair||error>tolerance)&&
          !w.ramp(x,z)&&[a,b,c].every(v=>!w.ramp(v[0],v[2]))){
        followFaces(a,b,c);return;
      }
      if(pair){
        const [u,v,d,h]=pair;
        split(u,h,d,depth+1);split(h,v,d,depth+1);return;
      }
      if(error>tolerance){
        const h=[x,height(x,z)+lift,z,(a[3]+b[3]+c[3])/3,(a[4]+b[4]+c[4])/3];
        split(a,b,h,depth+1);split(b,c,h,depth+1);split(c,a,h,depth+1);return;
      }
    }
    for(const v of [a,b,c]){pos.push(v[0],v[1],v[2]);tex.push(v[3],v[4])}
  }
  let lift;
  for(let i=0;i<p.count;i+=3){
    lift=p.getY(i)-height(p.getX(i),p.getZ(i));
    split(read(i),read(i+1),read(i+2),0);
  }
  if(pos.length===p.count*3)return;
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
}

export function roads(w) {
  // Index the same clipped polygons sent to the GPU. Road centrelines alone
  // omit end caps, sidewalks, and cutouts around building entrances.
  const paving=new Map(), cell=x=>Math.floor(x/24);
  w.recordPaving=(polygon,kind)=>{
    const [l,f,r,d]=bounds2(polygon),entry={polygon,kind};
    for(let i=cell(l);i<=cell(r);i++)for(let j=cell(f);j<=cell(d);j++){
      const key=i+256*j;
      if(!paving.has(key))paving.set(key,[]);
      paving.get(key).push(entry);
    }
  };
  w.pavingAt=(x,z)=>{
    const list=paving.get(cell(x)+256*cell(z));
    let result=null;
    if(list)for(const {polygon,kind} of list)if(isIn(x,z,polygon)){
      if(kind==='asphalt')return kind;
      result=kind;
    }
    return result;
  };
  w.croppedRoadSurfaces=0;
  // Keep coincident junctions in the same depth order from a high FLY view.
  const edgePaint=new T.MeshPhongMaterial({color:0xf4eee0,specular:0x111111});
  const asphalt = new T.MeshLambertMaterial({map:surface('#626873',0,0,34),
      polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-.2}),
    walk = new T.MeshLambertMaterial({map:surface('#c2aca0',128,64,23,true),
      polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:.2});
  pavement(asphalt,'asphalt');pavement(walk,'walk');
  // Fixed stalls have real, terrain-conforming pavers. Leave existing
  // street surfaces above them. Use the identical outline for foot audio.
  w.finishParking=stalls=>{
    const chunks=new Map();
    for(const {x,z,yaw,a,b} of stalls){
      const i=Math.floor(x/96),j=Math.floor(z/96),id=i+j*64;
      if(!chunks.has(id))chunks.set(id,{g:group(w.scene),i,j});
      const g=chunks.get(id).g,c=Math.cos(yaw),s=Math.sin(yaw);
      const outline=boxPts(-a,-b,a,b).map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);
      w.recordPaving(outline,'tile');
      // Align the course pattern across adjacent bike bays; drop shared
      // edges below existing sidewalks instead of painting over streets.
      const pad=tile(g,walk,x,-.015,z,2*a,2*b,3,yaw);
      const uv=pad.geometry.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)+(x*c-z*s-a)/3,uv.getY(k)-(x*s+z*c+b)/3);
    }
    for(const {g,i,j} of chunks.values()){
      bake(g);w.drape(g);
      for(const m of g.children){
        fitRoad(w,m);m.userData.groundRoad=true;w.soil.register(m);
      }
      w.chunks.push([g,(i+.5)*96,(j+.5)*96,225]);
    }
  };
  const chunks = new Map(),
    trees = [],
    lights = [],
    marks = [],
    stripes = [],
    taken = new Set();
  const chunk = (x, z) => {
    let key = Math.round(x / 165) + ':' + Math.round(z / 165);
    if (!chunks.has(key)) chunks.set(key, group(w.scene));
    return chunks.get(key);
  };
  const canPlant = (x, z, avenue = false) => {
    const garden=w.garden;
    if(clearJingNewPorches(w,x,z) || (garden&&Math.abs(x-garden.x)<garden.a&&Math.abs(z-garden.z)<garden.b) ||
      // Keep tree trunks and lamp posts out of the north-facing bay approaches.
      w.sheds?.some(([u,v,,,,row])=>row&&Math.abs(x-u)<row.length/2+.7&&z>v-3.6&&z<v+row.depth/2+.45) ||
      w.chargeBays?.some(p=>Math.abs(x-p.x)<5&&Math.abs(z-p.z)<13)) return false;
    if (
      (!avenue && Math.abs(x) < 21 && z < 310) ||
      (z < 17 && Math.abs(x) < 68) ||
      (z < 209 && z > 10 && x > -224 && x < -47) ||
      w.fields.some(q=>Math.abs(x-q.x)<q.a+1 && Math.abs(z-q.z)<q.b+2) ||
      w.jingWestBasketPad?.contains(x,z,2) ||
      (Math.abs(x+928)<29 && z>686 && z<712) ||
      w.flagRing.distance(x,z)<w.flagRing.width/2+2 ||
      (Math.abs(x) < 55 && z > 400 && z < 668 && !(avenue && Math.abs(z-w.dingZ)<=w.dingSquare.b && Math.abs(x)>w.dingSquare.lane)) || w.inApproach(x,z) ||
      (x > 478 && x < 607 && z > 897 && z < 939) ||
      w.market.flights.some(({rect:[l,f,r,d]})=>x>l-2&&x<r+2&&z>f-2&&z<d+2) ||
      (z < 100 && Math.abs(x + 525 - 0.403 * (z - 64)) < 25) ||
      w.linkGap(x, z) || w.conference.floor(x, z) != null || w.bridgeClearance(x,z) ||
      w.lake(x, z) != null ||
      w.zones.some((q) => Math.abs(x - q.x) < q.a + 7 && Math.abs(z - q.z) < q.b + 8) ||
      w.garageVerge(x,z,9) ||
      w.gates.some(([u, v]) => Math.abs(x - u) < 19 && Math.abs(z - v) < 23) ||
      (Math.abs(x + 525) < 28 && z < 170) ||
      (Math.abs(x+525)<12 && z>=170 && z<240) ||
      (x>-530 && x< -469 && z>133 && z<161) ||
      (Math.abs(z-935)<16 && x < -930) ||
      (Math.abs(x+140)<12 && z>1392 && z<1540) ||
      w.solid(x, z, 0.38)
    )
      return false;
    const key = Math.round(x / 5) + ',' + Math.round(z / 5);
    if (taken.has(key)) return false;
    taken.add(key);
    return true;
  };
  // Only street verges receive new tree instances. Preserve garden beds and
  // other deliberate scene plants; remove the random meadow/bank rows.
  const treesNear = new Map(), gap = 10.5;
  function streetTree(x,z) {
    const ring=w.flagRing;
    // Test against every roadway, not just the segment that proposed the
    // tree. At crossings a verge of one road can lie in the other lane.
    if (!w.onRoad(x,z,4.5) || w.onRoad(x,z,2.83) ||
      ring.distance(x,z)<ring.width/2+12 ||
      w.buildings.some(({rect}) => rect &&
      x>rect[0]-6 && x<rect[2]+6 && z>rect[1]-6 && z<rect[3]+6)) return;
    const i=Math.floor(x/gap),j=Math.floor(z/gap),key=(a,b)=>a+':'+b;
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)
      if(treesNear.get(key(u,v))?.some(([a,b])=>Math.hypot(a-x,b-z)<gap)) return;
    const k=key(i,j);
    if(!treesNear.has(k)) treesNear.set(k,[]);
    treesNear.get(k).push([x,z]);

    const y=w.land(x,z);
    w.block(x,z,.46,.46,y+8,y-.25);
    trees.push([x,z,w.blocks.at(-1)]);
  }
  for(const s of [-1,1])for(let z=39;z<230;z+=23){
    const x=s*20.38;
    if(canPlant(x,z,true)) streetTree(x,z);
  }
  for (const r of w.roads) {
    if (r.guideOnly || r.flagLoop) continue;
    let next = 3,
      dist = 0;
    for (let j = 1; j < r.pts.length; j++) {
      if ([w.roads[78],w.roads[79],w.roads[81]].includes(r)) continue;
      let [ax, az] = r.pts[j - 1],
        [bx, bz] = r.pts[j];

      const dx = bx - ax,
        dz = bz - az,
        L = Math.hypot(dx, dz),
        x = (ax + bx) / 2,
        z = (az + bz) / 2;
      if (L < 0.12 || Math.abs(x) > 1060 || z > 1770 || z < -200) continue;
      if (
        (z < 76 && Math.abs(x + 525 - 0.403 * (z - 64)) < 19)
      )
        continue;
      const angle = Math.atan2(dx, dz),
        nx = dz / L,
        nz = -dx / L,
        width = r.w,
        main = width >= 7,
        g = chunk(x, z);
      trimPlane(w,g,walk,x,.012,z,width+(main?5.1:.92),L+width*.78,3,angle,'tile');
      if (!main) continue;
      trimPlane(w,g,asphalt,x,.026,z,width,L+width*.67,4,angle,'asphalt');
      for (let s of [-1, 1]) {
        const offset = s * (width / 2 - 0.21);
        trimPlane(w,g,edgePaint,x+offset*nx,.047,z+offset*nz,.105,L,1,angle);
      }
      for (let k = 3; k < L - 2; k += 7) {
        const px = ax + (k * dx) / L, pz = az + (k * dz) / L;
        const hx=1.55*Math.abs(dx/L)+.072*Math.abs(nx);
        const hz=1.55*Math.abs(dz/L)+.072*Math.abs(nz);
        if(!w.inApproach(px,pz)&&!w.roadCandidates([px-hx,pz-hz,px+hx,pz+hz]).length)
          marks.push([px,pz,angle]);
      }
      // Wider gaps on paths, with original boulevards keeping an avenue of trees.
      const spacing=width>=11?17.2:21.5;
      for (let k = next; k < L; k += spacing) {
        dist++;
        for (let s of [-1, 1]) {
          let d = s * (width / 2 + 2.1),
            tx = ax + (dx * k) / L + nx * d,
            tz = az + (dz * k) / L + nz * d;
          if (
            (Math.abs(tx) < 11 && tz < 579) ||
            (Math.abs(tx) < w.dingSquare.lane+10 && Math.abs(tz - w.dingZ) < w.dingSquare.b+4) ||
            (Math.abs(tx) < 22 && tz < 45)
          )
            continue;
          if(dist%4===0) {
            if(canPlant(tx,tz)) lights.push([tx,tz,angle+(s>0?Math.PI:0)]);
          } else if(dist%2===1) {
            const vx=tx+1.08*s*nx, vz=tz+1.08*s*nz;
            if(canPlant(vx,vz)) streetTree(vx,vz);
          }
        }
      }
      next = (next - (L % spacing) + spacing) % spacing;
    }
  }
  // Entrance and the planted median along the twin north drives.
  const g = chunk(0, 0);
  for (const s of [-1, 1]) {
    tile(g, asphalt, s * 12.4, 0.04, 23.4, 10, 16.2, 4);
    for (let i = 0; i < 12; i++) stripes.push([s * (8.1 + i * 0.75), 18, 0]);
  }
  const bed = 0x538337;
  for (let j = 0; j < 7; j++) {
    const z = 33 + 29 * j,
      b = chunk(0, z);
    box(b, 0xd3cabb, 0, 0.19, z, 14, 0.34, 24);
    box(b, bed, 0, 0.53, z, 13.45, 0.53, 23.5);
    w.steps.push([0, z, 7, 12, 0.82]);
    const bottom=w.land(0,z);
    (w.planters??=[]).push({median:true,pose:[0,z,7,12,1,0],bottom,top:bottom+.82,walkTop:bottom+.82});
    const buds = new T.IcosahedronGeometry(1, 0);
    for (let i = 0; i < 700; i++) {
      const px = (rnd() - 0.5) * 12.95,
        pz = (rnd() - 0.5) * 22.8;
      put(
        b,
        buds,
        [0xbf3543, 0xeab343, 0xe34360, 0xffd470][(Math.floor(Math.abs(px) + pz + 30) + j) % 4],
        px,
        0.794 + rnd() * 0.12,
        pz + z,
        0.17,
        0.115,
        0.158,
      );
    }
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 23; j++) {
      let z = 35 + 8.35 * j;
      if (j % 4 === 0) lights.push([s * 18.6, z, s > 0 ? Math.PI : 0]);
    }
    for (let j = 0; j < 7; j++) lights.push([s * 6.4, 39 + j * 29, s > 0 ? 0 : Math.PI]);
  }
  // Restore the outer verges on both sides of the square. Keep paving,
  // benches and sight lines on the central axis free of trunks.
  for (const [side,id] of [[-1,57],[1,58]]) {
    const road=w.roads[id], x=side*(w.dingSquare.lane+road.w/2+3.4);
    for(let offset=-w.dingSquare.b;offset<=w.dingSquare.b;offset+=11.5){
      const z=w.dingZ+offset;
      if(canPlant(x,z,true)) streetTree(x,z);
    }
  }
  w.streetTrees=trees.length;
  for (const [key, g] of chunks) {
    const [x, z] = key.split(':').map(Number);
    bake(g);
    w.drape(g);
    for(const m of g.children){
      if(m.material===asphalt||m.material===walk)m.userData.groundRoad=true;
      if(m.userData.groundRoad||m.material===edgePaint){
        fitRoad(w,m);
        w.soil.register(m);
      }
    }
    w.chunks.push([g, x * 165, z * 165, 435]);
  }
  const proto = new T.Group();
  box(proto, 0xffd995, 0, 0.052, 0, 0.14, 0.009, 3.1).castShadow = false;
  for (let pt of marks) pt[4] = w.land(pt[0], pt[1]);
  instances(w.scene, proto, marks);
  if(marks.length)w.soil.register(w.scene.children.at(-1));
  const stripe = new T.Group();
  box(stripe, 0xf0eee3, 0, 0.053, 0, 0.4, 0.01, 3.4).castShadow = false;
  for(const pt of stripes) pt[4]=w.land(pt[0],pt[1]);
  instances(w.scene, stripe, stripes);
  if(stripes.length)w.soil.register(w.scene.children.at(-1));
  w.treeCount=trees.length;
  foliage(w, trees, lights);
}
