import {chalkLesson,ceilingTiles} from './interior-finish.js';
import { T, canvas, put, box, group, bake, tile, sign, rod, clamp } from './kit.js';
import { station } from './venues.js';
import { lessons } from './offices.js';
import { buildClassSeats } from './class-seats.js';
import { capacityFloor, roomDesign, classroomFormat } from './classroom-formats.js';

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
function clockFace(w){
  if(w.classClock)return w.classClock;
  const map=canvas(256,64,()=>{}),c=map.image.getContext('2d');
  let second=-1;
  function tick(){
    const now=Math.floor(Date.now()/1000);
    if(now===second)return;
    second=now;
    c.fillStyle='#131a20';c.fillRect(0,0,256,64);
    c.fillStyle='#ff4251';c.font='bold 49px monospace';
    c.fillText(new Date(now*1000).toTimeString().slice(0,8),9,49);
    map.needsUpdate=true;
  }
  tick();w.anim.push(tick);
  return w.classClock=new T.MeshBasicMaterial({map});
}
// Room identity: lx.haust.edu.cn/info/1029/7847.htm. The interactive
// display is a game design, not a survey of installed hardware.
function smartDisplay(g,r,width){
  const map=canvas(1024,512,()=>{}), c=map.image.getContext('2d');
  const panel=new T.MeshBasicMaterial({map,toneMapped:false});
  const span=Math.min(width-.36,3.38);
  box(g,0x192833,0,1.88,-.185,span+.1,span/2+.1,.075);
  const face=put(g,new T.PlaneGeometry(),panel,0,1.88,-.23,span,span/2);
  face.rotation.y=Math.PI;face.castShadow=false;face.name='107 课堂屏';
  box(g,0x5ce1b8,.36*span,1.88-span/4-.024,-.231,.057,.014,.011);
  r.slide=(topic,i=0)=>{
    c.save();c.scale(map.image.width/1024,map.image.height/512);
    const bg=c.createLinearGradient(0,0,1024,512);
    bg.addColorStop(0,'#0a2036');bg.addColorStop(1,'#15545c');
    c.fillStyle=bg;c.fillRect(0,0,1024,512);
    const label=(text,x,y,size,color,max=906)=>{
      c.font='600 '+size+'px "Microsoft YaHei",sans-serif';c.fillStyle=color;
      c.fillText(text,x,y,max);
    };
    label('开元校区    /    公教一区    /    智慧教室 107',55,68,29,'#93e5d5');
    c.fillStyle='#54878c';c.fillRect(56,99,910,2);
    if(topic){
      const pages=topic.pages, [title,body]=pages[i%pages.length];
      label(topic.title,56,157,32,'#ffc981');
      label(title,55,240,55,'#ffffff');
      const lines=body.match(/.{1,24}/gu)||[];
      lines.forEach((line,j)=>label(line,56,307+j*49,35,'#e7f7fa'));
      for(let j=0;j<pages.length;j++){
        c.fillStyle=j===i%pages.length?'#75edc8':'#447980';
        c.fillRect(56+j*910/pages.length,465,910/pages.length-10,8);
      }
    }else{
      label('智慧教室',53,279,94,'#ffffff');
      label('107',681,298,134,'#76e0cf',283);
      label('进入教室，查看本节课的学习要点',57,412,34,'#bee7e3');
    }
    c.restore();map.needsUpdate=true;
  };
  r.slide();
}

