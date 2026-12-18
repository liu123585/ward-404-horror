import { T, clamp, group, put, rod, box, sign, bake } from './kit.js';

// Owner's relative survey: start on grass midway along the conference south,
// wrap west and then northwest; the garage mouth sits just north of the low end.
// Ten metres is an approximate usable corridor width, not a surveyed footprint.
const HALF=5, CUT=6.06, CAP=7.22, STEP=.74, DROP=2.64;
export function westCourtLayout(x,z) {
  const vec=(u,v)=>new T.Vector2(x+u,z+v);
  const a=vec(2.8,45.45), m=vec(-40.7,15.0), b=vec(-61.55,-5.53);
  const curves=[
    new T.CubicBezierCurve(a,vec(-14.4,45.43),vec(-36.6,37.45),m),
    new T.CubicBezierCurve(m,vec(-43.85,-2.25),vec(-48.55,-5.53),b),
  ];
  const rows=[];
  let length=0;
  for (const [k,curve] of curves.entries()) {
    const n=Math.ceil(curve.getLength()/STEP);
    for (let i=k?1:0;i<=n;i++) {
      const p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n);
      if(rows.length)length+=Math.hypot(p.x-rows.at(-1).x,p.y-rows.at(-1).z);
      rows.push({x:p.x,z:p.y,dx:t.x,dz:t.y,nx:-t.y,nz:t.x,s:length});
    }
  }
  const start=rows[0], end=rows.at(-1);
  const extend=(p,d)=>({...p,x:p.x+p.dx*d,z:p.z+p.dz*d,s:p.s+d});
  const pt=(r,u)=>[r.x+u*r.nx,r.z+u*r.nz];
  // Query the same indexed triangles the floor renderer uses. The wider cut
  // and rim overlap safely absorb the terrain mesh's one-metre triangle grid.
  function field(frames,width) {
    const cells=new Map(),size=8,key=(u,v)=>Math.floor(u/size)+':'+Math.floor(v/size);
    const add=(a,b,c,offsets,rr)=>{
      const l=Math.min(a[0],b[0],c[0]),r=Math.max(a[0],b[0],c[0]);
      const f=Math.min(a[1],b[1],c[1]),d=Math.max(a[1],b[1],c[1]);
      const q={a,b,c,offsets,rr,l,r,f,d};
      for(let i=Math.floor(l/size);i<=Math.floor(r/size);i++)for(let j=Math.floor(f/size);j<=Math.floor(d/size);j++){
        const k=i+':'+j;
        if(!cells.has(k)) cells.set(k,[]);
        cells.get(k).push(q);
      }
    };
    for(let i=1;i<frames.length;i++){
      const v=frames[i-1],w=frames[i],a=pt(v,-width),b=pt(v,width),c=pt(w,-width),d=pt(w,width);
      add(a,b,c,[-width,width,-width],[v,v,w]);
      add(b,d,c,[width,width,-width],[v,w,w]);
    }
    return (x,z)=>{
      for(const q of cells.get(key(x,z))??[]){
        const {a,b,c,l,r,f,d}=q;
        if(x<l-1e-7||x>r+1e-7||z<f-1e-7||z>d+1e-7)continue;
        const bx=b[0]-a[0],bz=b[1]-a[1],cx=c[0]-a[0],cz=c[1]-a[1],ux=x-a[0],uz=z-a[1];
        const det=bx*cz-bz*cx,v=(ux*cz-uz*cx)/det,w=(bx*uz-bz*ux)/det,u=1-v-w;
        if(u>=-1e-7&&v>=-1e-7&&w>=-1e-7)return {q,u,v,w};
      }
      return null;
    };
  }
  const isFloor=field(rows,HALF);
  const isCut=field([extend(start,-.28),...rows,extend(end,1.32)],CUT);
  let heights=null;
  const depth=r=>DROP*clamp(r.s/length,0,1);
  const gradeAt=(r,u)=>{
    const initial=heights[0]+(heights[1]-heights[0])*(u+HALF)/(2*HALF);
    return heights[2]+(initial-heights[2])*Math.max(0,1-r.s/13)-depth(r);
  };
  return {rows,start,end,length,half:HALF,cutWidth:CUT,capWidth:CAP,pt,extend,gradeAt,
    attachGround(land){
      heights=[...[-HALF,HALF].map(u=>land(...pt(start,u))),land(start.x,start.z)];
    },
    cutout(x,z){return !!isCut(x,z);},
    floor(x,z){
      if(!heights)return null;
      const hit=isFloor(x,z);
      if(!hit)return null;
      const {q:{offsets,rr},u,v,w}=hit;
      return u*gradeAt(rr[0],offsets[0])+v*gradeAt(rr[1],offsets[1])+w*gradeAt(rr[2],offsets[2]);
    },
  };
}

