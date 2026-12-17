import { T, box, group, bake, tile, sign, rod, clamp } from './kit.js';
import { station } from './venues.js';
import { lessons } from './offices.js';
import { buildClassSeats } from './class-seats.js';

const ivory=0xe2ded1, warm=0xb9a792, iron=0x324c57, chalk=0x1d4a43, wood=0x986643;
const rails=0x48626a, steps=0xd8cdbf, strip=0xb79763;
const stepGlass=new T.MeshLambertMaterial({color:0x9ecbdd,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide});

// Subtract landing, toilet and skywalk footprints before sizing classrooms.
function runs(a,excluded) {
  let list=[[-a+.95,a-.95]];
  for(const [p,q] of excluded) list=list.flatMap(([l,r])=>{
    if(r<=p||q<=l)return [[l,r]];
    return [[l,Math.max(l,p)],[Math.min(r,q),r]].filter(x=>x[1]-x[0]>=.16);
  });
  return list;
}
const guideBoard='上课 → 黑板  /  休息 → 座位';
function writeBoard(g,site,width){
  const value=site==='公共教学区'?'明德博学 · 日新笃行':site;
  box(g,iron,0,2.18,0,width+.17,1.51,.16);
  box(g,chalk,0,2.18,-.092,width,1.39,.055);
  box(g,warm,0,1.43,-.16,width+.1,.05,.2);
  sign(g,value,0,2.48,-.132,width-.36,.39,'#eff0de','#1d4a43');
  sign(g,'课程体验 · 游戏示意',0,1.93,-.135,width-.42,.34,'#eff0de','#1d4a43');
}
function roomDoors(w,g,r,wallColor){
  const halfOpen=r.width>=6.95?1.36:1.21, k=r.width/2;
  const z=-r.depth/2;
  for(const side of [-1,1]){
    const x=side*(k+halfOpen)/2, width=k-halfOpen;
    const transX=r.yaw? -x:x;
    const transZ=r.yaw? -z:z;
    const sideFrame=box(g,wallColor,x,1.68,z,width,3.36,.17);
    sideFrame.castShadow=false;
    w.block(r.x+transX,r.z+transZ,width,.17,r.y+3.36,r.y-.2);
    box(g,iron,side*(halfOpen+.05),1.43,z,.09,2.86,.24);
    box(g,wood,side*k,1.69,0,.155,3.38,r.depth);
    const X=r.x+side*k;
    w.block(X,r.z,.155,r.depth,r.y+3.38,r.y-.2);
  }
  box(g,iron,0,2.92,z,2*halfOpen+.17,.12,.24);
  box(g,wallColor,0,3.18,z,2*halfOpen,.46,.17);
  const transZ=r.yaw? -z:z;
  // The room uses the building's structural outer façade, including its glass.
  const assembly=group(w.scene,r.x,r.y,r.z,r.yaw);
  const leaves=[-1,1].map(side=>{
    const leaf=group(assembly,side*halfOpen,0,z+.045);
    box(leaf,0x986f57,-side*halfOpen/2,.55,0,halfOpen-.039,1.10,.084);
    box(leaf,stepGlass,-side*halfOpen/2,1.86,0,halfOpen-.143,1.48,.042);
    for(const s of [-1,1])box(leaf,iron,-side*halfOpen/2+s*(halfOpen/2-.04),1.9,0,.064,1.67,.075);
    box(leaf,iron,-side*halfOpen/2,2.68,0,halfOpen,.067,.067);
    box(leaf,iron,-side*(halfOpen-.15),1.01,-.072,.091,.24,.086);
    return bake(leaf);
  });
  r.door={x:r.x,z:r.z+transZ,y:r.y,half:halfOpen,angle:0,open:false,visible:false};
  const d=r.door;
  (w.classDoors??=[]).push({r,d,leaves,assembly});
  const cells=w.classDoorCells??=new Map();
  for(let i=Math.floor((d.x-d.half-1)/12);i<=Math.floor((d.x+d.half+1)/12);i++)
    for(let j=Math.floor((d.z-1)/12);j<=Math.floor((d.z+1)/12);j++){
      const key=i+256*j;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(d);
    }
}
export function updateClassDoors(w){
  w.classDoorBlocked=(x,z,y,r)=>{
    const cell=w.classDoorCells?.get(Math.floor(x/12)+256*Math.floor(z/12));
    if(!cell)return false;
    return cell.some(d=>y>=d.y-.42&&y<d.y+2.75&&Math.abs(z-d.z)<.10+r&&
      Math.abs(x-d.x)<d.half+r&&Math.abs(x-d.x)+r>d.half*d.angle);
  };
  w.anim.push((x,z,t)=>{
    for(const {r,d,leaves,assembly} of w.classDoors??[]){
      const active=Math.abs(w.eye-d.y)<2.2 && Math.abs(x-d.x)<57 && Math.abs(z-d.z)<57;
      assembly.visible=active;
      if(!active){d.open=false;d.angle=0;d.last=t;continue;}
      const prox=Math.hypot(x-d.x,z-d.z),open=prox<4.1 || (d.open&&prox<4.9);
      if(d.open!==open && prox<9 && Math.abs(w.eye-d.y)<1.25) w.noteDoor?.(d.x,d.y,d.z,open);
      d.open=open;
      const dt=clamp(t-(d.last??t),0,.18);d.last=t;
      d.angle=clamp(d.angle+dt*(open?3.1:-2.6),0,1);
      for(let i=0;i<leaves.length;i++){
        const side=i?1:-1;
        // Pocket hinges slide apart along the fixed frame, with no rail across the player.
        leaves[i].position.x=side*(d.half+d.half*d.angle);
      }
    }
  });
}

