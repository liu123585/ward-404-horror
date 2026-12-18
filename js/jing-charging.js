import { bake, box, group, sign } from './kit.js';

const pitch=1.32, depth=3.4, roofHeight=2.66, metal=0x506461;

// One road-facing row; bay count and dimensions are game scale, not a survey.
// Search contiguous clear intervals on the dorm side of the northern road.
export function jingCharging(w,q) {
  const edge=q.x+q.a-5.5, north=q.z-q.b, target=28;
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
