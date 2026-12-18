import { bake, box, group, sign } from './kit.js';

const pitch=1.32, roofY=2.7, metal=0x4f6160;
const spec={
  4:{direction:1, faces:[1]},
  5:{direction:-1,faces:[-1]},
  6:{direction:1, faces:[-1,1]},
  8:{direction:1, faces:[-1,1]},
};
const grade=(w,x,z)=>w.land(x,z);
const edge=(q,s)=>q.z+s*q.b;

// Only the four sides described by the player are constructed. Width, outlet
// count and exact distance from the dorm are game clearances, not a survey.
function placement(w,q,{direction,faces}){
  const left=q.x-q.a+5,right=q.x+q.a-5,target=30;
  const face=faces[0], dual=faces.length>1;
  const offsets=dual?[-3.85,-2.45,-1.15,0,1.15,2.45,3.85]:
    [-.66*face,0,1.16*face,2.55*face,3.85*face];
  const clear=(x,z)=>{
    // district() precedes construction of the actual corridor walls.
    const nearLink=(w.qianDormLinks??[]).some(l=>z>l.front-1.2&&z<l.back+1.2&&x>l.west-1.15&&x<l.east+6.3);
    // Keep each confirmed wing's external east doorway and its approach free.
    const nearWingDoor=w.zones.some(s=>s.qianLink&&s.entries?.some(d=>
      d.face==='E'&&Math.abs(d.z-z)<d.half+1.4&&x>=d.x-1.2&&x<d.x+6));
    const nearMarket=(w.market?.flights??[]).some(({rect:[l,f,r,d]})=>x>l-1.5&&x<r+1.5&&z>f-1.5&&z<d+1.5);
    return !nearLink&&!nearWingDoor&&!nearMarket&&w.lake(x,z)==null&&!w.onRoad(x,z,.25)&&!w.solid(x,z,.29,false,w.land(x,z));
  };
  let best;
  for(const gap of [5.7,6.4,7.1,7.8,8.5,9.2,9.9,10.6,11.3,12,13,14,15,16,17,18,19,20,21,22,23]) {
    const z=edge(q,direction)+direction*gap;
    let run=[];
    for(let x=left+pitch/2;x+pitch/2<=right;x+=pitch){
      if(![-pitch/2,0,pitch/2].every(u=>offsets.every(v=>clear(x+u,z+v))))run=[];
      else {
        run.push(x);
        while(run.length>1&&(run.length>target||Math.abs(grade(w,x,z)-grade(w,run[0],z))>.44))run.shift();
        const count=run.length,x0=run[0];
        const center=(x+x0)/2, score=count-(Math.abs(center-q.x)*.012+gap*.002);
        if(!best || score>best.score)best={count,x:center,z,score};
      }
    }
    if(best?.count===target)break;
  }
  return best?.count>=10?best:null;
}

export function qianCharging(w,q){
  const m=q.n.match(/^乾园(\d+)号楼$/);
  const layout=m&&spec[Number(m[1])];
  if(!layout)return null;
  const dest=placement(w,q,layout);
  if(!dest)return null;
  const {x,z,count}=dest,length=count*pitch,y=grade(w,x,z),{direction,faces}=layout;
  const both=faces.length===2, towards=faces[0], depth=both?5.15:3.46, mid=both?0:towards*.9;
  const banks=faces.map(side=>({side,bays:[]}));
  const g=group(w.scene,x,y,z);
  const name=q.n+(direction>0?'南侧':'北侧')+' · '+(both?'双侧':'单侧')+'电动自行车充电区';
  g.name=name;
  const roofL=grade(w,x-length/2,z)-y, roofR=grade(w,x+length/2,z)-y;
  const slope=Math.atan2(roofR-roofL,length);
  const roof=group(g,0,roofY+(roofR+roofL)/2,mid);
  roof.rotation.z=slope;
  box(roof,0x617973,0,0,0,Math.hypot(length,roofR-roofL),.14,depth);
  for(const k of [-1,1])box(roof,metal,0,-.087,k*(depth/2-.055),length,.13,.09);
  // Each aisle stays outside the shed footprint. A single spine supplies the
  // two faces independently rather than two parallel copies of the same rack.
  for(const {side} of banks)sign(g,q.n+(direction>0?'南侧':'北侧')+' · '+(both?'双侧充电':'单侧充电'),
    0,roofY-.18,mid+side*(depth/2+.07),10.9,.42,'#fbfff8','#365149',side>0?Math.PI:0);
  const yRack=u=>grade(w,x+u,z)-y;
  let lastPole;
  for(let i=0;i<=count;i++){
    const u=-length/2+i*pitch,bg=yRack(u);
    if(i%5===0||i===count){
      box(g,metal,u,bg+roofY/2,0,.15,roofY,.17);
      box(g,metal,u,bg+roofY-.07,mid,.10,.12,depth-.05);
      w.block(x+u,z,.16,.18,y+bg+roofY,y+bg-.28);
      if(lastPole!=null){
        const span=u-lastPole, prev=yRack(lastPole);
        const support=box(g,metal,(u+lastPole)/2,.93+(bg+prev)/2,0,Math.hypot(span,bg-prev),.08,.11);
        support.rotation.z=Math.atan2(bg-prev,span);
      }
      lastPole=u;
    }
    if(i===count)break;
    const center=u+pitch/2,parkX=x+center;
    const baseY=grade(w,parkX,z),rel=baseY-y;
    for(const bank of banks){
      const {side}=bank,parkZ=z+side*1.22,portZ=z+side*.169;
      const marker=grade(w,parkX,parkZ)-y;
      box(g,0xe2dfbc,u,marker+.029,side*1.56,.037,.013,1.57);
      box(g,0x859080,center,rel+.053,side*.46,pitch*.64,.088,.11);
      box(g,0x3e5d53,center,rel+1.22,side*.089,.33,.29,.16);
      box(g,0x252c27,center,rel+1.22,side*.17,.12,.076,.021);
      box(g,0x83e5af,center,rel+1.31,side*.17,.132,.032,.026);
      bank.bays.push({parkX,parkZ,parkYaw:side<0?Math.PI:0,x:parkX,y:baseY+1.22,z:portZ,side});
    }
    w.block(parkX,z,.34,both?.344:.178,baseY+1.37,baseY+1.04);
  }
  w.chunks.push([bake(g),x,z,212]);
  const bays=banks.flatMap(b=>b.bays),spawnBays=banks.flatMap(b=>[.15,.40,.64,.86].map(f=>b.bays[Math.floor(f*count)]));
  const findBay=(xx,zz,yy)=>{
    const bank=banks.find(b=>Math.abs(zz-(z+b.side*1.22))<=.81);
    const j=Math.floor((xx-x+length/2)/pitch),bay=bank?.bays[j];
    if(bay&&Math.abs(yy-grade(w,bay.parkX,bay.parkZ))<1.2)return bay;
  };
  return [x,z,0,1,y,{name,faces,banks,bays,spawnBays,findBay,length,pitch,depth,kind:'qian',building:q.n}];
}
