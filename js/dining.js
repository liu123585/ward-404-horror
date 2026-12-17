import { T, box, group, bake, sign, put, canvas, cyl } from './kit.js';
import { station, stairs } from './venues.js';

// Source keys and the distinction between a sign, a food category and an
// unknown tenant are documented in 餐厅窗口核实-dot.md. Prices are game values.
const meal = (title, dishes, price, poi) => ({ title, dishes: dishes.split('/'), price, poi });
const food = (title, dishes) => ({ ...meal(title, dishes, 8), category: true });
const halls = {
  菁园餐厅: {
    color: 0x477169, background: '#194f4a', accent: 0xd5ab64,
    levels: [
      [meal('肯德基 · 37号', '炸鸡/汉堡', 12, '肯德基'), meal('蓓姐姐麻辣烫', '麻辣烫/素菜麻辣烫', 10),
        food('面食', '大盘鸡拌面/面食'), food('家常快餐', '快餐/粥')],
      [meal('姚嫂牛肉米线', '牛肉米线/米线', 10), meal('雅香楼大包子', '包子/双份包子', 4),
        meal('四季轻食', '轻食/轻食套餐', 10), food('广式煲仔饭', '煲仔饭/煲仔饭配饮品')],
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

function counter(g, spec, store) {
  box(g, spec.color, 0, 1.95, 2.25, 7.6, 3.9, 0.2);
  box(g, cream, 0, 0.5, 0, 7.5, 1, 1.04);
  box(g, spec.accent, 0, 0.2, -0.53, 7.5, 0.16, 0.07);
  box(g, steel, 0, 1.02, 0, 7.6, 0.09, 1.12);
  for (const s of [-1, 1]) {
    box(g, spec.color, s * 3.71, 1.92, 0.92, 0.17, 3.82, 2.82);
    box(g, steel, s * 1.92, 1.48, -0.39, 0.035, 0.88, 0.04);
  }
  box(g, glass, 0, 1.65, -0.4, 3.84, 0.54, 0.04);
  box(g, lamp, 0, 1.94, -0.08, 3.9, 0.05, 0.66);
  const label = store.unknown ? '模拟简餐 · 档口待核实' : (store.category ? '菜品 / ' : '') + store.title;
  sign(g, label, 0, 2.95, -0.57, 7.6, 0.96, '#fff9db', store.poi === '肯德基' ? '#9d2824' : spec.background);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.75;
    box(g, cream, x, 1.12, 0, 0.69, 0.12, 0.64);
    box(g, [0x99b44d, 0xda653e, 0xffc252, 0x954927, 0xe2ac63][i + 2], x, 1.2, 0, 0.57, 0.08, 0.52);
  }
  box(g, dark, 2.71, 1.29, -0.21, 0.46, 0.45, 0.25);
  box(g, 0x8be7c6, 2.71, 1.32, -0.35, 0.37, 0.26, 0.04);
  sign(g, '刷卡', 2.71, 1.33, -0.38, 0.33, 0.17);
  sign(g, store.dishes.join('  /  '), -2.78, 1.57, -0.26, 1.55, 0.61, '#303a31', '#fff1cc');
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
  const wide = jia ? 4.4 : 2.7;
  const lights = lamp.clone();
  lights.userData.on = true;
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
        add(x, z, '接待餐区 · 就座用餐', 'seat', { lights, radius: 1.65 });
      }
      cyl(g, lights, s * 21, 3.38, b - 6, 0.87, 0.21);
    }
  }
  for (let row = 0, v = -b + (jing ? 24 : 19); v < b - 13; row++, v += jia ? 6.6 : 7.2) {
    for (let col = 0; col < (jing ? 3 : 4); col++) for (const s of [-1, 1]) {
      const u = s * (6.7 + col * (jia ? 9.1 : 7.8) + (row % 2 && !jia ? 1 : 0));
      if (Math.abs(u) > a - 4) continue;
      const lounge = n === '乾园餐厅' && (i === 2 || col % 2);
      if (lounge) cyl(g, spec.accent, u, 0.79, v, 1.21, 0.13);
      else box(g, spec.accent, u, 0.79, v, wide, 0.13, 1.48);
      box(g, steel, u, 0.4, v, 0.46, 0.76, 0.67);
      block(u, v, lounge ? 2.1 : wide, 1.4);
      for (const side of [-1, 1]) {
        for (const dx of (jia ? [-1.37, 0, 1.37] : [-0.59, 0.59])) {
          const p = v + side * 1.33;
          box(g, spec.color, u + dx, 0.49, p, 0.65, 0.13, 0.59);
          box(g, steel, u + dx, 0.24, p, 0.16, 0.48, 0.18);
          box(g, spec.color, u + dx, 0.82, p + side * 0.28, 0.67, 0.6, 0.09);
        }
        add(u, v + 1.78 * side, '餐桌 · 就座用餐', 'seat', { lights, radius: 2.65 });
      }
      cyl(g, steel, u, 3.59, v, 0.035, 0.82, 5);
      cyl(g, lights, u, 3.18, v, 0.33, 0.15, 8);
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
    const u = -q.a + 13;
    utility(u, '电梯 · ' + (i + 1) + 'F', 'lift', 3.06, dark).q = q;
    for (const s of [-1, 1]) box(g, steel, u + s * 0.54, 1.41, v - 0.57, 1.05, 2.82, 0.08);
  }
  utility(-11, '宣传栏 · 楼层导览', 'directory', 2.45, timber).q = q;
  for (let j = -1; j <= 1; j++) box(g, cream, -11 + j * 0.72, 1.61, v - 0.59, 0.59, 1.08, 0.04);
  box(g, cream, 0, 3.34, -q.b + 4, 4.38, 0.74, 0.74);
  box(g, dark, 0, 3.25, -q.b + 3.61, 3.88, 0.2, 0.07);
  add(0, -q.b + 4, '空调 · 调节风速', 'fan', { speed: 1, radius: 1.35 });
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
  const q = { x, y, z, n, a, b: h, counters: [] };
  const jing = n === '菁园餐厅', jia = n === '嘉园餐厅';
  b.h = 12;
  w.zones.push(q);
  w.routes.push({ name: n, x, z: f - 4 });
  const facade = group(w.scene, x, y, z);
  entrance(w, facade, 0, -h, n);
  stairs(w, q, 3, 4, -a + 4, -h + 6, 8);
  w.routes.push({ name: n + ' · 楼梯', x: x - a + 5.35, z: f + 4.4 });
  // High and low bounds avoid invisible upstairs furniture downstairs.
  const match = (prefix, point) => {
    const poi = w.pois.find(p => !p.front && p.name.startsWith(prefix) &&
      (p.zone === (jing ? 'second' : jia ? 'jia' : 'qian') || p.address?.includes(n)));
    if (!poi) return;
    poi.front = true;
    w.stops.push({ name: poi.name, x: point.x, y: point.y, z: point.z, poi, service: point });
  };
  for (const side of [-1, 1]) {
    w.block(x + side * a, z, 0.22, h * 2);
    w.block(x + side * (a + 3) / 2, f, a - 3, 0.22);
    w.block(x + 5 * side, f + 2, 3, 0.24);
  }
  w.block(x, d, a * 2, 0.22);
  w.block(x, f, 6, 0.22, y + 12, y + 3.5);
  box(facade, spec.color, 0, 12.13, 0, 2 * a + 0.7, 0.26, 2 * h + 0.7);
  box(facade, 0x9a958d, 0, -0.63, 0, 2 * a, 0.86, h * 2);
  for (let i = 0; i < 3; i++) {
    const level = y + 4 * i;
    const g = group(w.scene, x, level, z);
    const add = (u, v, name, kind, data) =>
      station(w, x + u, level, z + v, name, kind, { site: n, floor: i + 1, ...data });
    const block = (u, v, A, B) => w.block(x + u, z + v, A, B, level + 3.5, level - 0.43);
    for (const s of [-1, 1]) {
      for (const side of [-1, 1]) {
        const gap = !i && s < 0 ? 3 : 0, c = (a + gap) * side / 2;
        box(facade, spec.color, c, 4 * i + 0.49, s * h, a - gap, 1, 0.36);
        box(facade, glass, c, 4 * i + 2.24, s * h, a - gap, 2.5, 0.11);
      }
      box(facade, cream, 0, 4 * i + 3.73, s * h, 2 * a, 0.56, 0.51);
      box(facade, spec.color, s * a, 4 * i + 0.48, 0, 0.35, 1, h * 2);
      box(facade, glass, s * a, 4 * i + 2.23, 0, 0.13, 2.54, h * 2);
      box(facade, cream, s * a, 4 * i + 3.73, 0, 0.44, 0.55, h * 2);
      for (let j = -a; j <= a; j += 4.4)
        if (Math.abs(j) > 3.2) box(facade, cream, j, 4 * i + 2, s * h, 0.35, 4, 0.44);
      for (let j = -h; j <= h; j += 5.3)
        box(facade, cream, s * a, 4 * i + 2, j, 0.43, 4, 0.31);
      box(g, spec.color, s * 2.8, 0.022, 0, 0.12, 0.024, 2 * h);
    }
    const stores = spec.levels[i];
    const banner = n + '  /  ' + (i + 1) + 'F    ← 卫生间  ·  就餐 ↑  ·  楼梯 →';
    sign(g, banner, 0, 3.35, -h + 12.25, 10.4, 0.76, '#fff9db', spec.background);
    // Different seating, counter frontage, and service islands for each building.
    for (const [j, store] of stores.entries()) {
      const u = (j - (stores.length - 1) / 2) * (jing ? 10.2 : jia ? 13.8 : 11.7);
      const v = h - 5.2 - (jia ? Math.abs(u) * 0.17 : jing ? 0 : (j % 2) * 2.3);
      counter(group(g, u, 0, v), spec, store);
      block(u, v + 0.83, 7.66, 2.9);
      const title = (store.unknown ? '模拟简餐 · 档口待核实' : store.title) + ' · 选餐';
      const point = add(u, v - 1.92, title, 'food', { store, radius: 3.75 });
      q.counters.push({ x: x + u - 1.12, y: level, z: z + v + 1.17, point });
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