const palette=[0xcfbaa1,0xd0c7b9,0xc8d0bc,0xd9c4a4,0xd6c2be];
function classroom(w,q,short,roomU,roomV,width,depth,face,floor,order){
  const y=q.teachLevels[floor], x=q.x+roomU,z=q.z+roomV, yaw=face==='N'?Math.PI:0;
  const r={x,y,z,yaw,width,depth,site:q.n,floor:floor+1,
    code:String(floor+1)+String(order+1).padStart(2,'0'),roomU,roomV};
  // Each room is independently culled/baked. Signs are deliberately compact.
  const g=group(w.scene,x,y,z,yaw);
  const info=lessons(q.n), items=info.list, lesson=(order%items.length===0)?items[0]:items[order%items.length];
  r.subject=lesson[0];
  r.syllabus={...info,list:[lesson,...items.filter(a=>a!==lesson)]};
  tile(g,palette[short%palette.length],0,.017,0,width-.18,depth-.2,2.5);
  roomDoors(w,g,r,palette[(short+1)%palette.length]);
  const zfront=-depth/2;
  for(let s of [-1,1]) {
    box(g,0xf9efd6,s*(width/2-1.04),3.22,0,.16,.066,depth*.57);
    if(s>0){
      box(g,iron,s*width*.32,1.71,zfront-.12,Math.min(2.1,width*.29),1.33,.16);
      const dir=r.yaw?-1:1;
      w.block(r.x+dir*s*width*.32,r.z+dir*(zfront-.12),Math.min(2.1,width*.29),.16,r.y+2.38,r.y-.18);
      sign(g,'模拟课表',s*width*.32,2.14,zfront-.216,1.53,.37,'#fff4cd','#406570');
      sign(g,lesson[0],s*width*.32,1.67,zfront-.216,Math.min(1.95,width*.27),.40,'#fff','#536c6d');
      sign(g,guideBoard,s*width*.32,1.26,zfront-.216,Math.min(1.92,width*.27),.22,'#f7ecd6','#536c6d');
    }
  }
  sign(g,r.code+' 教室',0,3.01,zfront-.125,2.36,.48,'#fff6d8','#284b57');
  const board=group(g,0,0,depth/2-.15);
  writeBoard(board,lesson[0],Math.min(width-1.15,5.45));
  buildClassSeats(w,g,r);
  const turn=q.n==='农医教学楼' ? 1 : .9;
  const innerZ=z+(yaw?-1:1)*(-depth/2+turn);
  const outerZ=z+(yaw?-1:1)*(-depth/2-1.02);
  const spot=station(w,x,y,innerZ,r.code+' · '+lesson[0]+'模拟课','class',
    {site:q.n,floor:floor+1,radius:1.30,syllabus:r.syllabus});
  r.spot=spot; r.entry={x,y,z:outerZ,yaw};
  q.classrooms.push(r);
  // Detailed numbering is searchable without cluttering the always-on minimap.
  (w.classDestinations??=[]).push({name:q.n+' '+r.code+' · '+lesson[0],...r.entry});
  g.userData.floor=y;g.userData.range=3.88;
  w.chunks.push([bake(g),x,z,66]);
}
export function classroomRows(w,g,q,forbidden){
  q.classrooms=[];
  const n=Number((/^公教([1-5])/.exec(q.n)||[])[1]||0), targets=q.teachLevels;
  for(let i=0;i<targets.length;i++){
    let order=0;
    for(const face of ['N','S']){
      const d=face==='N'?-1:1, farm=q.n==='农医教学楼';
      const near=farm?q.b-5.3:n?3.15:Math.max(3.65,q.b-8);
      const far=q.b-.28;
      if(far-near<4.45)continue;
      const blocked=forbidden(face,i).map(x=>[x[0]-.10,x[1]+.10]);
      for(const [l,r] of runs(q.a,blocked)){
        const span=r-l;
        if(span<4.65)continue;
        const count=Math.max(1,Math.round(span/(farm?11.6:n===4?6.8:n===5?8.55:8.1)));
        const width=(span-.12*(count-1))/count;
        for(let k=0;k<count;k++){
          const center=l+width/2+k*(width+.12);
          classroom(w,q,n,center,d*(near+far)/2,width,far-near,face,i,order++);
        }
      }
    }
  }
}

