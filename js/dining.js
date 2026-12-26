import { T, box, group, bake, sign, put, canvas, cyl, surface } from './kit.js';
import { frontageWalls, escalator } from './portals.js';
import { westInclines, southIncline } from './qian-inclines.js';
import { cabin } from './lifts.js';
import { station, stairs } from './venues.js';
import { qianRoofM7 } from './qian-roof-m7.js';

// Source keys and the distinction between a sign, a food category and an
// unknown tenant are documented in 餐厅窗口核实-dot.md. Prices are game values.
const meal = (title, dishes, price, poi) => ({ title, dishes: dishes.split('/'), price, poi });
const food = (title, dishes) => ({ ...meal(title, dishes, 8), category: true });
// 菁园二楼实拍窗口清单.md (2026-12-17). Sequence follows the list, not
// claimed real stall numbers. Null palette = neutral fascia, explicitly pending.
const photo = (title, menu, color = null) => ({ ...meal(title, menu, 8), photo: true, color });
const photoRow = [
  photo('铁板炒饭', '铁板炒饭', '#d75c08'), photo('一碗好面', '面食', '#1555b1'),
  photo('特色快餐', '特色快餐', '#167644'), photo('油泼面', '油泼面', '#bd2726'),
  photo('桂林米粉', '桂林米粉'), photo('麻辣小面', '麻辣小面'),
  photo('好粥道', '粥', '#238848'), photo('鸭腿饭/广式叉烧饭', '鸭腿饭/广式叉烧饭'),
  photo('襄阳牛肉粉面', '牛肉粉/牛肉面'), photo('洛大叔爆炒江湖', '小炒'),
  photo('咪度食堂', '炸鸡/汉堡/水果捞', '#68402d'),
  photo('营养健康餐', '低脂轻卡'), photo('自选饭/称重自选', '称重自选'),
  photo('芋圆蜜语水果捞', '芋圆蜜语水果捞'),
];
// Owner's 12/18 photos, verified as first floor. Number and source are stored
// independently; side/sequence comes from the owner, distances are game scale.
const firstFloorPhoto=(no,title,kind,menu=title,color='#e2f5fc',ink='#168340',poi)=>{
  const short=title;
  return {...meal(no ? no+'号 · '+title : title,menu,poi?12:8,poi), firstPhoto:true, no, kind, short, color, ink};
};
const jingWest=[
  firstFloorPhoto(null,'神都常记冰粉','west','冰粉/烤梨/酸梅汤','#1250bf','#fff2cb'),
  ...[
    [25,'卤汁拌饭'],[24,'大碗面水饺','大碗面/手工水饺'],[23,'兰州拉面'],[22,'千里香馄饨','馄饨/肉夹馍'],
    [21,'豫老饕肉酱面','肉酱面'],[20,'烤肉饭'],[19,'大盘鸡拌面'],[18,'柳州螺蛳粉'],
    [17,'鸭腿饭 大盘鸡','鸭腿饭/大盘鸡'],[16,'崔记水煎包','水煎包'],[15,'现炒下饭菜'],[14,'老碗面'],
    [13,'五谷渔粉'],[12,'食全食美快餐','快餐'],[11,'食全食美快餐','快餐'],[10,'牛肉卷饼'],
    [9,'现炒浇头面'],[8,'猪脚饭'],[7,'小坛焖肉饭'],[6,'椒麻鸡 母鸡汤','椒麻鸡/母鸡汤'],
    [5,'广式烧鸭饭'],[4,'广式烧鸭饭'],[3,'好粥道 大包子','粥/大包子'],[2,'洛阳锅贴'],[1,'大飞麻辣烫','麻辣烫'],
  ].map(([no,title,menu])=>firstFloorPhoto(no,title,'west',menu)),
  firstFloorPhoto(null,'市井小锅米线','west','小锅米线','#e4f6fc','#a11c20'),
  firstFloorPhoto(null,'正新鸡排','west','鸡排/汉堡','#a32639','#fff5e9'),
];
const jingEast=[
  ...[
    [27,'麻辣香锅 麻辣烫','麻辣香锅/麻辣烫'],[28,'郏县饸饹面','饸饹面/牛肉汤'],[29,'牛肉汤'],[30,'火锅粉'],
    [31,'馍菜汤'],[32,'馍菜汤'],[33,'馍菜汤'],
  ].map(([no,title,menu])=>firstFloorPhoto(no,title,'east',menu)),
];
const jingBrands=[
  firstFloorPhoto(37,'肯德基','entry','炸鸡/汉堡','#ba2837','#fff5e9','肯德基'),
  firstFloorPhoto(null,'必胜客','entry','披萨','#b62635','#fff5e9','必胜客'),
  firstFloorPhoto(null,'小芳茶事部','entry','茶饮','#225942','#f3fff6'),
];
const jingGround=[...jingWest,...jingEast,...jingBrands];
const halls = {
  菁园餐厅: {
    color: 0x477169, background: '#194f4a', accent: 0xd5ab64,
    levels: [
      jingGround,
      photoRow,
      [food('特色小炒', '时蔬小炒/小炒套餐')],
    ],
  },
  嘉园餐厅: {
    color: 0xa84d32, background: '#843823', accent: 0xe1b884,
    levels: [
      [meal('张亚军牛肉汤', '牛肉汤/加肉牛肉汤', 9), meal('库迪咖啡', '咖啡/拿铁', 8, '库迪咖啡'),
        food('兰州牛肉拉面', '拉面/加肉拉面'), food('家常菜', '早点/快餐')],
      [meal('小符同学烤鸭拌饭', '烤鸭拌饭/双拼拌饭', 10), meal('瑞幸咖啡', '咖啡/拿铁', 9),
        food('川湘盖浇饭', '盖浇饭/加饭套餐'), food('西北拉面', '拉面/加面拉面')],
      [food('咸肉菜饭', '咸肉菜饭/大份菜饭'), food('健康套餐', '健康套餐/素食套餐'), food('特色砂锅', '砂锅/双拼砂锅')],
    ],
  },
  乾园餐厅: {
    color: 0x365675, background: '#21405a', accent: 0xc28548,
    levels: [
      [meal('蜜雪冰城 · 37号', '柠檬水/冰淇淋', 4, '蜜雪冰城'), meal('益禾堂', '奶茶/果茶', 6, '益禾堂'),
        meal('塔斯汀中国汉堡 · 1号', '中国汉堡/汉堡套餐', 12, '塔斯汀'), meal('老何和他的小伙伴儿港式卤肉饭', '卤肉饭/大份卤肉饭', 10),
        food('简餐', '香扒饭/家常简餐')],
      [meal('幸运咖', '咖啡/拿铁', 6, '幸运咖'), food('精品小碗菜', '小碗菜/双拼小碗菜'), food('各地小吃', '小吃/小吃拼盘')],
      [{ ...food('就餐休憩区', '简餐/饮品'), unknown: true }],
    ],
  },
};
const cream = 0xfff5d9, steel = 0x64777d, timber = 0xb68456, dark = 0x203639;
const lamp = new T.MeshBasicMaterial({ color: 0xfff6d4 });
const coolPanel = new T.MeshBasicMaterial({color:0xcae1eb});
const glass = new T.MeshLambertMaterial({ color: 0x86b5c4, transparent: true, opacity: 0.32 });

