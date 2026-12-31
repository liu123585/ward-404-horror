import { T } from './kit.js';

// World-space cuts are shared across adjoining render chunks, including LOD
// variants. Never hide a whole batch: several halls can share one mesh.
export function masonry(w) {
  const meshes=[],seen=new Set(),grid=new Map(),cell=48;
  const holes=[],marks=[],touch=new T.Vector3(),cut=new T.Vector3();
  const cap=128, uniforms=Array.from({length:cap},()=>new T.Vector4(0,0,0,0));
  const count={value:0};
  // A session-local footprint mask lets independent buildings disappear
  // even where their exterior geometry shares a single draw call.
  const W=3072,H=2560,ox=1344,oz=512;
  const mask=new Uint8Array(W*H);
  const ruins=new T.DataTexture(mask,W,H,T.RedFormat);
  ruins.minFilter=ruins.magFilter=T.NearestFilter;ruins.needsUpdate=true;
  let revision=0;
  const collapsed=(x,z)=>x>=-ox&&x<W-ox&&z>=-oz&&z<H-oz&&mask[Math.floor(x+ox)+Math.floor(z+oz)*W]===255;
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
    return {b,bounds,shape,loss:0,drop:0};
  });
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  const areas=new Map();
  for(const o of buildings){
    const {min,max}=o.bounds;
    for(let i=Math.floor(min.x/32);i<=Math.floor(max.x/32);i++)
      for(let j=Math.floor(min.z/32);j<=Math.floor(max.z/32);j++){
        const key=i+128*j;
        if(!areas.has(key))areas.set(key,[]);
        areas.get(key).push(o);
      }
  }
  function footprint(x,z,pad=0){
    ctx.setTransform(1,0,0,1,0,0);ctx.lineWidth=2*pad||1;
    return areas.get(Math.floor(x/32)+128*Math.floor(z/32))?.find(({gone,bounds:{min,max},shape})=>!gone&&x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z&&
      (ctx.isPointInPath(shape,x,z)||(pad>0&&ctx.isPointInStroke(shape,x,z))));
  }
  const active=new Set();
  function offset(x,z){
    if(!active.size)return 0;
    const i=Math.floor(x+ox)+Math.floor(z+oz)*W,n=mask[i];
    return n>=9&&n<250?(n-9)*.25:falling.get(n-1)?.m.x||0;
  }
  const cutAt=(x,y,z)=>holes.length>0&&inHole(cut.set(x,y+offset(x,z),z));
  function structureAt(p){
    ctx.setTransform(1,0,0,1,0,0);ctx.lineWidth=3;
    return buildings.find(o=>!o.gone&&o.bounds.containsPoint(p)&&
      (ctx.isPointInPath(o.shape,p.x,p.z)||ctx.isPointInStroke(o.shape,p.x,p.z)));
  }
  // Approximate load paths along the actual footprint perimeter. Sample once per site.
  function supports(o){
    if(o.supports)return o.supports;
    const {min,max}=o.bounds,pts=[];
    ctx.setTransform(1,0,0,1,0,0);
    const inside=(x,z)=>ctx.isPointInPath(o.shape,x,z);
    for(let x=Math.floor(min.x);x<=max.x;x+=1.5)
      for(let z=Math.floor(min.z);z<=max.z;z+=1.5){
        if(!inside(x,z))continue;
        if(!inside(x-1.51,z)||!inside(x+1.51,z)||!inside(x,z-1.51)||!inside(x,z+1.51))
          pts.push(new T.Vector3(x,(o.b.level??0)+1.15,z));
      }
    return o.supports=pts;
  }
  function check(o){
    if(o.gone||o.falling||o.drop>=60)return;
    const pts=supports(o);
    if(pts.length<4)return;
    let broken=0;
    for(const p of pts){p.y=(o.b.level??0)+1.15+o.drop;if(inHole(p))broken++;}
    if(broken/pts.length>=.94&&broken>=4&&o.drop+1<(o.b.h||18))startFall(o);
  }
  const sections=Array.from({length:8},()=>new T.Vector4());
  const motion=Array.from({length:8},()=>new T.Vector4());
  const falling=new Map();
  function startFall(o){
    const index=motion.findIndex((_,i)=>!falling.has(i));
    if(index<0){o.queued=true;return;}
    o.queued=false;o.falling=true;
    const {min,max}=o.bounds,base=o.b.level??0,height=max.y-base;
    const m=motion[index],span=Math.max(1,max.x-min.x);
    m.set(o.drop,base,(min.x+max.x)*.5,0);
    const story=Math.max(2.9,Math.min(5,(o.b.h||18)/(o.b.floors||5)));
    sections[index].set(story,min.x,min.z,Math.max(1,max.z-min.z));
    active.add(o);
    o.target=Math.min(60,Math.round(Math.min(o.b.h||18,o.drop+story)*4)/4);
    if(o.target<=o.drop){o.falling=false;return;}
    stamp(o,index+1);
    for(const {m,box} of meshes)if(box.intersectsBox(o.bounds))coat(m);
    falling.set(index,{o,m,base,span,height,start:null});
    w.mapChanged?.();
  }
  w.anim.push((x,z,t)=>{
    for(const [id,f] of falling){
      f.start??=t;
      const elapsed=Math.max(0,t-f.start),drop=4.9*elapsed*elapsed;
      f.m.x=Math.min(f.o.target,f.o.drop+drop);
      if(f.m.x<f.o.target)continue;
      falling.delete(id);f.o.falling=false;f.o.drop=f.o.target;
      stamp(f.o,9+4*f.o.drop);revision++;w.mapChanged?.();
      const next=buildings.find(o=>o.queued);
      if(next)startFall(next);
    }
  });
  function stamp(o,value){
    const {min,max}=o.bounds,x0=Math.floor(min.x),z0=Math.floor(min.z);
    canvas.width=Math.ceil(max.x)-x0;canvas.height=Math.ceil(max.z)-z0;
    ctx.setTransform(1,0,0,1,-x0,-z0);ctx.lineWidth=3;ctx.lineJoin='round';
    ctx.fill(o.shape);ctx.stroke(o.shape);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    for(let z=0;z<canvas.height;z++)for(let x=0;x<canvas.width;x++){
      const i=x0+x+ox,j=z0+z+oz;
      if(i>=0&&i<W&&j>=0&&j<H&&data[4*(z*canvas.width+x)+3]>110)mask[i+j*W]=value;
    }
    ruins.needsUpdate=true;
  }
  function collapse(o,silent=false){
    o.gone=true;revision++;
    stamp(o,255);
    const x0=Math.floor(o.bounds.min.x),z0=Math.floor(o.bounds.min.z);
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
      piece.scale.set(1.1+Math.random()*2.7,.12+.54*Math.random(),.65+Math.random()*1.25);
      piece.updateMatrix();rubble.setMatrixAt(n++,piece.matrix);
    }
    rubble.count=n;w.scene.add(rubble);w.chunks.push([rubble,...o.b.c,170]);
    if(!silent)w.message?.((o.b.name||'建筑')+' · 已坍塌',1.4);
  }
  const materials=new WeakMap();
  function surface(original){
    if(materials.has(original))return materials.get(original);
    const m=original.clone();
    m.customProgramCacheKey=()=> 'kaiyuan-cuts-v4:'+original.customProgramCacheKey();
    m.onBeforeCompile=shader=>{
      original.onBeforeCompile(shader);
      shader.uniforms.kyCuts={value:uniforms};
      shader.uniforms.kyCount=count;shader.uniforms.kyRuins={value:ruins};
      shader.uniforms.kyFall={value:motion};shader.uniforms.kySections={value:sections};
      shader.vertexShader='varying vec3 kyWorld; varying float kyBuried; uniform sampler2D kyRuins; uniform vec4 kyFall[8]; uniform vec4 kySections[8];\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 initialKY=modelMatrix*vec4(transformed,1.);
        kyWorld=initialKY.xyz;
        kyBuried=1.;
        int slotKY=int(texture2D(kyRuins,(kyWorld.xz+vec2(1344.,512.))/vec2(3072.,2560.)).r*255.+.5);
        if(slotKY>0 && slotKY<=8){
          vec4 fallKY=kyFall[slotKY-1];
          float dh=fallKY.x;
          kyBuried=kyWorld.y-dh-fallKY.y;
          transformed-=inverse(mat3(modelMatrix))*vec3(0.,dh,0.);
        }else if(slotKY>=9&&slotKY<250){
          float dh=float(slotKY-9)*.25;
          transformed-=inverse(mat3(modelMatrix))*vec3(0.,dh,0.);
        }
        #include <project_vertex>`);
      shader.fragmentShader='varying vec3 kyWorld; varying float kyBuried; uniform sampler2D kyRuins; uniform int kyCount; uniform vec4 kyCuts[128];\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(kyBuried<0.||texture2D(kyRuins,(kyWorld.xz+vec2(1344.,512.))/vec2(3072.,2560.)).r>.99)discard;
        float kyEdge=100.;
        for(int i=0;i<128;i++){
          if(i>=kyCount) break;
          vec4 hole=kyCuts[i];
          vec3 delta=kyWorld-hole.xyz;
          if(dot(delta,delta)>hole.w*hole.w*2.56)continue;
          float seed=dot(floor(hole.xyz*4.),vec3(3.,7.,11.));
          vec3 a=delta/hole.w;
          float lean=mod(seed,9.)*.064-.256;
          a.y+=lean*(a.x+a.z);
          a.xz*=.86+mod(seed,5.)*.063;
          vec3 b=abs(a);
          float slab=max(b.x,max(b.y,b.z));
          float chip=fract(dot(floor(a*9.),vec3(.37,.61,.29))+seed*.125);
          float jag=fract(dot(floor(a*3.),vec3(.73,.29,.53))+seed*.25);
          kyEdge=min(kyEdge,(mix(slab,length(a),.42)-.84-.20*jag-.115*chip)*hole.w);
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
  // Share one traversal between background preparation and immediate queries.
  function* indexMeshes(){
    for(const root of w.structureRoots){
      root.updateWorldMatrix(true,false);
      const pending=[root];
      while(pending.length){
        const m=pending.pop();
        if(m!==root)m.updateWorldMatrix(false,false);
        for(let i=m.children.length-1;i>=0;i--)pending.push(m.children[i]);
        yield;
        if(!m.isMesh||seen.has(m)||m.isInstancedMesh||m.isSkinnedMesh||m.userData.breakable||
           m.material?.isShaderMaterial||!m.geometry?.attributes.position)continue;
        seen.add(m);
        const g=m.geometry;
        if(!g.boundingBox)g.computeBoundingBox();
        const box=g.boundingBox.clone().applyMatrix4(m.matrixWorld),{min,max}=box;
        if(!Number.isFinite(min.x+min.z+max.x+max.z)||max.x-min.x>800||max.z-min.z>800)continue;
        const entry={m,box};meshes.push(entry);
        for(let x=Math.floor(min.x/cell);x<=Math.floor(max.x/cell);x++)
          for(let z=Math.floor(min.z/cell);z<=Math.floor(max.z/cell);z++){
            const id=x+128*z;
            if(!grid.has(id))grid.set(id,[]);
            grid.get(id).push(entry);
          }
      }
    }
  }
  let cursor=indexMeshes();
  function cache(budget=Infinity){
    if(!cursor)return;
    const until=performance.now()+budget;
    do{
      for(let n=0;n<24;n++)if(cursor.next().done){cursor=null;return;}
    }while(performance.now()<until);
  }
  function prepare(){
    cache(3);
    if(cursor)setTimeout(prepare,8);
  }
  function visible(m){for(let p=m;p;p=p.parent)if(!p.visible)return false;return true;}
  // Same stepped fracture field in the ray, player and rendering paths.
  const fract=n=>n-Math.floor(n),mod=(n,d)=>n-d*Math.floor(n/d);
  const inHole=(q,r=0)=>holes.some(h=>{
    if(h.distanceToSquared(q)>2.56*h.r*h.r)return false;
    const seed=Math.floor(h.x*4)*3+Math.floor(h.y*4)*7+Math.floor(h.z*4)*11;
    const u=(q.x-h.x)/h.r,v=(q.z-h.z)/h.r,k=.86+mod(seed,5)*.063;
    const x=u*k,z=v*k,y=(q.y-h.y)/h.r+(mod(seed,9)*.064-.256)*(u+v);
    const chip=fract(Math.floor(x*9)*.37+Math.floor(y*9)*.61+Math.floor(z*9)*.29+seed*.125);
    const jag=fract(Math.floor(x*3)*.73+Math.floor(y*3)*.29+Math.floor(z*3)*.53+seed*.25);
    return .58*Math.max(Math.abs(x),Math.abs(y),Math.abs(z))+.42*Math.hypot(x,y,z)+r/h.r<.84+.20*jag+.115*chip;
  });
  function trace(ray,limit){
    let hit=scan(ray,limit,0);
    for(const dy of new Set(Array.from(active,o=>o.falling?offsetAtFall(o):o.drop))){
      if(!dy)continue;
      const moved=new T.Raycaster(ray.ray.origin.clone(),ray.ray.direction,ray.near,ray.far);
      moved.ray.origin.y+=dy;
      const other=scan(moved,hit?.distance??limit,dy);
      if(other){other.point.y-=dy;hit=other;}
    }
    return hit;
  }
  function offsetAtFall(o){for(const f of falling.values())if(f.o===o)return f.m.x;return o.drop;}
  function scan(ray,limit,dy){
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
        if(offset(p.x,p.z)!==dy||p.y-dy<w.land(p.x,p.z)+.16)continue;
        limit=hit.distance;best=hit;break;
      }
    }
    return best;
  }
  function damage(point,spec){
    if(collapsed(point.x,point.z))return false;
    cache();
    const dy=offset(point.x,point.z);point=point.clone();point.y+=dy;
    let mark=marks.find(a=>a.distanceToSquared(point)<1.2);
    if(!mark){mark=point.clone();mark.hp=1;marks.push(mark);if(marks.length>80)marks.shift();}
    mark.hp-=spec.power;
    if(mark.hp>0&&!spec.radius)return false;
    marks.splice(marks.indexOf(mark),1);
    const h=point.clone();h.r=spec.radius?Math.min(4.9,spec.radius):Math.min(2.25,1.14+spec.power*.29);
    applyHole(h);
    const site=structureAt(point);
    if(site&&Math.abs(h.y-dy-(site.b.level??0)-1.15)<h.r*1.6)check(site);
    return true;
  }
  function applyHole(h){
    // Repeated shots inside an existing void shouldn't evict unrelated breaches.
    if(holes.some(p=>p.r>=h.r&&p.distanceToSquared(h)<.04))return;
    holes.push(h);if(holes.length>cap)holes.shift();
    count.value=holes.length;
    holes.forEach((p,i)=>uniforms[i].set(p.x,p.y,p.z,p.r));
    const reach=h.r*1.6+.23,local=new Set();
    for(let x=Math.floor((h.x-reach)/cell);x<=Math.floor((h.x+reach)/cell);x++)
      for(let z=Math.floor((h.z-reach)/cell);z<=Math.floor((h.z+reach)/cell);z++)
        for(const entry of grid.get(x+128*z)||[])local.add(entry);
    for(const {m,box} of local)if(box.distanceToPoint(h)<=reach)coat(m);
  }
  const key=o=>[o.b.name,...o.b.c].join('|');
  function snapshot(){
    return {
      holes:holes.map(h=>[h.x,h.y,h.z,h.r]),
      marks:marks.map(m=>[m.x,m.y,m.z,m.hp]),
      losses:buildings.filter(o=>o.gone||o.drop||o.falling).map(o=>[key(o),o.gone?10:-(o.falling?o.target:o.drop)])
    };
  }
  function restore(state){
    cache();
    for(const [x,y,z,hp] of state.marks)marks.push(Object.assign(new T.Vector3(x,y,z),{hp}));
    for(const [x,y,z,r] of state.holes)applyHole(Object.assign(new T.Vector3(x,y,z),{r}));
    const losses=new Map(state.losses);
    for(const o of buildings){
      o.loss=losses.get(key(o))||0;
      if(o.loss<0){
        o.drop=Math.min(60,Math.round(-4*o.loss)/4);active.add(o);stamp(o,9+4*o.drop);
        for(const {m,box} of meshes)if(box.intersectsBox(o.bounds))coat(m);
      }
      if(o.loss>=10)collapse(o,true); // legacy completed ruins only
    }
  }
  function open(x,z,y,r){
    if(collapsed(x,z))return true;
    const dy=offset(x,z);y+=dy;
    if(dy&&y>=(footprint(x,z,1.5)?.bounds.max.y??Infinity)-8)return true;
    if(!holes.length||y< -60)return false;
    const margin=Math.min(.45,r);
    return inHole(cut.set(x,y+.18,z),margin)&&inHole(cut.set(x,y+1.51,z),margin);
  }
  return {prepare,cutAt,footprint,offset,trace,snapshot,restore,damage,open,holes,collapsed,buildings,get revision(){return revision}};
}
