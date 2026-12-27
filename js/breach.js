import { T } from './kit.js';

// World-space cuts are shared across adjoining render chunks, including LOD
// variants. Never hide a whole batch: several halls can share one mesh.
export function masonry(w) {
  const meshes=[],seen=new Set(),grid=new Map(),cell=48;
  const holes=[],marks=[],touch=new T.Vector3(),cut=new T.Vector3();
  const cap=32, uniforms=Array.from({length:cap},()=>new T.Vector4(0,0,0,0));
  const count={value:0};
  // A session-local footprint mask lets independent buildings disappear
  // even where their exterior geometry shares a single draw call.
  const W=3072,H=2560,ox=1344,oz=512;
  const mask=new Uint8Array(W*H);
  const ruins=new T.DataTexture(mask,W,H,T.RedFormat);
  ruins.minFilter=ruins.magFilter=T.NearestFilter;ruins.needsUpdate=true;
  let revision=0;
  const collapsed=(x,z)=>x>=-ox&&x<W-ox&&z>=-oz&&z<H-oz&&mask[Math.floor(x+ox)+Math.floor(z+oz)*W]!==0;
  const buildings=w.buildings.map(b=>{
    const shape=new Path2D();
    // Interactive halls use their generated rectangular plan, not the survey outline.
    const [l,f,r,d]=b.renderRect||[];
    const pts=b.renderRect?[[l,f],[r,f],[r,d],[l,d]]:b.pts.slice();
    if(b.medicalPlan||b.wingRects){
      for(const rect of (b.medicalPlan||b.wingRects))shape.rect(...rect);
    }else{
      pts.forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
    }
    // The entrance canopy overhangs the survey outline. Include just
    // its projection, keeping adjacent paving outside the collapse mask.
    if(b.name==='博园'&&w.boyuan?.frontDoor){
      const {x,z}=w.boyuan.frontDoor;
      shape.rect(x-5.1,z-.2,10.2,3.2);
      pts.push([x-5.1,z+3],[x+5.1,z+3]);
    }
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
    const bounds=new T.Box3(new T.Vector3(Math.min(...xs)-2,(b.level??0)-2,Math.min(...zs)-2),
      new T.Vector3(Math.max(...xs)+2,(b.level??0)+(b.h||45)+8,Math.max(...zs)+2));
    return {b,bounds,shape,loss:0};
  });
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  function structureAt(p){
    ctx.setTransform(1,0,0,1,0,0);ctx.lineWidth=3;
    return buildings.find(o=>!o.gone&&o.bounds.containsPoint(p)&&
      (ctx.isPointInPath(o.shape,p.x,p.z)||ctx.isPointInStroke(o.shape,p.x,p.z)));
  }
  function collapse(o,silent=false){
    o.gone=true;revision++;
    const {min,max}=o.bounds,x0=Math.floor(min.x),z0=Math.floor(min.z);
    canvas.width=Math.ceil(max.x)-x0;canvas.height=Math.ceil(max.z)-z0;
    ctx.setTransform(1,0,0,1,-x0,-z0);ctx.lineWidth=3;ctx.lineJoin='round';
    ctx.fill(o.shape);ctx.stroke(o.shape);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    for(let z=0;z<canvas.height;z++)for(let x=0;x<canvas.width;x++){
      const i=x0+x+ox,j=z0+z+oz;
      if(i>=0&&i<W&&j>=0&&j<H&&data[4*(z*canvas.width+x)+3]>110)mask[i+j*W]=255;
    }
    ruins.needsUpdate=true;
    for(const front of w.frontages||[])for(const part of front.parts){
      part.getWorldPosition(touch);
      if(collapsed(touch.x,touch.z))part.visible=false;
    }
    for(const {m,box} of meshes)if(box.intersectsBox(o.bounds))coat(m);
    const rubble=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0x968e83}),112);
    const piece=new T.Object3D();let n=0;
    for(let k=0;k<180&&n<112;k++){
      const x=x0+Math.random()*canvas.width,z=z0+Math.random()*canvas.height;
      if(!collapsed(x,z))continue;
      piece.position.set(x,w.land(x,z)+.025,z);piece.rotation.set(.09,Math.random()*6,.12);
      piece.scale.set(.3+Math.random()*1.2,.05+.18*Math.random(),.23+Math.random()*.55);
      piece.updateMatrix();rubble.setMatrixAt(n++,piece.matrix);
    }
    rubble.count=n;w.scene.add(rubble);w.chunks.push([rubble,...o.b.c,170]);
    if(!silent)w.message?.((o.b.name||'建筑')+' · 已坍塌',1.4);
  }
  const materials=new WeakMap();
  function surface(original){
    if(materials.has(original))return materials.get(original);
    const m=original.clone();
    m.customProgramCacheKey=()=> 'kaiyuan-cuts-v2:'+original.customProgramCacheKey();
    m.onBeforeCompile=shader=>{
      original.onBeforeCompile(shader);
      shader.uniforms.kyCuts={value:uniforms};
      shader.uniforms.kyCount=count;shader.uniforms.kyRuins={value:ruins};
      shader.vertexShader='varying vec3 kyWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nkyWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader='varying vec3 kyWorld; uniform sampler2D kyRuins; uniform int kyCount; uniform vec4 kyCuts[32];\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(texture2D(kyRuins,(kyWorld.xz+vec2(1344.,512.))/vec2(3072.,2560.)).r>.5)discard;
        float kyEdge=100.;
        for(int i=0;i<32;i++){
          if(i>=kyCount) break;
          vec4 hole=kyCuts[i];
          kyEdge=min(kyEdge,length(kyWorld-hole.xyz)-hole.w);
        }
        if(kyEdge<0.)discard;`).replace('#include <opaque_fragment>',`
        outgoingLight*=mix(.19,1.,smoothstep(.0,.22,kyEdge));
        #include <opaque_fragment>`);
    };
    materials.set(original,m);materials.set(m,m);return m;
  }
  function coat(m){
    m.material=Array.isArray(m.material)?m.material.map(surface):surface(m.material);
    if(m.castShadow&&!m.customDepthMaterial)m.customDepthMaterial=surface(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));
  }
  function cache(){
    if(meshes.length)return;
    for(const root of w.structureRoots){
      root.updateWorldMatrix(true,true);
      root.traverse(m=>{
        if(!m.isMesh||seen.has(m)||m.isInstancedMesh||m.isSkinnedMesh||m.userData.breakable||
           m.material?.isShaderMaterial||!m.geometry?.attributes.position)return;
        seen.add(m);
        const g=m.geometry;
        if(!g.boundingBox)g.computeBoundingBox();
        const box=g.boundingBox.clone().applyMatrix4(m.matrixWorld),{min,max}=box;
        if(!Number.isFinite(min.x+min.z+max.x+max.z)||max.x-min.x>800||max.z-min.z>800)return;
        const entry={m,box};meshes.push(entry);
        for(let x=Math.floor(min.x/cell);x<=Math.floor(max.x/cell);x++)
          for(let z=Math.floor(min.z/cell);z<=Math.floor(max.z/cell);z++){
            const id=x+128*z;
            if(!grid.has(id))grid.set(id,[]);
            grid.get(id).push(entry);
          }
      });
    }
  }
  function visible(m){for(let p=m;p;p=p.parent)if(!p.visible)return false;return true;}
  const inHole=(q,r=0)=>holes.some(h=>h.distanceToSquared(q)<(h.r-r)**2&&h.r>r);
  function trace(ray,limit){
    cache();
    const list=new Set(),end=ray.ray.at(limit,touch),origin=ray.ray.origin;
    for(let x=Math.floor(Math.min(origin.x,end.x)/cell);x<=Math.floor(Math.max(origin.x,end.x)/cell);x++)
      for(let z=Math.floor(Math.min(origin.z,end.z)/cell);z<=Math.floor(Math.max(origin.z,end.z)/cell);z++)
        for(const e of grid.get(x+128*z)||[])list.add(e);
    let best=null;
    for(const {m,box} of list){
      if(box.distanceToPoint(origin)>limit||!ray.ray.intersectsBox(box)||!visible(m))continue;
      for(const hit of ray.intersectObject(m,false)){
        if(hit.distance>limit||hit.distance<.02||collapsed(hit.point.x,hit.point.z)||inHole(hit.point))continue;
        // Ground slabs stay walkable. Roof faces and vertical cladding can break.
        const p=hit.point;
        if(p.y<w.land(p.x,p.z)+.16)continue;
        limit=hit.distance;best=hit;break;
      }
    }
    return best;
  }
  function damage(point,spec){
    if(collapsed(point.x,point.z))return false;
    cache();
    let mark=marks.find(a=>a.distanceToSquared(point)<1.2);
    if(!mark){mark=point.clone();mark.hp=1;marks.push(mark);if(marks.length>80)marks.shift();}
    mark.hp-=spec.power;
    if(mark.hp>0&&!spec.radius)return false;
    marks.splice(marks.indexOf(mark),1);
    const h=point.clone();h.r=spec.radius?Math.min(4.9,spec.radius):Math.min(2.25,1.14+spec.power*.29);
    applyHole(h);
    const site=structureAt(point);
    if(site){
      site.loss+=spec.radius?4:1;
      if(site.loss>=10)collapse(site);
    }
    return true;
  }
  function applyHole(h){
    holes.push(h);if(holes.length>cap)holes.shift();
    count.value=holes.length;
    holes.forEach((p,i)=>uniforms[i].set(p.x,p.y,p.z,p.r));
    for(const {m,box} of meshes){
      if(box.distanceToPoint(h)>h.r+.23)continue;
      coat(m);
    }
  }
  const key=o=>[o.b.name,...o.b.c].join('|');
  function snapshot(){
    return {
      holes:holes.map(h=>[h.x,h.y,h.z,h.r]),
      marks:marks.map(m=>[m.x,m.y,m.z,m.hp]),
      losses:buildings.filter(o=>o.loss).map(o=>[key(o),o.loss])
    };
  }
  function restore(state){
    cache();
    for(const [x,y,z,hp] of state.marks)marks.push(Object.assign(new T.Vector3(x,y,z),{hp}));
    for(const [x,y,z,r] of state.holes)applyHole(Object.assign(new T.Vector3(x,y,z),{r}));
    const losses=new Map(state.losses);
    for(const o of buildings){
      o.loss=losses.get(key(o))||0;
      if(o.loss>=10)collapse(o,true);
    }
  }
  function open(x,z,y,r){
    if(collapsed(x,z))return true;
    if(!holes.length||y< -60)return false;
    const margin=Math.min(.45,r);
    return inHole(cut.set(x,y+.18,z),margin)&&inHole(cut.set(x,y+1.51,z),margin);
  }
  return {trace,snapshot,restore,damage,open,holes,collapsed,buildings,get revision(){return revision}};
}