function counter(g, spec, store, width) {
  if(store.firstPhoto){jingPhotoCounter(g,store,width);return;}
  const half = width / 2, accent = store.color || (store.photo ? '#50575d' :
    store.poi === '肯德基' ? '#9d2824' : spec.background);
  const label = store.unknown ? '简餐窗口' : (store.category ? '菜品 / ' : '') + store.title;
  box(g, spec.color, 0, 1.9, 2.48, width, 3.8, 0.16);
  box(g, cream, 0, 0.5, 0, width, 1, 1.04);
  box(g, spec.accent, 0, 0.2, -0.53, width, 0.16, 0.055);
  box(g, steel, 0, 1.02, 0, width, 0.09, 1.12);
  for (const side of [-1, 1]) {
    box(g, spec.color, side * (half - 0.05), 1.89, 0.95, 0.1, 3.78, 2.96);
    box(g, steel, side * (half - 0.17), 1.76, -0.45, 0.04, 1.38, 0.06);
    const u = side * 0.93;
    sign(g, side > 0 ? '点餐口' : '取餐口', u, 0.82, -0.54, 1.33, 0.29,
      '#fff', side > 0 ? '#98402b' : '#175e52');
    // Facing +Z, player-left is +X. White lane exits to the right.
    for (const flank of [-1, 1])
      box(g, side > 0 ? 0xb83631 : 0xfffdf6, u + flank * 0.84, 0.019, -2.5, 0.058, 0.012, 3.8);
    for (let k = 0; k < 3; k++)
      box(g, k % 2 ? 0xfffdf6 : 0xb83631, u, 0.019, -1.38 - k * 1.4, 1.66, 0.012, 0.065);
  }
  // Each stall is a recessed unit with a glazed service frontage and a
  // covered display. Keep the two customer lanes on the open aisle.
  box(g,cream,0,3.57,1.04,width,.18,3.04);
  for(const side of [-1,1]){
    box(g,spec.color,side*(half-.085),1.75,-.54,.14,3.56,.33);
    box(g,glass,side*(half-.72),1.79,-.55,1.13,1.23,.048);
  }
  box(g,glass,0,1.95,-.45,width-.34,.82,.04);
  box(g, steel, 0, 1.75, -0.46, 0.05, 1.36, 0.05);
  box(g, lamp, 0, 2.43, -0.33, width - 0.14, 0.05, 0.49);
  box(g, dark, 0, 2.98, -0.41, width, 1.08, 0.28);
  sign(g,label,0,3.04,-.56,width-.075,.91,'#fff',accent);
  const source=store.photo?'实拍店招':store.unknown?'游戏窗口':store.category?'菜品类别 · 非店名':
    store.poi?'地图地址 / 菜单为模拟':'游戏菜单';
  sign(g,source,0,2.48,-.602,width-.11,.23,'#f7edcc','#3a5154');
  box(g, lamp, 0, 2.1, -0.51, width - 0.47, 0.47, 0.09);
  sign(g, store.dishes.join('   /   '), 0, 2.1, -0.565, width - 0.55, 0.4, '#392f27', '#fff3d5');
  box(g, 0xb12c28, 0, 0.39, -0.55, 0.52, 0.7, 0.11);
  sign(g, '灭火器', 0, 0.49, -0.612, 0.45, 0.21, '#fff', '#b12c28');
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.5;
    box(g, cream, x, 1.12, 0.1, 0.47, 0.12, 0.58);
    box(g, [0x99b44d, 0xda653e, 0xffc252, 0x954927, 0xe2ac63][i + 2], x, 1.2, 0.1, 0.39, 0.08, 0.49);
  }
  box(g, dark, 1.55, 1.27, -0.27, 0.35, 0.41, 0.24);
  sign(g, '刷卡', 1.55, 1.32, -0.4, 0.32, 0.18, '#19281c', '#91e5cd');
}