export function switchback(w,g,q,u0) {
  const run=6.3,land=1.45,a=u0-run/2,b=a+run,c=b+land,v=6.22,W=2.60;
  const inner=v-W/2, outer=v+W/2, front=v-W, back=v+W;
  q.stair={a,b,c,front,back,index:1,u0,v,inner,outer,W};
  q.openings??=[];
  for(let i=1;i<q.teachLevels.length;i++)q.openings.push(
    {x:q.x+(a+c)/2,z:q.z+v,a:(c-a)/2,depth:W,top:i*4});
  const makeRail=(y,u,v,A,B)=>{
    const Y=q.y+y;
    box(g,rails,u,y+1.02,v,A,.079,B);
    box(g,rails,u,y+.49,v,Math.min(A,.071),1.0,Math.min(B,.071));
    w.block(q.x+u,q.z+v,A,B,Y+1.1,Y-.23);
  };
  for(let i=0;i<q.teachLevels.length-1;i++){
    const y=i*4, rises=13;
    for(let j=0;j<rises;j++){
      const t=(j+1)/rises, X=a+(j+.5)*run/rises,H=y+2*t;
      box(g,steps,X,H-.095,inner,run/rises+.023,.19,W-.027);
      box(g,strip,X-.18,H+.008,inner,.048,.019,W-.18);
      const X2=b-(j+.5)*run/rises,H2=y+2+2*t;
      box(g,steps,X2,H2-.095,outer,run/rises+.023,.19,W-.027);
      box(g,strip,X2+.18,H2+.008,outer,.048,.019,W-.18);
      for(const [Y,u,z] of [[H,X,front],[H,X,v],[H2,X2,v],[H2,X2,back]])makeRail(Y,u,z,run/rises+.046,.083);
    }
    box(g,steps,b+land/2,y+1.91,v,land+.024,.20,2*W);
    makeRail(y+2,c,v,.12,2*W);
    for(const z of [front,back])makeRail(y+2,b+land/2,z,land,.092);
    for(const z of [front,back])makeRail(y+4,(a+c)/2,z,c-a+.025,.10);
    makeRail(y+4,c,v,.105,2*W);
    // At the floor edge, close the inner flight above only when this floor is
    // the last one and the following flight does not exist.
    if(i===q.teachLevels.length-2) makeRail(y+4,a,inner,.101,W);
    sign(g,(i+1)+'F ↑ '+(i+2)+'F',a-.35,y+1.86,front-.036,2.05,.51,'#fff4d9','#316368',Math.PI/2);
    const route={name:q.n+' '+(i+1)+'F · 步梯',x:q.x+a-.87,y:q.y+y,z:q.z+inner,yaw:Math.PI/2};
    if(i===0)q.stairRoute=route;
    w.routes.push(route);
    const up={name:q.n+' '+(i+2)+'F · 步梯平台',x:q.x+a-1.18,y:q.y+y+4,z:q.z+outer,yaw:Math.PI/2};
    if(i===0)q.platform2=up;
    w.routes.push(up);
  }
  q.floorAt=(p,x,z)=>{
    const u=x-q.x,v=z-q.z,h=p.y-q.y;
    if(u>=a-.022&&u<=c+.02&&v>front&&v<back){
      const along=clamp((u-a)/run,0,1);
      let get=null,best=1e8;
      for(let i=0;i<q.teachLevels.length-1;i++){
        const expected=4*i+(u>=b?2:(v<=q.stair.v?along*2:4-along*2));
        const diff=Math.abs(h-expected);
        if(diff<best&&h>=expected-.57&&h<=expected+1.08){get=expected;best=diff;}
      }
      if(get!=null)return q.y+get;
      return q.y;
    }
    if(q.atrium && Math.abs(u-q.atrium.u)<q.atrium.a && Math.abs(v-q.atrium.v)<q.atrium.b)return q.y;
    return q.y+4*clamp(Math.floor((h+1.45)/4),0,q.teachLevels.length-1);
  };
}
