import {startService,tickService} from './service-action.js';
import {drinks} from './drinks.js';
import {washing} from './wash-action.js';
import {drinkMenu,drinkMenuNote} from './drink-menu.js';
import { group, box, cyl, orb } from './kit.js';
import { bell, tone } from './sound.js';
import { station } from './venues.js';
import { sports } from './courts.js';
import { libraryFloors, readingRooms } from './campus-detail.js';
import { lessons } from './offices.js';
import { floor } from './halls.js';
import { closestClassSeat } from './class-seats.js';

function campus(w, staff, places) {
  const access = [], directory = new Map();
  w.coverage = access;
  function point(n, x, y, z, label, kind, radius = 2.2) {
    const s = station(w, x, y, z, label, kind, { site: n, radius });
    if (!directory.has(n)) directory.set(n, s);
    return s;
  }
  for (const q of w.zones) {
    const { n, x, y, z, a, b } = q;
    if(q.clinic) {directory.set(n,w.clinic.check); continue;}
    if (q.counters) { directory.set(n, q.counters[0].point); continue; }
    if (q === w.courts.hall || q === w.courts.court) continue;
    if (n === '图书馆') {
      for (const u of [-168, -154]) {
        point(n,u,0,56.8,'读者大厅 · 查楼层','libraryguide');
        point(n,u,0,63.3,'读者大厅 · 借阅咨询','libraryguide');
      }
      for (let i = 0; i < w.lift.floors; i++) {
        const Y = i * w.lift.step;
        for (const [u,v,label] of readingRooms[i]) {
          for (let k = -2; k <= 2; k++) {
            if(i<4) point(n,u+3.25*k,Y,v+2.99,label+' · 选书','book',1.96).collection=i;
          }
        }
      }
      places.push({name:'图书馆 · 楼层导览',x:-168,z:56.8},
        { name: '图书馆 · 自习', x: -146,y:w.lift.step*4, z: 143 });
      continue;
    }
    const front = z - b;
    if (/园\d/.test(n)) {
      for (const side of [-1, 1]) for (const v of [-1.6, 1.6])
        point(n, x - 11 + side * 1.9, y, z + v, '宿舍 · 床铺与书桌', 'dorm', 2.5);
      point(n, x - 11, y, z + 3.2, '晾衣杆 · 收衣服', 'laundry', 1.65);
      point(n, x - 5, y, front + 3.1, '宿舍 · 返寝登记', 'checkin', 1.25);
    } else if (n.includes('会议')) {
      for (const t of q.theater.lecture) {
        const [a, b] = q.at(0, t.v);
        point(n, a, t.y, b, '报告厅 · '+t.label, 'lecture', 1.65);
      }
      w.theaterSeats=q.theater.seatNear;
      const [nx, nz] = q.at(5, 3 - q.door);
      point(n, nx, y, nz, '公告栏 · 楼内导览', 'notice', 1.81).route = directory.get(n);
      continue;
    } else if(q.office) {
      directory.set(n,q.reception);
      continue;
    } else if(n==='体育馆') point(n,x,y,front+5,'体育馆 · 热身训练','gym',3.5);
    const syllabus=lessons(n);
    if(q.classrooms?.length) {
      const room=q.classrooms.find(r=>r.floor===1);
      if(room){
        directory.set(n,room.spot);
        places.push({...room.entry,name:n+' · '+syllabus.subject+'模拟课'});
        for(const lessonName of syllabus.legacy.map(a=>a[0])) {
          const match=q.classrooms.find(r=>r.floor===1&&r.subject===lessonName)??room;
          places.push({...match.entry,name:n+' · '+lessonName+'（模拟）'});
        }
      }
    } else if (syllabus && b>=7) {
      const teaching = n.startsWith('公教');
      const u = q.lessonAt?.u ?? (teaching ? (w.buildings.find(o => o.name === n)?.classroomOffset ?? 18) : Math.min(a - 10, 13));
      const v = q.lessonAt?.v ?? (teaching ? 0 : Math.min(0, 10 - b));
      for (const i of q.lessonFloors ?? (teaching?[0,1,2]:[0])) {
        for (let k = -2; k <= 2; k++) {
          for (const dz of [-3, 0, 2.84]) {
            const lesson = point(n, x + u + k * 3.3, y + 4 * i, z + v + dz,
              dz > 0 ? '讲台 · 课堂答题' : '课桌 · 上课 / 自习', 'class', 2.32);
            lesson.syllabus=syllabus;
            if (!k && dz === 0 && i === 0) {
              directory.set(n,lesson);
              places.push({...lesson,name:n+' · '+syllabus.subject+'模拟课'});
              for(const lessonName of syllabus.legacy.map(a=>a[0])) places.push({...lesson,name:n+' · '+lessonName+'（模拟）'});
            }
          }
        }
      }
    }
    if (!directory.has(n)) point(n, x, y, front + 3.5, n + ' · 签到', 'checkin');
    for(const d of q.entries??[]) {
      const notice=point(n,d.x-d.dx*2.5-d.dz*4.6,y,d.z-d.dz*2.5+d.dx*4.6,'公告栏 · 楼内导览','notice',1.81);
      notice.route=directory.get(n);
    }
  }
  // No invented interiors in the exterior-only source layer. Attach services
  // to an accessible edge, and leave anonymous meshes anonymous.
  const edge = b => {
    const [l, f, r, d] = b.rect;
    for (const delta of [1.7, 3.7, 6, 9]) for (const shift of [0.5, 0.25, 0.75, 0.09, 0.91]) {
      const u = l + (r - l) * shift, v = f + (d - f) * shift;
      for (const [x, z] of [[u, f - delta], [u, d + delta], [l - delta, v], [r + delta, v]]) {
        if (w.solid(x, z, 0.89) || w.lake(x, z) != null ||
            w.zones.some(q => Math.abs(q.x - x) < q.a && Math.abs(q.z - z) < q.b)) continue;
        return [x, w.bridgeHeight(x, z), z];
      }
    }
  };
  for (const s of staff.stations) if (s.role==='doctor' && s.site!==w.clinic.n) {
    const name = s.site.includes('校医院') ? '校医院' : s.site;
    point(name, s.x + 1.6, s.y, s.z - 2.2, name + ' · 挂号', 'clinic', 2.05);
  }
  for (const [i, b] of w.buildings.entries()) {
    const n = b.name || '校园建筑 · ' + (i + 1);
    let s = b.exteriorOnly ? null : directory.get(n);
    if(b.taps){
      for(const [x,z] of b.taps){
        if(w.solid(x,z,.4,false,b.level))continue;
        const tap=point(n,x,w.bridgeHeight(x,z),z,n+' · 接水','drink',2.32);
        tap.yaw=Math.PI/2;
        places.push({...tap,name:n+(s?' · 南侧接水':' · 接水')});
        s??=tap;
      }
    }
    if (!s) {
      const pos = edge(b);
      if (pos) {
        const [kind, label] = /^德园/.test(n) ? ['dorm', '返寝休息'] :
          /病房|门急诊|医技/.test(n) ? ['clinic', '挂号'] :
          /茶水|热水房/.test(n) ? ['drink', '接水'] : /浴池/.test(n) ? ['bath', '洗浴'] :
          /食堂/.test(n) ? ['retail', '购买简餐'] : /办公/.test(n) ? ['checkin', '办事登记'] :
          ['stamp', '记录到访'];
        s = point(n, ...pos, n + ' · ' + label, kind, 2.65);
        if (b.name && b.labelPart !== false) places.push({ ...s, name: n + ' · ' + label });
      }
    }
    access.push({ n, point: s, exterior: !b.name || b.exteriorOnly || /茶水|热水房|浴池|医院/.test(n) });
  }
  const parcelNames=[
    ['嘉园快递站',/^河南科技大学开元校区嘉园快递站$/],
    ['嘉园十二号楼菜鸟',/^菜鸟驿站\(河科大嘉园十二号楼\)$/],
    ['菁园十一号楼菜鸟',/^菜鸟驿站\(关林路店\)$/],
    ['菁园快递站',/^菁园快递站$/],
  ];
  w.parcelPoints=[...w.market.parcels];
  for(const [name,pattern] of parcelNames){
    const s=w.stops.find(o=>o.poi&&pattern.test(o.poi.name));
    if(!s) continue;
    s.service??=point(s.name,s.x,s.y??w.bridgeHeight(s.x,s.z),s.z,name+' · 模拟取件','parcelpoint',1.63);
    w.parcelPoints.push(s.service);
    places.push({name:name+' · 快递服务',x:s.x,y:s.y,z:s.z,yaw:s.yaw||0});
  }
  const bath=w.zones.find(q=>q.n==='嘉园6号楼');
  const bathGuide=station(w,bath.x+9.1,bath.y,bath.z-bath.b+4.1,
    '嘉园浴池 · 服务导览','bath',{site:'嘉园',radius:1.48});
  const jing=w.zones.find(q=>q.n==='菁园12号楼');
  const dormBath=station(w,jing.x+9.1,jing.y,jing.z-jing.b+4.1,
    '菁园宿舍淋浴 · 内部设施示意','bath',{site:'菁园12号楼',radius:1.48});
  places.push({...bathGuide},{...dormBath});
  for (const s of w.stops) {
    if (s.service || s.directory || !/超市|便利店|零食|水果|乐购/.test(s.name)) continue;
    s.service = point(s.name, s.x, s.y ?? w.bridgeHeight(s.x, s.z), s.z, s.name + ' · 购物', 'retail', 3.4);
  }
  for (const n of ['公教1号楼', '菁园12号楼', '体育馆', '校医院']) {
    const s = directory.get(n);
    if (s) places.push({ name: n + ' · ' + s.name.split(' · ').at(-1), x: s.x, y: s.y, z: s.z });
  }
}