function jingPhotoCounter(g,store,w) {
  const base=0xb89f77, front=0x3b5148, light=0xf8f4e9;
  box(g,0x7c8174,0,1.9,2.42,w,3.8,.14);
  box(g,base,0,.49,0,w,.98,1.06);
  box(g,0x403831,0,.07,-.537,w,.14,.041);
  for(const v of [.31,.56,.83])box(g,0x897253,0,v,-.538,w,.017,.042);
  box(g,light,0,1.0,0,w,.088,1.08);
  for(const u of [-w/2+.08,w/2-.08]){
    box(g,front,u,1.97,-.52,.15,3.5,.19);
    box(g,0x73746c,u,1.84,.98,.1,3.65,2.8);
  }
  box(g,glass,0,1.64,-.55,w-.26,.81,.047);
  box(g,front,0,1.21,-.57,w-.18,.046,.041);
  box(g,front,0,2.06,-.57,w-.18,.061,.045);
  box(g,0xd1c8b5,0,2.96,-.48,w,1.31,.24);
  sign(g,store.short,0,2.99,-.609,w-.19,.60,store.ink,store.color);
  sign(g,store.dishes.join(' / '),0,2.28,-.590,w-.25,.32,'#24392c','#ede9dc');
  if(store.no)sign(g,String(store.no),0,1.73,-.592,.48,.26,'#f4e2a8','#2c633b');
  for(let j=0;j<3;j++){
    const u=(j-1)*w*.20;
    box(g,0xddd6c6,u,1.06,-.27,.31,.07,.28);
    box(g,[0xc79055,0x6e874d,0xbc7a59][j],u,1.117,-.27,.25,.06,.22);
  }
  const du=Math.min(.93,w*.24);
  for(const side of [-1,1]){
    sign(g,side>0?'点餐':'取餐',side*du,.91,-.566,.62,.21,'#fff9e8',side>0?'#9c4839':'#346861');
    box(g,0xb6a352,side*du,.022,-1.68,du*.94,.014,.057);
  }
  // Warm edge cove and a suspended cool-white panel over the service aisle.
  box(g,light,0,3.62,-1.07,w,.082,1.33);
  box(g,lamp,0,3.578,-1.76,w,.027,.037);
  if((store.no||0)%2===0)box(g,coolPanel,0,3.574,-.97,w*.58,.026,.57);
}
function jingSlots(a,h){
  const side=(rows,u,start,end,rot)=>rows.map((store,i)=>{
    const width=(end-start)/rows.length;
    return {store,u,v:start+(i+.5)*width,rot,width};
  });
  return [
    ...side(jingWest,-a+2.62,-h+15,h-6,-Math.PI/2),
    ...side(jingEast,a-2.62,-h+18,-6,Math.PI/2),
    ...side(jingBrands,a-2.62,8,h-6,Math.PI/2),
  ];
}
function music(w, q, g, level, add, block) {
  const v = -q.b + 18;
  const p = group(g, -4.5, 0, v);
  box(p, dark, 0, 0.77, 0, 2.6, 1.54, 0.64);
  box(p, 0x111e22, 0, 1.56, 0, 2.72, 0.09, 0.75);
  box(p, 0xc99e56, 0, 1.07, -0.32, 2.4, 0.05, 0.04);
  for (let j = 0; j < 35; j++) {
    const x = (j - 17) * 0.07;
    box(p, cream, x, 0.9, -0.49, 0.065, 0.05, 0.41);
    if (![2, 6].includes(j % 7)) box(p, dark, x + 0.035, 0.94, -0.42, 0.041, 0.06, 0.25);
  }
  for (const s of [-1, 1]) box(p, dark, s * 0.55, 0.22, -1.25, 0.1, 0.44, 0.46);
  box(p, 0x874834, 0, 0.51, -1.25, 1.4, 0.15, 0.52);
  sign(p, '钢 琴', 0, 1.28, -0.34, 1.08, 0.25, '#f3cf7c', '#152228');
  block(-4.5, v, 2.65, 1);
  const piano = add(-4.5, v - 1.8, '钢琴 · 弹奏', 'piano');
  w.routes.push({ ...piano, name: '菁园 2F · 钢琴' });

  const screen = add(1, v - 2.6, '大屏幕 · 切换节目', 'screen', { channel: 0, radius: 3.3 });
  w.routes.push({ name: '菁园 2F · 大屏幕', x: screen.x, y: level, z: screen.z - 1.8 });
  const map = canvas(480, 180, () => {});
  box(g, dark, 1, 2, v, 7.7, 3.04, 0.22);
  put(g, new T.PlaneGeometry(7.42, 2.78), new T.MeshBasicMaterial({ map }), 1, 2, v - 0.12).rotation.y = Math.PI;
  block(1, v, 7.7, 0.24);
  let last = -1;
  w.anim.push((x, z, t) => {
    if (Math.abs(x - screen.x) > 48 || Math.abs(z - screen.z) > 48 ||
      Math.abs(w.eye - level) > 3.8 || last === Math.floor(t * 9)) return;
    last = Math.floor(t * 9);
    const { width, height } = map.image, c = map.image.getContext('2d');
    c.save();
    c.scale(width / 480, height / 180);
    c.fillStyle = screen.channel ? '#442835' : '#164852';
    c.fillRect(0, 0, 480, 180);
    c.fillStyle = '#ffce74';
    c.beginPath(); c.arc((t * 24) % 556 - 38, 80 - 24 * Math.sin(t), 33, 0, Math.PI * 2); c.fill();
    for (let j = 0; j < 38; j++) {
      const h = screen.channel ? 39 + 28 * Math.sin(t * 3 + j) : 26 + 14 * Math.cos(j / 2 + t);
      c.fillStyle = j % 2 ? '#49a496' : '#72c6b5';
      c.fillRect(13 * j, 180 - h, 11, h);
    }
    c.fillStyle = '#fff7e3';
    c.font = 'bold 28px Microsoft YaHei, sans-serif';
    c.fillText(screen.channel ? '午间音乐  /  PIANO' : '开元校园  /  菁园二楼', 28, 55);
    c.font = '18px Microsoft YaHei, sans-serif';
    c.fillText(screen.channel ? '钢琴在屏幕右侧，欢迎弹奏' : '光盘行动 · 餐后请回收餐盘', 28, 94);
    c.restore(); map.needsUpdate = true;
  });
}

function washrooms(g, q, add, block) {
  const z = -q.b + 5;
  for (const [i, name] of ['男', '女'].entries()) {
    const x = q.a - 4.5 - i * 6.6;
    const wall = (u, v, a, b) => {
      box(g, 0xd5e1de, x + u, 1.9, z + v, a, 3.8, b);
      block(x + u, z + v, a, b);
    };
    wall(0, 0, 6.6, 0.12);
    for (const s of [-1, 1]) {
      wall(3.3 * s, 3.8, 0.12, 7.6);
      wall(s * 2.2, 7.6, 2.2, 0.12);
    }
    sign(g, name + ' 卫 生 间', x, 2.83, z + 7.72, 2.55, 0.62, '#fff', i ? '#934757' : '#285c79', 0);
    sign(g, name + ' 卫 生 间 · 入口在背面', x, 2.51, z - 0.08, 3.45, 0.66);
    for (const s of [-1, 1]) {
      box(g, 0x597678, x + s * 1.21, 1.11, z + 1.33, 0.1, 2.2, 2.6);
      block(x + s * 1.21, z + 1.33, 0.1, 2.6);
    }
    box(g, cream, x, 0.32, z + 1.14, 0.74, 0.58, 0.95);
    box(g, steel, x, 0.63, z + 1.14, 0.5, 0.07, 0.67);
    box(g, cream, x, 0.66, z + 0.47, 0.78, 1.2, 0.27);
    block(x, z + 1.14, 0.8, 1.1);
    add(x, z + 2.35, name + '卫生间 · 冲水', 'flush', { radius: 1.3 });
    box(g, cream, x + 2.74, 0.86, z + 4.76, 0.95, 0.27, 2.8);
    box(g, 0x89b6bc, x + 2.69, 1, z + 4.76, 0.59, 0.04, 2.48);
    box(g, steel, x + 3.19, 1.86, z + 4.76, 0.12, 1.29, 2.78);
    box(g, 0xb8e3e9, x + 3.1, 1.86, z + 4.76, 0.07, 1.16, 2.63);
    for (const s of [-1, 1]) box(g, steel, x + 2.89, 1.16, z + 4.76 + s * 0.65, 0.42, 0.15, 0.09);
    block(x + 2.74, z + 4.76, 0.95, 2.8);
    add(x + 1.45, z + 4.76, name + '卫生间 · 洗手台与镜子', 'wash', {radius:1.78,wash:{
      standX:q.x+x+1.927,standZ:q.z+z+4.11,x:q.x+x+2.65,z:q.z+z+4.11,
      spoutH:1.185,basinH:1.017,yaw:Math.PI/2}});
  }
}

