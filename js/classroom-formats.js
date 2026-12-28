import {desktop} from './interior-finish.js';
import { box, cyl, put, T } from './kit.js';

const wood=0xb18b67, edge=0x765941, iron=0x405764, teal=0x365c68;
const seat=.562, aisle=1.06, side=1.03;
const tierRows=10, flatRows=5;
const wc=[
  { kind:'tiered', title:'阶梯教室', min:20*seat+3*aisle+2*side+.08, banks:[5,5,5,5], rows:tierRows },
  { kind:'flat', title:'平地教室', min:17*seat+2*aisle+2*side+.08, banks:[5,7,5], rows:flatRows },
  { kind:'round', title:'圆桌研讨教室', min:10.48, tables:5, seats:5 },
];

export function classroomFormat(kind){return wc.find(f=>f.kind===kind);}

export function roomDesign(kind,width,depth){
  const f=classroomFormat(kind);
  if(!f||width<f.min||depth<(kind==='tiered'?10.8:6.4))return null;
  if(kind==='round'){
    const tables=[
      [-3.40,-1.40],[0,-1.40],[3.40,-1.40],
      [-1.70,1.45],[1.70,1.45],
    ];
    return {f,tables};
  }
  const raw=f.banks.reduce((a,b)=>a+b,0)*seat+(f.banks.length-1)*aisle;
  let x=-raw/2;
  const banks=f.banks.map(n=>{const b={x,n,width:n*seat};x+=b.width+aisle;return b;});
  // Enter at floor level beside the board and use unobstructed central
  // and side stair aisles to climb the ten rows toward the rear.
  const tier=kind==='tiered', direction=tier?-1:1;
  const start=-depth/2+(tier?1.56:1.10);
  const pitch=(depth-(tier?1.85:1.67))/f.rows;
  const rows=Array.from({length:f.rows},(_,i)=>({
    z:start+(i+.5)*pitch, top:tier?i*.14:0
  }));
  const aisles=[(-width/2+banks[0].x)/2];
  for(let i=1;i<banks.length;i++)aisles.push(banks[i].x-aisle/2);
  aisles.push((banks.at(-1).x+banks.at(-1).width+width/2)/2);
  return {f,banks,rows,aisles,pitch,start,direction};
}

// The lacquered ply back has a shallow crown and an exposed top edge.
const back=new T.BoxGeometry(1,1,1,6,1,1);
const pos=back.attributes.position;
for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)
  pos.setY(i,.5-.22*Math.pow(pos.getX(i)*2,2));
back.computeVertexNormals();
export function chairBack(g,c,x,y,z,width){
  put(g,back,0xe4b374,x,y+.012,z,width+.008,.323,.039).castShadow=false;
  put(g,back,c,x,y,z,width,.323,.046).castShadow=false;
}
function furniture(g,u,v,h,c,direction=1){
  const chair=box(g,c,u,h+.465,v,.442,.09,.37);
  chair.castShadow=false;
  chairBack(g,c,u,h+.765,v-direction*.180,.438);
  box(g,iron,u,h+.563,v-direction*.171,.076,.22,.043).castShadow=false;
  box(g,iron,u,h+.214,v,.115,.42,.26).castShadow=false;
}

function heights(r,d,u,v){
  if(r.format!=='tiered'||Math.abs(u)>r.width/2-.07||Math.abs(v)>r.depth/2-.052)return 0;
  if(v<d.start)return 0;
  return d.rows[Math.max(0,Math.min(d.rows.length-1,Math.floor((v-d.start)/d.pitch+1e-8)))].top;
}

export function capacityFloor(q,p,x,z){
  for(const r of q.capacityRooms??[]){
    if(r.format!=='tiered'||p.y<r.y-.6||p.y>r.y+2.52)continue;
    const dx=x-r.x,dz=z-r.z,u=Math.cos(r.yaw)*dx-Math.sin(r.yaw)*dz,v=Math.sin(r.yaw)*dx+Math.cos(r.yaw)*dz;
    if(Math.abs(u)<r.width/2&&Math.abs(v)<r.depth/2)return r.y+heights(r,r.design,u,v);
  }
}

export function renderClassroomFormat(g,r,add,solid){
  const d=r.design;
  if(d.tables){
    for(const [tx,tz] of d.tables){
      cyl(g,desktop(wood),tx,.756,tz,.59,.075).castShadow=false;
      cyl(g,iron,tx,.36,tz,.103,.71).castShadow=false;
      cyl(g,edge,tx,.081,tz,.29,.1).castShadow=false;
      // Interior round table only; chairs remain movable visual pieces.
      for(const off of [-.32,0,.32]){
        const a=2*Math.sqrt(.59**2-(Math.abs(off)+.05)**2);
        solid(tx,tz+off,a,.33,.80,0);
      }
      for(let j=0;j<5;j++){
        const angle=(j+.5)*2*Math.PI/5, dx=Math.sin(angle),dz=Math.cos(angle);
        const x=tx+.90*dx,z=tz+.90*dz,yaw=angle+Math.PI;
        const chair=furnitureGroup(g,x,z,yaw);
        furniture(chair,0,0,0,0xefba41);
        add(x,z,tx+1.26*dx,tz+1.26*dz,0,yaw,{front:.57,top:.7935});
      }
    }
    return;
  }
  if(r.format==='tiered'){
    for(const row of d.rows){
      if(row.top>.001)box(g,0x71828a,0,row.top/2+.016,row.z,r.width-.18,row.top,d.pitch+.004).castShadow=false;
      for(const a of d.aisles)box(g,0xd0ac73,a,row.top+.026,row.z-d.pitch/2+.019,.62,.016,.029).castShadow=false;
    }
    const h=d.rows.at(-1).top;
    box(g,0x71828a,0,h/2+.016,r.depth/2-.145,r.width-.18,h,.29).castShadow=false;
  }
  for(const [i,row] of d.rows.entries()){
    for(const b of d.banks){
      const direction=d.direction,h=row.top, x=b.x+b.width/2, z=row.z+direction*.355, face=r.format==='tiered'?teal:wood;
      box(g,direction<0?face:desktop(face),x,h+.754,z,b.width-.016,.065,.248).castShadow=false;
      box(g,iron,x,h+.530,z+direction*.057,b.width-.045,.38,.06).castShadow=false;
      for(let j=0;j<b.n;j+=3)box(g,iron,b.x+(j+.5)*seat,h+.337,z,.067,.67,.183).castShadow=false;
      solid(x,z,b.width-.016,.248,h+.79,Math.max(0,h-.15));
      for(let j=0;j<b.n;j++){
        const u=b.x+(j+.5)*seat;
        furniture(g,u,row.z,h,0xefba41,direction);
        add(u,row.z,u,row.z+direction*(.355-d.pitch*.5),h,direction<0?Math.PI:0,{front:.355,top:.7865});
      }
    }
  }
}

function furnitureGroup(g,x,z,yaw){
  const o=new T.Group();
  o.position.set(x,0,z);o.rotation.y=yaw;g.add(o);
  return o;
}
