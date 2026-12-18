import { threshold } from './portals.js';
import { T, instances, box, cyl, put, rod, group, bake, sign, clamp } from './kit.js';

const iron = 0x374d57, light = 0xe6e1d5, gold = 0xf2cb69;

function aircon(g,x,y,z) {
  box(g,0xb0b8b4,x,y,z,1.29,0.72,0.47);
  box(g,iron,x+0.29,y,z-0.242,0.55,0.56,0.04);
  cyl(g,0x869398,x+0.29,y,z-0.27,0.23,0.033,8).rotation.x = Math.PI/2;
  for (let j=-2;j<=2;j++) box(g,light,x-0.28,y+0.093*j,z-0.25,0.46,0.025,0.04);
  for (const side of [-1,1]) box(g,iron,x+0.47*side,y-0.39,z,0.068,0.08,0.68);
}

// For closed shells mount labels and plant on the actual longest edge, not
// the empty corner of a bounding box. The door orientation remains unknown.
export function exterior(g,b) {
  let best = 0, edge, area = 0;
  const pts = b.pts;
  for (let i=0;i<pts.length;i++) {
    const [x,z]=pts[i], [u,v]=pts[(i+1)%pts.length], len=Math.hypot(u-x,v-z);
    area+=x*v-u*z;
    if (len>best) {best=len; edge=[x,z,u,v];}
  }
  if (!edge || best < 1.2) return;
  const [x,z,u,v]=edge;
  const yaw = Math.atan2(z-v,u-x) + (area < 0 ? Math.PI : 0);
  const wall = group(g,(x+u)/2,0,(z+v)/2,yaw);
  const label=b.name || '楼名待核实';
  if (b.labelPart !== false) {
    const width=Math.min(best*0.84,Math.max(4,label.length*0.74));
    box(wall,iron,0,3.1,-0.07,width+0.1,0.98,0.14);
    sign(wall,label,0,3.1,-0.151,width,0.91,'#fff3d3','#344c52');
  }
  if (best>=5 && b.h>5) aircon(wall,-best*0.28,4.36,-0.31);
  box(wall,light,0,b.h+0.09,0,best,0.18,0.25);
}

function frontage(w,q,g,roof) {
  const {x,z,a,b,y,n}=q, f=z-b;
  const count = clamp(Math.floor(a/12),1,5);
  for (const side of [-1,1]) {
    for (let i=0;i<count;i++) {
      const u=side*(7+(a-9)*(i+0.5)/count);
      if (Math.abs(u)<a-0.9 && roof>6 && !w.linkGap(x+u,f)) {
        aircon(g,x+u,y+4.61,f-0.29);
        if (roof>14) aircon(g,x+u,y+11.65,f-0.29);
      }
    }
    const u=x+side*a*0.905;
    box(g,iron,u,y+roof+0.37,z,2.8,0.31,1.7);
    box(g,0xa5aaa8,u,y+roof+0.84,z,2.49,0.69,1.46);
    for (const dir of [-1,1]) cyl(g,iron,u+dir*0.6,y+roof+1.22,z,0.46,0.09,8);
  }
  for(const d of q.entries||[]) if(!d.stair) threshold(w,d,y,n,g);
}

function roads(w,chunk) {
  for (const id of [41,43,48,50,51,53,54,56,59,60,62,66,67,68,69,70,72,74,106,215,221,243,291,292]) {
    const r=w.roads[id]; if (!r) continue;
    for (let j=1;j<r.pts.length;j++) {
      const [x,z]=r.pts[j-1], [u,v]=r.pts[j], l=Math.hypot(u-x,v-z);
      if (l<26) continue;
      const yaw=Math.atan2(u-x,v-z), c=Math.cos(yaw), s=Math.sin(yaw);
      const center=Math.min(l*0.5,17), cx=x+s*center, cz=z+c*center;
      if (cz<15 || w.bridgeClearance(cx,cz) || w.solid(cx,cz,5) ||
        w.garages.some(([a,b])=>Math.abs(cx-a)<26&&Math.abs(cz-b-30)<42) ||
        w.zones.some(q=>Math.abs(cx-q.x)<q.a+5&&Math.abs(cz-q.z)<q.b+7)) continue;
      const g=group(chunk(cx,cz),cx,0,cz,yaw);
      for (let i=-4; i<=4;i++)
        box(g,0xfff8e4,i*r.w/10,0.071,0,r.w/18,0.014,3.16);
      for (let i=-7;i<=7;i++)
        box(g,i%2?iron:gold,r.w*i/16,0.095,-5.2,r.w/16,0.072,0.46);
      cyl(g,0x3d4b52,r.w*0.28,0.069,6,0.47,0.023);
      cyl(g,0x6d797d,r.w*0.28,0.085,6,0.39,0.023);
      for (let j=-2;j<=2;j++) box(g,iron,r.w*0.28,0.098,6+j*0.115,0.55,0.006,0.033);
      w.streetCount++;
      break;
    }
  }
}