function tables(g, q, i, spec, add, block) {
  const { a, b, n } = q, jing = n === '菁园餐厅', jia = n === '嘉园餐厅';
  const ground=jing&&i===0, gallery = jing && i === 1, long = jia || gallery || ground;
  const wide = long ? 4.4 : 2.7;
  const lights = lamp.clone();
  lights.userData.on = true;
  if (gallery) {
    // Keep columns in the cross aisles, not through chairs or queue lanes.
    for (const side of [-1, 1]) for (const offset of [27.6, 42, 56.4, 70.8]) {
      const u = side * 13, v = -b + offset;
      box(g, 0x9e9e97, u, 1.94, v, 0.72, 3.88, 0.72);
      box(g, steel, u, 0.18, v, 0.79, 0.36, 0.79);
      block(u, v, 0.79, 0.79);
    }
    for (let j = 0; j < 21; j++)
      box(g, j % 5 === 0 ? lights : 0x875939, 0, 3.64, b - 0.47 - j * 0.33, a * 2 - 0.42, 0.15, 0.145);
  }
  if (jing && i === 2) {
    // Contract refers to a southern reception area; partition dimensions are illustrative.
    for (const s of [-1, 1]) {
      const v = b - 12.3;
      box(g, spec.color, s * 12, 1.88, b - 6.15, 0.16, 3.76, 12.3);
      block(s * 12, b - 6.15, 0.16, 12.3);
      for (const side of [-1, 1]) {
        box(g, 0xd2bd9b, s * 21 + side * 5.2, 1.88, v, 7.55, 3.76, 0.14);
        block(s * 21 + side * 5.2, v, 7.55, 0.14);
      }
      sign(g, '接待餐区', s * 21, 2.98, v - 0.1, 3.5, 0.65);
      cyl(g, spec.accent, s * 21, 0.79, b - 6, 2.22, 0.14);
      cyl(g, steel, s * 21, 0.39, b - 6, 0.49, 0.77);
      // Inscribed collision box leaves the diagonal chairs reachable.
      block(s * 21, b - 6, 3.4, 3.4);
      for (let j = 0; j < 8; j++) {
        const angle = j * Math.PI / 4, x = s * 21 + Math.sin(angle) * 3.48, z = b - 6 + Math.cos(angle) * 3.48;
        cyl(g, spec.color, x, 0.48, z, 0.4, 0.12, 8);
        cyl(g, steel, x, 0.23, z, 0.12, 0.46, 8);
        add(x,z,'接待餐区 · 就座用餐','seat',{lights,radius:1.65,chairX:q.x+x,chairZ:q.z+z,yaw:angle+Math.PI});
      }
      cyl(g, lights, s * 21, 3.38, b - 6, 0.87, 0.21);
    }
  }
  for (let row = 0, v = -b + (jing ? 24 : 19); v < b - 13; row++, v += jia ? 6.6 : 7.2) {
    for (let col = 0; col < (jing ? 3 : 4); col++) for (const s of [-1, 1]) {
      const u = s * (6.7 + col * (jia ? 9.1 : 7.8) + (row % 2 && !jia ? 1 : 0));
      if (Math.abs(u) > a - 4 || (jia && u>a-15 && v>-4 && v<16) ||
          (jing && u>a-12 && Math.abs(v)<4) || (ground && Math.abs(u)>a-8.25)) continue;
      const lounge = n === '乾园餐厅' && (i === 2 || col % 2);
      if (lounge) cyl(g, spec.accent, u, 0.79, v, 1.21, 0.13);
      else box(g, ground?timber:spec.accent, u, 0.79, v, wide, 0.13, 1.48);
      box(g, steel, u, 0.4, v, 0.46, 0.76, 0.67);
      block(u, v, lounge ? 2.1 : wide, 1.4);
      for (const side of [-1, 1]) {
        if(ground){
          box(g,timber,u,.48,v+side*1.33,4,.114,.48);
          for(const t of [-1,1])box(g,steel,u+t*1.69,.22,v+side*1.33,.068,.44,.15);
        }
        for (const dx of (ground ? [] : long ? [-1.37, 0, 1.37] : [-0.59, 0.59])) {
          const p = v + side * 1.33;
          box(g, gallery ? timber : spec.color, u + dx, 0.49, p, 0.65, 0.13, 0.59);
          box(g, steel, u + dx, 0.24, p, 0.16, 0.48, 0.18);
          box(g, gallery ? timber : spec.color, u + dx, 0.82, p + side * 0.28, 0.67, 0.6, 0.09);
        }
        const share=col===0 && side<0 && row===0;
        const chairX=u+(long?0:-.59),chairZ=v+side*1.33;
        const seat=add(chairX,v+1.78*side,share?'拼桌 · 和同学吃饭聊天':'餐桌 · 就座用餐',
          'seat',{lights,radius:2.65,share,chairX:q.x+chairX,chairZ:q.z+chairZ,yaw:side<0?0:Math.PI});
        if(share) {
          seat.friend={x:seat.chairX,y:q.y+4*i,z:q.z+v+1.33};
          (q.shared??=[]).push(seat);
          sign(g,'欢迎拼桌',u,1.09,v,1.03,.34,'#fffde4','#235e57');
          cyl(g,cream,chairX,.91,v+.45,.2,.08);
          cyl(g,0xdca759,chairX,.96,v+.45,.17,.05);
        }
      }
      cyl(g, steel, u, 3.59, v, 0.035, 0.82, 5);
      if (gallery) {
        cyl(g, 0x337654, u, 3.26, v, 0.44, 0.26, 10);
        for (const s of [-1, 1])
          cyl(g, lights, u + s * 1.5, 3.67, v, 0.97, 0.075, 3).rotation.y = s > 0 ? Math.PI : 0;
      }
      cyl(g, lights, u, 3.12, v, 0.33, 0.06, 8);
    }
  }
}

