import {labMonitor} from './lab-desktop.js';
import { T, group, box, cyl, sign, bake, glaze } from './kit.js';
import { station } from './venues.js';

const cream=0xf2e5ce, iron=0x38545a, warm=0xab8766, lamp=0xffedbb;
const glass=0x9ebec5;

// Address-to-building matches from the project's 高德 POI snapshot. The
// 18号业态 is listed in the tender, not proof that a named store has opened.
const tenants={
  嘉园2号楼:['河南科技大学开元校区嘉园快递站','型格·男士沙龙','嘉悦超市'],
  嘉园4号楼:['中国联通(河科大营业厅)'],
  嘉园12号楼:['菜鸟驿站(河科大嘉园十二号楼)'],
  嘉园18号楼:['便利超市'],
  菁园9号楼:['金剪造型'],
  菁园11号楼:['菜鸟驿站(关林路店)','金大吉'],
  菁园12号楼:['蜜雪冰城(科大菁园店)'],
  菁园13号楼:['科大菁园超市'],
};
// Player photos show the building numbers and storefront grouping, not
// the surveyed compass side or door coordinates. This data belongs to the
// existing building directory, not the retail doorway or map-pin tables.
const streetPhotos={
  菁园9号楼:[
    {title:'剪吧造型',main:'剪 吧 造 型',ink:'#f1f6ff',card:'#315c9f',width:1.54},
    {title:'中国联通 · 菁园联通金沃克厅',main:'中国联通',sub:'菁园联通金沃克厅',ink:'#bc302e',card:'#fff4e9',width:2.43},
  ],
  菁园13号楼:[
    {title:'鼎宝贝铺子',main:'鼎 宝 贝 铺 子',ink:'#f5f7fb',card:'#223954',width:3.55,strip:'#328055'},
  ],
};
function dormShopPhotoBoard(g, n, front, photos) {
  const u=5.25, z=front+1.85, width=4.7;
  // Seen from the guide, group panels in the same left-to-right order as
  // the photo (local +X is visual left). Not an interactable storefront.
  sign(g,n+' · 实拍店招',u,3.03,z-.016,width,.35,'#eafbfb','#244346');
  let edge=u+(photos.reduce((sum,p)=>sum+p.width+.12,0)-.12)*.5;
  for(const p of photos) {
    const x=edge-p.width/2;
    sign(g,p.main,x,p.sub?2.69:2.62,z-.016,p.width,p.sub?.33:.48,p.ink,p.card);
    if(p.sub) sign(g,p.sub,x,2.432,z-.016,p.width,.18,'#a4312a',p.card);
    if(p.strip) sign(g,' ',x,2.351,z-.016,p.width,.063,'#ffffff',p.strip);
    edge-=p.width+.12;
  }
  sign(g,'实拍店招',u,2.17,z-.016,width,.32,'#e7f5ed','#244346');
}
function retailType(name) {
  return /快递|驿站/.test(name)?'parcel':/超市/.test(name)?'market':/造型|沙龙/.test(name)?'hair':
    /蜜雪/.test(name)?'tea':/联通/.test(name)?'phone':'retail';
}