function shore(w) {
  const groups=new Map();
  for (const water of w.waters) {
    if (water.schematic) continue;
    for (let j=1;j<water.pts.length;j++) {
      const [x,z]=water.pts[j-1], [u,v]=water.pts[j], L=Math.hypot(u-x,v-z);
      if (L<14) continue;
      const yaw=Math.atan2(u-x,v-z), c=Math.cos(yaw), s=Math.sin(yaw);
      for (let k=6;k<L-4;k+=20) {
        const cx=x+s*k, cz=z+c*k;
        if (cx>889) continue;
        const side=w.lake(cx+2*c,cz-2*s)==null?1:-1;
        const at=(t)=>[cx+s*t+side*2*c,cz+c*t-side*2*s];
        const pts=[-3,-1,1,3].map(t=>at(t));
        if (pts.some(([a,b])=>w.lake(a,b)!=null || w.bridgeClearance(a,b) ||
          w.onRoad(a,b,1.3) || w.solid(a,b,1) ||
          w.zones.some(q=>Math.abs(a-q.x)<q.a+3&&Math.abs(b-q.z)<q.b+4))) continue;
        const y=pts.map(p=>w.land(...p));
        if (Math.max(...y)-Math.min(...y)>0.5) continue;
        const key=Math.floor(cx/120)+':'+Math.floor(cz/120);
        if (!groups.has(key)) groups.set(key,[group(w.scene),cx,cz]);
        const [g]=groups.get(key);
        pts.forEach(([a,b],i)=>{
          box(g,iron,a,y[i]+0.49,b,0.11,1.18,0.11);
          if (i>0) for (const h of [0.49,1.04])
            rod(g,h>1?light:iron,[pts[i-1][0],y[i-1]+h,pts[i-1][1]],[a,y[i]+h,b],0.046);
        });
        w.oriented(...at(0),yaw,0.12,6.08);
        w.shoreCount++;
      }
    }
  }
  for (const [g,x,z] of groups.values()) w.chunks.push([bake(g),x,z,245]);
}