function services(w, q, i, g, add, block, match) {
  const v = -q.b + 9, lift = q.n === '乾园餐厅';
  const utility = (u, name, kind, h, color) => {
    box(g, color, u, h / 2, v, 2.48, h, 1.12);
    block(u, v, 2.48, 1.12);
    sign(g, name, u, h + 0.28, v - 0.59, 2.48, 0.5);
    sign(g, name, u, h + 0.28, v + 0.59, 2.48, 0.5, '#fff', '#153d43', 0);
    return add(u, v - 1.52, name, kind, { radius: 2.25 });
  };
  utility(6, '餐盘回收', 'return', 1.26, steel);
  for (let j = 0; j < 4; j++) box(g, cream, 6, 1.29 + 0.062 * j, v, 0.7, 0.045, 0.48);
  const basin=utility(10, '洗手池', 'wash', 0.92, cream);
  basin.wash={standX:q.x+9.37,standZ:q.z+v-.921,x:q.x+9.37,z:q.z+v-.185,
    spoutH:1.175,basinH:.968,yaw:0};
  box(g, 0x83acbe, 10, 0.94, v, 2.2, 0.05, 0.8);
  for (const s of [-1, 1]) box(g, steel, 10 + 0.63 * s, 1.1, v + 0.13, 0.12, 0.31, 0.28);
  box(g,steel,9.37,1.20,v-.053,.075,.057,.285);
  box(g,steel,9.37,1.188,v-.185,.075,.057,.064);
  utility(-6, '直饮水', 'drink', 1.85, cream);
  box(g, steel, -6, 1.09, v - 0.59, 1.9, 0.71, 0.07);
  for (const s of [-1, 1]) box(g, s === 1 ? 0xdb7053 : 0x3d83b5, -6 + s * 0.52, 1.34, v - 0.69, 0.15, 0.18, 0.25);
  if (lift) {
    const L=q.lifts[0];
    add(L.x-q.x,L.z-q.z-L.depth-1.7,'电梯 · '+(i+1)+'F','lift',{ q, radius:1.25 });
  }
  utility(-11, '宣传栏 · 楼层导览', 'directory', 2.45, timber).q = q;
  for (let j = -1; j <= 1; j++) box(g, cream, -11 + j * 0.72, 1.61, v - 0.59, 0.59, 1.08, 0.04);
  box(g, cream, 0, 3.34, -q.b + 4, 4.38, 0.74, 0.74);
  box(g, dark, 0, 3.25, -q.b + 3.61, 3.88, 0.2, 0.07);
  add(0, -q.b + 4, '空调 · 调节风速', 'fan', { speed: 1, radius: 1.35 });
  if (q.n === '菁园餐厅' && i === 1) {
    utility(-16, '饮料冰柜', 'retail', 2.2, steel);
    for (let j = 0; j < 4; j++) {
      box(g, cream, -16, 0.27 + j * 0.48, v - 0.62, 2.15, 0.05, 0.17);
      for (let k = -4; k <= 4; k++)
        cyl(g, k % 2 ? 0xcb3627 : 0x57a792, -16 + k * 0.226, 0.46 + j * 0.48, v - 0.61, 0.085, 0.31, 6);
    }
    box(g, glass, -16, 1.1, v - 0.74, 2.24, 2.1, 0.03);
    utility(-20, '调料台', 'condiment', 0.94, timber);
    for (let j = -3; j <= 3; j++)
      cyl(g, j % 2 ? 0xa53629 : cream, -20 + 0.3 * j, 1.06, v, 0.117, 0.25);
  }
  const jing = q.n === '菁园餐厅';
  if (!i && !lift) {
    const s = utility(-16, jing ? '科苑乐购超市' : '一卡通办理处', jing ? 'retail' : 'card', 1.45, steel);
    match(jing ? '科苑乐购' : '中国移动', s);
  }
}

