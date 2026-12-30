import {desktop} from './interior-finish.js';
import { box, sign, group, bake, T } from './kit.js';
import { reactionPose } from './reactions.js';
import { person } from './people.js';
import { studentLook } from './wardrobe.js';
import { chairBack, renderClassroomFormat } from './classroom-formats.js';

const deskWood=0xbc9369, woodEdge=0x846248, chairWood=0xa97d54, metal=0x405663;
const cell=5, roomPoint=(r,x,z)=>{
  const s=Math.sin(r.yaw), c=Math.cos(r.yaw);
  return [r.x+c*x+s*z,r.z-s*x+c*z];
};
const key=(i,j)=>i+8192*j, roomCell=24;
function registerRoom(w,r){
  const rooms=w.classroomCells??=new Map();
  const hw=(Math.abs(Math.cos(r.yaw))*r.width+Math.abs(Math.sin(r.yaw))*r.depth)/2+7;
  const hd=(Math.abs(Math.sin(r.yaw))*r.width+Math.abs(Math.cos(r.yaw))*r.depth)/2+7;
  for(let i=Math.floor((r.x-hw)/roomCell);i<=Math.floor((r.x+hw)/roomCell);i++)
    for(let j=Math.floor((r.z-hd)/roomCell);j<=Math.floor((r.z+hd)/roomCell);j++){
      const k=key(i,j), list=rooms.get(k);
      if(list)list.push(r);else rooms.set(k,[r]);
    }
  r.seed=(Math.imul(Math.round(r.x*41),1103515245)^Math.imul(Math.round(r.z*61),1597334677)^Math.round(r.y*1301))>>>0;
}

export function addClassSeat(w,r,u,v,aisle,anchor){
  const [chairX,chairZ]=roomPoint(r,u,v),[x,z]=anchor?roomPoint(r,anchor.u,anchor.v):roomPoint(r,u+aisle,v);
  const seats=r.seats??=[], all=w.classSeats??=[], cells=w.classSeatCells??=new Map();
  w.classSeats=all; w.classSeatCells=cells;
  if(!seats.length)registerRoom(w,r);
  const n=seats.length+1, label=r.code?r.code+' 教室':'教室';
  const s={kind:'classSeat',name:label+' · '+n+'号座位 · 坐下',
    x,y:r.y+(anchor?.h??0),z,chairX,chairZ,yaw:r.yaw+(anchor?.yaw??0),site:r.site,floor:r.floor,
    radius:anchor?.radius??.65,room:r,desk:anchor?.desk??{front:.92,top:.8055}};
  seats.push(s); all.push(s);
  const k=key(Math.floor(x/cell),Math.floor(z/cell));
  if(!cells.has(k))cells.set(k,[]);
  cells.get(k).push(s);
}

export function blockModelProp(w,x,y,z,yaw,u,v,width,depth,top,bottom=0){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const a=u*c+v*s,b=-u*s+v*c;
  const hw=Math.abs(c)*width+Math.abs(s)*depth,hd=Math.abs(s)*width+Math.abs(c)*depth;
  w.block(x+a,z+b,hw,hd,y+top,y+bottom-.2);
}

