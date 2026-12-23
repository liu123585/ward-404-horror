import { T, clamp, group, put, rod, box, sign, bake } from './kit.js';

// Owner's relative survey: start on grass midway along the conference south,
// wrap west and then northwest; the garage mouth sits just north of the low end.
// Second owner check: the paved strip widens smoothly from 5 m to 15 m.
const START_HALF=2.5, END_HALF=7.5, CUT_MARGIN=1.06, CAP_MARGIN=2.22, STEP=.74, DROP=2.64;
const STAGE_BANDS=[
  {outer:3.48,inner:.07,below:0},
  {outer:3.81,inner:3.48,below:.14},
  {outer:4.14,inner:3.81,below:.28},
  {outer:4.47,inner:4.14,below:.42},
];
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
  const halfAt=r=>START_HALF+(END_HALF-START_HALF)*clamp(r.s/length,0,1);
  const bounds=(r,margin=0)=>[-halfAt(r)-margin,halfAt(r)+margin];
  const middle=length*.752;
  const stageRows=rows.filter(r=>Math.abs(r.s-middle)<4.55);
  const stageCenter=stageRows[Math.floor(stageRows.length/2)];
  const stageBounds=(r,band)=>[halfAt(r)-band.outer,halfAt(r)-band.inner];
  const extend=(p,d)=>({...p,x:p.x+p.dx*d,z:p.z+p.dz*d,s:p.s+d});
  const pt=(r,u)=>[r.x+u*r.nx,r.z+u*r.nz];
  // Query the same indexed triangles the floor renderer uses. The wider cut
  // and rim overlap safely absorb the terrain mesh's one-metre triangle grid.
  function field(frames,boundsAt) {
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
      const v=frames[i-1],w=frames[i], [vl,vr]=boundsAt(v),[wl,wr]=boundsAt(w);
      const a=pt(v,vl),b=pt(v,vr),c=pt(w,wl),d=pt(w,wr);
      add(a,b,c,[vl,vr,wl],[v,v,w]);
      add(b,d,c,[vr,wr,wl],[v,w,w]);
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
  const isFloor=field(rows,r=>bounds(r));
  const isCut=field([extend(start,-.28),...rows,extend(end,1.32)],r=>bounds(r,CUT_MARGIN));
  const stageFields=STAGE_BANDS.map(band=>field(stageRows,r=>stageBounds(r,band)));
  let heights=null;
  const depth=r=>DROP*clamp(r.s/length,0,1);
  const gradeAt=(r,u)=>{
    const half=halfAt(r), initial=heights[0]+(heights[1]-heights[0])*(u+half)/(2*half);
    return heights[2]+(initial-heights[2])*Math.max(0,1-r.s/13)-depth(r);
  };
  const stageY=()=>gradeAt(stageCenter,0)+.57;
  return {rows,start,end,length,halfAt,pt,extend,gradeAt,stageRows,stageCenter,stageBounds,stageY,
    attachGround(land){
      heights=[...bounds(start).map(u=>land(...pt(start,u))),land(start.x,start.z)];
    },
    cutout(x,z){return !!isCut(x,z);},
    floor(x,z){
      if(!heights)return null;
      const hit=isFloor(x,z);
      if(!hit)return null;
      const {q:{offsets,rr},u,v,w}=hit;
      const h=u*gradeAt(rr[0],offsets[0])+v*gradeAt(rr[1],offsets[1])+w*gradeAt(rr[2],offsets[2]);
      const j=stageFields.findIndex(field=>field(x,z));
      return j<0 ? h : Math.max(h,stageY()-STAGE_BANDS[j].below);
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
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+.009,a[2]+(b[2]-a[2])*t];
  function blockLine(a,b,lower,upper,thickness=.44){
    const dx=b[0]-a[0],dz=b[2]-a[2];
    w.oriented((a[0]+b[0])/2,(a[2]+b[2])/2,-Math.atan2(dz,dx),Math.hypot(dx,dz)+.19,thickness,upper,lower);
  }
  const {rows,gradeAt,halfAt,start,end}=f, firstHalf=halfAt(start), lastHalf=halfAt(end);
  const height=(r,u)=>Math.max(gradeAt(r,u)+.095,land(r,u)+.008);
  const guard=(r,u)=>height(r,u)+.99*clamp(r.s/4,0,1);
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    const ha=halfAt(a),hb=halfAt(b);
    const av=V(a,-ha,gradeAt(a,-ha)),au=V(a,ha,gradeAt(a,ha));
    const bv=V(b,-hb,gradeAt(b,-hb)),bu=V(b,hb,gradeAt(b,hb));
    quad(i%6===0?0xcbbdac:stone,av,au,bv,bu);
    for(const t of [.095,.905])
      quad(0x877d70,mix(av,au,t-.01),mix(av,au,t+.01),mix(bv,bu,t-.01),mix(bv,bu,t+.01));
    if(i%2===0)quad(0x948979,mix(av,bv,.96),mix(au,bu,.96),mix(av,bv,1),mix(au,bu,1));
    for(const t of [-1,1]){
      const edge=r=>t*halfAt(r);
      const ua=edge(a),ub=edge(b);
      const A=V(a,ua,gradeAt(a,ua)-.08), B=V(b,ub,gradeAt(b,ub)-.08);
      const C=V(a,ua,height(a,ua)), D=V(b,ub,height(b,ub));
      // The inner wall divides the open plaza from the auditorium. The
      // outside wall supports the retained lawn; both are continuous meshes.
      quad(t<0?0x8c857c:0x827a72,A,C,B,D);
      // Thin stone courses follow the changing height of each retaining face.
      const leftAt=h=>V(a,ua-t*.016,Math.min(C[1],A[1]+h));
      const rightAt=h=>V(b,ub-t*.016,Math.min(D[1],B[1]+h));
      const band=(from,to,col)=>quad(col,leftAt(from),leftAt(to),rightAt(from),rightAt(to));
      band(.08,.24,0x69655f);
      for(let h=.75;h<Math.max(C[1]-A[1],D[1]-B[1]);h+=.66)band(h,h+.022,0x756f68);
      if(i%9===0&&D[1]-B[1]>.78&&!(t>0&&f.stageRows.includes(b))){
        const lamp=group(g,...V(b,ub-t*.036,B[1]+.52),Math.atan2(-t*b.nx,-t*b.nz));
        box(lamp,0x464942,0,0,0,.41,.19,.064);
        box(lamp,0xffdda4,0,-.012,.035,.34,.072,.012);
      }
      for(let m=0;m<4;m++){
        const cap=(r,j)=>{
          const u=edge(r),v=u+t*CAP_MARGIN*j/4;
          return V(r,v,j===0?height(r,u):land(r,v)+.005);
        };
        quad(m?0xa69c8d:rim,cap(a,m),cap(a,m+1),cap(b,m),cap(b,m+1));
      }
      blockLine(C,D,Math.min(A[1],B[1])-.15,Math.max(guard(a,ua),guard(b,ub))+.08);
      if(i%2===0||i===rows.length-1){
        const p=rows[Math.max(0,i-(i%2===0?2:1))];
        for(const k of [.54,1]){
          const top=r=>{const u=edge(r);return height(r,u)+(guard(r,u)-height(r,u))*k;};
          rod(g,iron,V(p,edge(p),top(p)),V(b,ub,top(b)),k===1?.052:.038);
        }
        if(b.s>1.1) {
          const [x,z]=f.pt(b,ub), h=guard(b,ub)-height(b,ub);
          box(g,iron,x,height(b,ub)+h/2,z,.075,h,.075);
        }
      }
    }
  }
  // Match the grass at the open south entrance, and cap the west end with a
  // retaining wall and guard, not a connection into the separate car garage.
  const pre=f.extend(start,-1.45), after=f.extend(end,2.45);
  const entrance=(r,u)=>V(r,u,r===start?gradeAt(start,u):land(r,u)+.005);
  const left=V(end,-lastHalf,gradeAt(end,-lastHalf)-.08),right=V(end,lastHalf,gradeAt(end,lastHalf)-.08);
  const preCap=firstHalf+CAP_MARGIN,endCap=lastHalf+CAP_MARGIN;
  quad(rim,entrance(pre,-preCap),entrance(pre,preCap),entrance(start,-firstHalf),entrance(start,firstHalf));
  const endTop=u=>V(end,u,Math.max(land(end,u)+.008,gradeAt(end,clamp(u,-lastHalf,lastHalf))+.095));
  quad(0x827a72,left,right,endTop(-lastHalf),endTop(lastHalf));
  for(let j=0;j<12;j++){
    const u=-endCap+j*2*endCap/12,v=-endCap+(j+1)*2*endCap/12;
    quad(rim,endTop(u),endTop(v),V(after,u,land(after,u)+.008),V(after,v,land(after,v)+.008));
  }
  for(let j=0;j<8;j++){
    const u=-lastHalf+j*2*lastHalf/8,v=-lastHalf+(j+1)*2*lastHalf/8;
    const a=endTop(u),b=endTop(v);
    rod(g,iron,[a[0],a[1]+.99,a[2]],[b[0],b[1]+.99,b[2]],.052);
    rod(g,iron,[a[0],a[1]+.54,a[2]],[b[0],b[1]+.54,b[2]],.038);
    box(g,iron,a[0],a[1]+.495,a[2],.075,.99,.075);
    blockLine(a,b,Math.min(left[1],right[1])-.16,Math.max(a[1],b[1])+1.07);
  }
  const emblem=f.extend(start,-.62), u=-firstHalf-1.25, y=land(emblem,u);
  const [sx,sz]=f.pt(emblem,u);
  box(g,iron,sx,y+.73,sz,.14,1.51,.14);
  sign(g,'会议中心 · 西南下沉广场',sx,y+1.48,sz,5.4,.65,'#fff5dc','#415b5e',Math.PI/2);
  w.block(sx,sz,.14,.14,y+1.60,y-.08);
  // This low, open-air stage touches the conference-side (+normal) wall.
  // The four tread bands follow the same triangles as the playable floor.
  const {stageRows,stageBounds,stageY,stageCenter}=f;
  const stageDeck=stageY(), titleY=stageDeck+1.58;
  for(const [j,band] of STAGE_BANDS.entries()){
    const y=stageDeck-band.below, floorColor=j===0?0x936f52:0xb9ad9d;
    for(let i=1;i<stageRows.length;i++){
      const a=stageRows[i-1],b=stageRows[i], [al,ar]=stageBounds(a,band),[bl,br]=stageBounds(b,band);
      quad(!j&&i%4===0?0xa88667:floorColor,V(a,al,y),V(a,ar,y),V(b,bl,y),V(b,br,y));
      if(j===0)for(let k=1;k<13;k++){
        const u=k/13,l=al+(ar-al)*u,r=bl+(br-bl)*u;
        quad(0x664e39,V(a,l,y+.006),V(a,l+.014,y+.006),V(b,r,y+.006),V(b,r+.014,y+.006));
      }
      quad(0xdac8a8,V(a,al,y+.007),V(a,al+.047,y+.007),V(b,bl,y+.007),V(b,bl+.047,y+.007));
      const next=STAGE_BANDS[j+1], belowA=next?stageDeck-next.below:gradeAt(a,al);
      const belowB=next?stageDeck-next.below:gradeAt(b,bl);
      quad(j===0?0x665547:0x8a8076,V(a,al,belowA),V(a,al,y),V(b,bl,belowB),V(b,bl,y));
    }
    for(const r of [stageRows[0],stageRows.at(-1)]){
      const [l,h]=stageBounds(r,band);
      quad(0x867a6b,V(r,l,gradeAt(r,l)),V(r,h,gradeAt(r,h)),V(r,l,y),V(r,h,y));
    }
  }
  for(const r of [stageRows[0],stageRows.at(-1)]){
    const [l,h]=stageBounds(r,STAGE_BANDS[0]);
    const a=V(r,l+.14,stageDeck+.72), b=V(r,h-.21,stageDeck+.72);
    rod(g,iron,a,b,.04);
    for(const u of [l+.14,h-.21]){
      const [x,z]=f.pt(r,u);
      box(g,iron,x,stageDeck+.37,z,.075,.75,.075);
    }
    blockLine(a,b,gradeAt(r,0)-.08,stageDeck+.77,.13);
  }
  // Timber facing stays within the existing wall collision strip.
  for(const r of stageRows.slice(1,-1)){
    const [x,z]=f.pt(r,halfAt(r)-.105);
    const slats=group(g,x,stageDeck,z,Math.atan2(-r.nx,-r.nz));
    box(slats,0x483b31,0,1.01,-.047,.75,2.02,.025);
    for(const shift of [-.24,0,.24])box(slats,0x805a41,shift,1.01,0,.208,2.02,.073);
  }
  const yaw=Math.atan2(-stageCenter.nx,-stageCenter.nz);
  const [sx2,sz2]=f.pt(stageCenter,halfAt(stageCenter)-.24);
  const fascia=group(g,sx2,stageDeck,sz2,yaw);
  box(fascia,0x53483f,0,titleY-stageDeck,.16,3.95,.67,.09);
  sign(fascia,'露 天 舞 台',0,titleY-stageDeck,.219,3.81,.57,'#f6e6c9','#665447',0);
  for(const i of [2,stageRows.length-3]){
    const r=stageRows[i], [x,z]=f.pt(r,halfAt(r)-.62);
    const speaker=group(g,x,stageDeck,z,Math.atan2(-r.nx,-r.nz));
    box(speaker,0x3c4040,0,.4,0,.42,.80,.38);
    for(const h of [.25,.55])box(speaker,0x565656,0,h,.196,.29,.21,.023);
    w.oriented(x,z,speaker.rotation.y,.42,.38,stageDeck+.81,stageDeck-.04);
  }
  const [stageX,stageZ]=f.pt(stageCenter,halfAt(stageCenter)-5.45);
  w.routes.push({name:'会议中心西南下沉广场 · 露天舞台',x:stageX,z:stageZ,
    y:gradeAt(stageCenter,halfAt(stageCenter)-5.45),yaw:Math.atan2(stageCenter.nx,stageCenter.nz)});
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
