import { T, box, cyl, group, bake, put, canvas, sign } from './kit.js';

// Both compounds are placed relative to the mapped 菁园1号楼 in scene coordinates.
// Four full-size playable tennis courts per compound; as-built fence alignment,
// external paths, orientation and exact court positions are not confirmed.
export const jingTennisCompounds = [
  { id:'jing-nw',label:'菁园1号楼西北网球场',x:-755.8,z:1236.6,a:21.2,b:35.7 },
  { id:'jing-sw',label:'菁园1号楼西南网球场',x:-702,z:1404.9,a:21.2,b:35.7 },
];
export const jingTennisPads = jingTennisCompounds.flatMap(q =>
  [-1,1].flatMap((z,row)=>[-1,1].map((x,col)=>{
    const i=row*2+col+1;
    return {
      x:q.x+x*9.35,z:q.z+z*17,a:8.6,b:15.3,n:q.label+' · '+i+' 号场',
      kind:'tennis',jingGroup:q.id,jingCourt:i,
    };
  }))
);
const iron=0x2e5148,trim=0xc9d4c2,cap=0x427368;
let meshMat;
function mesh(g,x,y,z,w,h,angle=0) {
  meshMat??=new T.MeshLambertMaterial({
    map:canvas(48,48,(ctx,W,H)=>{
      ctx.strokeStyle='#375448e8';ctx.lineWidth=2.25;
      ctx.beginPath();
      ctx.moveTo(0,H/2);ctx.lineTo(W/2,0);ctx.lineTo(W,H/2);
      ctx.lineTo(W/2,H);ctx.closePath();ctx.stroke();
    }),
    side:T.DoubleSide,transparent:true,alphaTest:.4,
  });
  const geometry=new T.PlaneGeometry(w,h),uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.28,uv.getY(i)*h/.28);
  const m=put(g,geometry,meshMat,x,y,z);
  m.rotation.y=angle;m.castShadow=false;
}
function fence(w,g,q,y) {
  const h=3.55, t=.145, {a,b,x,z}=q, gate=1.7;
  function run(edge,from,to,vertical) {
    const len=to-from, count=Math.ceil(len/4.45), mid=(from+to)/2;
    const u=vertical?edge:mid,v=vertical?mid:edge;
    mesh(g,u,h/2,v,len,h-.16,vertical?Math.PI/2:0);
    for(const c of [.095,h-.06]){
      box(g,iron,u,c,v,vertical?.085:len,.085,vertical?len:.085);
    }
    for(let i=0;i<=count;i++){
      // Adjacent sides share one corner post; avoid superimposed meshes.
      if(!vertical&&(i===0||i===count))continue;
      const k=from+len*i/count, px=vertical?edge:k,pz=vertical?k:edge;
      cyl(g,iron,px,h*.5,pz,.068,h);
      box(g,cap,px,h+.038,pz,.162,.077,.162);
    }
    w.block(x+u,z+v,vertical?t:len,vertical?len:t,y+h+.08,y-.12);
  }
  run(-a,-b,b,true);run(a,-b,-gate,true);run(a,gate,b,true);
  run(-b,-a,a,false);run(b,-a,a,false);
  // Walk-through entrance, no invisible collider or movable door across it.
  box(g,iron,a,2.77,0,.17,.23,2*gate);
  box(g,trim,a-.096,2.81,0,.03,.116,2*gate-.20);
  for(const s of [-1,1]) {
    const m=group(g,a,3.08,0,s*Math.PI/2);
    sign(m,'网球  ·  4片场地',0,0,.095,3.3,.40,'#fcf5da','#2a574a',0);
  }
  const entry={x:x+a+1.65,y:w.land(x+a+1.65,z),z,yaw:-Math.PI/2};
  q.entry=entry;
  w.routes.push({name:q.label+' · 围网入口（布局示意）',...entry});
}
export function buildJingTennisCompounds(w) {
  w.jingTennis= [];
  for(const source of jingTennisCompounds) {
    const q={...source}, {x,z,a,b}=q, y=w.land(x,z), g=group(w.scene,x,y,z);
    g.name=q.label+' · 4片（布局示意）';
    // A single shared slab and perimeter, with visible gaps between the
    // four courts. Render individual court textures above this slab.
    box(g,0xba8e72,0,-.105,0,2*a+.26,.232,2*b+.26);
    box(g,0xdaba9e,a+1.01,-.075,0,2.08,.16,3.7);
    for(const s of [-1,1]) {
      box(g,trim,0,.022,s*(b-.82),2*a-1.24,.014,.092);
      // Corner lighting stays outside every court and the central foot aisle.
      for(const t of [-1,1]) {
        const u=s*(a-1.06),v=t*(b-1.06);
        box(g,iron,u,.229,v,.37,.45,.37);
        cyl(g,trim,u,3.82,v,.083,7.64);
        box(g,iron,u,7.62,v,1.30,.167,.42);
        for(const k of [-1,1])box(g,0xf3edc5,u+k*.32,7.61,v-t*.213,.51,.121,.03);
        w.block(x+u,z+v,.38,.38,y+7.74,y-.15);
      }
    }
    fence(w,g,q,y);
    w.jingTennis.push({...q,y,courts:jingTennisPads.filter(p=>p.jingGroup===q.id)});
    w.chunks.push([bake(g),x,z,345]);
  }
}