// Cache only the local furniture meshes. World-space seats and collision
// records must remain independent for each classroom and storey.
export function buildClassSeats(w,parent,r) {
  const cache=w.seatTemplates??=new Map();
  const key=[r.site==='农医教学楼'?'blue':r.site.startsWith('公教')?'yellow':'other',
    r.format||'standard',r.width,r.depth].join(':');
  let layout=cache.get(key);
  if(!layout){
    const seats=[],blocks=[],g=new T.Group();
    const seat=(u,v,aisle,anchor)=>seats.push([u,v,aisle,anchor]);
    const block=(...args)=>blocks.push(args);
    makeFurniture(g,r,seat,block,seats);
    layout={model:bake(g),seats,blocks};
    cache.set(key,layout);
  }
  r.seats=[];
  for(const [u,v,aisle,anchor] of layout.seats)
    addClassSeat(w,r,u,v,aisle,anchor?{...anchor,desk:{...anchor.desk}}:undefined);
  for(const args of layout.blocks)blockModelProp(w,r.x,r.y,r.z,r.yaw,...args);
  parent.add(layout.model.clone());
}
function makeFurniture(g,r,seat,block,seats) {
  if(r.design){
    
    renderClassroomFormat(g,r,(u,v,x,z,h,yaw,desk)=>
      seat(u,v,0,{u:x,v:z,h,yaw,radius:.56,desk}),
      (u,v,a,b,top,bottom)=>block(u,v,a,b,top,bottom));
    sign(g,r.design.f.title+' · '+seats.length+' 个座位',0,3.18,-r.depth/2-.097,2.58,.222,'#f9f5e0','#30545b');
    return;
  }
  if(r.site==='农医教学楼'||r.site.startsWith('公教')){
    const blue=r.site==='农医教学楼',color=blue?0x6ba9ec:0xefba41;
    const skin=blue?0x70a9e5:0xd8ae6a,bin=blue?0x2d5682:0x795a34;
    const pairs=r.width>=9.65?2:1,span=(r.width/2-.78)/pairs;
    const n=Math.max(1,Math.min(4,Math.floor((span-.88)/.59)));
    const length=n*.59;
    
    // Preserve capacity while leaving space in front of the lectern.
    const rows=Math.max(0,1+Math.floor((r.depth-2.84)/1.055));
    for(let row=0;row<rows;row++){
      const v=-r.depth/2+(blue ? .73 : .81)+row*(blue ? .96 : 1.055);
      for(let side of [-1,1])for(let k=0;k<pairs;k++){
        const u=side*(.65+k*span+length/2),desk=v+.485;
        box(g,blue?skin:desktop(skin),u,.779,desk,length,.053,.394);
        box(g,blue?0xa4c9e3:0xe4bc83,u,.782,desk-.197,length,.022,.009);
        for(let j=1;j<n;j++)box(g,bin,u+j*.59-length/2,.609,desk,.019,.186,.324);
        box(g,bin,u,.61,desk+.152,length-.025,.267,.033);
        box(g,bin,u,.505,desk,length-.028,.032,.326);
        for(const d of [-1,1]){
          const x=u+d*(length/2-.07);
          box(g,metal,x,.388,desk,.045,.76,.089);
          box(g,metal,x,.08,v+.134,.05,.06,.82);
          box(g,metal,x,.408,v-.238,.045,.76,.046);
        }
        box(g,metal,u,.41,v,length-.05,.058,.17);
        box(g,metal,u,.668,v-.244,length-.05,.052,.045);
        block(u,v+.20,length,.95,.94);
        for(let j=0;j<n;j++){
          const x=u+side*((j+.5)*.59-length/2);
          box(g,color,x,.465,v,.536,.057,.394);
          chairBack(g,color,x,.773,v-.265,.529);
          const outer=j>=n/2;
          seat(x,v,0,{u:u+side*(outer?1:-1)*(length/2+.415),
            v:v+.16+(j%2-.5)*.36,radius:.62,desk:{front:.485,top:.8055}});
        }
      }
    }
    return;
  }
  // Put one bank on each side of the middle aisle. Only fit outer banks when
  // a real side aisle and a usable stand point fit between the seats and walls.
  const wide=r.width>=7.8, row0=-r.depth*.265;
  const banks=[[-1.12,.80],[1.12,-.80]];
  if(wide) banks.push([-r.width/2+1.28,-.78],[r.width/2-1.28,.78]);
  
  for(let row=0;row<2;row++){
    const v=row0+row*1.46;
    for(const [u,aisle] of banks){
      const desk=v+.92;
      box(g,desktop(deskWood),u,.773,desk,.90,.065,.465);
      box(g,woodEdge,u,.734,desk+.193,.87,.042,.036);
      for(const x of [-.36,.36]) {
        for(const z of [-.165,.165]) box(g,metal,u+x,.356,desk+z,.046,.714,.046);
        box(g,metal,u+x,.089,desk,.052,.04,.397);
      }
      box(g,0xf4e5bc,u-.18,.825,desk+.018,.25,.029,.182);
      box(g,0x4c7377,u+.19,.824,desk+.043,.155,.031,.168);
      // Leave clear space for the knees and backpack. The existing seated IK
      // targets the floor and lap; a high rear board would intersect the backpack.
      box(g,chairWood,u,.473,v,.525,.065,.615);
      box(g,chairWood,u,.778,v-.385,.50,.30,.06);
      for(const x of [-.21,.21]) {
        box(g,metal,u+x,.225,v+.235,.043,.45,.043);
        box(g,metal,u+x,.421,v-.384,.043,.842,.045);
        box(g,metal,u+x,.192,v-.043,.045,.041,.615);
      }
      block(u,desk,.90,.465,.825,-.01);
      block(u,v-.068,.53,.735,.95,-.01);
      seat(u,v,aisle);
    }
  }
  sign(g,seats.length+' 个座位 · 空位可就座',0,2.84,r.depth/2-.335,2.85,.27,'#f9f5e0','#30545b');
}

