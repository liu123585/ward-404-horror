import { cabin } from './lifts.js';
import { T, glaze, box, cyl, group, sign, bake, rod, canvas, put } from './kit.js';
import { station } from './venues.js';

// Nothing here represents a real floor plan, visitor record, or identity.
export function addOffices(w,q,g) {
  const {x,y,z,n,b,a}=q, admin=n==='博园', wood=0xa77248, trim=0x345759;
  const point=(u,v,label,kind,meta={})=>station(w,x+u,y,z+v,label,kind,{site:n,radius:2.35,...meta});
  function piece(color,u,h,v,A,H,B) {
    box(g,color,u,h,v,A,H,B);
    w.block(x+u,z+v,A,B,y+3.65,y-.3);
  }
  function desk(u,v) {
    piece(wood,u,.74,v,3.6,.16,1.18);
    for(const k of [-1,1]) box(g,trim,u+k*1.57,.37,v,.13,.74,1.03);
    box(g,trim,u,1.16,v,.85,.55,.09);
    box(g,trim,u,.93,v,.09,.23,.1);
    box(g,0xfef8cb,u+1.07,.87,v-.11,.62,.11,.77);
    box(g,trim,u,.49,v+1.08,.61,.93,.59);
  }
  if(admin) {
    w.boyuan=q;
    const d=q.entries[0];
    q.frontDoor=d;
    const gateZ=d.z+d.dz*1.32, gateY=w.bridgeHeight(d.x+1.10,gateZ);
    const gate=q.gate=station(w,d.x+1.10,gateY,gateZ,'博园南门 · 保安访客登记','visitor',
      {site:n,radius:3.7,yaw:d.yaw});
    w.routes.push({...gate,name:'博园南门 · 访客登记'});
    const u=d.u+5.5,v=d.v+d.dz*.91,gy=w.bridgeHeight(x+u,z+v);
    const booth=group(g,u,gy-y,v);
    booth.name='博园 · 南门保安值班点';
    box(booth,0xbfb8a7,0,.055,0,2.42,.11,1.38);
    box(booth,trim,0,.57,0,1.81,1.03,.77);
    box(booth,0xdddbcb,0,1.105,0,1.94,.105,.92);
    box(booth,0x4b5c5a,0,2.36,0,2.35,.12,1.48);
    for(const side of [-1,1]) box(booth,0x586963,side*1.015,1.2,-.55,.095,2.3,.095);
    sign(booth,'南门保安 · 访客登记',0,2.16,.70,2.21,.31,'#fff5d8','#314a43',0);
    w.block(x+u,z+v,1.87,.84,gy+1.21,gy-.1);
    q.guardPost={x:d.x+3.98,z:d.z+d.dz*1.38,yaw:0};
    q.guardPost.y=w.bridgeHeight(q.guardPost.x,q.guardPost.z);
  } else {
    parking(w,q);
    cycleCanopy(w,q);
    for(const L of q.lifts) sign(g,'新装直梯 ↑',L.x-x,3.19,L.z-z-L.depth-.18,2.7,.51);
  }
  const lobby=admin?b-5.5:-b+9, deskX=admin?-5.6:-7;
  sign(g,n+' · 接待大厅  /  游戏示意',0,2.84,lobby,6.6,.72,'#ffe6be','#274c50',admin?0:Math.PI);
  desk(deskX,lobby);
  q.reception=point(deskX,lobby+(admin?1.47:-1.47),'接待大厅 · 办事导览','reception',{q});
  q.rooms=[];
  const labels=admin?['校长办公室','校级领导办公室','会议室','秘书办公室']:
    ['教务处','学生工作处','人事处','财务处'];
  for(const [i,label] of labels.entries()) {
    const u=i%2?16:-16,v=i<2?-2:11;
    // South-facing back wall, open vestibule and desks with a clear approach.
    for(const s of [-1,1]) {
      piece(0xe4ddd0,u+7.9*s,1.9,v,.15,3.8,10.4);
      piece(0xded9cf,u+4.65*s,1.9,v-5.2,6.5,3.8,.15);
    }
    piece(0xded9cf,u,1.9,v+5.2,16,3.8,.15);
    const caption=admin&&label==='会议室'?'第一会议室':label;
    sign(g,caption+(caption!==label?' · 示意':''),u,2.83,v-5.31,4.34,.63,'#fff4cf','#305e63');
    sign(g,caption+(admin?' · 办公与会议':' · 模拟办公区'),u,2.21,v+5.06,5.8,.66);
    if(label==='会议室') {
      piece(wood,u,.76,v+.85,7.62,.13,2);
      for (let j=-2;j<3;j++) for(const s of [-1,1])
        box(g,trim,u+j*1.41,.48,v+.85+s*1.55,.6,.9,.56);
    } else desk(u,v+.6);
    const room=point(u,v-1.37,caption+' · '+(admin?'来访交流':'办理业务'),'office',{label:caption});
    q.rooms.push(room);
  }
  if(!admin) w.routes.push({...q.reception,name:n+' · 办公大厅'});
}

