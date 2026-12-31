import {T} from './kit.js';

// Subdivide only struck terrain cells. Keep the original diagonal, UV scale and
// boundary elevations so tiles with different resolutions still meet.
export function softGround(w,tiles,key){
  const base=w.land, radius=2.55, depth=.73, dents=[];
  const offsets=new Map(), cellKey=(x,z)=>Math.floor(x)*8192+Math.floor(z);
  // Keep asphalt, paving and markings cut away over the same terrain that
  // movement queries. Compile only for road batches touched by a crater.
  const surfaces=[],layers=new WeakMap(),centres=Array.from({length:48},()=>new T.Vector2());
  const count={value:0};
  function register(mesh){
    mesh.computeBoundingBox?.();
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    surfaces.push({mesh,box:mesh.isInstancedMesh?mesh.boundingBox:mesh.geometry.boundingBox});
  }
  function perforated(original){
    if(layers.has(original))return layers.get(original);
    const m=original.clone();
    m.customProgramCacheKey=()=> 'open-road:'+original.customProgramCacheKey();
    m.onBeforeCompile=(s,renderer)=>{
      original.onBeforeCompile(s,renderer);
      s.uniforms.dentXY={value:centres};s.uniforms.dentN=count;
      s.vertexShader='varying vec2 roadSite;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 spot=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          spot=instanceMatrix*spot;
        #endif
        roadSite=(modelMatrix*spot).xz;`);
      s.fragmentShader='varying vec2 roadSite; uniform vec2 dentXY[48]; uniform int dentN;\n'+
        s.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          float margin=100.;
          for(int j=0;j<48;j++){
            if(j>=dentN)break;
            vec2 off=roadSite-dentXY[j];
            margin=min(margin,dot(off,off));
          }
          float grit=sin(roadSite.x*14.2+roadSite.y*6.)*sin(roadSite.y*17.3-roadSite.x*3.);
          float edge=sqrt(margin)+grit*.073+.083*sin(roadSite.x*5.+roadSite.y*2.)+.064*cos(roadSite.y*7.);
          if(edge<2.10)discard;`).replace('#include <opaque_fragment>',`
          outgoingLight*=mix(vec3(.14,.095,.066),vec3(1.),smoothstep(2.10,2.79,edge));
          #include <opaque_fragment>`);
    };
    layers.set(original,m);layers.set(m,m);return m;
  }
  function uncover(x,z){
    centres[count.value++].set(x,z);
    for(const {mesh,box:{min,max}} of surfaces)
      if(x>=min.x-3&&x<=max.x+3&&z>=min.z-3&&z<=max.z+3)
        mesh.material=perforated(mesh.material);
  }
  // Retain the source height grid and only retire triangles once. Each
  // crater owns a small patch. Overlapping hits update shared cells in place.
  function rebuild(i,j,added){
    const tile=tiles.get(key(i,j));
    if(!tile)return;
    const {geo,n,mesh}=tile,step=128/n,X=i*128,Z=j*128,sub=step*4;
    if(!tile.cuts){
      const faces=new Map(),raw=geo.index.array;
      for(let k=0;k<raw.length;k+=3){
        const a=raw[k],b=raw[k+1],c=raw[k+2];
        const id=b===a+n+1?a:Math.min(a,b,c)-1;
        const prev=faces.get(id);
        faces.set(id,prev==null?k:prev===k-3?~prev:null);
      }
      tile.cuts={faces,patches:new Map()};
      mesh.geometry=geo.clone();
      const original=mesh.material;
      const src=mesh.material;
      mesh.material=src.clone();mesh.material.vertexColors=true;
      mesh.material.customProgramCacheKey=()=> 'broken-terrain:'+src.customProgramCacheKey();
      mesh.material.onBeforeCompile=(s,r)=>{
        src.onBeforeCompile(s,r);
        s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
          float burn=1.-vColor.r;
          vec2 pebble=groundXYZ.xz*12.;
          vec2 shard=floor(pebble+sin(pebble.yx*1.43)*.34);
          float gravel=fract(sin(dot(shard,vec2(14.8,89.1)))*4276.4);
          float grit=fract(sin(dot(floor(pebble*4.),vec2(87.1,43.2)))*2375.);
          vec3 rock=mix(vec3(.048,.032,.026),vec3(.179,.139,.097),gravel*gravel);
          rock*=mix(.53,1.25,grit)*(.56+.44*vColor.g);
          diffuseColor.rgb=mix(diffuseColor.rgb,rock,smoothstep(.08,.62,burn));`);
      };
      tile.cuts.material=mesh.material;
      mesh.material=original;
    }
    const {faces,patches,material}=tile.cuts;
    const pending=[],dirty=new Set(),stride=(sub+1)**2;
    for(const [x,z] of added){
      for(let v=Math.max(0,Math.floor((z-Z-radius)/step));v<=Math.min(n-1,Math.floor((z-Z+radius)/step));v++)
        for(let u=Math.max(0,Math.floor((x-X-radius)/step));u<=Math.min(n-1,Math.floor((x-X+radius)/step));u++){
          const id=v*(n+1)+u,face=faces.get(id);
          if(!(face<0))continue;
          let cell=patches.get(id);
          if(!cell){
            const left=X+u*step,top=Z+v*step;
            cell={left,top,sub,values:new Float32Array(stride),first:pending.length*stride};
            patches.set(id,cell);pending.push(cell);
            const idx=mesh.geometry.index;
            idx.array.fill(0,~face,(~face)+6);idx.needsUpdate=true;
            for(let a=left;a<left+step;a++)for(let b=top;b<top+step;b++)offsets.set(cellKey(a,b),cell);
          }
          for(let r=0;r<=sub;r++)for(let c=0;c<=sub;c++){
            const d=((cell.left+c*.25-x)**2+(cell.top+r*.25-z)**2)/(radius*radius);
            const k=r*(sub+1)+c;
            if(d<1)cell.values[k]=Math.max(cell.values[k],depth*(1-d)**2);
          }
          dirty.add(cell);
        }
    }
    if(pending.length){
      const out=new T.BufferGeometry(),size=pending.length*stride;
      for(const [attr,d] of [['position',3],['uv',2],['color',3]])out.setAttribute(attr,new T.BufferAttribute(new Float32Array(size*d),d));
      const indices=[];
      for(const cell of pending){
        cell.out=out;
        for(let v=0;v<sub;v++)for(let u=0;u<sub;u++){
          const k=cell.first+v*(sub+1)+u;
          indices.push(k,k+sub+1,k+1,k+sub+1,k+sub+2,k+1);
        }
      }
      out.setIndex(indices);
      const part=new T.Mesh(out,material);part.receiveShadow=mesh.receiveShadow;mesh.add(part);
    }
    const changed=new Set();
    for(const {out,first,left,top,values} of dirty){
      const {position,uv,color}=out.attributes;
      for(let v=0;v<=sub;v++)for(let u=0;u<=sub;u++){
        const x=left+u*.25,z=top+v*.25,a=v*(sub+1)+u,k=first+a,h=values[a];
        position.setXYZ(k,x-X-64,base(x,z)-.09-h,z-Z-64);
        uv.setXY(k,x/6,z/6);color.setXYZ(k,1-Math.min(1,h*74),1-h/depth,1);
      }
      position.needsUpdate=color.needsUpdate=true;changed.add(out);
    }
    for(const out of changed){out.computeVertexNormals();out.computeBoundingSphere();}
  }
  w.land=(x,z)=>{
    const y=base(x,z);
    if(!offsets.size)return y;
    const patch=offsets.get(cellKey(x,z));if(!patch)return y;
    const {left,top,sub,values}=patch,u=(x-left)*4,v=(z-top)*4;
    const c=Math.min(sub-1,Math.floor(u)),r=Math.min(sub-1,Math.floor(v)),a=u-c,b=v-r,k=c+r*(sub+1);
    const down=values[k+sub+1],right=values[k+1];
    return y-(a+b<=1?values[k]*(1-a-b)+a*right+b*down:
      values[k+sub+2]*(a+b-1)+right*(1-b)+down*(1-a));
  };
  function eligible(x,z){
    if(!Number.isFinite(x)||!Number.isFinite(z)||x< -1024||x>895||z< -298||z>1675)return false;
    if(w.zones.some(q=>Math.abs(q.x-x)<q.a+4&&Math.abs(q.z-z)<q.b+4))return false;
    // Leave the stairs, decks and cutouts to their dedicated height models.
    if(w.steps.some(([a,b,u,v])=>Math.abs(x-a)<u+radius&&Math.abs(z-b)<v+radius))return false;
    for(const [u,v] of [[0,0],[1.8,1.8],[-1.8,1.8],[-1.8,-1.8],[1.8,-1.8],[radius,0],[-radius,0],[0,radius],[0,-radius]]){
      const a=x+u,b=z+v,y=base(a,b);
      if(w.lake(a,b)!=null||w.deck(a,b)!=null||w.entry(a,b)||w.garageCut(a,b)||w.conference.cutout(a,b)
        ||w.flagCourt.height(a,b)!=null||w.parkingAt(a,b,y)||w.solid(a,b,.35,false,y+.3)
        ||Math.abs(w.bridgeHeight(a,b,y)-w.land(a,b))>.085)return false;
    }
    return true;
  }
  const apply=rows=>{
    const changed=new Map();
    for(const row of rows){
      if(dents.length>=48||!Array.isArray(row)||row.length!==2)break;
      const [x,z]=row;
      if(!eligible(x,z)||dents.some(([a,b])=>(x-a)**2+(z-b)**2<.36))continue;
      dents.push([x,z]);uncover(x,z);
      for(let i=Math.floor((x-radius)/128);i<=Math.floor((x+radius)/128);i++)
        for(let j=Math.floor((z-radius)/128);j<=Math.floor((z+radius)/128);j++){
          const id=key(i,j);
          if(!changed.has(id))changed.set(id,[i,j,[]]);
          changed.get(id)[2].push(row);
        }
    }
    for(const [i,j,added] of changed.values())rebuild(i,j,added);
    return !!changed.size;
  };
  w.soil={dents,apply,register};
}