export function closestClassSeat(w,p,limit=Infinity){
  if(!w.classSeatCells)return null;
  const i=Math.floor(p.x/cell),j=Math.floor(p.z/cell);
  let best=null;
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)
    for(const s of w.classSeatCells.get(key(u,v))??[]){
      if(s.room.occupied?.has(s)||Math.abs(p.y-s.y)>.67)continue;
      const d=(s.x-p.x)**2+(s.z-p.z)**2;
      if(d>=limit||d>=s.radius**2)continue;
      const r=s.room,c=Math.cos(r.yaw),t=Math.sin(r.yaw);
      const a=p.x-r.x,b=p.z-r.z;
      if(Math.abs(c*a-t*b)>r.width/2-.16||Math.abs(t*a+c*b)>r.depth/2-.15)continue;
      best=s;limit=d;
    }
  return best;
}

// Voice is audible only on the player's actual floor and inside the classroom,
// not while approaching the door or from a classroom separated by a wall.
export function classroomAt(w,p){
  if(!p||p.flying||p.ride||p.board)return null;
  if(p.seat?.kind==='classSeat')return p.seat.room??null;
  const k=key(Math.floor(p.x/roomCell),Math.floor(p.z/roomCell));
  for(const r of w.classroomCells?.get(k)??[]){
    const h=p.y-r.y;
    if(h<-.56||h>(r.format==='tiered'?1.53:.64))continue;
    const x=p.x-r.x,z=p.z-r.z,c=Math.cos(r.yaw),s=Math.sin(r.yaw);
    if(Math.abs(c*x-s*z)<r.width/2-.10&&Math.abs(s*x+c*z)<r.depth/2-.08)return r;
  }
  return null;
}