export function services(w, P, staff, api) {
  const tickets=new Map();
  const wash=washing(w,P,api.notify);
  const { notify, play, openPanel, option, pay, jump, balance } = api;
  const places = [], sport = sports(w, P, api.view, notify);
  campus(w, staff, places);
  const tray = group(w.scene), dish = group(tray);
  box(tray, 0x398785, 0, 0, 0, 0.61, 0.045, 0.39);
  cyl(tray, 0xf8eee4, 0, 0.06, 0, 0.145, 0.082);
  orb(dish, 0xffbb55, 0, 0.13, 0, 0.128, 0.058, 0.12);
  tray.visible = false;
  let pending = null, serving = null, borrowed = null, studied = 0, registration = 0, clinic = null;
  const drink = drinks(w,P,{notify,pay,occupied:()=>!!serving||!!pending,
    floor:(x,z,y)=>floor(w,{...P,x,y,z},x,z),
    sound:()=>tone(158,82,.08,.04,.12)});
  const completed = new Set(), parcels=new Set(), coursePassed=new Set();
  const gesture=(kind,s)=>startService(P,kind,s);
  let standing=null;
  function sit(s) {
    if(P.ride||P.flying||P.air||P.board||P.seat) return;
    standing={x:P.x,y:P.y,z:P.z,yaw:P.yaw};
    Object.assign(P,{seat:s,channel:0,x:s.chairX,z:s.chairZ,y:s.poseY??s.y,yaw:s.yaw,vx:0,vz:0,gait:0,vy:0,windup:0});
    api.face(s.yaw,s.kind!=='monitor');
    if(s.kind==='monitor') notify('游戏内校园画面 · 三屏总览，按 E 切换镜头');
    else if(s.kind==='grandstand') notify(s.name+' · E / F 起身');
    else if(s.kind==='auditoriumSeat') notify(s.name.replace(' · 坐下','')+' · E / F 起身');
    else if(s.room?.reading){
      s.readingTitle=borrowed;
      s.onRead=()=>{study();s.onRead=null;};
      notify('阅览座 · 左键拿书 · 滚轮翻页 · F 起身');
    }
    else if(s.kind==='classSeat') notify('教室已就座 · 左键拿书 · 滚轮翻页 · F 起身');
    else if(s.kind==='parkBench') notify('已在长凳上坐下 · E / F 起身');
    else notify(s.share?'同学：这边空着，坐吧！按 E 聊天或用餐':'已就座，按 E 用餐或起身');
  }
  function stand() {
    if(!P.seat) return;
    const s=P.seat;
    if(s.kind==='classSeat'||s.kind==='auditoriumSeat'||s.kind==='parkBench') {
      // Never restore the player in furniture or a door that has closed since
      // sitting. Use the marked aisle when the original point isn't clear.
      const base={x:s.x,y:s.y,z:s.z,yaw:s.yaw};
      const candidates=s.kind==='parkBench'?[standing,...(s.standOptions??[]),base,...[-.42,.42,.68].map(v=>({
        ...base,x:base.x+Math.cos(s.yaw)*v,z:base.z-Math.sin(s.yaw)*v,
      }))]:[base,standing,...[-.30,.30,-.53,.53].map(v=>({...base,z:base.z+v}))];
      const exit=candidates.find(p=>p&&!w.solid(p.x,p.z,.31,true,p.y)&&
        (!s.detailBench||(w.lake(p.x,p.z)==null&&!w.steps.some(([x,z,a,b,h])=>h>.33&&
          Math.abs(p.x-x)<a+.31&&Math.abs(p.z-z)<b+.31))));
      if(!exit) return notify('过道暂时被挡住，请稍后起身');
      Object.assign(P,exit,{seat:null,channel:0});
      api.face(exit.yaw,true);
    } else Object.assign(P,standing,{seat:null,channel:0});
    standing=null;
  }
  function seatedMenu() {
    const s=P.seat;
    if(s.kind==='grandstand'||s.kind==='classSeat'||s.kind==='auditoriumSeat'||s.kind==='parkBench') return stand();
    if(s.kind==='monitor') {
      P.channel=(P.channel+1)%4;
      return notify(['三屏总览','林荫道','图书馆','大鼎广场'][P.channel]);
    }
    const choices=[];
    if(serving&&!serving.empty) choices.push(['吃完'+serving.name,()=>{
      serving.empty=true;
      api.note?.('meal',s.site);
      notify('吃完'+serving.name+'，起身后请到回收处归还餐盘');
    }]);
    if(s.share) choices.push(['和同学聊天',()=>menu('同学：吃完有什么安排？',[
      ['还有课',()=>{api.note?.('share',s.site);notify('同学：那你先走吧，我也快上课了。');}],
      ['去湖边看看',()=>{api.note?.('share',s.site);notify('同学：去牡丹园看看吧，正好能拍照！');}],
    ])]);
    choices.push(['起身',stand]);
    menu(s.site+' · '+(s.share?'拼桌':'就座'),choices);
  }
  function menu(title, options) {
    openPanel('service', title);
    for (const [text, act] of options) option(text, () => { play(); act(); });
    option('返回', play);
  }
  const item=(name,cost,color,style='tea')=>({name,cost,color,style});
  const water=item('饮用水',2,0xa7def8,'water'), soft=item('果味饮料',4,0xf5ad56,'water');
  const labelOf=s=>s.label ?? s.site ?? s.name;
  function drinkChoices(list) {
    return list.map(o=>[o.name+'　¥'+o.cost,()=>{if(drink.buy(o)) bell();}]);
  }
  function drinkSource(label) {
    const known = drinkMenu(label);
    if (known.length) return known;
    if (/瑞幸咖啡|幸运咖/.test(label)) return [
      item('咖啡',7,0x563524,'coffee'),item('拿铁',9,0xb68b61,'coffee'),
    ];
    if (/神都常记冰粉/.test(label)) return [item('酸梅汤',5,0x803743,'water')];
    return [];
  }
  function drinksAt(s, fallback='饮品店') {
    const label=labelOf(s);
    const known=drinkSource(label);
    const list=known.length?known:drinkMenu(fallback);
    return menu(label+' · '+drinkMenuNote(label)+' · 游戏价格',drinkChoices(list.length?list:[water,soft]));
  }
  function drinkShop(s, open=false) {
    const label=s.poi?.name??s.name;
    const isDrink=drinkSource(label).length||(/冰鲜柠檬水|美子[的の]茶/.test(s.shop??''));
    if (isDrink&&open) drinksAt({label:label.replace('美子の茶','美子的茶')});
    return !!isDrink;
  }
  function order(s) {
    const {store}=s;
    const label=[store.name,store.poi,store.short,store.title].find(n=>n&&drinkSource(n).length);
    if (label) {
      const choices=drinkChoices(drinkSource(label));
      store.dishes.forEach((name,i)=>{
        if (/^(?:冰淇淋|冰粉|烤梨)$/.test(name)) choices.push(foodChoice(name,store.price+i*2,s));
      });
      return menu(store.title+' · '+drinkMenuNote(label)+' · 游戏价格',choices);
    }
    if (pending) return notify('已点餐，请到「' + pending.pickup.store.title + '」取餐口按 E');
    if (serving) return notify(serving.empty ? '请先送回空餐盘' : '餐盘在手，找张餐桌按 E 用餐');
    if (drink.holding()) return notify('请先喝完手里的饮料，再丢掉空杯');
    const title = store.unknown ? '简餐窗口' : store.title;
    menu(title+' · 游戏余额 ¥'+balance(),store.dishes.map((name,i)=>foodChoice(name,store.price+i*2,s)));
  }
  function foodChoice(name,cost,s) {
    return [name+'　¥'+cost,()=>{
      if (pending||serving) return notify('请先取餐或归还餐盘');
      if (drink.holding()) return notify('请先喝完手里的饮料，再丢掉空杯');
      if (!pay(cost)) return;
      pending={name,empty:false,pickup:s.pickup};
      gesture('swipe',s);
      bell();
      notify('已刷卡 −¥'+cost+' · 面对窗口，向右到取餐口按 E');
    }];
  }
  function study() {
    studied += borrowed ? 2 : 1;
    if(!P.seat)gesture('read');
    notify((borrowed ? '阅读《' + borrowed + '》' : '完成一节自习') + ' · 学习进度 ' + studied);
  }
  function rest() { notify('休息完毕'); }
  function visit(s) {
    completed.add(s.site);
    gesture('sign',s);
    notify(s.site + ' · 已登记，累计到访 ' + completed.size + ' 处');
  }
  function use(s) {
    switch (s.kind) {
      case 'parkBench':
        if(serving) return notify('请先把餐盘带回餐厅再就座');
        return sit(s);
      case 'grandstand':
      case 'monitor': return sit(s);
      case 'parcelpoint':
        if(parcels.has(s.id??s)) return notify('这份游戏快递已经取过啦');
        return menu('模拟快递 · 不使用真实取件码', [['领取虚拟包裹',()=>{
          parcels.add(s.id??s); gesture('receive',s); bell(); notify('虚拟包裹已取件');
        }]]);
      case 'dormguide': {
        const choices=s.entries.map(o=>[o.label,()=>jump(o.service)]);
        for(const title of s.observed??[])
          choices.push(['实拍店招 · '+title,()=>notify('实拍店招：'+title)]);
        return menu(s.site+' · 底商导览', choices);
      }
      case 'dormshop':
        if(s.type==='parcel') return use({...s,kind:'parcelpoint',id:s});
        if(s.type==='phone') return menu(s.label,[['游戏咨询',()=>notify('店名来自地图，未连接运营商服务')]]);
        if(s.type==='hair') return menu(s.label,[['查询模拟发型',()=>notify('清爽短发 · 游戏样式，未预约')]]);
        if(s.type==='tea') return drinksAt(s);
        return menu(s.label+' · 游戏价格',[['简餐样品　¥6',()=>{
          if(pay(6)) {gesture('swipe',s); bell(); notify('店内选购完成');}
        }],['查看店铺标注',()=>notify('店名、地址据资料，货架与门面按游戏示意')]]);
      case 'libraryguide': return menu('图书馆 · 楼层功能',libraryFloors.map((o,i)=>[
        (i+1)+'F '+o.label,()=>menu((i+1)+'F · 选择阅览区',readingRooms[i].map(([x,z,name])=>[name,()=>jump({x,z:z-8,y:w.lift.levels[i],yaw:0})])),
      ]));
      case 'libraryservice':
        return menu(s.floor+'F '+s.label,[
          ['查看本层馆藏和服务',()=>notify(libraryFloors[s.floor-1].sections.join(' / '),4.5)],
          ...(s.floor===2?[['自助还书（模拟）',()=>{if(borrowed){borrowed=null;gesture('returnBook',s);bell();notify('已还书');}else notify('没有待归还的书');}]]:[]),
          ...(s.floor===5?[['电子目录／自修（离线演示）',study]]:[]),
        ]);
      case 'iot':
        return menu(s.code+' 室 · 虚拟信号板',[
          ['体验物联网课（模拟）',()=>use({...s,kind:'class',syllabus:lessons(s.site,{floor:6,order:s.code==='623'?1:0,track:'iot'})})],
          [s.hardware.lit?'熄灭游戏指示灯':'点亮游戏指示灯',()=>{
            s.hardware.lit=!s.hardware.lit; gesture('button',s); bell(); notify(s.hardware.lit?'模拟信号已点亮':'模拟信号已熄灭');
          }],
        ]);
      case 'mockcourt':
        return menu('S-301 · 教学模拟庭审',[['旁听教学庭审',()=>notify('法庭纪律：按序发言，保持安静。')],['查看教学席位',()=>notify('审判席／当事人席／旁听区（游戏示意）')]]);
      case 'optics': return menu('试镜体验',
        s.lookNames.map(name=>[name,()=>{ P.framesPreference=name; gesture('glasses',s); bell(); notify('模拟试戴 '+name+' · 无验光数据'); }]));
      case 'teashop': return drinksAt(s);
      case 'arcadeShop': {
        const n=s.label;
        if(/美发|造型|理发|发艺|发型|发廊|剪发|沙龙|hair\s*salon/i.test(n))return menu(n,[['查看套装 · 打开衣柜',()=>api.dress()]]);
        if(/考研|教育|自习/.test(n))return menu(n,[['坐下复习',study]]);
        if(/零食|超市|便利/.test(n))return menu(n,[...drinkChoices([water,soft]),['选购面包　¥4',()=>{
          if(pay(4)){gesture('receive',s);bell();notify('已吃完面包');}
        }]]);
        const opts=/洗衣|洗护/.test(n)?[['洗衣',6],['熨烫',3]]:/打印|图文|快印/.test(n)?[['打印课表',1],['装订讲义',4]]:
          /电脑|手机|数码|移动/.test(n)?[['手机贴膜',8],['电脑清灰',12]]:[['商品打包',5]];
        if(tickets.has(n)){
          const {order,due}=tickets.get(n);
          return menu(n,[[order+' · 领取',()=>{
            const left=Math.ceil((due-performance.now())/1000);
            if(left>0)return notify('还需 '+left+' 秒，稍后再来');
            tickets.delete(n);gesture('receive',s);bell();notify(order+' · 已取件');
          }]]);
        }
        return menu(n+' · 游戏订单',opts.map(([order,cost])=>[order+'　¥'+cost,()=>{
          if(!tickets.has(n)&&pay(cost)){
            tickets.set(n,{order,due:performance.now()+8000});
            gesture('swipe',s);bell();notify('已付款，8 秒后回店取件');
          }
        }]));
      }
      case 'streetretail':
        if (drinkSource(labelOf(s)).length||/饮品|茶饮|咖啡/.test(s.what??'')) return drinksAt(s);
        return menu(s.label+' · 游戏价格',[[s.what+'样品　¥6',()=>{
          if(pay(6)) {gesture('swipe',s); bell(); notify('已购买'+s.what+'样品');}
        }],['查看店铺来源',()=>notify('店名来自项目地图；陈列、营业和具体门面以实地为准')]]);
      case 'visitor': {
        if (w.visitPass) return notify(w.boyuan.registered ? '保安：本次来访已登记，请进。' : '保安：已收到游戏任务邀请，请进。');
        const register = reason => {
          w.boyuan.registered = w.visitPass = true;
          gesture('sign',s);
          bell();
          notify('保安：'+reason+'已登记，请进。离开后需重新登记。');
        };
        return menu('博园南门 · 请登记来访事由（游戏内）',[
          ['办事登记',()=>register('办事')],
          ['会议来访',()=>register('会议来访')],
          ['暂不登记',()=>notify('保安：请登记后再进入。')],
        ]);
      }
      case 'reception': return menu(s.site+' · 办事导览（游戏示意）',
        s.q.rooms.map(room=>[room.label,()=>jump(room)]));
      case 'office': gesture('greet',s); return notify(s.label+' · '+(s.label.endsWith('会议室')?'已参加模拟会议':'已完成来访'));
      case 'food': return order(s);
      case 'pickup':
        if (!pending) return notify('请先到同一窗口的点餐口选餐');
        if (pending.pickup !== s) return notify('请到「' + pending.pickup.store.title + '」取餐口');
        serving = pending;
        pending = null;
        bell();
        return notify('已取' + serving.name + '，到餐桌按 E 用餐');
      case 'condiment':
        return notify(serving && !serving.empty ? '已添加调料' : '请先取餐');
      case 'auditoriumSeat':
      case 'classSeat':
        if(serving) return notify('请先把餐盘带回餐厅再就座');
        return sit(s);
      case 'seat':
        if (pending) return notify('请先到「' + pending.pickup.store.title + '」取餐口按 E');
        if (!serving) return menu('就餐区 · 请先去窗口选餐', [
          [s.share?'坐下和同学聊天':'坐下休息',()=>sit(s)],
          ['开关本层吊灯', () => {
            const light = s.lights;
            light.userData.on = !light.userData.on;
            light.color.setHex(light.userData.on ? 0xfff6d4 : 0x686763);
            notify(light.userData.on ? '吊灯已开启' : '吊灯已关闭');
          }],
        ]);
        if (serving.empty) return notify('就餐结束，请到入口附近的回收处归还餐盘');
        return sit(s);
      case 'return':
        if (!serving) return notify('没有要归还的餐盘');
        if (!serving.empty) return notify('餐盘里还有饭，请先到座位用餐');
        serving = null;
        P.mealPose=tray.visible=false;
        gesture('offer',s);
        bell(); return notify('餐盘已归还');
      case 'piano':
        gesture('piano',s);
        [261.63, 329.63, 392, 523.25, 493.88, 392, 329.63, 293.66, 261.63].forEach((hz, j) => {
          tone(hz, hz, j * 0.23, 0.64, 0.14);
          tone(hz * 2, hz * 2, j * 0.23, 0.35, 0.043);
        });
        return notify('菁园二楼 · 钢琴小曲');
      case 'screen':
        s.channel ^= 1;
        gesture('remote',s);
        return notify(s.channel ? '大屏幕 · 午间音乐' : '大屏幕 · 开元校园');
      case 'fan':
        s.speed = (s.speed + 1) % 3;
        gesture('remote',s);
        tone(765, 765, 0, 0.14, 0.1);
        return notify('空调 · ' + ['关', '低风', '高风'][s.speed]);
      case 'flush':
        gesture('flush',s);
        tone(135, 47, 0, 0.65, 0.13);
        return notify('已冲水，请到洗手台洗手');
      case 'wash': {
        if(serving||drink.holding()) return notify('请先放下餐盘或处理手中的饮料。');
        const washHere=()=>{P.serviceUse=null;return wash.start(s);};
        if (s.name.includes('镜子')) return menu(s.name, [
          ['洗手', washHere], ['照镜子，整理仪容', () => notify('仪容整洁')],
        ]);
        return washHere();
      }
      case 'drink': gesture('fill',s); return notify('已接饮用水');
      case 'card': gesture('swipe',s); return notify('游戏校园卡余额 ¥' + balance());
      case 'lift': return notify('请走到电梯门前，进轿厢再选层');
      case 'stairs': {
        const q = s.q;
        const landings = w.services.filter(p => p.q === q && p.kind === s.kind);
        return menu(q.n + ' · 选择楼层', landings.map((p, i) => [
          (i + 1) + 'F' + (p === s ? ' · 本层' : '') + (q === w.courts.hall && i ? ' · 羽毛球馆' : ''),
          () => { jump(p); bell(); },
        ]));
      }
      case 'directory': {
        const items = s.q.counters.map(c => [c.point.floor + 'F · ' + c.point.name, () => jump(c.point)]);
        const waiting = w.stops.filter(p => p.directory &&
          Math.abs(p.x - s.q.x) < s.q.a && Math.abs(p.z - s.q.z) < s.q.b);
        for (const p of waiting) items.push([p.name, p.enter]);
        return menu(s.site + ' · 窗口导览', items);
      }
      case 'retail':
        return menu(s.name+' · 游戏余额 ¥'+balance(), s.name==='饮料冰柜' ?
          drinkChoices([water,soft]) : [...drinkChoices([water]),...([['面包',5],['简餐',9]].map(([name,cost])=>
            [name+'　¥'+cost,()=>{ if(pay(cost)){gesture('swipe',s);bell();notify('已购买'+name);} }]))]);
      case 'book':
        if (borrowed) return menu('已借《' + borrowed + '》', [['归还', () => { borrowed = null; gesture('returnBook',s); notify('还书成功'); }]]);
        const shelves=[
          ['洛阳地方文献','馆藏入门'],
          ['高等数学','农业概论','基础医学'],
          ['大学英语','中国文学史','社会学导论'],
          ['科技英语','馆藏期刊索引'],
        ];
        return menu('自助借阅 · 选择图书', (shelves[s.collection]??['高等数学','大学英语','中国文学史']).map(name =>
          [name, () => { borrowed = name; gesture('borrow',s); bell(); notify('已借《' + name + '》，去阅览桌自习可加双倍进度'); }]));

      case 'class': {
        const {subject,groups,extra,legacy,featured}=s.syllabus;
        const title=s.site+(s.floor?' · '+s.floor+'F':'')+' · 课程（游戏模拟，非课表）';
        const credit=([name,question])=>subject+':'+name+':'+question;
        const nameOf=lesson=>(coursePassed.has(credit(lesson))?'✓ ':'')+lesson[0];
        const course=(lesson,i,back)=>{
          const [name,question,right,wrong]=lesson, k=credit(lesson);
          const ask=()=>{
            const answers=[
              [right,()=>{
                const first=!coursePassed.has(k);
                coursePassed.add(k);
                if(first) {studied+=3;api.note?.('course',subject);}
                notify((first?'答对了':'这门已完成，复习答对')+' · '+name+' · 学习进度 '+studied);
              }],
              [wrong,()=>menu(name+' · 再想一想', [['重试本题',ask],['返回课程',back]])],
            ];
            menu(name+' · '+question,[...(i%2?answers.reverse():answers),['返回课程',back]]);
          };
          ask();
        };
        const trackMenu=(group,back)=>{
          const again=()=>trackMenu(group,back);
          return menu(group.name+' · '+group.list.length+' 门', [
            ...group.list.map((lesson,i)=>[nameOf(lesson),()=>course(lesson,i,again)]),
            ['返回专业目录',back],
          ]);
        };
        const tracks=(sets,back)=>sets.map(g=>[g.name+' · '+g.list.length+' 门',()=>trackMenu(g,back)]);
        const catalog=(page=0)=>{
          const count=Math.ceil(extra.length/6), here=()=>catalog(page);
          return menu('更多专业课 · '+(page+1)+' / '+count+' 页',[
            ...tracks(extra.slice(page*6,page*6+6),here),
            ...(page>0?[['上一页',()=>catalog(page-1)]]:[]),
            ...(page+1<count?[['下一页',()=>catalog(page+1)]]:[]),
            ['返回本教室课堂',home],
          ]);
        };
        const home=()=>menu(title,[
          ['推荐课 · '+nameOf(featured),()=>course(featured,0,home)],
          ...tracks(groups,home),...(extra.length?[['更多专业课 · '+extra.length+' 个专业',catalog]]:[]),
          ['基础与通识课 · '+legacy.length+' 门',()=>trackMenu({name:'基础与通识课',list:legacy},home)],
          ['留在教室自习',study],
        ]);
        return home();
      }
      case 'dorm': return menu(s.site + ' · 返寝', [['上床睡觉', rest], ['书桌自习', study]]);
      case 'laundry': gesture('laundry',s); return notify('衣服已收好');
      case 'bath': return notify('洗浴结束');
      case 'clinicroom':
        if(clinic?.site!==s.site||clinic.department!==s.department) return notify('请先到门诊大厅选择 '+s.department+' 的模拟挂号');
        return menu(s.department+' · 模拟候诊 #'+clinic.number,[
          ['完成游戏就诊',()=>{clinic=null;gesture('greet',s);bell();notify('模拟就诊结束，未记录个人信息');}],
        ]);
      case 'clinic':
        if (clinic?.site === s.site) return menu('模拟挂号单 #' + clinic.number, [
          ['完成就诊', () => { clinic = null; notify('就诊完成'); }],
          ['取消挂号', () => { clinic = null; notify('已取消挂号'); }],
        ]);
        return menu(s.wing?'开元门诊 · 24 小时值班／非专科营业表':s.site+' · 模拟挂号',
          (s.departments??['普通门诊','运动康复']).map(dept=>[dept,()=>{
            clinic={site:s.site,department:dept,number:++registration};
            gesture('sign',s);
            notify(dept+' #'+registration+(s.wing?' · 请去对应科室候诊':' · 按 E 完成就诊'));
          }]));

      case 'gym': return notify('完成热身训练');
      case 'lecture': studied += 2; gesture('read',s); return notify('已听完讲座 · 学习进度 ' + studied);
      case 'checkin':
      case 'stamp': return visit(s);
      case 'notice': return menu(s.site + ' · 楼内导览', [[s.route.name, () => jump(s.route)], ['签到', () => visit(s)]]);
    }
  }
  function nearby() {
    if(P.seat?.kind==='classSeat')return {name:'拿放书 · 滚轮翻页 · [F] 起身',enter:()=>api.readBook()};
    if(P.seat) return {name:P.seat.kind==='monitor'?'切换画面 · F 起身':(P.seat.kind==='grandstand'||P.seat.kind==='classSeat'||P.seat.kind==='auditoriumSeat'||P.seat.kind==='parkBench')?'E / F 起身':'用餐 / 聊天 · F 起身',enter:seatedMenu};
    if(P.escalator||P.washUse) return null;
    if (P.ride || P.flying || P.swim || P.board) return null;
    const game = sport.nearby();
    if (game) return game;
    let best = null, distance = Infinity;
    for (const s of w.services) {
      if(s.broken)continue;
      if (Math.abs(P.y - s.y) > (s.kind==='parkBench'?.68:1.7) || Math.abs(P.x - s.x) > s.radius || Math.abs(P.z - s.z) > s.radius) continue;
      if(s.detailBench){
        const t=s.detailBench, dx=P.x-t.x, dz=P.z-t.z;
        const u=(t.c*dx-t.s*dz)/t.scale, v=(t.s*dx+t.c*dz)/t.scale;
        // Front or clear end only; do not snap through the back boards.
        if(v<.30&&(Math.abs(u)<1.11||v<-.27))continue;
      }
      const d = (P.x - s.x) ** 2 + (P.z - s.z) ** 2;
      if (d < distance && d < s.radius ** 2) { best = s; distance = d; }
    }
    best=closestClassSeat(w,P,distance)??best;
    const limit=best?(best.x-P.x)**2+(best.z-P.z)**2:distance;
    best=w.theaterSeats?.(P,limit)??best;
    if (!best) return null;
    return { name: best.name, enter: () => use(best), station: best };
  }
  function tick(dt, time, match=false) {
    if(match) sport.hidePractice();
    else sport.tick(dt,time);
    tickService(P,dt);
    const b=w.boyuan;
    // A fictional visitor pass applies to one visit only; no personal data is recorded.
    const inside = Math.abs(P.x-b.x)<b.a && Math.abs(P.z-b.z)<b.b && P.y<b.y+14;
    const distanceToGuard = Math.hypot(P.x-b.gate.x,P.z-b.gate.z);
    if (b.registered && !P.flying && inside) b.entered = true;
    if (b.registered && !inside && (distanceToGuard>14 || (b.entered && (P.z-b.frontDoor.z)*b.frontDoor.dz>1.6)))
      b.registered=b.entered=false;
    w.visitPass=!!b.registered || !!api.visitInvite?.();
    b.gate.name = w.visitPass ? (b.registered ? '保安 · 本次来访已登记' : '保安 · 游戏任务放行') : '博园南门 · 保安访客登记';
    if(!w.visitPass&&!P.flying&&inside) {
      // The map, lift shortcuts and flight landing must not bypass registration.
      api.jump(b.gate);
      notify('保安：请在门口按 E 登记后再进入。');
    }
    if(!w.visitPass && !P.flying && Math.hypot(P.x-b.gate.x,P.z-b.gate.z)<5) {
      if(!b.warned) notify('保安：同学，请先登记来访事由。按 E 登记');
      b.warned=true;
    } else b.warned=false;
    P.mealPose = tray.visible = !!serving && P.seat?.kind!=='monitor' && !P.ride && !P.flying && !P.swim && !P.hoopPose && !P.racketPose;
    if (!tray.visible) return;
    dish.visible = !serving.empty;
    tray.rotation.y = P.yaw;
    const reach=P.seat?.86:.48;
    tray.position.set(P.x+reach*Math.sin(P.yaw),P.y+(P.seat?.90:1.01),P.z+reach*Math.cos(P.yaw));
  }
  return { places, nearby, tick, stand, drink, drinkShop, gesture, wash };
}