function peonies(w) {
  // School reporting confirms area and cultivars. The outline by the lake, paths and
  // cultivar placement illustrate a walkable garden, not a surveyed planting map.
  const x=-164,z=970,a=80,b=17912/(4*a),g=group(w.scene),path=group(w.scene);
  const garden=w.garden={x,z,a,b,area:4*a*b,beds:0,blooms:0};
  const bud=new T.IcosahedronGeometry(1,0), beds=group(w.scene);
  const names=['洛阳红','梨花粉','玉板白','黄翠羽'], colors=[0xb53059,0xf0a5b3,0xfff4e8,0xf4e292];
  const sites=names.map(()=>[]);
  for(let dx=-70;dx<=70;dx+=14) for(let dz=-42;dz<=42;dz+=12) {
    if(!dx||!dz) continue;
    const u=x+dx,v=z+dz;
    if(w.onRoad(u,v,6)||w.lake(u,v)!=null) continue;
    const index=(dx>0?1:0)+(dz>0?2:0);
    garden.beds++;
    for(let j=-3;j<=3;j++) for(let k=-2;k<=2;k++) {
      const X=u+j*1.17,Z=v+k*1.12;
      if(w.onRoad(X,Z,.7)||w.lake(X,Z)!=null) continue;
      const n=sites[index].length;
      sites[index].push([X,Z,2.39*n,.86+.21*Math.abs(Math.cos(n)),w.land(X,Z)]);
      garden.blooms++;
    }
  }
  colors.forEach((color,i)=>{
    const flower=new T.Group();
    put(flower,bud,0x477f42,0,.23,0,.65,.4,.56);
    for(let j=0;j<7;j++) {
      const r=j*2*Math.PI/7;
      put(flower,bud,color,.134*Math.cos(r),.63,.134*Math.sin(r),.144,.104,.123);
    }
    put(flower,bud,gold,0,.71,0,.092,.084,.092);
    instances(beds,bake(flower),sites[i]);
  });
  function marker(X,Z,title,width=3.8) {
    const y=w.land(X,Z);
    box(g,iron,X,y+.77,Z,.13,1.6,.13);
    box(g,0x325445,X,y+1.46,Z,width,.82,.15);
    for(const s of [-1,1]) sign(g,title,X,y+1.46,Z+s*.084,width,.74,'#fff1c4','#325445',s>0?0:Math.PI);
    w.block(X,Z,.13,.13);
  }
  marker(x+4,z-45,'牡丹园 · 琴湖畔 · 校方报道 17,912 m²',8.0);
  for(const [i,name] of names.entries()) marker(x+(i%2?5:-5),z+(i<2?-18:18),name+' · 报道品种 / 花床示意');
  for(let k=-25;k<=25;k++) {
    const v=z+2*k;
    if(w.lake(x,v)==null && !w.onRoad(x,v,1)) {
      box(path,0xb9a28b,x,-.028,v,4.8,.11,2.01);
      for(const s of [-1,1]) box(path,0xe3d5b4,x+2.4*s,.01,v,.12,.096,2.01);
    }
  }
  w.drape(bake(path));
  const y=w.land(x,z);
  // Open pavilion with a clear walk-through aisle; only visible posts collide.
  for(let i=0;i<6;i++) {
    const r=i*Math.PI/3+Math.PI/6,X=x+3.88*Math.sin(r),Z=z+3.88*Math.cos(r);
    box(g,0x8d4538,X,y+1.65,Z,.27,3.85,.27);
    w.block(X,Z,.27,.27);
    rod(g,0x80553c,[X,y+3.51,Z],[x,y+5.42,z],.14);
  }
  for(let j=0;j<3;j++) cyl(g,j===0?0x244f4d:0x36716a,x,y+3.64+j*.49,z,5.33-j*1.47,.3,6);
  cyl(g,gold,x,y+5.35,z,.21,.77,6);
  w.routes.push({x,z:z-46,name:'牡丹园 · 知行路（游戏示意）'},{x,z:z-7,name:'牡丹园 · 凉亭拍照'});
  w.chunks.push([bake(g),x,z,240],[beds,x,z,178],[path,x,z,230]);
}

export function streets(w) {
  const sections=new Map(), marks=new Map();
  const part=(list,x,z)=>{
    const key=Math.floor(x/155)+':'+Math.floor(z/155);
    if (!list.has(key)) list.set(key,[group(w.scene),x,z]);
    return list.get(key)[0];
  };
  w.aprons=[];w.streetCount=0;w.shoreCount=0;
  for (const b of w.buildings) {
    const q=w.zones.find(q=>q.n===b.name);
    if (!q || q.outside || b.exteriorOnly) continue;
    frontage(w,q,part(sections,q.x,q.z),b.h);
  }
  const grade=w.bridgeHeight;
  w.bridgeHeight=(x,z,y)=>{
    for (const p of w.aprons) {
      const dx=x-p.x,dz=z-p.z,d=dx*p.dx+dz*p.dz,u=p.dx*dz-p.dz*dx;
      if (d>0&&d<=1.8&&Math.abs(u)<p.half)
        return p.y+(u>p.half-p.ramp ? .14*(1-d/1.8) : d>.9?.07:.14);
    }
    return grade(x,z,y);
  };
  roads(w,(x,z)=>part(marks,x,z));
  for (const [g,x,z] of sections.values()) w.chunks.push([bake(g),x,z,298]);
  for (const [g,x,z] of marks.values()) {
    w.drape(bake(g));
    w.chunks.push([g,x,z,330]);
  }
  shore(w);
  peonies(w);
}

