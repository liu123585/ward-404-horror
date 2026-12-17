import { T, box, cyl, put, rod, group, bake, sign, clamp } from './kit.js';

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
  // Two shallow treads flank a step-free ramp; no collision rectangle across
  // the opening. Both sides reach the level landing at the same height.
  if (a<5 || w.lake(x,f-1.5)!=null || Math.abs(w.land(x,f-1.6)-y)>0.09) return;
  for (let j=0; j<2; j++) {
    const h=0.07*(j+1);
    box(g,0xb9b2a1,x-0.9,y+h/2-0.04,f-1.35+j*0.9,3.9,h+0.08,0.9);
    box(g,gold,x-0.9,y+h+0.007,f-1.72+j*0.9,3.85,0.014,0.07);
  }
  box(g,0x8a9594,x+1.9,y+0.012,f-0.9,1.7,0.116,Math.hypot(1.8,0.14)).rotation.x=-Math.atan(0.14/1.8);
  w.aprons.push({x,f,y,n});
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
  // School references support a garden by Qin Lake, not surveyed bed positions.
  const x=-163, z=944, bud=new T.IcosahedronGeometry(1,0), g=group(w.scene);
  for (const dx of [-18,-9,9,18]) for (const dz of [-6,0,6]) {
    const u=x+dx, v=z+dz;
    if (w.onRoad(u,v,4) || w.lake(u,v)!=null || w.solid(u,v,4)) continue;
    for (let j=0;j<28;j++) {
      const a=u+(j%7-3)*0.84, b=v+(Math.floor(j/7)-1.5)*0.73, y=w.land(a,b);
      put(g,bud,0x57854b,a,y+0.19,b,0.58,0.44,0.5);
      for (let k=0;k<5;k++)
        put(g,bud,[0xd34b66,0xf2a5ad,0xffede9,0xb55284][(j+Math.abs(dx))%4],
          a+0.116*Math.cos(k*1.257),y+0.63,b+0.116*Math.sin(k*1.257),0.13,0.12,0.13);
      put(g,bud,gold,a,y+0.71,b,0.083,0.081,0.083);
    }
  }
  const y=w.land(x+4,z-8);
  box(g,iron,x+4,y+0.95,z-8,0.14,2.11,0.13);
  box(g,0x345640,x+4,y+1.8,z-8,4.8,0.88,0.13);
  sign(g,'牡丹园 · 位置待核实',x+4,y+1.8,z-8.075,4.68,0.79,'#fff3d5','#345640');
  w.block(x+4,z-8,0.14,0.14);
  w.routes.push({x,z:z-10,name:'牡丹园 · 位置待核实'});
  w.chunks.push([bake(g),x,z,198]);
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
      const d=p.f-z, u=x-p.x;
      if (d>0&&d<=1.8&&u>=-2.85&&u<=2.75)
        return p.y+(u>1.05 ? 0.14*(1-d/1.8) : d>0.9?0.07:0.14);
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
  function board(name,x,z,y,a,b,yaw=0) {
    const cx=Math.round(x/170)*170, cz=Math.round(z/170)*170;
    const key=cx+':'+cz;
    if(!bins.has(key)) bins.set(key,[group(w.scene),cx,cz]);
    const g=group(bins.get(key)[0],x,y,z,yaw);
    const pending=name.includes('待核实'), dorm=/园.*\d/.test(name);
    const bg=pending?'#475561':dorm?'#7d3228':'#153e53';
    const ink=pending?'#f5f1df':'#ffefbb';
    const aim=pending?2.1:4;
    const width=Math.min(Math.max(13,name.length*aim),a*1.94);
    const depth=Math.min(Math.max(13,name.length*aim),b*1.94);
    const height=Math.min(5.4,Math.max(2.1,width*1.2/name.length));
    const face=(rot,r,span)=>{
      const frame=group(g,Math.sin(rot)*r,0,Math.cos(rot)*r,rot);
      const high=Math.min(height,Math.max(1.7,span*1.4/name.length));
      box(frame,iron,0,high/2-.12,-.13,span+.14,high+.44,.31);
      for (const s of [-1,1]) box(frame,gold,0,high/2+s*(high/2+.038),.03,span+.18,.079,.037);
      sign(frame,name,0,high/2,.05,span,high,ink,bg,0);
    };
    face(0,b,width);face(Math.PI,b,width);
    face(Math.PI/2,a,depth);face(-Math.PI/2,a,depth);
    const topW=Math.min(width*1.36,a*1.8), topH=Math.min(1.32*topW/name.length,b*1.52);
    box(g,iron,0,.09,0,topW+.22,.28,topH+.22);
    const roof=sign(g,name,0,.257,0,topW,topH,ink,bg,0);
    roof.rotation.x=-Math.PI/2;
  }
  for(const b of w.buildings) {
    const [l,f,r,d]=b.rect;
    if(r<-1030 || l>900 || d< -303 || f>1680) continue;
    if(b.name.includes('医院')) {
      board('第一附属医院（开元院区）',625,1080,w.land(625,1080)+56,22.8,16.9);
      continue;
    }
    let x=(l+r)/2, z=(f+d)/2, a=(r-l)/2, depth=(d-f)/2, yaw=0;
    if(!b.name || b.exteriorOnly || /茶水|浴池/.test(b.name)) {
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