// Photo-led cladding only. The official Boyuan card shows the lake-facing
// low courtyard complex; the 2017 student-media Zhiyuan photo is a partial
// face. Other sides, exact proportions and every interior remain game estimates.
let officeStone;
let courtyardStone;
function blueBrick(){
  return courtyardStone??=canvas(512,256,(ctx,w,h)=>{
    ctx.fillStyle='#93948b';ctx.fillRect(0,0,w,h);
    for(let j=0;j<24;j++)for(let i=-1;i<12;i++){
      const x=(i+(j%2)*.5)*w/12,y=j*h/24;
      ctx.fillStyle=['#596064','#555d62','#61696a','#6c7070','#666d70'][(i+7+j*3+i*j+100)%5];
      ctx.fillRect(x,y,w/12-1,h/24-1);
      ctx.fillStyle='rgba(25,29,32,.20)';ctx.fillRect(x,y,w/12-1,1.2);
    }
  });
}
function officeMasonry(){
  return officeStone??=canvas(240,240,(c,W,H)=>{
    c.fillStyle='#dcd8ca';c.fillRect(0,0,W,H);
    for(let j=0;j<12;j++)for(let i=0;i<12;i++){
      c.fillStyle=['#d7d3c7','#cec9bb','#e1ddd0','#ccc8bc','#d6d3ca'][(i*11+j*7)%5];
      c.fillRect(i*W/12+.4,j*H/12+.4,W/12-.5,H/12-.5);
    }
  });
}
// Author photo #5-2/3: cream mosaic, almost continuous bands of dark window
// frames, ladder-like gold grilles and a labeled end tower. This is cladding;
// the unsurveyed elevation behind the end bays keeps its existing floor plan.
function zhiyuanFront(g,q,b,stone){
  const {a,b:depth}=q, height=b.h, near=-depth;
  const ivory=0xd7d6cc, steel=0x414e4d, brass=0x9b854d, sill=0xb6b0a1;
  const mainW=2*a-5.15, center=2.45, right=-a+1.12;
  if(mainW<4)return;
  const wall=group(g,0,0,near);
  wall.name='致远楼 · 实拍立面';
  q.zhiyuanFront=wall;
  box(wall,stone,center,height-.54,-.17,mainW,1.4,.34);
  box(wall,stone,a-.31,height*.5,-.19,.64,height,.4);
  box(wall,stone,right,(height+.52)*.5,-.39,2.08,height+.52,.75);
  const seam=right+2, gapW=1.42;
  box(wall,0x566362,seam,height*.52,-.20,gapW,height*.90,.18);
  box(wall,0x9caaa9,seam-.44,height*.52,-.34,.54,height*.90,.22);
  const pitch=(height-4.17)/4;
  const n=Math.max(3,Math.round(mainW/3.04)), span=(mainW-.58)/n;
  for(let f=0;f<4;f++){
    const base=4.03+f*pitch, rowH=pitch-.42;
    box(wall,0x404b48,center,base+rowH*.5,-.096,mainW-.14,rowH,.12);
    box(wall,ivory,center,base-.10,-.35,mainW+.04,.205,.68);
    box(wall,stone,center,base+.026,-.65,mainW+.06,.091,.088);
    box(wall,ivory,seam,base-.16,-.47,gapW+.24,.24,.48);
    for(let j=0;j<3;j++)box(wall,steel,seam+.16,base+.25+j*.19,-.53,.95,.035,.045);
    for(let i=0;i<n;i++){
      const u=center+(i-(n-1)*.5)*span;
      const gl=i%3===0?0x435d5c:i%3===1?0x304749:0x687675;
      box(wall,gl,u-.06,base+rowH*.52,-.21,span-.28,rowH-.18,.10);
      for(const t of [-.48,-.17,.22])box(wall,steel,u+span*t,base+rowH*.52,-.292,.051,rowH-.13,.07);
      box(wall,steel,u,base+rowH*.76,-.285,span-.12,.052,.071);
      const grille=u+span*.31;
      for(const sc of [-1,1])box(wall,brass,grille+sc*.17,base+rowH*.53,-.46,.025,rowH-.29,.049);
      for(let v=.16;v<rowH-.12;v+=.19)box(wall,brass,grille,base+v,-.465,.36,.022,.049);
      const ac=u-span*.30;
      box(wall,ivory,ac,base+.25,-.46,.46,.38,.32);
      const vent=cyl(wall,0x4e5855,ac,base+.25,-.633,.126,.035,12);vent.rotation.x=Math.PI*.5;
      for(const dx of [-.085,-.04,0,.04,.085])box(wall,0xa3a6a1,ac+dx,base+.25,-.654,.012,.21,.012);
    }
  }
  box(wall,stone,right,height-3.32,-.779,1.68,5.42,.058);
  for(const [i,c] of Array.from('致远楼').entries()){
    const yy=height-1.68-i*1.64;
    sign(wall,c,right+.025,yy-.019,-.81,1.32,1.45,'#6e5d38',null);
    sign(wall,c,right,yy,-.814,1.32,1.45,'#dfb458',null);
  }
  // The photo shows protective grilles at the ground windows. Respect all
  // existing north entrances: no overlay and no collision in their openings.
  for(let u=center-mainW*.5+.26;u<center+mainW*.5-.2;u+=.22){
    if(q.entries.some(e=>!e.side&&(e.dz??-1)<0 && Math.abs(u-e.at)<e.half+.30))continue;
    box(wall,0x7a817d,u,1.80,-.135,.025,2.64,.038);
  }
}
// Public HAUST aerial 00:32.9, 00:39.7, 00:43.3: low charcoal roofs around
// successive open courts. These are exterior forms on the existing roof slab;
// there is no cut-through into the playable floors and no inferred room plans.
function boyuanRoof(g,a,d,y){
  const top=group(g,0,y+.215,0), tiles=[0x404c54,0x45525a,0x4a575e,0x4c5960];
  top.name='博园 · 连续灰瓦屋面与退台庭院示意';
  function wing(x,z,A,D,turn=0,high=.82){
    const p=group(top,x,0,z,turn), eave=.265, r=D*.5;
    box(p,0xa8a79d,0,eave*.5,0,A-.16,eave,D-.13);
    for(const side of [-1,1]){
      const slope=side*Math.atan2(high,r), z=side*r*.5, length=Math.hypot(r,high);
      box(p,tiles[2],0,eave+high*.5,z,A+.21,.115,length+.15).rotation.x=slope;
      box(p,0x37414a,0,eave-.015,side*r,A+.27,.10,.19);
      for(let u=-A*.5+.16;u<A*.5;u+=.62)
        box(p,tiles[(Math.abs(Math.round(u*100))+1)%tiles.length],u,eave+high*.5+.061,z,.058,.045,length+.07).rotation.x=slope;
    }
    const geo=new T.BufferGeometry(),v=[];
    for(const side of [-1,1]){
      const x=side*A*.5;
      v.push(x,eave,-r,x,eave,r,x,eave+high,0);
      v.push(x,eave,-r,x,eave+high,0,x,eave,r);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();
    put(p,geo,0x8d9189,0,0,0);
    box(p,0x687278,0,eave+high+.019,0,A+.15,.12,.168);
  }
  // Distinguishable porch, two outer wings and the dark transverse bars
  // of the aerial. Exact bays and planting layouts are not measured.
  // 10464.mp4, approx 40–43s. Model the parallel grey roof runs and
  // shorter transverse links; these proportions are visual estimates.
  for(const z of [-.70,0,.70]){
    for(const end of [-1,1])wing(end*a*.486,z*d,a*.752,d*.294,0,1.12);
  }
  wing(0,0,d*1.77,a*.265,Math.PI/2,1.32);
  for(const side of [-1,1]){
    wing(side*a*.864,0,d*1.62,a*.179,Math.PI/2,.67);
    wing(side*a*.866,-.698*d,a*.24,d*.386,0,.92);
  }
  for(const [x,z,A,D] of [[-.45,-.35,.62,.337],[.45,-.35,.62,.337],[-.45,.35,.62,.337],[.45,.35,.62,.337]]){
    // A matte lower surface closes each visible recess against the old slab.
    const u=x*a,v=z*d,w=A*a,h=D*d;
    box(top,0xa5a39a,u,.045,v,w,.089,h);
    for(const s of [-1,1]){
      box(top,0x858b86,u+s*w*.48,.089,v,.11,.08,h);
      box(top,0x8f938b,u,.089,v+s*h*.48,w,.08,.12);
    }
    const j=Math.min(w*.25,2.5);
    box(top,0xa29f92,u-j*1.15,.112,v,j,.132,Math.min(h*.60,2.43));
    box(top,0x596648,u-j*1.15,.189,v,j*.90,.048,Math.min(h*.53,2.19));
  }
}
export function officeExterior(g,q,b){
  const boy=q.n==='博园', {a,b:h}=q, y=b.h;
  if(y<7||a<4||h<4)return;
  const stone=boy?blueBrick():officeMasonry(), belt=boy?0xbcb8a5:0xd4d4cc, glass=boy?0x314d4c:0x284e56, edge=boy?0x474b48:0x646b68;
  const floors=Math.max(2,b.floors??Math.round(y/3.65));
  const pitch=(y-3.95)/Math.max(1,floors-1);
  if(pitch<1.3)return;
  for(const s of (boy?[-1,1]:[1])){
    const g2=group(g,0,0,s*h,s<0?0:Math.PI);
    const bayN=Math.max(4,Math.round(a*2/(boy?3.28:4.3)));
    const bayW=(a*2-.8)/bayN, mid=(bayN-1)/2;
    for(let f=0;f<floors-1;f++){
      const base=4.04+f*pitch, height=Math.min(pitch*0.67,y-base-.15);
      if(height<.2)continue;
      if(boy){
        for(let i=0;i<bayN;i++)box(g2,stone,(i-mid)*bayW,base+pitch*.43,-.14,bayW,pitch,.12);
      }else box(g2,stone,0,base+height*.47,-.14,2*a-.15,height+.23,.12);
      box(g2,belt,0,base-.22,-.22,2*a+.23,boy?.17:.28,.24);
      for(let i=0;i<bayN;i++){
        const x=(i-mid)*bayW, span=bayW*(boy?.61:.80);
        box(g2,edge,x,base+height*.47,-.22,span+.19,height+.16,.095);
        box(g2,glass,x,base+height*.47,-.278,span,height,.045);
        for(let j of [-1,1])box(g2,belt,x+j*span*.5,base+height*.47,-.31,.08,height+.15,.11);
        for(let j of (boy?[0]:[-1/6,1/6]))box(g2,edge,x+j*span,base+height*.47,-.306,.056,height,.087);
        box(g2,edge,x,base+height*.77,-.313,span,.071,.09);
        box(g2,belt,x,base-.065,-.34,span+.11,.10,.24);
      }
    }
    box(g2,belt,0,y-.34,-.28,2*a+.26,.51,.42);
  }
  if(boy){
    boyuanRoof(g,a,h,y);
    const pier=group(g,a-1.65,0,h,Math.PI);
    box(pier,stone,0,5.09,-.39,1.97,3.68,.22);
    for(const [i,letter] of ['博','园'].entries())
      sign(pier,letter,0,5.86-i*1.46,-.53,1.25,1.32,'#efc475',null);
    for(const s of [-1,1])box(pier,edge,s*.94,5.09,-.53,.075,3.73,.12);
    for(const u of [-1,1].map(s=>s*Math.min(4.2,a*.22))) {
      box(g,0xd0cbbb,u,4.45,-h-.24,.55,1.07,.32);
    }
  }else zhiyuanFront(g,q,b,stone);
}

// Art adaptation of the photographed bicycle canopy near Zhiyuan. Do not
// move the four functional EV car bays or imply an exact parking survey.
function cycleCanopy(w,q) {
  const x=q.x-37,z=q.z-q.b-.5,y=w.land(x,z);
  const roofZ=.18;
  const g=group(w.scene,x,y,z);
  g.name='致远楼旁 · 两轮车棚';
  const white=0xc6c8bd,beam=0x64716b;
  box(g,0x8b8d83,0,.015,roofZ,10.8,.03,3.36);
  for(const u of [-4.75,0,4.75]){
    const v=1.29;
    cyl(g,white,u,1.26,v,.097,2.52);
    w.block(x+u,z+v,.21,.21,y+2.55,y-.16);
    rod(g,white,[u,1.85,v],[u,2.55,-.61],.048);
    for(const k of [-1,1])if(Math.abs(u+k*.79)<5.22)
      rod(g,white,[u,1.94,v],[u+k*.79,2.56,v],.041);
  }
  for(const zz of [-1.55,-.71,.14,.98,1.86])box(g,beam,0,2.575,zz,10.85,.094,.073);
  for(let k=-5;k<=5;k++){
    const z2=roofZ+Math.cos(k)*.018;
    box(g,0x627e72,k*.97,2.645,z2,.974,.065,3.57);
    for(let j=-2;j<=2;j++)box(g,0x78958a,k*.97+j*.16,2.685,z2,.035,.022,3.57);
  }
  for(let i=-5;i<=5;i++){
    box(g,0xbcbfae,i*.9,.025,.07,.036,.015,2.54);
    box(g,0x676c63,i*.9,.085,-1.10,.51,.12,.12);
  }
  for(const u of [-2.55,2.55]){
    cyl(g,0x874237,u,2.34,1.12,.14,.17);
    cyl(g,0x727464,u,2.455,1.12,.09,.047);
  }
  box(g,0x426e77,.45,1.37,1.28,.56,.36,.18);
  const bays=Array.from({length:10},(_,i)=>{
    const u=(i-4.5)*.9;
    box(g,beam,u,1.04,1.19,.23,.32,.14);
    box(g,0x83edb4,u,1.11,1.11,.11,.045,.03);
    return {x:x+u,y:y+1,z:z+1.1,parkX:x+u,parkZ:z,parkYaw:Math.PI};
  });
  const row={bays,length:9,depth:3.6,pitch:.9,spawnBays:bays.filter((_,i)=>i!==2&&i!==7)};
  w.officeScooters=[x,z,0,1,y,row];
  w.routes.push({name:'致远楼 · 西北角电动车棚',x:x+.45,y,z:z-2,yaw:0});
  w.chunks.push([bake(g),x,z,128]);
}
function parking(w,q) {
  const x=q.x+q.a+7.92, y=q.y, z=q.z-6;
  const g=group(w.scene,x,y,z), blue=0x20535f;
  w.chargeBays=[];
  box(g,0x5d676b,0,-.04,2.25,15,.13,14.1);
  for(let i=0;i<=4;i++) box(g,0xe8efe8,(i-2)*3.46,.039,0,.11,.026,6.28);
  for(let i=0;i<4;i++) {
    const u=(i-1.5)*3.46, pos={x:x+u,y,z,poleZ:-3.73};
    w.chargeBays.push(pos);
    box(g,0x2c827c,u,.03,0,3.28,.012,6.24);
    box(g,0xe9f3df,u,.046,-3.07,3.41,.025,.1);
    box(g,0xf2f2dc,u,1,-3.73,.93,2,.58);
    box(g,blue,u,1.51,-3.41,.72,.63,.1);
    box(g,0x5ddcb6,u,2.02,-3.73,.96,.1,.6);
    sign(g,'EV 0'+(i+1),u,1.52,-3.349,.67,.31,'#dbfffb','#175865',0);
    for(const [a,b] of [[[.46,1.28],[.78,.47]],[[.78,.47],[.96,1.04]],[[.96,1.04],[.45,1.59]]])
      rod(g,blue,[u+a[0],a[1],-3.51],[u+b[0],b[1],-3.51],.045);
    w.block(pos.x,z-3.73,.97,.64,y+2.28,y-.35);
  }
  sign(g,'致远楼 · 停稳自动充电',0,3,-3.7,7.8,.78,'#eeffd4','#235956',0);
  w.routes.push({name:'致远楼 · 汽车充电车位',x,y,z:z+6,yaw:Math.PI});
  w.chunks.push([bake(g),x,z,165]);
}

// Site families follow the user brief. Questions and schedules are fictional.
const courses={
  工科:[
    ['机械 · 机械设计','一对外啮合齿轮的转向？','相反','相同'],
    ['计算机 · 数据结构','队列遵循什么顺序？','先进先出','后进先出'],
    ['物联网 · 传感基础','哪种元件可以感知温度？','热敏电阻','发光二极管'],
    ['电气 · 电路基础','电阻的单位？','欧姆','安培'],
    ['土木 · 工程力学','力的国际单位？','牛顿','焦耳'],
    ['材料 · 材料科学','哪种属于金属材料？','铝合金','陶瓷'],
  ],
  文科:[
    ['中文 · 古代文学','《琵琶行》的作者？','白居易','杜甫'],
    ['法学 · 法理学','通常由谁行使审判权？','法院','律师事务所'],
    ['经管 · 会计基础','资产等于负债加什么？','所有者权益','营业收入'],
    ['外语 · 英语阅读','library 的含义？','图书馆','实验室'],
  ],
  农医:[
    ['农学 · 植物学','植物进行光合作用的主要器官？','叶','根'],
    ['医学 · 人体解剖','人体心脏有几个腔？','四个','两个'],
    ['林学 · 树木学','银杏属于哪一类？','裸子植物','被子植物'],
    ['动科 · 动物学','哪种动物属于哺乳类？','鲸','鲨鱼'],
    ['护理 · 基础护理','表示脉搏频率的常用单位？','次／分','毫米汞柱'],
  ],
  公教:[
    ['高等数学','x² 的导数是？','2x','x'],
    ['大学英语','campus 的意思？','校园','城市'],
    ['大学物理','速度的国际单位？','米／秒','米／秒²'],
  ],
};
// Titles from HAUST course lists; see 专业课程来源-dot.md. Questions and game placement are original.
const majors={
  metal:['金属材料工程',[
    ['金属热处理','受控加热和冷却后，首先希望改变哪一项？','材料内部组织和性能','金属零件外表字样'],
    ['表面工程学','要改善耐磨性而又保留韧性较好的心部，优先作用在哪一层？','近表面区域','材料整个截面必须完全相同'],
    ['磨损原理及材料','硬颗粒在表面划过留下细沟，这更接近哪类磨损？','磨粒磨损','完全无接触的疲劳破坏'],
    ['材料微观分析','晶粒边界最适合在哪种图像里寻找？','经合适处理的金相显微图','低分辨率的产品外观照'],
  ]],
  mechanical:['机械设计制造及其自动化',[
    ['机械制造技术基础','刨除一件零件的少量材料来提高尺寸精度，属于什么工序类型？','切削加工','铸造成形'],
    ['数控技术与装备','刀具已实际测得比标称半径长一点，应修正哪类数值？','刀具偏置参数','显示屏亮度'],
    ['现代机械系统设计','同一传动链要求低反向空程，比较方案时优先看哪项？','传动副的回差','外壳涂装的色号'],
    ['先进制造技术','同一种材料下，复杂内腔一体成形更能体现哪种制造思路的优势？','逐层构建结构','限定刀具只能从单一方向直进直出'],
  ]],
  computing:['计算机科学与技术',[
    ['计算机组成原理','高速缓存怎样利用局部性减少等待？','保留近期或邻近可能再访问的数据','每读一项都清空缓存'],
    ['数据库原理','一起转移两笔账，要求全成或全撤销；是哪种事务性质？','原子性','表格按字母排序'],
    ['计算机网络','接收方发现传输差错需要重新取得同一份数据，重传最符合哪种目标？','可靠交付','降低图片的色彩数'],
    ['Java程序设计基础','多个对象由同一类产生，某个对象自己的字段属于哪一层？','该对象实例','所有类共用的编译器界面'],
  ]],
  iot:['物联网工程',[
    ['传感器网络','很多电池节点需要上报同一区域温度，合并近似读数主要节省什么？','无线发送与能耗','钟表的物理尺寸'],
    ['计算机组成原理','设备采样时偶发中断，应由谁保存必要的运行上下文后再回到原程序？','处理器与中断处理程序','传感器外壳'],
    ['计算机网络','同一接收端发现两个数据包已乱序，哪项信息有助恢复次序？','序列编号','文章标题字重'],
    ['数据库原理','对同一传感器按日期查历史读数，哪种表结构便于处理？','设备编号、时间戳与读数各有字段','只存每次截图、不给时间'],
  ]],
  control:['自动化',[
    ['自动控制理论','设定温度不变，环境扰动后系统根据实测偏差调节输出，这是什么控制特征？','闭环反馈','没有测量回送'],
    ['数字信号处理','连续信号采样率过低导致高频内容看似低频，叫什么？','混叠','量纲统一'],
    ['单片机原理及应用','让输出引脚随固定周期翻转，哪种外设适合计时？','定时器','显示屏背光'],
  ]],
  civil:['土木工程',[
    ['混凝土结构设计原理','普通钢筋混凝土简支梁在跨中向下受荷时，纵筋主要帮助哪部分？','下缘受拉区域','改变梁顶颜色'],
    ['结构力学','对称均布荷载下，理想简支梁左右支座反力大小如何？','相等','左侧必为右侧两倍'],
    ['土力学','判断土体沉降时，孔隙中空气和水所占空间属于什么？','孔隙体积','土粒实质体积'],
    ['工程测量学','要测出两个远处基准点的高差，哪种作业关注本地水平视线？','水准测量','按地图上物体颜色分组'],
  ]],
  chemical:['化学工程与工艺',[
    ['化工原理','连续稳定运行的设备内，忽略反应时物料进出满足什么？','总进料量等于总出料量','出料永远等于进料一半'],
    ['化工分离工程','蒸馏分离主要利用混合组分哪项差异？','挥发性','容器的可见颜色'],
    ['化工热力学','不透热边界意味着系统与外界哪类交换被限制？','热量交换','任何边界功都必然不存在'],
    ['化工仪表及自动化','变送器主要作用是把测量值转成什么？','可传输和读取的标准信号','工艺设备标签'],
  ]],
  food:['食品科学与工程',[
    ['食品工艺学A','果蔬干制常要关注份量减少时的哪类迁移？','水分迁移','包装印刷方式改变'],
    ['食品工程原理','通过壁面从热流体向冷流体传热时，温差是什么？','推动热传递的因素','热交换器的序列号'],
    ['食品化学','苹果切面接触空气后褐变，属于哪种常见现象？','酶促褐变','蔗糖变成温度单位'],
  ]],
  chinese:['汉语言文学',[
    ['中国文学批评史','若研究历代怎样评价一篇文章，应重点读什么？','不同时期的批评文献','同名景点的宣传照片'],
    ['比较文学','比较两国叙事传统时，合理的切入点是什么？','共同母题与文化语境','只看作品名字字数'],
    ['民俗学','同一节日仪式随地区变化，首先需要对比什么？','各地的实践与生活语境','统一把所有差异视为错误'],
    ['古代汉语','古书用同音或近音字代替本字，一般称为什么？','通假','现代笔画简化'],
  ]],
  english:['英语',[
    ['英语语言学','结尾 -ness 能把形容词变为名词，属于哪种变化？','派生','语音重读就足够'],
    ['英美文学史','以庄园婚恋和阶层讽刺为特色、写过《傲慢与偏见》的是？','简·奥斯汀','狄更斯'],
    ['翻译理论与实践','同一词在语境 A 与 B 的义项不同，应先做哪件事？','按语境判定具体含义','保证所有地方机械地用同一译词'],
    ['跨文化交际','同一句话在不同场合显得或正式或冒犯，应该关注哪项？','双方关系、习惯与语境','只统计字母数量'],
  ]],
  law:['法学',[
    ['民事诉讼法','模拟案例要讨论递交证据在正式程序里的顺序，最相关是哪门课？','民事诉讼法','文学批评史'],
    ['知识产权法','课堂把作品作者权利与土地使用权对比，两者哪一项属于无形创作保护问题？','著作权','地役权'],
    ['国际私法学','模拟跨境民事争议中先选用哪地法律的规则，属于什么概念？','冲突规范','光照强度测量'],
    ['法律文书','模拟写一份判决书，事实与理由两部分之间最重要的是什么？','摘要的事实和论证能够互相对应','统一删去全部事实'],
  ]],
  accounting:['会计学',[
    ['中级财务会计','企业赊销且符合确认条件时，尚未收到的钱通常体现在哪项？','应收账款','应付职工薪酬'],
    ['成本会计','车间照明同时服务多个产品时，通常按哪类成本归集或分配？','间接制造费用','某一产品的直接材料'],
    ['审计学原理','只询问账务经办人和同时查外部独立回函，哪种证据一般更具有独立性？','外部回函','内部口头答复'],
    ['会计信息系统','为了追查某笔账的修改，需要系统保留什么？','操作与变更记录','软件安装页面背景图'],
  ]],
  business:['工商管理',[
    ['企业战略管理','从长期方向分析产业环境、优势和风险，属于哪类决策？','战略选择','库存盘点的签到流程'],
    ['生产与运作管理','一条生产线长期积压在最慢的工位，应先分析哪里？','瓶颈工序','公告栏的字体'],
    ['绩效管理','考核季度结束后员工才知道评价标准，最应改进什么？','提前沟通标准与目标','继续隐藏评价标准'],
    ['市场营销学','给校园自习人群和运动人群设计不同产品组合，属于什么思路？','市场细分','让全部顾客一律接受同样方案'],
  ]],
  agronomy:['农学',[
    ['作物栽培学','同一地块对比两个种植密度，比较时宜统一什么？','除密度外的主要管理条件','让施肥与灌溉也同时随机变动'],
    ['作物育种学B','评价材料是否稳定适应不同环境，优先做什么？','比较多个地点和季节的表现','选一张长势最好的照片'],
    ['耕作学','把同一块地连续种一种作物改为交替种不同作物，是什么？','轮作','单作连作'],
    ['土壤肥料学','比较两个小区中养分随耕层深度变化时，取样应怎样？','按相同深度分层','一个取深层一个取表层混比'],
  ]],
  seed:['种子科学与工程',[
    ['种子生物学','成熟种子吸水后出现的首个明显生理阶段叫什么？','吸胀','花粉传播'],
    ['种子贮藏与加工','比较储藏批次劣变进度，优先记录哪组数据？','含水率、温度和储存时间','包装袋正面插图的色调'],
    ['种子生产与检验学','检验批次发芽率，要从大批量种子中如何选样？','按有代表性的规则抽样','只挑看起来最大的种子'],
    ['种子经营管理学','在售种子被要求追溯生产批次时，哪项标记最有用？','可查到来源记录的批号','店员喜欢的颜色'],
  ]],
  horticulture:['园艺',[
    ['园艺植物种质资源学','建立果树品种收集圃时，哪种记录对后续鉴别更有用？','来源、性状与可追溯种质编号','只记花坛距校门的距离'],
    ['果树栽培学','从树冠内部到外部干湿差异大，哪种管理问题值得先观察？','冠层透光与通风','每棵树名字的字体'],
    ['蔬菜栽培学','为了在高温地区比较两个品种，同一批苗应该如何安排？','对照条件一致并重复观察','一组在温室，一组随意放户外混比'],
    ['花卉栽培学','研究日照长短怎样影响开花，应该控制哪个变量？','每日光照持续时长','记录本厚度'],
  ]],
  plants:['植物保护',[
    ['植物病理学','叶片出现斑点，为什么不能只凭照片确定病因？','不同病原或非生物胁迫可能表现相似','叶斑形状与背景颜色完全一样'],
    ['农业昆虫学A','观察到幼虫和蛹两种明确阶段，说明它经历哪种发育类型？','完全变态','没有任何形态变化'],
    ['植物检疫学','检疫首先服务于什么公共目标？','降低有害生物随调运扩散的风险','增加植物标牌的尺寸'],
    ['生物防治','保护以农业害虫为食的天敌属于哪种控制策略？','利用生态关系','更换种植区路名'],
  ]],
  animal:['动物科学',[
    ['动物遗传学','评价后代某性状能否稳定遗传，哪类材料最有用？','多代系谱和重复性状记录','单次外观照片'],
    ['饲料质量分析与品质检测','两批饲料含水率差别较大，比较营养指标宜采用哪种基准？','统一换算到干物质基础','只比较包装净重'],
    ['家畜繁殖学','课程模拟比较繁殖记录，哪项最有助检查同一时期的差异？','同步记录观察周期与定义','把不同观察周期混在一起'],
    ['动物生理学','体温偏离正常范围后，机体尝试回到稳定状态体现了什么概念？','稳态调节','全部器官停止响应'],
  ]],
  veterinary:['动物医学',[
    ['兽医内科学','在纸面案例里，体征记录和主人所述历史的关系是什么？','两类信息互为补充','用其中任何一项替代全部资料'],
    ['兽医临床诊断学','让两组观察者能比较同一体征，首先应统一什么？','观察标准和记录方式','病历封面的颜色'],
    ['动物组织学与胚胎学','观察上皮排列与细胞形态，通常属于哪个尺度？','组织和细胞层面','大学校园总体布局'],
    ['兽医药理学','游戏只讨论概念：不同动物种类对相同物质的反应可以不同吗？','可以，物种差异是研究问题之一','不可能，反应在所有物种中都一样'],
  ]],
  clinical:['临床医学',[
    ['病理生理学','从功能改变来解释组织受影响后的表现，着眼点是什么？','功能和调节机制怎样失衡','就诊号码如何排序'],
    ['组织胚胎学','显微图中要区分不同层次的组织，应先比较什么？','细胞类型及其排列','显微照片的文件名'],
    ['循证医学','两项研究对同一问题结论不同，优先比较什么？','研究设计、局限和适用范围','论文封面版式'],
    ['医学遗传学','从多个亲属的性状关系整理家族模式，用什么图较合适？','系谱图','值班时间表'],
  ]],
  lab:['医学检验技术',[
    ['临床生物化学检验','模拟检验中重复样本结果不一致，先看哪项过程记录？','质量控制与样本标识','报告纸张颜色'],
    ['临床血液学检验','显微观察记录不同血细胞时，选择什么分类线索？','细胞形态和结构特征','显微图文件的扩展名'],
    ['临床检验仪器学','比较两台仪器测得的水平，如何降低参照不同带来的误差？','使用一致的参考标准','给仪器贴相同的装饰贴'],
    ['临床实验室管理','检测结果需要核查流转过程时，最应保留什么？','样本编号和各环节交接记录','只保留最终打印页'],
  ]],
  nursing:['护理学',[
    ['基础护理学','以模拟角色为对象记录状态时，怎样让交班者容易理解？','用清楚的统一术语并附记录时间','只写一句看起来正常'],
    ['老年护理学','评估不同老年角色的日常能力时，应注意什么？','个体差异与能否独立完成活动','用同一个年龄推断所有人相同'],
    ['外科护理学','纸面模拟交接里，哪个记录最方便下一班核对？','清晰记录身份标识、时间及已完成观察','记住病区墙面颜色'],
    ['内科护理学','观察角色状态是短暂波动还是持续变化，怎样记录较有价值？','连续按一致条件记录并形成趋势','只抄最后一条记录'],
  ]],
};
const profiles={
  工科1:['metal','mechanical','civil','control'],
  工科2:['iot','computing','control','mechanical'],
  工科3:['civil','metal','mechanical','control'],
  工科4:['food','chemical','control','lab'],
  工科5:['chemical','food','metal','control'],
  工科6:['control','computing','iot','mechanical'],
  工科:['mechanical','metal','control','civil'],
  文科一:['english','chinese','business','accounting','law'],
  文科二:['law','chinese','accounting','business','english'],
  文科:['chinese','english','law','accounting','business'],
  农医:['clinical','lab','nursing','agronomy','seed','horticulture','plants','animal','veterinary'],
  公教:['mechanical','metal','computing','iot','control','civil','chemical','food','chinese','english',
    'law','accounting','business','agronomy','seed','horticulture','plants','animal','veterinary','clinical','lab','nursing'],
};
const roll=(a,i)=>a.slice(i).concat(a.slice(0,i));
export function lessons(n,{floor=1,order=0,track}={}) {
  const subject=/^工科|工程试验/.test(n)?'工科':/^文科/.test(n)?'文科':
    /农医|医学院|动科学院/.test(n)?'农医':/^公教/.test(n)?'公教':null;
  if(!subject) return null;
  const key=/^(工科[1-6]|文科[一二])(?:号楼)/.exec(n)?.[1]??subject;
  const lead = /^工科2|^工科区/.test(n)?'物联网'
    : /^工科[36]/.test(n)?'计算机' : /^工科|工程试验/.test(n)?'机械'
    : n==='文科二号楼'?'法学' : n==='文科一号楼'?'外语'
    : /农、林、动科学院/.test(n)?'农学' : /农医|医学院/.test(n)?'医学'
    : /^公教[25]/.test(n)?'大学英语' : /^公教[34]/.test(n)?'大学物理':'高等数学';
  const legacy=courses[subject].slice().sort((a,b)=>Number(b[0].startsWith(lead))-Number(a[0].startsWith(lead)));
  const section=Number(n.match(/^公教([1-5])/)?.[1]??1)-1;
  const keys=profiles[key], turn=(order*7+(floor-1)*3+section*7)%keys.length;
  const recommended=roll(keys,turn);
  const picked=track&&keys.includes(track)?[track,...recommended.filter(k=>k!==track)]:recommended;
  // Public shared rooms and the med/ag halls use rotating sets, not fake timetables.
  // The remaining specialist tracks stay available through a separate catalog.
  const core=picked.slice(0,4), other=picked.slice(core.length);
  const groups=(ids)=>ids.map(k=>({name:majors[k][0],list:roll(majors[k][1],(floor-1+order)%majors[k][1].length)}));
  const focus=groups(core), extra=groups(other), featured=focus[0].list[0];
  return {subject,legacy,groups:focus,extra,featured,list:[...focus.flatMap(g=>g.list),...legacy,...extra.flatMap(g=>g.list)]};
}
// Reference hall 54 is 71 by 18, five levels. Keep the project map centre,
// the original charging area and world-axis lift doors. Office fit-out is illustrative.
export function zhiyuan(w,b,entrance){
  const [l,f,r,d]=b.rect,x=(l+r)/2,z=(f+d)/2,y=b.level,n=b.name;
  const yaw=Math.PI+23*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const a=35.5,h=9,g=group(w.scene,x,y,z,yaw);
  const at=(u,v)=>({x:x+c*u+s*v,z:z-s*u+c*v});
  const q={x,z,y,n,a,b:h,office:true,levels:5,step:3.6,
    contains:(X,Z)=>Math.abs(c*(X-x)-s*(Z-z))<a&&Math.abs(s*(X-x)+c*(Z-z))<h};
  w.zones.push(q);
  const gate={...at(0,-h),label:'致远楼',labelWidth:4.6,yaw,dx:-s,dz:-c,name:'正门',at:0,side:false,half:3,face:'N'};
  q.entries=[gate];
  const face=group(w.scene,gate.x,y,gate.z,yaw);
  entrance(w,face,0,0,n,false,gate);
  w.chunks.push([bake(face),x,z,130]);
  w.routes.push({...at(0,-h-4),yaw,y,name:n});
  const block=(u,v,A,D,top,low)=>{
    const p=at(u,v);w.oriented(p.x,p.z,yaw,A,D,y+top,y+low);
  };
  const stone=officeMasonry(),ivory=0xdedbcb,frame=0x384b4c;
  const levels=[0,4,7.6,11.2,14.8].map(k=>k+y);
  for(const side of [-1,1]){
    const p=at(side*31,2);
    const lift=cabin(w,q,p.x-x,p.z-z,levels,true);
    lift.name=n+(p.x<x?' · 西侧电梯':' · 东侧电梯');
    w.routes.push({x:p.x,z:p.z-3.35,y,yaw:0,name:lift.name});
    sign(g,'直梯',side*31,3.18,-1.6,2,.5);
  }
  q.floorAt=p=>levels[q.lifts[0].index(p.y)];
  q.heightAt=p=>q.lifts[0].index(p.y)===0?4:3.6;
  box(g,ivory,0,-.29,0,71,.58,18);
  block(0,h,71,.24,b.h,-.4);
  for(const k of [-1,1]){
    block(k*19.25,-h,32.5,.23,b.h,-.4);
    block(k*a,0,.25,18,b.h,-.4);
    box(g,stone,k*19.25,2,-h,32.5,4,.19);
    for(let j=0;j<10;j++){
      const u=k*(4.95+3.09*j);
      box(g,frame,u,1.96,-h-.106,2.49,2.37,.044);
      glaze(g,u,1.96,-h-.163,2.46,2.32,.06,{divisions:3});
    }
    box(g,stone,k*a,b.h/2,0,.38,b.h,18);
    for(const H of levels)for(let j=-2;j<=2;j++){
      box(g,frame,k*(a+.21),H-y+1.8,3.18*j,.13,2.38,2.34);
      glaze(g,k*(a+.306),H-y+1.8,3.18*j,.065,2.26,2.29,{divisions:2});
      box(g,ivory,k*(a+.37),H-y+.59,3.18*j,.49,.135,2.62);
    }
  }
  block(0,-h,6,.2,b.h,3.53);
  box(g,stone,0,2,h,71,4,.3);
  box(g,stone,0,11.2,h-.14,71,14.4,.23);
  for(const H of levels.slice(1)){
    const outline=new T.Shape();
    outline.moveTo(-a,-h);outline.lineTo(a,-h);outline.lineTo(a,h);outline.lineTo(-a,h);outline.closePath();
    for(const L of q.lifts){
      const hole=new T.Path();
      for(const [i,j] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
        const X=L.x-x+i*L.a,Z=L.z-z+j*L.depth;
        hole[i===-1&&j===-1?'moveTo':'lineTo'](c*X-s*Z,s*X+c*Z);
      }
      hole.closePath();outline.holes.push(hole);
    }
    put(g,new T.ExtrudeGeometry(outline,{depth:.22,bevelEnabled:false}),ivory,0,H-y,0).rotation.x=Math.PI/2;
  }
  officeExterior(g,q,b);
  box(g,ivory,0,b.h,0,71.76,.36,18.8);
  for(const k of [-1,1]){
    box(g,stone,0,b.h+.48,k*8.87,71,.71,.24);
    box(g,stone,k*35.38,b.h+.48,0,.24,.71,17.9);
    box(g,ivory,k*31,b.h+1,2,5.6,2.04,5.8);
    box(g,frame,k*31,b.h+2.1,2,5.9,.19,6.05);
    for(let j=0;j<6;j++)box(g,frame,k*31,b.h+.58+j*.18,-.93,3.1,.095,.09);
    box(g,ivory,k*4.38,1.95,-10.2,.52,3.9,.61);
    block(k*4.38,-10.2,.52,.61,3.9,-.2);
  }
  box(g,frame,0,4.1,-10.72,10.2,.25,3.68);
  box(g,0xc7ac75,0,4.08,-12.58,10.2,.12,.06);
  for(const k of [-1,1])box(g,0xdfe4da,2*k,3.924,-11.98,2.4,.05,.17);
  const desk=(u,v,label,kind)=>{
    box(g,0x8b664b,u,.53,v,3.55,1.06,.91);
    box(g,ivory,u,1.09,v,3.71,.065,1.05);
    block(u,v,3.61,1,1.15,-.15);
    sign(g,label,u,2.46,v,3.62,.62,'#f5e2bd','#2b4e53');
    const p=at(u,v-1.47);
    return station(w,p.x,y,p.z,label,kind,{site:n,yaw,label,radius:2.2,...(kind==='reception'?{q}:{})});
  };
  q.reception=desk(-4,-2,'接待大厅','reception');
  w.routes.push({...q.reception,name:n+' · 办公大厅'});
  q.rooms=['教务处','学生工作处','人事处','财务处'].map((label,i)=>{
    const u=[-21,-10,10,21][i];
    for(const k of [-1,1]){
      box(g,ivory,u+k*5.1,2,4,.16,4,9.8);
      block(u+k*5.1,4,.16,9.8,3.7,-.25);
      glaze(g,u+k*3.36,1.87,-.87,3.47,3.71,.11,{divisions:2});
      block(u+k*3.36,-.87,3.47,.12,3.7,-.25);
    }
    return desk(u,4.6,label,'office');
  });
  parking(w,{x,y,z,a:(r-l)/2});cycleCanopy(w,{x,y,z,b:(d-f)/2});
  w.chunks.push([bake(g),x,z,410]);
}
