import { T, box, cyl, group, sign, bake, rod, canvas, put } from './kit.js';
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
    const gate=q.gate=point(-.8,-b-2.85,'保安 · 访客登记','visitor',{radius:4.2});
    w.routes.push({...gate,name:'博园 · 访客登记'});
    piece(trim,-3.9,.55,-b-2.6,1.2,1.1,.8);
    sign(g,'访客请先登记',-3.9,1.49,-b-3.02,2.18,.46);
  } else {
    parking(w,q);
    cycleCanopy(w,q);
    for(const L of q.lifts) sign(g,'新装直梯 ↑',L.x-x,3.19,L.z-z-L.depth-.18,2.7,.51);
  }
  const lobby=-b+9;
  sign(g,n+' · 接待大厅  /  游戏示意',0,2.84,lobby,6.6,.72,'#ffe6be','#274c50');
  desk(-7,lobby);
  q.reception=point(-7,lobby-1.47,'接待大厅 · 办事导览','reception',{q});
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
    sign(g,caption+(admin?' · 办公与会议 / 布局待核':' · 模拟办公区'),u,2.21,v+5.06,5.8,.66);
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
  for(const [i,c] of Array.from('致远楼').entries()){
    const yy=height-1.68-i*1.64;
    sign(wall,c,right+.025,yy-.037,-.774,1.32,1.45,'#6e5d38',null);
    sign(wall,c,right,yy,-.799,1.32,1.45,'#dfb458',null);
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
  wing(0,-d*.73,a*1.84,d*.32,0,.81);
  wing(-a*.72,d*.11,d*1.40,a*.38,Math.PI/2,.79);
  wing(a*.71,d*.14,d*1.46,a*.38,Math.PI/2,.79);
  wing(0,-d*.13,a*1.05,d*.26,0,.75);
  wing(-a*.24,d*.32,a*.88,d*.28,0,.78);
  wing(a*.25,d*.71,a*.83,d*.28,0,.76);
  wing(-a*.54,d*.68,a*.38,d*.24,0,.67);
  for(const [x,z,A,D] of [[0,-.43,.91,.20],[0,.10,.89,.16],[.31,.35,.43,.41],[-.25,.64,.14,.22]]){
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
  const stone=officeMasonry(), belt=boy?0xbcb8a5:0xd4d4cc, glass=boy?0x314d4c:0x284e56, edge=boy?0x474b48:0x646b68;
  const floors=Math.max(2,b.floors??Math.round(y/3.65));
  const pitch=(y-3.95)/Math.max(1,floors-1);
  if(pitch<1.3)return;
  for(const s of (boy?[-1,1]:[1])){
    const g2=group(g,0,0,s*h,s<0?0:Math.PI);
    const bayN=Math.max(4,Math.round(a*2/(boy?6.3:4.3)));
    const bayW=(a*2-.8)/bayN, mid=(bayN-1)/2;
    for(let f=0;f<floors-1;f++){
      const base=4.04+f*pitch, height=Math.min(pitch*0.67,y-base-.15);
      if(height<.2)continue;
      box(g2,stone,0,base+height*.47,-.14,2*a-.15,height+.23,.12);
      box(g2,belt,0,base-.22,-.22,2*a+.23,boy?.17:.28,.24);
      for(let i=0;i<bayN;i++){
        const x=(i-mid)*bayW, span=bayW*(boy?.51:.80);
        box(g2,edge,x,base+height*.47,-.22,span+.19,height+.16,.095);
        box(g2,glass,x,base+height*.47,-.278,span,height,.045);
        for(let j of [-1,1])box(g2,belt,x+j*span*.5,base+height*.47,-.31,.08,height+.15,.11);
        for(let j of (boy?[0]:[-1/6,1/6]))box(g2,edge,x+j*span,base+height*.47,-.306,.056,height,.087);
        if(!boy)box(g2,edge,x,base+height*.77,-.313,span,.071,.09);
        box(g2,belt,x,base-.065,-.34,span+.11,.10,.24);
      }
    }
    box(g2,belt,0,y-.34,-.28,2*a+.26,.51,.42);
  }
  if(boy){
    boyuanRoof(g,a,h,y);
    for(const u of [-1,1].map(s=>s*Math.min(4.2,a*.22))) {
      box(g,0xd0cbbb,u,4.45,-h-.24,.55,1.07,.32);
    }
  }else zhiyuanFront(g,q,b,stone);
}

// Art adaptation of the photographed bicycle canopy near Zhiyuan. Do not
// move the four functional EV car bays or imply an exact parking survey.
function cycleCanopy(w,q) {
  const x=q.x-23,z=q.z-q.b-6.35,y=w.land(x,z);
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
export function lessons(n) {
  const subject=/^工科|工程试验/.test(n)?'工科':/^文科/.test(n)?'文科':
    /农医|医学院|动科学院/.test(n)?'农医':/^公教/.test(n)?'公教':null;
  if(!subject) return null;
  const lead = /^工科2|^工科区/.test(n)?'物联网'
    : /^工科[36]/.test(n)?'计算机' : /^工科|工程试验/.test(n)?'机械'
    : n==='文科二号楼'?'法学' : n==='文科一号楼'?'外语'
    : /农、林、动科学院/.test(n)?'农学' : /农医|医学院/.test(n)?'医学'
    : /^公教[25]/.test(n)?'大学英语' : /^公教[34]/.test(n)?'大学物理':'高等数学';
  const list=courses[subject].slice().sort((a,b)=>Number(b[0].startsWith(lead))-Number(a[0].startsWith(lead)));
  return {subject,list};
}