// The same small actor pool is reassigned as the player approaches different
// rooms. Pose only the current floor, never five floors through the ceiling.
export function classroomLife(w,models,low,stations=[]){
  // Reserve staffed posts on the same floor before filling each room.
  const atPost=(x,y,z)=>stations.some(p=>Math.abs(p.x-x)<.61&&Math.abs(p.y-y)<1.45&&
    (p.x-x)**2+(p.z-z)**2<.61**2);
  const root=group(w.scene);
  root.name='classroom-life';
  let current=[], nextAt=-1;
  const pools={teacher:[],student:[]};
  const actors=w.classActors=[];
  function reacting(a,anchor,role,p,now){
    actors.push(a);
    if(a.anchor!==anchor){
      a.anchor=anchor;
      a.root.rotation.set(0,0,0);
      a.owner={role,name:role==='teacher'?'讲师':'同学',x:a.root.position.x,
        y:a.root.position.y-.055,z:a.root.position.z,classSeat:role==='student'};
    }
    return !!a.owner.reaction&&reactionPose(w,a,p,now,.053);
  }
  const poseOverlay={note:{kind:'note'},read:{kind:'read'},listen:{kind:'listen'}};
  const classroomEntry={kind:'classSeat'};
  function actor(role,i){
    const a=pools[role];
    if(!a[i]){
      const k=(i*3+(role==='teacher'?1:0))%models.length;
      const look=role==='teacher' ? {...models[k].userData.student,role:'teacher'}
        : {...studentLook(i),prop:null,skirt:false};
      // The classroom supplies its own pose overlays/books, and the seated rig
      // uses trousers so an unskinned pleated hem cannot cross the desk.
      const model=role==='teacher' ? models[k] : models[+look.female];
      const t=a[i]=person(root,model,role==='teacher'?1.7:1.61+i%3*.043,look);
      t.root.name='classroom-'+role;
    }
    return a[i];
  }
  const available=r=>{
    let plan=r.peoplePlan;
    if(!plan){
      const n=r.seats.length, count=Math.min(n-2,n>=8?(low?4:5):Math.max(2,n-2));
      const order=Array.from({length:n},(_,i)=>i);
      let seed=r.seed;
      for(let i=n-1;i>0;i--){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const j=seed%(i+1);
        [order[i],order[j]]=[order[j],order[i]];
      }
      const teacher=r.smart||r.seed%3!==1;
      const boardZ=r.stageZ??r.depth/2-1.08;
      // The front corners hold a console and a cabinet. Keep the teacher
      // between them, clear of the last chair and the writing surface.
      const side=!r.design?1:(r.seed&1)?1:-1;
      const offset=r.design?side*Math.min(1.52,r.width*.28):0;
      const [tx,tz]=roomPoint(r,offset,boardZ);
      plan=r.peoplePlan={
        teacher:teacher&&!atPost(tx,r.y,tz),tz,tx,side,
        order:order.map(j=>r.seats[j]).filter(s=>!atPost(s.chairX,s.y,s.chairZ)),count
      };
    }
    return plan;
  };
  function same(a,b){return a.length===b.length&&a.every((r,i)=>r===b[i]);}
  return (p,now)=>{
    const nearby=[];
    if(p&&!p.flying){
      for(const r of w.classroomCells?.get(key(Math.floor(p.x/roomCell),Math.floor(p.z/roomCell)))??[]){
        const h=p.y-r.y;
        if(p.seat?.room!==r&&(h<-.55||h>(r.format==='tiered'?1.53:.72)))continue;
        const x=p.x-r.x,z=p.z-r.z,c=Math.cos(r.yaw),s=Math.sin(r.yaw);
        const u=c*x-s*z,v=s*x+c*z;
        const du=Math.max(0,Math.abs(u)-r.width/2);
        const dv=v<-r.depth/2?-r.depth/2-v:0;
        if(du>3.9||dv>3.8||v>r.depth/2+.65)continue;
        nearby.push({r,rank:(du*du+dv*dv)*20+x*x*.022+z*z*.022});
      }
      nearby.sort((a,b)=>a.rank-b.rank);
    }
    const rooms=nearby.slice(0,low?1:2).map(v=>v.r);
    if(same(rooms,current)&&now<nextAt)return;
    if(!same(rooms,current)){
      for(const r of current)r.occupied?.clear();
      current=rooms;
    }
    nextAt=now+.053;
    actors.length=0;
    let tc=0,sc=0;
    const painted=new Set(),reserved=[];
    const reserve=(x,y,z)=>{
      if(reserved.some(q=>Math.abs(y-q.y)<1.4&&(x-q.x)**2+(z-q.z)**2<.57**2))return false;
      reserved.push({x,y,z});
      return true;
    };
    if(p?.seat?.kind==='classSeat')reserve(p.seat.chairX,p.seat.y,p.seat.chairZ);
    // Reserve both lecterns first so a neighbouring room cannot fill the same space.
    const lectures=new Set();
    for(const room of rooms){
      const plan=available(room);
      if(plan.teacher&&reserve(plan.tx,room.y,plan.tz))lectures.add(room);
    }
    for(const r of rooms){
      const plan=available(r), {side}=plan, seed=(r.seed%137)*.036;
      if(lectures.has(r)){
        const a=actor('teacher',tc++), clock=now+seed, phase=clock%12;
        const turn=phase<1?(1-phase)**2:phase>9?Math.min(1,((phase-9)/.92)**2):0;
        const face=r.yaw+Math.PI*(r.format==='tiered'?turn:1-turn);
        a.root.position.set(plan.tx,r.y+.025,plan.tz);
        if(reacting(a,r,'teacher',p,now)){painted.add(a);continue;}
        a.root.rotation.y=face;
        a.root.userData={room:r.code??r.site,activity:turn>.65?'blackboard':'lecture'};
        a.pose(0,false,false,{learning:{kind:turn>.65?'blackboard':'lecture',side}},clock);
        a.root.visible=true;
        painted.add(a);
      }
      r.occupied??=new Set();
      r.occupied.clear();
      const picks=[];
      for(const s of plan.order){
        if(picks.length>=plan.count)break;
        if(s!==p.seat&&reserve(s.chairX,s.y,s.chairZ))picks.push(s);
      }
      for(let i=0;i<picks.length;i++){
        const s=picks[i], clock=now+seed+i*.617;
        const kind=(plan.teacher?['listen','note','read']:['read','note','read'])[i%3];
        const a=actor('student',sc++);
        a.root.position.set(s.chairX,s.y+.050,s.chairZ);
        if(reacting(a,s,'student',p,now)){painted.add(a);r.occupied.add(s);continue;}
        a.root.rotation.y=s.yaw;
        a.root.userData={room:r.code??r.site,activity:kind};
        a.pose(0,false,false,{seat:classroomEntry,learning:poseOverlay[kind]},clock);
        a.root.visible=true;
        painted.add(a);r.occupied.add(s);
      }
    }
    for(const a of [...pools.teacher,...pools.student])if(!painted.has(a))a.root.visible=false;
  };
}