// Exterior cues from the named 2025 后勤保障部 source photographs, matched
// by the visible tent labels, not the gallery order: info/1046/8564.htm.
// 菁园 E: 57B02; 嘉园 S: 3BEA4; 乾园 N: 476C0. Student media's
// 2024 entrance closeups (sohu.com/a/806495400_121124031) corroborate
// the upper grid, projecting names, and the pale fins at 乾园.
// The later player photos of 菁园 identify its panel and its rounded,
// 必胜客 end independently of the 2025 event crop. 东 face and the
// photographed left/right ordering are adapted to the existing game axes.
// Only photographed faces carry signature details. Depths and bay widths are
// game adaptations; do not infer a survey or change the door/physics plan.
const exterior = {
  菁园餐厅: { face: 'E', wall: 0xe3e0d7, trim: 0xf0eee5, sill: 0xbfc0b7, sash: 0x41574b, copper: 0x947051,
    glass: '#405f49', facadeGlass: ['#8eaa90','#567967','#385c4c','#496e5b','#2c493e'] },
  嘉园餐厅: { face: 'S', wall: 0xd7d9d1, trim: 0xf3f0e7, sill: 0xa8b3ab, sash: 0x455a58, copper: 0x8a7760, glass: '#285e57' },
  乾园餐厅: { face: 'N', wall: 0xe2e1d7, trim: 0xe8e6dc, sill: 0xadb1ae, sash: 0x38484c, copper: 0x7a5547, glass: '#284657' },
};
let cladding;
function appearance() {
  if (cladding) return cladding;
  // Paint references, never embed photos. Deterministic local pattern avoids
  // perturbing the game's shared random stream (traffic, trees and people).
  const ceramic = canvas(256, 256, (c, w, h) => {
    c.fillStyle = '#deded6'; c.fillRect(0, 0, w, h);
    for (let v = 0; v < 16; v++) for (let u = 0; u < 8; u++) {
      const f = (u * 23 + v * 37 + u * v * 3) % 13;
      const x = (u * w) / 8, y = (v * h) / 16;
      c.fillStyle = 'rgb(' + [216 + f, 216 + f, 210 + f].join(',') + ')';
      c.fillRect(x + .6, y + .6, w / 8 - 1.25, h / 16 - 1.25);
      c.fillStyle = '#ffffff27'; c.fillRect(x + 1, y + 1, w / 8 - 2, .85);
    }
  });
  const bronze = canvas(64, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#594239'); g.addColorStop(.45, '#876559'); g.addColorStop(1, '#664e45');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) {
      c.fillStyle = '#271f1970'; c.fillRect(0, j * h / 8, w, 1.25);
      c.fillStyle = '#c49a7e60'; c.fillRect(0, j * h / 8 + 1.25, w, 1);
    }
  });
  cladding = {
    tile: new T.MeshPhongMaterial({ map: ceramic, shininess: 15, specular: 0x444647 }),
    bronze: new T.MeshPhongMaterial({ map: bronze, shininess: 34, specular: 0x8a766a }),
  };
  return cladding;
}
const facePlane = new T.PlaneGeometry(1, 1);
function veneer(g, material, x, y, z, w, h, unitX, unitY) {
  const geom = facePlane.clone(), uv = geom.attributes.uv;
  for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * w / unitX, uv.getY(j) * h / unitY);
  const m = put(g, geom, material, x, y, z, w, h, 1);
  m.rotation.y = Math.PI;
  m.castShadow = false;
}
const reflection = new Map();
function glazing(profile, landmark = false) {
  const key=profile.glass + (landmark ? ':main' : ''), blue=profile===exterior.乾园餐厅;
  if (!reflection.has(key)) {
    const tex = canvas(64, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      const stops=landmark ? profile.facadeGlass || (blue ?
        ['#8bbdea','#376fa0','#204979','#25568a','#27486d'] :
        ['#95cace','#479aa6','#2b747b','#337d87','#215862']) :
        ['#bedfe0',profile.glass,'#2c524a','#345956','#162f34'];
      [0,.27,.64,.71,1].forEach((t,i)=>g.addColorStop(t,stops[i]));
      c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#d4f4f036';
      c.beginPath(); c.moveTo(0, h * .59); c.lineTo(w, h * .25); c.lineTo(w, h * .37); c.lineTo(0, h * .70); c.fill();
    });
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
    const m = new T.MeshPhongMaterial({ map: tex, transparent: !landmark, opacity: landmark ? 1 : .54, side: T.DoubleSide,
      depthWrite: landmark, shininess: 99, specular: 0x6ca1a4, emissive: 0x24423f, emissiveIntensity: .17 });
    m.forceSinglePass = true;
    reflection.set(key, m);
  }
  return reflection.get(key);
}
function windowRow(g, profile, u, y, z, width, height, count, cross = true, main = false) {
  const pitch = width / count, bar = Math.min(.075, pitch * .19);
  for (let j = 0; j < count; j++) {
    const x = u - width / 2 + (j + .5) * pitch;
    const m = put(g, facePlane, glazing(profile, main), x, y, z + .075, pitch - bar, height - bar, 1);
    m.castShadow = false;
    m.receiveShadow = false;
  }
  for (let j = 0; j <= count; j++) box(g, profile.sash, u-width/2+j*pitch, y, z, bar, height, .15);
  for (const s of [-1, 1]) box(g, profile.sash, u, y + s*(height-.05)/2, z, width + bar, .065, .15);
  if (cross) box(g, profile.sash, u, y+.29*height, z, width, .06, .145);
}
function panelBand(g, profile, u, y, length, height, depth, textured) {
  box(g, profile.wall, u, y, 0, length, height, depth);
  if (textured) veneer(g, appearance().tile, u, y, -depth/2-.006, length, height, 2.0, 2.0);
}
function exteriorBay(g, profile, u, width, y, flagship) {
  if (width < .05) return;
  const qian = profile === exterior.乾园餐厅;
  const n = Math.max(1, Math.round(width / (qian ? 6.6 : 6.1)));
  panelBand(g, profile, u, y+.47, width, .94, .27, flagship || y===0);
  panelBand(g, profile, u, y+3.52, width, .96, .31, flagship);
  const pitch = width / n;
  for (let j=0; j<n; j++) {
    const c = u - width/2 + (j+.5)*pitch, pier = Math.min(pitch*.25, qian ? .57 : .76), span = pitch-pier;
    windowRow(g, profile, c, y+1.99, -.012, span, 2.12, Math.max(1,Math.round(span/1.08)));
    // Recessed glass, real jambs and a narrow shadow line under a precast sill.
    for (const s of [-1,1]) box(g, profile.wall, c+s*(pitch/2-pier/4),y+2.04,.016,pier/2,2.35,.42);
    box(g, profile.sill, c, y+.93, -.103, span+.045, .105, .392);
    box(g, profile.sash, c, y+3.048, -.091, span, .05, .345);
  }
}
// Rounded visual end, wholly above standing height. Its cream slab edges
// tie back to the original rectangular shell; the horizontal ellipse does
// not add a walkable footprint, hidden wall, entrance or indoor shop.
function diningRoundedEnd(g, profile, half, width, y, jing) {
  const centre=-half+width/2, depth=jing?2.25:1.37, segments=jing?20:16;
  const points=Array.from({length:segments+1},(_,i)=>{
    const t=Math.PI*(1-i/segments);
    return [centre+width/2*Math.cos(t),-.12-depth*Math.sin(t)];
  });
  for(let j=0;j<segments;j++){
    const [u,z]=points[j], [v,t]=points[j+1], len=Math.hypot(v-u,t-z);
    const p=group(g,(u+v)/2,y,(z+t)/2,-Math.atan2(t-z,v-u));
    box(p,profile.trim,0,.485,0,len+.07,.97,.26);
    windowRow(p,profile,0,2.01,0,len+.018,2.16,1,false,jing);
    box(p,profile.trim,0,3.56,0,len+.074,.88,.3);
  }
}
function jingStairTower(g, profile, half, width, y) {
  const u=half-width/2, sill=y+.42;
  // Solid plaster sides are visually wider than the recessed stair glazing;
  // this is an exterior reference and does not claim a new usable staircase.
  for(const sign of [-1,1]) box(g, profile.trim,u+sign*width*.403,y+2,-.1,width*.194,4,.51);
  box(g, profile.trim,u,sill,-.11,width,.84,.54);
  box(g, profile.trim,u,y+3.44,-.11,width,1.12,.54);
  const glazing=width*.62;
  windowRow(g,profile,u,y+1.9,-.289,glazing,2.14,Math.max(3,Math.round(glazing/.95)),true,true);
  box(g,profile.sill,u,y+.845,-.26,glazing+.08,.095,.36);
}
function jingSouthFront(g, q, profile) {
  const d=q.entries.find(e=>e.face==='S');
  if(!d) return;
  // Separate south entrance in the player's photo: dark bronze and a shallow
  // metal lintel, not the east plaza brand fascia. The visual glazed incline
  // is fitted against the existing solid wing; the real playable escalator
  // remains just inside the existing south door.
  const w=Math.min(q.a*.85,2*d.half+1.35);
  box(g, 0x716052,0,4.16,-.45,w,.35,.83);
  box(g, 0xaaa399,0,4.364,-.47,w+.06,.075,.91);
  sign(g,'菁 园 餐 厅',0,4.19,-.88,w*.78,.46,'#bc6558',null);

  const lo=-q.a+.34, hi=-d.half-.68, length=Math.min(10.3,hi-lo);
  if(length<3.5) return;
  const u=hi-length*.5, depth=-.36, width=length*.96;
  box(g,0x79868a,u,1.19,depth,width,2.38,.23);
  box(g,0xabb1b1,u,2.375,depth-.05,width,.10,.29);
  // Apparent rise and glazing framework, independently of the play route.
  windowRow(g,profile,u,4.63,depth-.12,width,4.2,Math.max(4,Math.round(width/1.26)),false);
  const diagonal=-Math.atan(3.0/width);
  for(const h of [3.12,4.24])
    box(g,0x3e4b4c,u,h,depth-.25,Math.hypot(width,3.0),.12,.17).rotation.z=diagonal;
  box(g,0xa5adaf,u,6.77,depth-.11,width+.19,.32,.43);
  sign(g,'时 尚 餐 厅',u,6.78,depth-.35,width*.67,.4,'#695149',null);
}
function diningFacade(w, facade, q, entrance) {
  const { a, b, n } = q, profile = exterior[n], { tile, bronze } = appearance();
  const face = {
    N: { root: group(facade,0,0,-b), half:a },
    S: { root: group(facade,0,0,b,Math.PI), half:a },
    E: { root: group(facade,a,0,0,-Math.PI/2), half:b },
    W: { root: group(facade,-a,0,0,Math.PI/2), half:b },
  };
  // frontageWalls alone defines the openings, thresholds, collision, and routes.
  // Every ground-floor mesh below is clipped to its original solid intervals.
  frontageWalls(w,facade,q,entrance,(u,v,A,B)=>{
    const side=A===.2, key=side?(u>0?'E':'W'):(v>0?'S':'N');
    const along=side?(u>0?v:-v):(v>0?-u:u);
    const g=face[key].root;
    exteriorBay(g,profile,along,side?B:A,0,key===profile.face);
    if (key !== profile.face) return;
    const width=side?B:A;
    if (width<.45) return;
    if (n==='乾园餐厅') {
      // Clamp the bronze jambs to each solid interval. In the compressed
      // game footprint the west doorway is nearer the central one than in the photo.
      const half=q.entries.find(d=>d.face==='N'&&d.name==='北门')?.half??3.25;
      for (const s of [-1,1]) {
        const desired=s*(half+2.06), lo=Math.max(along-width/2+.04,desired-1.91),
          hi=Math.min(along+width/2-.04,desired+1.91);
        if(hi-lo<.12) continue;
        const c=(lo+hi)/2;
        box(g,profile.copper,c,1.87,-.212,hi-lo,3.74,.23);
        veneer(g,bronze,c,1.87,-.332,hi-lo,3.74,3.8,3.6);
      }
    } else {
      // Plaza photo shows projecting piers and bronze-tone window jambs.
      const ps=Math.max(1,Math.round(width/8));
      for(let j=0; j<ps; j++){
        const c=along-width/2+(j+.5)*width/ps;
        box(g, profile.trim, c, 1.81,-.22,.39,3.62,.48);
        if(n==='菁园餐厅') for(const s of [-1,1])
          box(g, profile.copper,c+s*.255,1.92,-.209,.10,3.14,.172);
      }
    }
  });
  for(const [key,{root:g,half}] of Object.entries(face)) {
    const main=key===profile.face, jing=main&&n==='菁园餐厅', curve=jing||main&&n==='嘉园餐厅';
    // local negative x is the viewer's right on this exterior.
    const cap=jing?Math.min(16.2,half*.48):curve?Math.min(8.6,half*.36):0;
    const tower=jing?Math.min(9.4,half*.38):0;
    for (const y of [4,8]) {
      const exit=key==='S'&&y===4?q.southDeck:key==='W'&&q.decks?.find(d=>d.rise===y);
      if(exit){
        const mid=-exit.v;
        for(const [lo,hi] of [[-half+cap,mid-1.6],[mid+1.6,half]])
          exteriorBay(g,profile,(lo+hi)/2,hi-lo,y,false);
        for(const s of [-1,1])box(g,profile.sash,mid+s*1.6,y+1.5,0,.13,3,.39);
        box(g,profile.wall,mid,y+3.5,0,3.25,1,.4);
        sign(g,(1+y/4)+'F  '+n,mid,y+2.78,-.23,3.13,.44,'#fff','#215c5f');
      }else exteriorBay(g,profile,(cap-tower)/2,2*half-cap-tower,y,main);
      if(curve) diningRoundedEnd(g,profile,half,cap,y,jing);
      if(jing) jingStairTower(g,profile,half,tower,y);
    }
    box(g, profile.trim,0,12.06,-.145,2*half+.38,.19,.54);
    box(g, profile.sill,0,11.91,-.27,2*half+.42,.07,.16);
    if(n==='菁园餐厅'&&key==='S') jingSouthFront(g,q,profile);
    if (!main) continue;
    const canopy = n==='乾园餐厅' ? 2.85 : 2.45, span=2*half-.34;
    const gap=q.southDeck?.v;
    const pieces=gap?[[-span/2,-gap-1.56],[-gap+1.56,span/2]]:[[-span/2,span/2]];
    for(const [left,right] of pieces){
      const c=(left+right)/2,len=right-left;
      box(g,profile.trim,c,4.2,-canopy*.47,len,.67,canopy);
    box(g,n==='乾园餐厅'?profile.copper:profile.sill,c,3.867,-canopy*.47,len-.09,.08,canopy-.105);
    box(g,profile.sill,c,4.53,-canopy*.98,len,.06,.11);
    }
    const panelWidth=jing ? Math.min(29,2*half-cap-tower-.48) : Math.min(n==='乾园餐厅'?32:29,half*1.13);
    // The prominent gridded blue-green slab sits proud of the wings.
    // Use original mirrored-glass tones, never the actual image as a texture.
    const mainU=jing?(cap-tower)/2:curve?Math.min(2.2,cap*.23):0, panelZ = -.55;
    box(g,profile.sash,mainU,8.31,panelZ+.21,panelWidth+.21,7.75,.29);
    windowRow(g,profile,mainU,8.32,panelZ-.18,panelWidth,7.65,Math.max(7,Math.round(panelWidth/1.27)),false,true);
    for(let j=1;j<=4;j++)
      box(g,profile.sash,mainU,4.483+7.65*j/5,panelZ-.18,panelWidth,.057,.135);
    if(n==='乾园餐厅'){
      for (const s of [-1,1]) for(let j=0;j<3;j++)
        box(g,profile.trim,s*panelWidth*(.27+j*.077),8.43,panelZ-.35,.262,7.64,.63);
      veneer(g,tile,0,4.239,-canopy*.97-.011,span,.64,1.8,1.4);
      sign(g,'乾 园 餐 厅',.03,4.246,-canopy*.98-.09,8.6,.67,'#6f5531',null);
      sign(g,'乾 园 餐 厅',0,4.268,-canopy*.98-.153,8.6,.67,'#efcf82',null);
    } else {
      // The small depth offset plus an original bevel/shadow color lets the
      // individual red facade letters remain distinct instead of a signboard.
      const title=[...n].join('  '), width=panelWidth*.76;
      sign(g,title,mainU+.07,8.08,panelZ-.192,width,1.57,'#703626',null);
      sign(g,title,mainU,8.15,panelZ-.260,width,1.57,jing?'#bf4239':'#b94a41',null);
      if(jing){
        // The photo establishes the first-floor exterior sign only. Its
        // photographed opening and stall number are not added to the game.
        const u=-half+cap/2, w=Math.min(5.5,cap*.83);
        box(g,profile.trim,u,4.19,-2.475,w+.17,.52,.31);
        sign(g,'必胜客',u+.03,4.18,-2.644,w,.53,'#84322d',null);
        sign(g,'必胜客',u,4.23,-2.696,w,.53,'#c83d39',null);
      }
      // Continuous narrow railing picked out against the blue-green panes.
      for(const [left,right] of pieces){
      const depth=-canopy*.86, intervals=Math.max(3,Math.round((right-left)/2.55));
      for (const y of [4.69,4.98,5.26]) box(g,profile.sash,(left+right)/2,y,depth,right-left,.038,.047);
      for (let j=0;j<=intervals;j++)
        box(g,profile.sash,left+j*(right-left)/intervals,4.91,depth,.047,.74,.047);
      }
    }
  }
  box(facade, profile.wall,0,12.13,0,2*a+.55,.26,2*b+.55);
}