// Share a wiped chalk surface across classrooms.
const slate=new T.MeshLambertMaterial({map:canvas(768,320,(c,W,H)=>{
  c.scale(W/768,H/320);
  const tone=c.createLinearGradient(0,0,690,320);
  tone.addColorStop(0,'#405e56');tone.addColorStop(1,'#23433f');
  c.fillStyle=tone;c.fillRect(0,0,768,320);
  c.lineCap='round';
  for(let i=0;i<116;i++){
    const x=i*317%818-36,y=i*151%355;
    c.strokeStyle=i%3?'rgba(203,210,192,.034)':'rgba(17,43,43,.064)';
    c.lineWidth=4+i%17;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+63,y-24,x+124,y+13);c.stroke();
  }
})});
function writeBoard(w,g,width){
  const brass=0xc5a167;
  box(g,iron,0,1.86,0,width+.12,2.07,.15);
  for(const i of [-1,1])for(const j of [-1,1])
    box(g,slate,i*width/4,1.86+j*.5,-.094,width/2-.033,.973,.055);
  for(const i of [-1,0,1]){
    box(g,brass,i*width/2,1.86,-.129,.036,2.04,.04);
    box(g,brass,0,1.86+i,-.13,width,.029,.036);
  }
  box(g,warm,0,.82,-.17,width+.1,.044,.195);
  box(g,0x283f61,.32,.865,-.18,.18,.046,.088);
  box(g,0xf7f4e8,-.54,.854,-.19,.092,.021,.022);
  box(g,0xe6e7df,width*.235,2.84,-.228,width*.56,.1,.085);
  box(g,iron,0,3.07,-.084,.77,.243,.095);
  put(g,new T.PlaneGeometry(),clockFace(w),0,3.07,-.136,.72,.191).rotation.y=Math.PI;
}
function teachingConsole(w){
  if(w.lectureModel)return w.lectureModel;
  const g=new T.Group(),silver=0xc6c6c2,dark=0x253241;
  box(g,dark,0,.385,0,1.09,.77,.528);
  box(g,iron,0,.045,0,1.19,.09,.59);
  box(g,dark,0,.922,0,1.4,.46,.612);
  box(g,0x903631,0,1.103,-.307,.632,.135,.045);
  sign(g,'河南科技大学',0,.9,-.312,.5,.123,'#dbbf82','#202c39');
  sign(g,'HENAN UNIVERSITY OF SCIENCE AND TECHNOLOGY',0,.827,-.313,.52,.027,'#c6b896','#202c39');
  const grille=new T.MeshLambertMaterial({map:canvas(96,128,c=>{
    c.fillStyle='#c5c3bc';c.fillRect(0,0,96,128);
    c.fillStyle='#46474b';
    for(let i=-6;i<=6;i++)for(let j=-9;j<=9;j++)if(i*i/37+j*j/82<=1)c.fillRect(47+i*6,63+j*6,2,2);
  })});
  for(const s of [-1,1]){
    box(g,silver,s*.435,.392,0,.22,.69,.54);
    box(g,silver,s*.52,.93,0,.4,.48,.655);
    put(g,new T.PlaneGeometry(),grille,s*.52,.93,-.33,.299,.421).rotation.y=Math.PI;
  }
  rod(g,dark,[.44,1.14,.07],[.39,1.31,.105],.009);
  rod(g,dark,[.39,1.31,.105],[.186,1.535,.17],.009);
  rod(g,0x131923,[.186,1.535,.17],[.135,1.59,.19],.024);
  // Monitor, keyboard and controls on the instructor's side.
  box(g,0x182128,0,1.16,-.092,.57,.034,.316);
  box(g,0x466376,0,1.179,-.092,.504,.006,.26);
  box(g,0x767b80,0,1.16,.189,.497,.022,.148);
  for(let j=0;j<5;j++)for(let i=0;i<13;i++)
    box(g,0x29323a,(i-6)*.036,1.175,.139+j*.025,.031,.01,.02);
  box(g,0x18242b,-.51,1.18,.142,.19,.026,.126);
  for(let i=0;i<4;i++)box(g,i===0?0x6edaac:0x879198,-.57+i*.04,1.195,.142,.024,.008,.044);
  return w.lectureModel=bake(g);
}
const tube=new T.MeshBasicMaterial({color:0xfffcef});
function fittings(w,g,r){
  const tier=r.format==='tiered',dir=tier?-1:1,depth=r.depth;
  let desk;
  const fixtures=w.fixtureTemplates??=new Map();
  const key=[r.width,depth,tier,!!r.design].join(':');
  const rail=group(g,0,0,dir*(depth/2-.15),tier?Math.PI:0);
  const margin=r.design?.banks?(r.width/2+r.design.banks[0].x):0;
  const flat=r.format==='flat';
  const scale=flat?Math.min(1,(margin-.24)/1.44):1;
  if(!r.design||tier||flat||r.format==='round'){
    const a=tier?2.76:flat?r.width/2-Math.min(.97,margin/2):r.format==='round'?3.45:Math.min(r.width*.25,1.58);
    desk=teachingConsole(w).clone();
    desk.scale.x=scale;
    desk.name='教学控制台';
    const setback=r.site==='农医教学楼' ? .81 : 1;
    desk.position.set(-a,0,.15-setback);
    w.block(r.x+(r.yaw?1:-1)*dir*a,r.z+(r.yaw?-1:1)*dir*(depth/2-setback),1.44*scale,.66,r.y+1.17,r.y-.1);
    if(!r.design){
      if(!fixtures.has(key))box(rail,0x783e39,a,.37,-.43,1.42,.74,.43);
      if(!fixtures.has(key))box(rail,0xd9d6cb,a,.766,-.43,1.49,.088,.485);
      w.block(r.x+(r.yaw?-1:1)*a,r.z+(r.yaw?-1:1)*(depth/2-.58),1.49,.49,r.y+.81,r.y-.1);
    }
  }
  if(fixtures.has(key)){
    const shared=fixtures.get(key).clone();
    rail.add(shared);
    if(desk)rail.add(desk);
    return;
  }
  const z=-Math.min(3.5,depth*.40);
  if(!tier){
    tile(rail,ceilingTiles,0,3.605,.15-depth/2,r.width-.16,depth-.17,.62).rotation.x=Math.PI/2;
    box(rail,0xf3f2eb,0,3.645,.15-depth/2,r.width-.15,.07,depth-.16);
    box(rail,0xecebe3,0,3.47,.15-depth+.07,r.width-.17,.28,.14);
    const mid=Math.min(r.width-.17,r.design?7.42:6.58)/2;
    for(const s of [-1,1]){
      const x=s*(mid-.19);
      box(rail,0xcac9c0,x,2.52,-.072,.038,2.19,.034);
      box(rail,0xe5e2da,x,1.41,-.09,.17,.238,.076);
      for(let j=-1;j<=1;j++)box(rail,0x9faaa9,x+j*.042,1.42,-.132,.03,.083,.014);
      box(rail,0x46515a,x,3.08,-.151,.27,.381,.203);
      box(rail,0x232c33,x,3.08,-.259,.225,.334,.018);
    }
  }
  box(rail,0xbac1c1,.6,3.438,z,.046,tier ? .56 : .345,.046);
  box(rail,0x292e34,.6,3.185,z,.45,.178,.346);
  box(rail,0x111928,.74,3.18,z+.181,.095,.086,.04);
  box(rail,0xe1dfd8,-.5,3.55,z+.55,.88,.125,.88);
  for(let j=-4;j<=4;j++)box(rail,0x788283,-.5,3.48,z+.55+j*.061,.65,.025,.032);
  for(const side of [-1,1]){
    box(rail,0x9b9f9c,-.5+side*.38,3.473,z+.55,.043,.035,.721);
    box(rail,0xa2a5a2,-.5,3.473,z+.55+side*.38,.721,.035,.043);
  }
  const dx=Math.min(1.61,r.width*.35);
  box(rail,iron,-dx,3.57,-depth/2+.15,.063,.065,depth-.48);
  for(let i=0;i<depth-1;i+=1.85)box(rail,0xb34b39,-dx,3.57,-.69-i,.079,.084,.057);
  for(let i=0;i<depth-1.6;i+=2.7)for(const s of [-1,1]){
    const x=s*r.width*.294;
    for(const j of [-.51,.51])box(rail,iron,x,3.47,-1.33-i+j,.012,.42,.012);
    box(rail,0xe0ded3,x,3.26,-1.33-i,.147,.056,1.19);
    box(rail,tube,x,3.221,-1.33-i,.102,.026,1.135);
  }
  bake(rail);
  const shared=rail.clone();
  shared.position.set(0,0,0);shared.rotation.set(0,0,0);
  fixtures.set(key,shared);
  if(desk)rail.add(desk);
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
    box(g,0xf3f1e9,side*k,1.83,0,.155,3.66,r.depth);
    box(g,0x908c84,side*(k-.08),.077,0,.024,.151,r.depth);
    const X=r.x+side*k;
    w.block(X,r.z,.155,r.depth,r.y+3.38,r.y-.2);
  }
  box(g,iron,0,2.92,z,2*halfOpen+.17,.12,.24);
  box(g,wallColor,0,3.18,z,2*halfOpen,.46,.17);
  const transZ=r.yaw? -z:z;
  // The room uses the building's structural outer façade, including its glass.
  const assembly=group(w.scene,r.x,r.y,r.z,r.yaw);
  const leaves=[-1,1].map(side=>{
    const panels=w.doorPanels??=new Map(),key=side*halfOpen;
    if(panels.has(key)){
      const leaf=panels.get(key).clone();
      leaf.position.z=z+.045;
      assembly.add(leaf);
      return leaf;
    }
    const leaf=group(assembly,side*halfOpen,0,z+.045);
    box(leaf,0x986f57,-side*halfOpen/2,.55,0,halfOpen-.039,1.10,.084);
    box(leaf,stepGlass,-side*halfOpen/2,1.86,0,halfOpen-.143,1.48,.042);
    for(const s of [-1,1])box(leaf,iron,-side*halfOpen/2+s*(halfOpen/2-.04),1.9,0,.064,1.67,.075);
    box(leaf,iron,-side*halfOpen/2,2.68,0,halfOpen,.067,.067);
    box(leaf,iron,-side*(halfOpen-.15),1.01,-.072,.091,.24,.086);
    panels.set(key,bake(leaf));
    return leaf;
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
function classroom(w,q,short,roomU,roomV,width,depth,face,floor,order,format){
  const y=q.teachLevels[floor], x=q.x+roomU,z=q.z+roomV, yaw=face==='N'?Math.PI:0;
  const r={x,y,z,yaw,width,depth,site:q.n,floor:floor+1,
    code:String(floor+1)+String(order+1).padStart(2,'0'),roomU,roomV};
  r.smart=q.n==='公教1号楼'&&r.code==='107';
  if(format){r.design=roomDesign(format,width,depth);if(r.design){r.format=format;(q.capacityRooms??=[]).push(r);}}
  // Each room is independently culled/baked. Signs are deliberately compact.
  const g=group(w.scene,x,y,z,yaw);
  const info=lessons(q.n,{floor:floor+1,order}), lesson=info.featured;
  r.subject=lesson[0]; r.syllabus=info;
  tile(g,palette[short%palette.length],0,.017,0,width-.18,depth-.2,2.5);
  roomDoors(w,g,r,0xeae8df);
  if(r.format!=='tiered'){
    // Interior lining behind the teaching wall, retaining the outer glazing on either side.
    const lining=Math.min(width-.17,r.design?7.42:6.58);
    box(g,0xf2efe7,0,1.84,depth/2-.111,lining,3.68,.161);
    box(g,0xaaa59c,0,.085,depth/2-.202,lining,.17,.035);
  }
  const zfront=-depth/2;
  for(let s of [-1,1]) {
    if(r.format==='tiered')box(g,tube,s*(width/2-1.04),3.22,0,.16,.066,depth*.57);
    if(s>0){
      box(g,iron,s*width*.32,1.71,zfront-.12,Math.min(2.1,width*.29),1.33,.16);
      const dir=r.yaw?-1:1;
      w.block(r.x+dir*s*width*.32,r.z+dir*(zfront-.12),Math.min(2.1,width*.29),.16,r.y+2.38,r.y-.18);
      sign(g,'推荐模拟课',s*width*.32,2.14,zfront-.216,1.53,.37,'#fff4cd','#406570');
      sign(g,lesson[0],s*width*.32,1.67,zfront-.216,Math.min(1.95,width*.27),.40,'#fff','#536c6d');
      sign(g,guideBoard,s*width*.32,1.26,zfront-.216,Math.min(1.92,width*.27),.22,'#f7ecd6','#536c6d');
    }
  }
  sign(g,r.code+' '+(r.smart?'智慧教室':r.design?.f.title??'教室'),0,3.01,zfront-.125,r.design?3.80:2.36,.48,'#fff6d8','#284b57');
  if(r.format==='tiered'){
    for(const side of [-1,1]){
      const roomWidth=Math.min(6.95,width*.36);
      const board=group(g,side*(roomWidth/2+1.85),0,-depth/2+.24,Math.PI);
      writeBoard(w,board,roomWidth);
      chalkLesson(board,roomWidth,side<0?lesson:info.list[1]||lesson,side>0);
    }
    r.stageZ=-depth/2+.90;
  }else{
    const board=group(g,0,0,depth/2-.15);
    const boardWidth=Math.min(width-1.15,r.design?6.78:5.45);
    writeBoard(w,board,boardWidth);
    if(r.smart)smartDisplay(board,r,boardWidth);
    else chalkLesson(board,boardWidth,lesson,false);
  }
  const turn=q.n==='农医教学楼' ? 1 : .9;
  const innerZ=z+(yaw?-1:1)*(-depth/2+turn);
  const outerZ=z+(yaw?-1:1)*(-depth/2-1.02);
  const spot=station(w,x,y,innerZ,r.code+' · '+lesson[0]+'模拟课','class',
    {site:q.n,floor:floor+1,radius:1.30,syllabus:r.syllabus});
  r.spot=spot; r.entry={x,y,z:outerZ,yaw};
  q.classrooms.push(r);
  // Detailed numbering is searchable without cluttering the always-on minimap.
  (w.classDestinations??=[]).push({name:q.n+' '+r.code+(r.smart?' 智慧教室':'')+' · '+lesson[0],...r.entry});
  g.userData.floor=y;g.userData.range=3.88;
  bake(g);
  buildClassSeats(w,g,r);
  fittings(w,g,r);
  w.chunks.push([g,x,z,66]);
}
export function classroomRows(w,g,q,forbidden){
  q.classrooms=[];
  q.capacityRooms=[];
  const n=Number((/^公教([1-5])/.exec(q.n)||[])[1]||0), targets=q.teachLevels;
  for(let i=0;i<targets.length;i++){
    let order=0;
    const farm=q.n==='农医教学楼', near=farm?q.b-5.3:n?3.15:Math.max(3.65,q.b-8), far=q.b-.28;
    if(far-near<4.45)continue;
    const available=['N','S'].flatMap(face=>{
      const blocked=forbidden(face,i).map(([p,q])=>[p-.10,q+.10]);
      return runs(q.a,blocked).filter(([l,r])=>r-l>=4.65).map(([l,r])=>({
        face,l,span:r-l,count:Math.max(1,Math.round((r-l)/(farm?11.6:n===4?6.8:n===5?8.55:8.1)))
      }));
    });
    // Keep the previous room inventory without putting any room wall back
    // across a skywalk landing. Only subdivide a legal, wider span.
    const desired=i?[0,15,15,16,16,18][n]:0;
    const size=(s,count=s.count)=>(s.span-.12*(count-1))/count;
    for(let count=available.reduce((v,s)=>v+s.count,0);count<desired;count++){
      let best=null,bestWidth=5.25;
      for(const s of available){
        const next=size(s,s.count+1);
        if(next>bestWidth){best=s;bestWidth=next;}
      }
      if(!best)break;
      best.count++;
    }
    const plans=available.map(s=>({...s,width:size(s),used:new Set(),groups:new Map()}));
    // Split/merge only contiguous bays left legal by the corridor, stair and
    // restroom clearances. Unmerged room numbers and existing course points
    // retain their original order. The largest room lives on the third floor.
    if(n&&far-near>=6.4){
      const formats=i===2?['tiered','flat']:i===0?['round','flat']:['flat'];
      for(const format of formats){
        const f=classroomFormat(format);
        let pick=null;
        for(const s of plans){
          const count=Math.ceil((f.min+.12)/(s.width+.12));
          for(let start=0;start+count<=s.count;start++){
            if(Array.from({length:count},(_,k)=>s.used.has(start+k)).some(Boolean))continue;
            if(format==='tiered'&&(s.face!=='N'||Math.abs(s.l+(start+count/2)*(s.width+.12))+count*(s.width+.12)/2>q.a-2.6))continue;
            // Prefer an interior run away from ground entry and the stair-end door.
            const middle=Math.abs(s.l+(start+count/2)*(s.width+.12));
            if(!pick||count<pick.count||(count===pick.count&&middle<pick.middle))pick={s,start,count,middle};
          }
        }
        if(pick){
          const {s,start,count}=pick;s.groups.set(start,{format,count});
          for(let k=0;k<count;k++)s.used.add(start+k);
        }
      }
    }
    for(const s of plans){
      const {face,l,count,width}=s,d=face==='N'?-1:1;
      for(let k=0;k<count;k++){
        const special=s.groups.get(k), steps=special?.count??1;
        const span=steps*width+(steps-1)*.12;
        const center=l+span/2+k*(width+.12);
        const doorLine=special?.format==='tiered'?-1.17:near;
        classroom(w,q,n,center,
          d*(doorLine+far)/2,span,far-doorLine,face,i,order,special?.format);
        order+=steps;k+=steps-1;
      }
    }
  }
}

export function switchback(w,g,q,u0) {
  const run=6.3,land=1.45,a=u0-run/2,b=a+run,c=b+land,v=6.22,W=2.60;
  const inner=v-W/2, outer=v+W/2, front=v-W, back=v+W;
  // Anchor the rail outside the original tread line, leaving clearance for the player capsule.
  const gutter=.16, frontRail=front-gutter, backRail=back+gutter, clearW=W+gutter;
  q.stair={a,b,c,front,back,index:1,u0,v,inner,outer,W,frontRail,backRail};
  q.openings??=[];
  for(let i=1;i<q.teachLevels.length;i++)q.openings.push(
    {x:q.x+(a+c)/2,z:q.z+v,a:(c-a)/2,depth:W+gutter,top:i*4});
  // Render continuous, sloped tubes. Use contiguous short collision intervals
  // at their true height; vertically separated flights still pass underneath.
  const rail=(u0,z0,h0,u1,z1,h1,radius=.045)=>{
    const span=Math.hypot(u1-u0,z1-z0), count=Math.ceil(span/.43), posts=Math.ceil(span/.79);
    const point=t=>[u0+(u1-u0)*t,z0+(z1-z0)*t,h0+(h1-h0)*t];
    for(const lift of [.25,1.07])rod(g,rails,[u0,h0+lift,z0],[u1,h1+lift,z1],radius);
    for(let i=0;i<=posts;i++){
      const [u,v,h]=point(i/posts);
      box(g,rails,u,h+.53,v,Math.min(.065,2*radius),1.06,Math.min(.065,2*radius));
    }
    for(let i=0;i<count;i++){
      const [a,b,h]=point(i/count),[c,d,k]=point((i+1)/count);
      w.block(q.x+(a+c)/2,q.z+(b+d)/2,Math.max(2*radius,Math.abs(c-a)+.012),
        Math.max(2*radius,Math.abs(d-b)+.012),q.y+Math.max(h,k)+1.39,q.y+Math.min(h,k)-.23);
    }
  };
  const levelRail=(u,z,h,otherU,otherZ)=>rail(u,z,h,otherU,otherZ,h);
  for(let i=0;i<q.teachLevels.length-1;i++){
    const y=i*4, rises=13;
    for(let j=0;j<rises;j++){
      const t=(j+1)/rises, X=a+(j+.5)*run/rises,H=y+2*t;
      box(g,steps,X,H-.095,inner-gutter/2,run/rises+.023,.19,clearW-.027);
      box(g,strip,X-.18,H+.008,inner,.048,.019,W-.18);
      const X2=b-(j+.5)*run/rises,H2=y+2+2*t;
      box(g,steps,X2,H2-.095,outer+gutter/2,run/rises+.023,.19,clearW-.027);
      box(g,strip,X2+.18,H2+.008,outer,.048,.019,W-.18);
    }
    for(const z of [frontRail,v])rail(a,z,y,b,z,y+2,z===v?.032:.045);
    for(const z of [v,backRail])rail(b,z,y+2,a,z,y+4,z===v?.032:.045);
    box(g,steps,b+land/2,y+1.90,v,land+.024,.20,2*(W+gutter));
    for(const h of [y+2,y+4]){
      levelRail(c,frontRail,h,c,backRail);
      for(const z of [frontRail,backRail])levelRail(h===y+2?b:a,z,h,c,z);
    }
    // Keep only the return flight open at the final floor.
    if(i===q.teachLevels.length-2)levelRail(a,frontRail,y+4,a,v);
    sign(g,(i+1)+'F ↑ '+(i+2)+'F',a-.35,y+1.86,front-.036,2.05,.51,'#fff4d9','#316368',Math.PI/2);
    const route={name:q.n+' '+(i+1)+'F · 步梯',x:q.x+a-.87,y:q.y+y,z:q.z+inner,yaw:Math.PI/2};
    if(i===0)q.stairRoute=route;
    w.routes.push(route);
    const up={name:q.n+' '+(i+2)+'F · 步梯平台',x:q.x+a-1.18,y:q.y+y+4,z:q.z+outer,yaw:Math.PI/2};
    if(i===0)q.platform2=up;
    w.routes.push(up);
  }
  q.floorAt=(p,x,z)=>{
    const terraced=capacityFloor(q,p,x,z);
    if(terraced!=null)return terraced;
    const u=x-q.x,v=z-q.z,h=p.y-q.y;
    if(u>=a-.022&&u<=c+.02&&v>frontRail&&v<backRail){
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