export function dormFront(w,q,g) {
  if(!/^(?:嘉园(?:[1-9]|1[012789])|菁园(?:[1-9]|1[0-4])|乾园(?:[1-9]|10))号楼$/.test(q.n)) return;
  const {x,y,z,a,b,n}=q, front=-b;
  q.retailDoors=[];
  const list=tenants[n]||[];
  const entries=(w.dormRetail??=[]);
  for(const [i,key] of list.entries()){
    const poi=w.pois.find(p=>p.name.startsWith(key)&&['jia','jing','qian'].includes(p.zone));
    if(!poi&&!(n==='嘉园18号楼'&&key==='便利超市')) continue;
    const u=[16,-18.7,23][i];
    if(Math.abs(u)+2.55>a) continue;
    const label=poi?.name||'便利超市';
    const half=1.07, cx=x+u, cz=z+front;
    q.retailDoors.push({face:'N',at:u,half,x:cx,z:cz});
    const shop=group(g,u,0,front);
    const type=retailType(key);
    const col={parcel:0x286e9a,market:0x476655,hair:0x655174,tea:0xb73c38,phone:0x9f5134,retail:0x71634b}[type];
    // Storefront is part of the facade, not a freestanding duplicate kiosk.
    for(const s of [-1,1]){
      box(shop,col,s*1.95,1.8,0,1.82,3.6,.16);
      glaze(shop,s*1.93,1.94,-.101,1.38,1.75,.052,{frame:iron,bar:.048});
      box(shop,iron,s*2.39,1.65,2.9,.13,3.3,5.8);
      w.block(cx+s*2.39,cz+2.9,.13,5.8,y+3.42,y-.3);
    }
    box(shop,iron,0,1.65,5.8,4.8,3.3,.15);
    w.block(cx,cz+5.8,4.8,.15,y+3.42,y-.3);
    box(shop,cream,0,.019,2.91,4.7,.05,5.8);
    box(shop,col,0,3.12,-.26,5.14,.74,.24);
    sign(shop,label.split('(')[0],0,3.13,-.403,5.05,.68,'#fff4d5','#40575a');
    sign(shop,poi?'名称据项目地图 · 门面示意':'游戏服务点',0,2.52,-.21,4.85,.32,'#ffedb5','#32494a');
    box(shop,lamp,0,3.41,2.83,2.55,.08,.28);
    for(const s of [-1,1]) {
      const leaf=group(shop,s*1.075,0,.082,s*.99);
      glaze(leaf,-s*.37,1.4,0,.74,2.61,.042,{frame:iron,bar:.035});
      box(leaf,iron,-s*.73,1.41,-.044,.04,2.63,.072);
      box(leaf,0xc6a166,-s*.67,1.17,-.061,.048,.214,.035);
    }
    box(shop,warm,0,.56,4.17,3.51,1.12,.8);
    box(shop,cream,0,1.14,4.17,3.6,.1,.89);
    w.block(cx,cz+4.17,3.6,.92,y+1.38,y-.3);
    const rows={parcel:5,market:7,hair:3,tea:4,phone:5,retail:5}[type];
    for(let j=0;j<rows;j++){
      const x=(j-(rows-1)/2)*(.45+(rows<5?.16:0));
      if(type==='tea') cyl(shop,j%2?cream:col,x,1.34,4.12,.11,.3,8);
      else box(shop,[0xc39962,0x537a79,0xb8c5a8,0xb6554c][j%4],x,1.32,4.23,.27,.28,.24);
    }
    if(type==='hair') box(shop,glass,0,2.27,5.689,2.8,1.05,.06);
    if(type==='parcel') for(let i=0;i<4;i++){
      box(shop,cream,i*.84-1.26,1.53,5.61,.66,.42,.18);
      box(shop,iron,i*.84-1.26,1.52,5.5,.12,.022,.03);
    }
    const service=station(w,cx,y,cz+2.72,label+' · '+(type==='parcel'?'取件':'服务台'),
      'dormshop',{site:n,label,type,radius:1.4});
    if(poi) {
      poi.front=true;
      // Keep the original delivery mission pickup on the sidewalk, not
      // inside the shop where it would force a vehicle through a narrow door.
      w.stops.push({x:cx,y,z:type==='tea'?cz-3.15:cz+2.72,yaw:0,name:n+' · '+label,poi,service});
    }
    entries.push({q,label,poi,service,door:{x:cx,z:cz,yaw:0}});
    w.routes.push({name:n+' · '+label,x:cx,y,z:cz-2.12,yaw:0});
  }
  const note=list.length?'商户索引':'校园服务';
  const observed=streetPhotos[n];
  if(observed) dormShopPhotoBoard(g,n,front,observed);
  else sign(g,'底商导览 · '+note,5.25,2.43,front+1.85,3.1,.55);
  station(w,x+5.2,y,z+front+3.64,n+' · 底商导览','dormguide',
    {site:n,entries:entries.filter(a=>a.q===q),observed:observed?.map(p=>p.title),radius:1.5});
}

