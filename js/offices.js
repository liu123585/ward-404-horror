import { box, cyl, group, sign, bake, rod } from './kit.js';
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