export function westCourt(w,f) {
  f.attachGround(w.land);
  const g=group(w.scene), stone=0xc3b5a3, rim=0xaf9f8f, iron=0x38484b;
  g.name='会议中心 · 西南下沉广场';
  const surfaces=new Map();
  const V=(r,u,y)=>{const [x,z]=f.pt(r,u);return [x,y,z];};
  const land=(r,u)=>w.land(...f.pt(r,u));
  function quad(color,a,b,c,d){
    if(!surfaces.has(color))surfaces.set(color,[]);
    surfaces.get(color).push(...a,...b,...c,...b,...d,...c);
  }
  function blockLine(a,b,lower,upper,thickness=.44){
    const dx=b[0]-a[0],dz=b[2]-a[2];
    w.oriented((a[0]+b[0])/2,(a[2]+b[2])/2,-Math.atan2(dz,dx),Math.hypot(dx,dz)+.19,thickness,upper,lower);
  }
  const {rows,gradeAt,start,end}=f;
  const height=(r,u)=>Math.max(gradeAt(r,u)+.095,land(r,u)+.008);
  const guard=(r,u)=>height(r,u)+.99*clamp(r.s/4,0,1);
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    const av=V(a,-HALF,gradeAt(a,-HALF)),au=V(a,HALF,gradeAt(a,HALF));
    const bv=V(b,-HALF,gradeAt(b,-HALF)),bu=V(b,HALF,gradeAt(b,HALF));
    quad(i%6===0?0xcbbdac:stone,av,au,bv,bu);
    for(const t of [-1,1]){
      const u=t*HALF, v=t*CAP;
      const A=V(a,u,gradeAt(a,u)-.08), B=V(b,u,gradeAt(b,u)-.08);
      const C=V(a,u,height(a,u)), D=V(b,u,height(b,u));
      // The inner wall divides the open plaza from the auditorium. The
      // outside wall supports the retained lawn; both are continuous meshes.
      quad(t<0?0x8c857c:0x827a72,A,C,B,D);
      for(let m=0;m<4;m++){
        const u0=u+(v-u)*m/4,u1=u+(v-u)*(m+1)/4;
        const cap=(r,j)=>V(r,j,j===u?height(r,u):land(r,j)+.005);
        quad(m?0xa69c8d:rim,cap(a,u0),cap(a,u1),cap(b,u0),cap(b,u1));
      }
      blockLine(C,D,Math.min(A[1],B[1])-.15,Math.max(guard(a,u),guard(b,u))+.08);
      if(i%2===0||i===rows.length-1){
        const p=rows[Math.max(0,i-(i%2===0?2:1))];
        for(const k of [.54,1]){
          const top=(r)=>height(r,u)+(guard(r,u)-height(r,u))*k;
          rod(g,iron,V(p,u,top(p)),V(b,u,top(b)),k===1?.052:.038);
        }
        if(b.s>1.1) {
          const [x,z]=f.pt(b,u), h=guard(b,u)-height(b,u);
          box(g,iron,x,height(b,u)+h/2,z,.075,h,.075);
        }
      }
    }
  }
  // Match the grass at the open south entrance, and cap the west end with a
  // retaining wall and guard, not a connection into the separate car garage.
  const pre=f.extend(start,-1.45), after=f.extend(end,2.45);
  const entrance=(r,u)=>V(r,u,r===start?gradeAt(start,u):land(r,u)+.005);
  const left=V(end,-HALF,gradeAt(end,-HALF)-.08),right=V(end,HALF,gradeAt(end,HALF)-.08);
  quad(rim,entrance(pre,-CAP),entrance(pre,CAP),entrance(start,-HALF),entrance(start,HALF));
  const endTop=u=>V(end,u,Math.max(land(end,u)+.008,gradeAt(end,clamp(u,-HALF,HALF))+.095));
  quad(0x827a72,left,right,endTop(-HALF),endTop(HALF));
  for(let j=0;j<12;j++){
    const u=-CAP+j*2*CAP/12,v=-CAP+(j+1)*2*CAP/12;
    quad(rim,endTop(u),endTop(v),V(after,u,land(after,u)+.008),V(after,v,land(after,v)+.008));
  }
  for(let j=0;j<8;j++){
    const u=-HALF+j*2*HALF/8,v=-HALF+(j+1)*2*HALF/8;
    const a=endTop(u),b=endTop(v);
    rod(g,iron,[a[0],a[1]+.99,a[2]],[b[0],b[1]+.99,b[2]],.052);
    rod(g,iron,[a[0],a[1]+.54,a[2]],[b[0],b[1]+.54,b[2]],.038);
    box(g,iron,a[0],a[1]+.495,a[2],.075,.99,.075);
    blockLine(a,b,Math.min(left[1],right[1])-.16,Math.max(a[1],b[1])+1.07);
  }
  const emblem=f.extend(start,-.62), u=-HALF-1.25, y=land(emblem,u);
  const [sx,sz]=f.pt(emblem,u);
  box(g,iron,sx,y+.73,sz,.14,1.51,.14);
  sign(g,'会议中心 · 西南下沉广场',sx,y+1.48,sz,5.4,.65,'#fff5dc','#415b5e',Math.PI/2);
  w.block(sx,sz,.14,.14,y+1.60,y-.08);
  // Batch rails/sign first. The generic bake would turn the custom double-
  // sided retaining faces into one-sided paint, hiding the outer rim.
  bake(g);
  for(const [c,positions] of surfaces){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.computeVertexNormals();
    const mesh=put(g,geo,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}),0,0,0);
    mesh.castShadow=false;
  }
  w.routes.push({name:'会议中心西南下沉广场',x:start.x,z:start.z,y:gradeAt(start,0),
    yaw:Math.atan2(start.dx,start.dz)});
  w.chunks.push([g,rows[Math.floor(rows.length/2)].x,rows[Math.floor(rows.length/2)].z,260]);
}