// lib.haust.edu.cn/fw/rgzn/gzfb.htm (zones), info/1055/1146.htm (204).
// Within each zone desk layout is authored for gameplay.
// Shared by furniture, collisions, seats and service targets. Clear central aisle.
export const readingDesks=[-1.8,1.3].flatMap(z=>[-6.45,-2.35,2.35,6.45].map(x=>[x,z]));
export const readingRooms=[
  [[-100,113,'基藏书库'],[-145,125,'特藏书库']],
  [[-184,82,'工学图书借阅书库'],[-146,154,'医学 · 农学图书借阅书库'],[-108,150,'204 · 红色书屋｜中外报刊阅览室']],
  [[-184,76,'社科图书借阅书库'],[-151,115,'新书借阅书库'],[-184,150,'语言文字类图书借阅书库'],[-146,154,'理学类图书借阅书库'],[-105,151,'参考工具书藏阅书库']],
  [[-183,72,'样本图书藏阅书库'],[-146,116,'外文藏阅室'],[-111,151,'中文过刊藏阅室']],
  [[-182,70,'电子阅览室'],[-146,151,'自修阅览室']]
];
export const libraryFloors=[
  {label:'基藏书库／特藏',sections:['基藏书库','特藏文献']},
  {label:'工医农／204 红色书屋',sections:['工学借阅','报刊 · 红色书屋','办证·检索·自助还书']},
  {label:'社科／新书／语言理学',sections:['社会科学','新书','语言文字／理学／工具书']},
  {label:'样本／外文／过刊',sections:['样本与外文','过刊']},
  {label:'电子阅览／自修／教研',sections:['电子阅览','自修','教学研究']},
];
export function libraryFeatures(w,lift) {
  for(const [i,o] of libraryFloors.entries()){
    const y=lift.levels[i],g=group(w.scene,-161,y,74);
    sign(g,(i+1)+'F '+o.label,6.2,2.61,-.85,7.2,.72,'#fff2ce','#19515c');
    sign(g,'楼层功能据校图书馆 / 空间示意',6.2,2.04,-.85,7.2,.32,'#e9f1dc','#264d55');
    const screen=i===1||i===4;
    const names=o.sections;
    for(const [j,name] of names.entries()){
      const x=[12.4,-9.3,14.1][j],z=[15,20,25][j];
      box(g,warm,x,.52,z,3.25,1.04,.94);
      box(g,cream,x,1.08,z,3.4,.12,1.05);
      if(screen){
        for(const a of [-1,1]) {
          box(g,iron,x+a*.8,1.44,z,.94,.56,.14);
          box(g,glass,x+a*.8,1.44,z-.078,.81,.43,.06);
        }
      }else for(let k=0;k<6;k++) box(g,[0x778c69,0x77545f,0xbaa070][k%3],x+k*.38-.96,1.25,z,.26,.27,.18);
      sign(g,name,x,2.23,z-.54,4.5,.55,'#fff5cd','#205361');
      w.block(g.position.x+x,g.position.z+z,3.42,1.06,y+1.81,y-.3);
      const p=station(w,g.position.x+x,y,g.position.z+z-1.39,name+' · 服务台','libraryservice',
        {site:'图书馆',floor:i+1,label:name,radius:1.35});
      if(j===0) w.routes.push({name:'图书馆 '+(i+1)+'F · '+o.label,...{x:p.x,y,z:p.z,yaw:0}});
    }
    for(const [u,v,name] of readingRooms[i]){
      const x=u+161,z=v-74,red=name.includes('204'),paint=red?0x8d2024:0x27565d;
      const wall=(a,b,width,depth)=>{
        box(g,cream,x+a,1.94,z+b,width,3.88,depth);
        box(g,paint,x+a,.56,z+b,width+.03,1.12,depth+.03);
        box(g,0x594839,x+a,.084,z+b,width+.048,.168,depth+.048);
        box(g,0xbda580,x+a,1.14,z+b,width+.054,.04,depth+.054);
        w.block(u+a,v+b,width,depth,y+3.94,y-.15);
      };
      for(const side of [-1,1]){
        wall(side*9.3,0,.18,13);
        wall(side*5.66,-6.5,7.44,.18);
      }
      wall(0,6.5,18.6,.18);
      // Finish the room below the roof openings, without covering the exterior courtyard.
      box(g,0xf2efe5,x,3.81,z,18.54,.13,12.98);
      for(const a of [-6,-3,0,3,6]){
        box(g,0xccc9c0,x+a,3.737,z,.026,.019,12.83);
      }
      for(const a of [-5,0,5])for(const h of [-1,1])
        box(g,iron,x+a+h,3.65,z,.022,.185,.022);
      for(const b of [-3.55,2.6])for(const a of [-6.45,-2.35,2.35,6.45]){
        box(g,iron,x+a,3.70,z+b,2.12,.09,.29);
        box(g,labLamp,x+a,3.647,z+b,2,.023,.22);
      }
      sign(g,name,x,3.12,z-6.62,10.1,.86,'#fff0ca',red?'#902229':'#174b53');
      if(red){
        box(g,paint,x,2.13,z+6.34,16,3.8,.11);
        sign(g,'红  色  书  屋',x,3.14,z+6.23,7.6,1.06,'#ffe0a2','#902229');
      }
      const pc=name==='电子阅览室';
      const room={site:'图书馆',reading:name,floor:i+1,x:u,y,z:v};
      let number=0;
      for(const [a,b] of readingDesks){
        const X=x+a,Z=z+b;
        if(!pc){
          box(g,iron,X,.851,Z+.31,.32,.052,.205);
          box(g,iron,X,1.14,Z+.31,.037,.57,.046);
          box(g,red?0x902229:0x305656,X,1.445,Z+.245,1.77,.09,.22);
          box(g,labLamp,X,1.395,Z+.218,1.69,.018,.155);
          box(g,0xb99569,X,.87,Z-.095,.18,.086,.23);
          box(g,0xfff5dc,X,.922,Z-.095,.19,.024,.238);
        }
        for(const side of [-1,1]){
          const px=X+side*.62,id=String(++number).padStart(2,'0');
          if(pc){
            box(g,iron,px,.847,Z+.2,.34,.04,.21);
            box(g,iron,px,.955,Z+.2,.068,.21,.084);
            box(g,0x1b2531,px,1.202,Z+.2,.775,.45,.077);
            labMonitor(g,px,Z+.156);
            box(g,iron,px,.845,Z-.14,.499,.04,.176);
            box(g,0x292f32,px-.36,.849,Z-.14,.067,.048,.113);
          }
          station(w,u+a+side*.62,y,v+b-1.56,name+' · '+id+(pc?' 号机 · 使用电脑':' 号座 · 坐下阅读'),
            pc?'auditoriumSeat':'classSeat',{site:'图书馆',floor:i+1,chairX:u+a+side*.62,
              chairZ:v+b-.87,yaw:0,radius:.66,...(pc?{computer:'图书馆 5F-'+id}:{room,desk:{front:.87,top:.825}})});
        }
      }
      w.routes.push({name:'图书馆 '+(i+1)+'F · '+name,x:u,y,z:v-8,yaw:0});
    }
    const board=station(w,-154,y,71.35,(i+1)+'F · 楼层导览','libraryguide',
      {site:'图书馆',floor:i+1,radius:1.58});
    g.userData.floor=board.y;g.userData.range=3.9;
    w.chunks.push([litInterior(g),-161,91,103]);
  }
}

