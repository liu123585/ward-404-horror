import { T, cyl, bake, box, group, sign } from './kit.js';

const pitch=1.32, depth=3.4, roofHeight=2.66, metal=0x506461;

// One road-facing row; bay count and dimensions are game scale, not a survey.
// Search contiguous clear intervals on the dorm side of the northern road.
export function jingCharging(w,q) {
  const edge=q.x+q.a-5.5, north=q.z-q.b, target=48;
  const clear=(x,z)=>!w.onRoad(x,z,.42)&&w.lake(x,z)==null&&!w.solid(x,z,.32,false,w.land(x,z));
  let row;
  for(const distance of [6,5.4,4.8,4.2]) {
    const z=north-distance;
    let length=0, east=edge;
    for(let i=0;i<Math.floor((2*q.a-11)/pitch);i++) {
      const x=edge-(i+.5)*pitch;
      if(![-.66,0,.66].every(u=>[-depth/2,0,depth/2].every(v=>clear(x+u,z+v)))) {
        length=0;
        east=edge-(i+1)*pitch;
        continue;
      }
      length++;
      if(!row||row.count<length) row={x:east-length*pitch/2,z,count:length};
      if(length===target) break;
    }
    if(row?.count===target) break;
  }
  if(!row||row.count<8) return;
  const {x,z,count}=row, length=count*pitch, y=w.land(x,z), g=group(w.scene,x,y,z);
  g.name=q.n+'北侧 · 单排电动自行车充电区';
  box(g,0x8d918c,0,-.034,0,length,.106,depth);
  box(g,0x658078,0,roofHeight,.025,length,.13,depth).rotation.x=.064;
  box(g,metal,0,roofHeight-.067,-depth/2+.05,length,.14,.08);
  box(g,metal,0,roofHeight+.14,depth/2-.07,length,.13,.08);
  sign(g,q.n+'北侧 · 电动自行车充电区',0,roofHeight-.017,-depth/2-.003,10.5,.43,'#fbfff8','#365149');
  const bays=[];
  const protect=(u,v,A,B,top)=>w.block(x+u,z+v,A,B,y+top,y-.3);
  for(let i=0;i<=count;i++) {
    const edge=-length/2+i*pitch;
    box(g,0xe4e4cb,edge,.024,-.065,.044,.012,2.91);
    if(i%4===0||i===count) {
      box(g,metal,edge,1.3,1.52,.13,2.6,.13);
      box(g,metal,edge,roofHeight-.13,.06,.09,.09,3.2).rotation.x=.064;
      protect(edge,1.52,.13,.13,roofHeight);
    }
    if(i===count) break;
    const u=edge+pitch/2, parkX=x+u;
    box(g,0x737a6e,u,.077,1.19,pitch*.61,.11,.11);
    box(g,0x41655c,u,.87,1.50,.125,1.75,.13);
    box(g,0x456b64,u,1.24,1.45,.33,.31,.19);
    box(g,0x233338,u,1.21,1.345,.145,.105,.027);
    box(g,0x8cedb2,u,1.312,1.344,.14,.034,.026);
    protect(u,1.49,.33,.16,1.50);
    bays.push({parkX,parkZ:z,x:parkX,y:y+1.21,z:z+1.329});
  }
  w.chunks.push([bake(g),x,z,209]);
  return [x,z,0,1,y,{bays,length,pitch,depth,name:q.n}];
}

// Parked silhouettes share geometry. Keep the interactive fleet and open bays clear.
let parked;
export function fillBays(w,[x,z,,,y,row]){
  if(!parked)parked=[0x71959d,0xe2ded0,0x833f39,0x30353c].map(paint=>{
    const g=new T.Group(),tire=0x24262a;
    for(const end of [-.55,.55]){
      cyl(g,tire,0,.236,end,.22,.106).rotation.z=Math.PI/2;
      cyl(g,0x859098,0,.236,end,.134,.116).rotation.z=Math.PI/2;
    }
    box(g,paint,0,.3,0,.34,.15,1.1);
    box(g,paint,0,.48,-.34,.39,.34,.65);
    box(g,tire,0,.685,-.34,.41,.11,.69);
    box(g,paint,0,.64,.43,.32,.65,.16).rotation.x=-.19;
    box(g,metal,0,.96,.365,.075,.28,.09);
    box(g,tire,0,1.07,.34,.68,.046,.044);
    box(g,0xf9f1d6,0,.938,.45,.22,.091,.046);
    box(g,0xb43b32,0,.56,-.674,.24,.06,.03);
    return bake(g);
  });
  const batches=parked.map(()=>[]);
  row.spawnBays??=[.14,.38,.62,.86].map(f=>row.bays[Math.floor(f*row.bays.length)]);
  row.bays.forEach((b,i)=>{
    if(row.spawnBays.includes(b)||i%5===2||i%13===7)return;
    const ground=b.y-(row.kind==='qian'?1.22:1.21);
    const m=new T.Matrix4().makeRotationY((b.parkYaw??Math.PI)+.09*Math.sin(i*23));
    m.setPosition(b.parkX-x,ground-y+.04,b.parkZ-z);
    batches[(i*3+Math.floor(i/5))%4].push(m);
    w.block(b.parkX,b.parkZ,.59,1.51,ground+1.1,ground-.1);
  });
  const fleet=group(w.scene,x,y,z);
  batches.forEach((list,i)=>{
    if(!list.length)return;
    parked[i].traverse(o=>{
      if(!o.isMesh)return;
      const batch=new T.InstancedMesh(o.geometry,o.material,list.length);
      list.forEach((m,j)=>batch.setMatrixAt(j,m));
      fleet.add(batch);
    });
  });
  row.parked=batches.reduce((n,a)=>n+a.length,0);
  w.chunks.push([fleet,x,z,135]);
}
