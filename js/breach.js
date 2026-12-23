import { T } from './kit.js';

// World-space cuts are shared across adjoining render chunks, including LOD
// variants. Never hide a whole batch: several halls can share one mesh.
export function masonry(w) {
  const meshes=[],seen=new Set(),grid=new Map(),cell=48;
  const holes=[],marks=[],touch=new T.Vector3(),cut=new T.Vector3();
  const cap=32, uniforms=Array.from({length:cap},()=>new T.Vector4(0,0,0,0));
  const count={value:0};
  const materials=new WeakMap();
  function surface(original){
    if(materials.has(original))return materials.get(original);
    const m=original.clone();
    m.customProgramCacheKey=()=> 'kaiyuan-cuts-v1';
    m.onBeforeCompile=shader=>{
      shader.uniforms.kyCuts={value:uniforms};
      shader.uniforms.kyCount=count;
      shader.vertexShader='varying vec3 kyWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nkyWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader='varying vec3 kyWorld; uniform int kyCount; uniform vec4 kyCuts[32];\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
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
        if(hit.distance>limit||hit.distance<.02||inHole(hit.point))continue;
        // Ground slabs stay walkable. Roof faces and vertical cladding can break.
        const p=hit.point;
        if(p.y<w.land(p.x,p.z)+.16)continue;
        limit=hit.distance;best=hit;break;
      }
    }
    return best;
  }
  function damage(point,spec){
    let mark=marks.find(a=>a.distanceToSquared(point)<1.2);
    if(!mark){mark=point.clone();mark.hp=6;marks.push(mark);if(marks.length>80)marks.shift();}
    mark.hp-=spec.power;
    if(mark.hp>0&&!spec.radius)return false;
    marks.splice(marks.indexOf(mark),1);
    const h=point.clone();h.r=spec.radius?Math.min(3.25,spec.radius):1.85;
    holes.push(h);if(holes.length>cap)holes.shift();
    count.value=holes.length;
    holes.forEach((p,i)=>uniforms[i].set(p.x,p.y,p.z,p.r));
    for(const {m,box} of meshes){
      if(box.distanceToPoint(h)>h.r+.23)continue;
      m.material=Array.isArray(m.material)?m.material.map(surface):surface(m.material);
      if(m.castShadow&&!m.customDepthMaterial)m.customDepthMaterial=surface(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));
    }
    return true;
  }
  function open(x,z,y,r){
    if(!holes.length||y< -60)return false;
    const margin=Math.min(.45,r);
    return inHole(cut.set(x,y+.18,z),margin)&&inHole(cut.set(x,y+1.51,z),margin);
  }
  return {trace,damage,open,holes};
}