const labLamp=new T.MeshBasicMaterial({color:0xf9fcff});
// Add diffuse fill only to the lit rooms' baked batches. No campus-wide lights.
const roomPaint=new Map();
export function litInterior(g){
  bake(g);
  for(const mesh of g.children){
    const m=mesh.material;
    if(!m.isMeshLambertMaterial||!m.vertexColors)continue;
    if(!roomPaint.has(m)){
      const local=m.clone();
      local.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
          '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * (0.37 + 0.085 * normal.y);');
      };
      roomPaint.set(m,local);
    }
    mesh.material=roomPaint.get(m);
  }
  return g;
}

export function upperLearning(w,q) {
  const lab=q.n==='工科2号楼';
  if(!lab) return;
  const y=q.lifts[0].levels[5];
  if(!Number.isFinite(y)) return;
  const g=group(w.scene,q.x,y,q.z);
  const signLabel=(u,v,label)=>sign(g,label,u,2.55,v,8.85,.65,'#fff1d6','#28545a');
  const wall=(u,v,a,d)=>{
    box(g,cream,u,1.62,v,a,3.24,d);
    w.block(q.x+u,q.z+v,a,d,y+3.45,y-.35);
  };
  const point=(u,v,label,kind,data={})=>station(w,q.x+u,y,q.z+v,label,kind,
    {site:q.n,radius:1.62,...data});
  if(lab) {
    for(const [i,code] of ['604','623'].entries()){
      const u=i*20-10, v=0, label=code+' · 物联网／移动互联网实验室'+(i?'二':'一');
      for(const side of [-1,1]){
        wall(u+side*7,v+.3,.18,11.4);
        wall(u+side*4.33,v-5.4,5.42,.17);
      }
      wall(u,v+6,14,.18);
      signLabel(u,v-5.52,label);
      sign(g,'工科2号楼 · 房号据校方，室内布局为游戏示意',u,1.83,v-5.53,8.85,.35);
      for(const side of [-1,1]){
        box(g,iron,u+side*3.3,1.3,v+2.65,3.2,2.6,.62);
        for(let row=0;row<3;row++) for(let j=0;j<5;j++)
          box(g,j%2?lamp:glass,u+side*3.3+(j-2)*.39,.65+row*.63,v+2.3,.29,.24,.1);
        w.block(q.x+u+side*3.3,q.z+v+2.65,3.2,.68,y+2.65,y-.3);
      }
      for(let j=-1;j<=1;j++)for(let row=-1;row<=1;row++){
        box(g,iron,u+4*j,3.24,.12+row*3.27,2.18,.11,.46);
        box(g,labLamp,u+4*j,3.17,.12+row*3.27,2.05,.034,.369);
      }
      // Leave a continuous service aisle from the entry to the signal demo.
      for(const side of [-1,1])for(let row=0;row<3;row++){
        const a=u+side*3.55,t=-3.19+row*2.145;
        box(g,0xc4b9a7,a,.769,t,3.68,.078,.77);
        w.block(q.x+a,q.z+t,3.68,.77,y+.82,y-.12);
        for(const s of [-1,1])box(g,iron,a+s*1.73,.38,t,.08,.76,.72);
        for(let j=-1;j<=1;j++){
          const X=a+1.13*j;
          box(g,iron,X,.934,t+.2,.068,.29,.084);
          box(g,0x1b2531,X,1.202,t+.2,.775,.45,.077);
          labMonitor(g,X,t+.156);
          box(g,iron,X,.825,t-.14,.499,.04,.176);
          box(g,0x292f32,X-.36,.834,t-.14,.067,.048,.113);
          box(g,iron,X,.239,t-.82,.086,.478,.086);
          box(g,0x35556a,X,.457,t-.82,.51,.092,.46);
          box(g,0x35556a,X,.727,t-1.045,.51,.56,.077);
          w.block(q.x+X,q.z+t-.82,.51,.52,y+1,y-.1);
          station(w,q.x+X,y,q.z+t-1.414,code+' · 机位 '+(row*6+(side<0?2:5)+j)+' · 坐下使用电脑','auditoriumSeat',
            {site:q.n,computer:code+'-'+String(row*6+(side<0?2:5)+j).padStart(2,'0'),chairX:q.x+X,chairZ:q.z+t-.82,yaw:0,radius:.54});
        }
      }
      box(g,warm,u,.55,v+3.7,2.51,1.1,1);
      box(g,glass,u,1.34,v+3.61,1.78,.4,.11);
      w.block(q.x+u,q.z+v+3.7,2.57,1.06,y+1.68,y-.3);
      const light=box(g,0x9d6535,u,1.67,v+3.56,.15,.14,.08),
        hardware={lit:false},
        p=point(u,v+1.67,label+' · 仿真演示','iot',{code,hardware});
      // Keep this one indicator mesh animated after baking the rest.
      g.remove(light);
      const green=box(w.scene,0x58e493,q.x+u,y+1.67,q.z+v+3.56,.15,.14,.08);
      w.anim.push(()=>green.visible=hardware.lit && Math.abs(w.eye-y)<3.15);
      w.routes.push({name:'工科2号楼 · '+code+' 实验室（布局示意）',x:p.x,y,z:q.z-6.65,yaw:0});
    }
  }
  g.userData.floor=y;g.userData.range=3.35;
  w.chunks.push([litInterior(g),q.x,q.z,122]);
}