// Labels are geometry, not through-wall HUD sprites. All four normal vectors
// point outward, and the plan view is a fifth upward-facing sign.
export function wayfinding(w) {
  const bins=new Map();
  w.facadeLabels=[];
  function board(name,x,z,y,a,b,yaw=0) {
    const cx=Math.round(x/170)*170, cz=Math.round(z/170)*170;
    const key=cx+':'+cz;
    if(!bins.has(key)) bins.set(key,[group(w.scene),cx,cz]);
    const g=group(bins.get(key)[0],x,y,z,yaw);
    const pending=name.includes('待核实'), dorm=/园.*\d/.test(name);
    const bg=pending?'#475561':dorm?'#7d3228':'#153e53';
    const ink=pending?'#f5f1df':'#ffefbb';
    const aim=pending?2.25:5.05;
    const width=Math.min(Math.max(15,name.length*aim),a*1.97);
    const depth=Math.min(Math.max(15,name.length*aim),b*1.97);
    const height=Math.min(7,Math.max(2.42,width*1.5/name.length));
    const ref={name,x,z,y,a,b,yaw,faces:[]};
    w.facadeLabels.push(ref);
    const face=(rot,r,span)=>{
      const frame=group(g,Math.sin(rot)*r,0,Math.cos(rot)*r,rot);
      const high=Math.min(height,Math.max(2,span*1.53/name.length));
      ref.faces.push({rot,r,span,height:high});
      box(frame,iron,0,high/2-.12,-.13,span+.14,high+.44,.31);
      for (const s of [-1,1]) box(frame,gold,0,high/2+s*(high/2+.038),.03,span+.18,.079,.037);
      sign(frame,name,0,high/2,.05,span,high,ink,bg,0);
    };
    face(0,b,width);face(Math.PI,b,width);
    face(Math.PI/2,a,depth);face(-Math.PI/2,a,depth);
    const topW=Math.min(width*1.45,a*1.87),topH=Math.min(1.63*topW/name.length,b*1.62);
    ref.roof={width:topW,height:topH};
    box(g,iron,0,.09,0,topW+.22,.28,topH+.22);
    const roof=sign(g,name,0,.257,0,topW,topH,ink,bg,0);
    roof.rotation.x=-Math.PI/2;
  }
  for(const b of w.buildings) {
    if (b.photoDorm || b.farmId) continue; // photo-driven gold wall numbers are already rendered
    const [l,f,r,d]=b.rect;
    if(r<-1030 || l>900 || d< -303 || f>1680) continue;
    if(b.name.includes('医院')) {
      board('第一附属医院（开元院区）',625,1080,w.land(625,1080)+56,22.8,16.9);
      continue;
    }
    let x=(l+r)/2, z=(f+d)/2, a=(r-l)/2, depth=(d-f)/2, yaw=0;
    if(!b.name || b.exteriorOnly || /茶水|热水房|浴池/.test(b.name)) {
      // Align the sign frame with the longest actual shell edge.
      let best=0;
      for(let j=1;j<b.pts.length;j++) {
        const [u,v]=b.pts[j-1], [p,q]=b.pts[j], len=Math.hypot(p-u,q-v);
        if(len>best){best=len;yaw=Math.atan2(v-q,p-u);}
      }
      const co=Math.cos(yaw),si=Math.sin(yaw);
      const X=b.pts.map(([x,z])=>x*co-z*si), Z=b.pts.map(([x,z])=>x*si+z*co);
      const u=(Math.min(...X)+Math.max(...X))/2,v=(Math.min(...Z)+Math.max(...Z))/2;
      x=u*co+v*si;z=v*co-u*si;
      a=(Math.max(...X)-u)*.87;depth=(Math.max(...Z)-v)*.87;
    }
    const round=b.name==='会议中心';
    board(b.name||'楼名待核实',x,z,b.level+b.h+(round?1:.22),a*(round ? .56:1),depth*(round ? .56:1),yaw);
  }
  board('开元图书馆',-142,113,23.44,70,66);
  const hall=w.courts.hall;
  board(hall.n,hall.x,hall.z,hall.y+12.96,hall.a,hall.b);
  for(const [g,x,z] of bins.values()) {
    g.name='楼号 · 四向与屋顶';
    w.chunks.push([bake(g),x,z,540]);
  }
}

