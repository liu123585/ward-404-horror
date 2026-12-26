import {T} from './kit.js';

// Subdivide only struck terrain cells. Keep the original diagonal, UV scale and
// boundary elevations so tiles with different resolutions still meet.
export function softGround(w,tiles,key){
  const base=w.land, radius=2.55, depth=.73, dents=[];
  const offsets=new Map(), cellKey=(x,z)=>Math.floor(x)*8192+Math.floor(z);
  const height=(x,z)=>{
    let drop=0;
    for(const [a,b] of dents){
      const d=((a-x)**2+(b-z)**2)/(radius*radius);
      if(d<1)drop=Math.max(drop,depth*(1-d)**2);
    }
    return drop;
  };
  function rebuild(i,j){
    const tile=tiles.get(key(i,j));
    if(!tile)return;
    const {geo,n,mesh}=tile, step=128/n,X=i*128,Z=j*128;
    const affected=dents.filter(([x,z])=>x>=X-radius&&x<=X+128+radius&&z>=Z-radius&&z<=Z+128+radius);
    const touched=new Set();
    for(const [a,b] of affected){
      const c=Math.floor((a-X)/step),r=Math.floor((b-Z)/step),range=Math.ceil(radius/step);
      for(let v=Math.max(0,r-range);v<=Math.min(n-1,r+range);v++)
        for(let u=Math.max(0,c-range);u<=Math.min(n-1,c+range);u++)touched.add(v*(n+1)+u);
    }
    const cells=new Map(),indices=[],src=geo.index.array;
    // Removed triangles under bridges, garages and plazas must never be filled.
    for(let k=0;k<src.length;k+=3){
      const a=src[k],b=src[k+1],c=src[k+2],first=Math.min(a,b,c);
      const id=b===a+n+1?a:first-1;
      if(touched.has(id)){
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(a,b,c);
      }else indices.push(a,b,c);
    }
    const pos=Array.from(geo.attributes.position.array),uv=Array.from(geo.attributes.uv.array);
    const colors=new Array(pos.length).fill(1);
    for(const [id,triangles] of cells){
      if(triangles.length!==6){indices.push(...triangles);continue}
      const left=X+id%(n+1)*step,top=Z+Math.floor(id/(n+1))*step,sub=step*4,first=pos.length/3;
      const values=new Float32Array((sub+1)**2);
      for(let v=0;v<=sub;v++)for(let u=0;u<=sub;u++){
        const x=left+u*.25,z=top+v*.25,h=height(x,z),a=v*(sub+1)+u,k=first+a;
        values[a]=h;
        pos.push(x-X-64,base(x,z)-.09-h,z-Z-64);uv.push(x/6,z/6);
        const burn=Math.min(1,h*6),shade=.89+.09*Math.sin(182*x+731*z);
        colors.push(1-burn*.35*shade,1-burn*.79*shade,1-burn*.84*shade);
        if(u<sub&&v<sub)indices.push(k,k+sub+1,k+1,k+sub+1,k+sub+2,k+1);
      }
      for(let x=left;x<left+step;x++)for(let z=top;z<top+step;z++)
        offsets.set(cellKey(x,z),{left,top,sub,values});
    }
    const out=new T.BufferGeometry();
    out.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    out.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    out.setIndex(indices);out.computeVertexNormals();out.computeBoundingSphere();
    if(mesh.geometry!==geo)mesh.geometry.dispose();
    else {mesh.material=mesh.material.clone();mesh.material.vertexColors=true;}
    mesh.geometry=out;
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
    for(const [a,b,c,d,r] of w.segments){
      const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
      if((x-a-t*u)**2+(z-b-t*v)**2<(r+3.3)**2)return false;
    }
    for(const [u,v] of [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]]){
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
      dents.push([x,z]);
      for(let i=Math.floor((x-radius)/128);i<=Math.floor((x+radius)/128);i++)
        for(let j=Math.floor((z-radius)/128);j<=Math.floor((z+radius)/128);j++)changed.set(key(i,j),[i,j]);
    }
    for(const [i,j] of changed.values())rebuild(i,j);
    return !!changed.size;
  };
  w.soil={dents,apply};
}