export const clinicDepartments=['内科','外科','妇科','眼科','中医理疗','全科'];
export function clinicWing(w) {
  const gym=w.zones.find(q=>q.n==='体育馆');
  const x=gym.x,z=gym.z+gym.b+36,y=w.land(x,z),n='校医院 · 开元门诊';
  const g=group(w.scene,x,y,z),color=0x3b7072,a=14.8,b=10;
  const block=(u,v,A,B)=>w.block(x+u,z+v,A,B,y+4.36,y-.42);
  const wall=(u,v,A,B)=>{
    box(g,cream,u,1.815,v,A,3.63,B);
    block(u,v,A,B);
  };
  const p=(u,v,label,kind,data={})=>station(w,x+u,y,z+v,label,kind,
    {site:n,radius:1.57,...data});
  for(const s of [-1,1]){
    wall(s*a,0,.21,b*2);
    wall(s*(a+1.43)/2,-b,a-1.43,.21);
    for(let j=-7;j<=7;j++) if(s>0||Math.abs(j)>1) box(g,glass,j*1.66,2.18,s*b,.94,1.0,.09);
  }
  wall(0,b,a*2,.21);
  box(g,0xdad9cd,0,-.14,0,a*2,.32,b*2);
  box(g,cream,0,3.78,0,a*2+.46,.33,b*2+.46);
  // 2017 campus-media clinic photo: pale ribs, dark panes, reddish spandrels,
  // projecting entry hood. Retain the one-floor gameplay/interior mock-up.
  const limestone=0xdfdacc, charcoal=0x384c50, spandrel=0x87584e;
  for(const s of [-1,1]) for(let j=0;j<5;j++){
    const u=s*(2.82+j*2.02);
    box(g,charcoal,u,2.30,-b-.157,1.35,1.58,.12);
    glaze(g,u,2.31,-b-.231,1.19,1.43,.055,{frame:charcoal,bar:.055,divisions:2});
    box(g,spandrel,u,1.38,-b-.189,1.31,.49,.14);
    box(g,limestone,u+s*.87,1.92,-b-.185,.33,3.61,.28);
  }
  box(g,limestone,0,3.37,-b-.82,4.6,.28,1.55);
  box(g,0x85877c,0,3.215,-b-.82,4.45,.075,1.42);
  box(g,limestone,13.5,2.075,-b-.32,2.14,4.15,.38);
  for(const [i,c] of [...'校医院'].entries())
    sign(g,c,13.5,3.38-i*.65,-b-.52,.63,.6,'#6b5339','#ddd6c7');
  for(const s of [-1,1]) box(g,0xa3a39b,s*(a+1.43)/2,.13,-b-.169,a-1.43,.22,.08);
  sign(g,'24 小时值班  /  楼内布局示意',0,2.62,-b-.13,7.6,.56,'#fdedb9','#36565a');
  sign(g,'值班 ≠ 每个专科 24 小时',0,2.02,-3.3,5.6,.39,'#ffedba','#39595a');
  box(g,color,0,.59,6.5,6.4,1.18,1.1);
  box(g,lamp,0,1.2,6.5,6.5,.1,1.24);
  block(0,6.5,6.5,1.22);
  sign(g,'分诊登记（模拟）',0,2.44,6.15,4.5,.71);
  const check=p(0,4.81,'分诊登记 · 24 小时值班','clinic',
    {departments:clinicDepartments,wing:true});
  for(const [i,label] of clinicDepartments.entries()){
    const s=i%2===0?-1:1, v=-7.11+5.2*Math.floor(i/2),u=10.12*s;
    wall(u,v-2.55,9.1,.16);wall(u,v+2.55,9.1,.16);
    wall(5.62*s,v-1.81,.16,1.43);wall(5.62*s,v+1.81,.16,1.43);
    sign(g,label,5.53*s,2.65,v,2.76,.53,'#f2efd0','#245b61',s*Math.PI/2);
    box(g,warm,12.45*s,.61,v,2.03,1.22,2.5);
    block(12.45*s,v,2.04,2.51);
    box(g,cream,12.45*s,1.24,v,2.11,.09,2.57);
    box(g,glass,13*s,1.71,v,.10,.69,1.05);
    box(g,color,8.67*s,.22,v,.79,.44,.71);
    p(9.03*s,v,label+' · 候诊','clinicroom',{department:label,check});
    box(g,lamp,8.6*s,3.35,v,3.54,.065,.17);
  }
  w.clinic={x,z,y,n,check};
  w.zones.push({x,z,y,a,b,n,clinic:true});
  w.routes.push({name:'校医院 · 开元门诊（布局示意）',x,y,z:z-b-3,yaw:0});
  w.chunks.push([bake(g),x,z,172]);
}
