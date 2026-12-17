import { T, box, group, bake, sign, put, canvas, cyl, surface, glaze } from './kit.js';
import { frontageWalls, escalator } from './portals.js';
import { cabin } from './lifts.js';
import { station, stairs } from './venues.js';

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
const halls = {
  菁园餐厅: {
    color: 0x477169, background: '#194f4a', accent: 0xd5ab64,
    levels: [
      [meal('肯德基 · 37号', '炸鸡/汉堡', 12, '肯德基'), meal('蓓姐姐麻辣烫', '麻辣烫/素菜麻辣烫', 10),
        food('面食', '大盘鸡拌面/面食'), food('家常快餐', '快餐/粥')],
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
const glass = new T.MeshLambertMaterial({ color: 0x86b5c4, transparent: true, opacity: 0.32 });

function counter(g, spec, store, width) {
  const half = width / 2, accent = store.color || (store.photo ? '#50575d' :
    store.poi === '肯德基' ? '#9d2824' : spec.background);
  const label = store.unknown ? '模拟简餐 · 档口待核实' : (store.category ? '菜品 / ' : '') + store.title;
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
  const source=store.photo?'实拍清单 · 门面位置待核':store.unknown?'店名待核实':store.category?'菜品类别 · 非店名':
    store.poi?'地图地址 / 菜单为模拟':'资料所载 · 实际营业待核实';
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
    add(x + 1.45, z + 4.76, name + '卫生间 · 洗手台与镜子', 'wash', { radius: 1.78 });
  }
}

function tables(g, q, i, spec, add, block) {
  const { a, b, n } = q, jing = n === '菁园餐厅', jia = n === '嘉园餐厅';
  const gallery = jing && i === 1, long = jia || gallery;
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
          (jing && u>a-12 && Math.abs(v)<4)) continue;
      const lounge = n === '乾园餐厅' && (i === 2 || col % 2);
      if (lounge) cyl(g, spec.accent, u, 0.79, v, 1.21, 0.13);
      else box(g, spec.accent, u, 0.79, v, wide, 0.13, 1.48);
      box(g, steel, u, 0.4, v, 0.46, 0.76, 0.67);
      block(u, v, lounge ? 2.1 : wide, 1.4);
      for (const side of [-1, 1]) {
        for (const dx of (long ? [-1.37, 0, 1.37] : [-0.59, 0.59])) {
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
  utility(10, '洗手池', 'wash', 0.92, cream);
  box(g, 0x83acbe, 10, 0.94, v, 2.2, 0.05, 0.8);
  for (const s of [-1, 1]) box(g, steel, 10 + 0.63 * s, 1.1, v + 0.13, 0.12, 0.31, 0.28);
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
  frontageWalls(w,facade,q,entrance,(u,v,A,B)=>{
    const side=A===.2;
    box(facade,spec.color,u,.49,v,side?.35:A,1,side?B:.36);
    glaze(facade,u,2.23,v,side?.13:A,2.54,side?B:.11,{frame:0x526870,divisions:Math.max(A,B)/4.25});
  });
  q.tile = new T.MeshPhongMaterial({ map: surface('#eee9e1', 64, 64, 4), shininess: 68, specular: 0x71716a });
  const stairU=jia?a-7.2:-a+3.6, stairV=jia?3:-h+6;
  if (!jing && !jia) {
    cabin(w,q,-a+22,-h+9,[y,y+4,y+8]);
    escalator(w,q,'西北门',-a+14.8,-h+5.2,1);
    escalator(w,q,'室内',-a+18,-h+13.2,-1,1);
  }
  if(jia) escalator(w,q,'东门',a-11,3,1);
  else escalator(w,q,'南门',0,h-7.4,-1);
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

  box(facade, spec.color, 0, 12.13, 0, 2 * a + 0.7, 0.26, 2 * h + 0.7);
  box(facade, 0x9a958d, 0, -0.63, 0, 2 * a, 0.86, h * 2);
  for (let i = 0; i < 3; i++) {
    const level = y + 4 * i;
    const g = group(w.scene, x, level, z);
    const add = (u, v, name, kind, data) =>
      station(w, x + u, level, z + v, name, kind, { site: n, floor: i + 1, ...data });
    const block = (u, v, A, B) => w.block(x + u, z + v, A, B, level + 3.5, level - 0.43);
    for (const s of [-1, 1]) {
      if(i) {
        box(facade,spec.color,0,4*i+.49,s*h,a*2,1,.36);
        glaze(facade,0,4*i+2.24,s*h,a*2,2.5,.11,{frame:0x526870,divisions:2*a/4.25});
        box(facade,spec.color,s*a,4*i+.48,0,.35,1,h*2);
        glaze(facade,s*a,4*i+2.23,0,.13,2.54,h*2,{frame:0x526870,divisions:2*h/4.25});
        for(let j=-a;j<=a;j+=4.4) box(facade,cream,j,4*i+2,s*h,.35,4,.44);
        for(let j=-h;j<=h;j+=5.3) box(facade,cream,s*a,4*i+2,j,.43,4,.31);
      }
      box(facade,cream,0,4*i+3.73,s*h,2*a,.56,.51);
      box(facade,cream,s*a,4*i+3.73,0,.44,.55,h*2);
      box(g, spec.color, s * 2.8, 0.022, 0, 0.12, 0.024, 2 * h);
    }
    const stores = spec.levels[i];
    const banner = n + '  /  ' + (i + 1) + 'F    ← 卫生间  ·  就餐 ↑  ·  楼梯 →';
    sign(g, banner, 0, 3.35, -h + 12.25, 10.4, 0.76, '#fff9db', spec.background);
    sign(g, stores === photoRow ? '按实拍清单还原 · 灰牌配色、顺序与实际位置待核实' :
      '餐区布局示意 · 档口现况与位置待核实', 0, 2.76, -h + 12.25, 10.4, 0.43, '#ffeecf', '#374247');
    const width = Math.min(8, (2 * a - 1.2) / stores.length);
    // Keep a true ground-level aisle through the southern counter wall.
    // The photographed upstairs run remains continuous, in its original order.
    for (const [j, store] of stores.entries()) {
      const split=Math.ceil(stores.length/2);
      const u=i ? ((stores.length-1)/2-j)*width :
        j<split ? 4+(split-j-.5)*width : -4-(j-split+.5)*width;
      const v = h - 2.76;
      counter(group(g, u, 0, v), spec, store, width);
      block(u, v + 0.98, width, 3.14);
      const title = (store.unknown ? '模拟简餐 · 档口待核实' : store.title) + ' · 选餐';
      const point = add(u + 0.93, v - 1.97, title, 'food', { store, radius: 2.3 });
      const pickup = add(u - 0.93, v - 1.97, store.title + ' · 取餐', 'pickup', { store, radius: 2.3 });
      point.pickup = pickup;
      q.counters.push({ x: x + u - 0.47, y: level, z: z + v + 1.17, point });
      if (store.poi) match(store.poi, point);
      if (j === 0) w.routes.push({ name: n + ' ' + (i + 1) + 'F · ' +
        (store.unknown ? '就餐休憩区' : store.title), x: point.x, y: level, z: point.z });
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
    const name = poi.name + ' · 位置待核实';
    w.stops.push({ name, x: x - 11, z: f + 7.48, y, poi, directory: true,
      enter: () => w.message(name + '，此处为导览栏') });
  }
  bake(facade);
  w.chunks.push([facade, x, z, 420]);
  return true;
}