export function dining(w, b, entrance) {
  const n = b.name, spec = halls[n];
  if (!spec) return false;
  const [l, f, r, d] = b.rect, a = (r - l) / 2, h = (d - f) / 2;
  const x = l + a, z = f + h, y = b.level;
  const q = { x, y, z, n, a, b: h, counters: [], publicDoorSizes: true };
  const jing = n === '菁园餐厅', jia = n === '嘉园餐厅';
  b.h = 12;
  w.zones.push(q);
  const facade = group(w.scene, x, y, z);
  if(n==='乾园餐厅') westInclines(w,q);
  if(jia)southIncline(w,q);
  diningFacade(w, facade, q, entrance);
  qianRoofM7(facade, q);
  if (n === "乾园餐厅") b.roofLabelLift = .86;
  q.tile = new T.MeshPhongMaterial({ map: surface('#eee9e1', 64, 64, 4), shininess: 68, specular: 0x71716a });
  const stairU=jia?a-7.2:-a+3.6, stairV=jia?3:-h+6;
  if (!jing && !jia) {
    cabin(w,q,-a+22,-h+9,[y,y+4,y+8]);
    escalator(w,q,'西北门',-a+14.8,-h+5.2,1);
    escalator(w,q,'室内',-a+18,-h+13.2,-1,1);
  }
  if(jia) escalator(w,q,'东门',a-11,3,1);
  else escalator(w,q,'南门',q.entries.find(d=>d.name==='南门').u,h-7.4,-1);
  stairs(w,q,3,4,stairU,stairV,8);
  w.routes.push({name:n+' · 步行楼梯',x:x+stairU,y,z:z+stairV-1.6});
  // High and low bounds avoid invisible upstairs furniture downstairs.
  const match = (prefix, point) => {
    const poi = w.pois.find(p => !p.front && p.name.startsWith(prefix) &&
      (p.zone === (jing ? 'second' : jia ? 'jia' : 'qian') || p.address?.includes(n)));
    if (!poi) return;
    poi.front = true;
    w.stops.push({ name: poi.name, x: point.x, y: point.y, z: point.z, poi, service: point });
  };

  box(facade, 0x9a958d, 0, -0.63, 0, 2 * a, 0.86, h * 2);
  for (let i = 0; i < 3; i++) {
    const level = y + 4 * i;
    const g = group(w.scene, x, level, z);
    const add = (u, v, name, kind, data) =>
      station(w, x + u, level, z + v, name, kind, { site: n, floor: i + 1, ...data });
    const block = (u, v, A, B) => w.block(x + u, z + v, A, B, level + 3.5, level - 0.43);
    for (const s of [-1, 1]) {
      box(g, spec.color, s * 2.8, 0.022, 0, 0.12, 0.024, 2 * h);
    }
    const stores = spec.levels[i];
    const banner = n + '  /  ' + (i + 1) + 'F    ← 卫生间  ·  就餐 ↑  ·  楼梯 →';
    sign(g, banner, 0, 3.35, -h + 12.25, 10.4, 0.76, '#fff9db', spec.background);
    sign(g, stores === photoRow ? '餐厅窗口 · 实拍店招' :
      stores===jingGround ? '一楼实拍招牌 · 东西分区 · 菜单和价格为游戏示意' : '餐厅窗口', 0, 2.76, -h + 12.25, 10.4, 0.43, '#ffeecf', '#374247');
    const baseWidth=Math.min(8,(2*a-1.2)/stores.length), split=Math.ceil(stores.length/2);
    const slots=stores===jingGround ? jingSlots(a,h) : stores.map((store,j)=>({
      store,width:baseWidth,rot:0,v:h-2.76,
      u:i ? ((stores.length-1)/2-j)*baseWidth :
        j<split ? 4+(split-j-.5)*baseWidth : -4-(j-split+.5)*baseWidth,
    }));
    for(const [j,{store,width,rot,u,v}] of slots.entries()){
      const si=Math.sin(rot),co=Math.cos(rot), flipped=Math.abs(si)>.5;
      const local=(dx,dz)=>[u+dx*co+dz*si,v-dx*si+dz*co];
      const du=store.firstPhoto?Math.min(.93,width*.24):.93;
      const reach=store.firstPhoto?1.42:1.97;
      counter(group(g,u,0,v,rot),spec,store,width);
      block(...local(0,.98),flipped?3.14:width,flipped?width:3.14);
      const title=(store.unknown?'简餐窗口':store.title)+' · 选餐';
      const data={store,yaw:rot,radius:store.firstPhoto?1.05:2.3};
      const point=add(...local(du,-reach),title,'food',data);
      const pickup=add(...local(-du,-reach),store.title+' · 取餐','pickup',data);
      point.pickup=pickup;
      const [cu,cv]=local(-.47,1.17);
      q.counters.push({x:x+cu,y:level,z:z+cv,point});
      if(store.poi)match(store.poi,point);
      if(j===0 || (stores===jingGround && j===jingWest.length))w.routes.push({
        name:n+' '+(i+1)+'F · '+(stores===jingGround?(j===0?'西侧 · ':'东侧 · '):'')+
          (store.unknown?'就餐休憩区':store.title),x:point.x,y:level,z:point.z});
    }
    washrooms(g, q, add, block);
    services(w, q, i, g, add, block, match);
    if (jing && i === 1) music(w, q, g, level, add, block);
    tables(g, q, i, spec, add, block);
    bake(g);
    Object.assign(g.userData, { floor: level, range: 3.85 });
    w.chunks.push([g, x, z, Math.max(a, h) + 48]);
  }
  // Indoor pins without a reliable storey go to an explicitly labelled guide,
  // never to a fabricated kiosk embedded in an upstairs queue.
  for (const poi of w.pois) {
    if (poi.front || poi.x < l || poi.x > r || poi.z < f || poi.z > d ||
        !['qian', 'jia', 'second'].includes(poi.zone)) continue;
    poi.front = true;
    const name = poi.name;
    w.stops.push({ name, x: x - 11, z: f + 7.48, y, poi, directory: true,
      enter: () => w.message(name + '，此处为导览栏') });
  }
  bake(facade);
  w.chunks.push([facade, x, z, 420]);
  return true;
}
