import { T, box, cyl, group, sign, bake, clamp } from './kit.js';
import { bell } from './sound.js';
const stone = 0xe1dbc9,
  iron = 0x35485c,
  wood = 0xbc8651,
  red = 0x993e34,
  glass = new T.MeshLambertMaterial({ color: 0x5897bb, transparent: true, opacity: 0.29, depthWrite: false });
const pane = (g, x, y, z, a, b) => box(g, glass, x, y, z, a, 3.65, b);
function furniture(g, type) {
  function seat(x, z, c = iron) {
    box(g, c, x, 0.48, z, 0.52, 0.1, 0.55);
    box(g, c, x, 0.76, z - 0.24, 0.52, 0.6, 0.08);
    box(g, iron, x, 0.23, z, 0.11, 0.48, 0.11);
  }
  function table(x, z) {
    box(g, wood, x, 0.78, z, 2.6, 0.09, 0.94);
    for (let s of [-1, 1]) box(g, iron, x + s, 0.39, z, 0.1, 0.78, 0.76);
  }
  function shelves(x, z) {
    box(g, wood, x, 1.22, z, 3, 2.44, 0.34);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 17; i++)
        box(
          g,
          [red, iron, stone, 0xbb9444, 0x367c70][(i * 7 + j) % 5],
          x - 1.35 + i * 0.17,
          0.29 + j * 0.46,
          z - 0.22,
          0.145,
          0.39 - (i % 3) * 0.035,
          0.31,
        );
  }
  for (let x of [-5, 0, 5]) box(g, 0xfffcea, x, 3.53, 0, 3, 0.08, 0.26);
  if (type === '寝室') {
    for (let s of [-1, 1])
      for (let z of [-1.6, 1.6]) {
        let x = 3 * s;
        box(g, wood, x, 1.7, z, 1.2, 0.16, 2.3);
        box(g, 0x78b2bf, x, 1.85, z, 1.18, 0.16, 2.2);
        for (let a of [-1, 1])
          for (let b of [-1, 1]) box(g, iron, x + a * 0.57, 1, z + b * 1.09, 0.07, 2, 0.07);
        box(g, wood, x, 0.76, z, 1, 0.09, 2);
        seat(x - s, z);
        cyl(g, iron, x, 1, z + 0.6, 0.03, 0.45);
        box(g, 0xffffcd, x, 1.22, z + 0.6, 0.44, 0.08, 0.13);
      }
    box(g, iron, 0, 2.7, 3.6, 7, 0.04, 0.04);
    for (let i = -2; i <= 2; i++) box(g, i % 2 ? 0x769bb5 : stone, i, 2.23, 3.6, 0.62, 0.93, 0.04);
    return;
  }
  if (type === '报告厅') {
    sign(g, '河南科技大学    开元讲堂', 0, 4, 10, 15, 5, '#fff', '#15497c');
    box(g, wood, 0, 0.32, 9, 19, 0.65, 3);
    for (let j = 0; j < 9; j++) {
      let r = group(g, 0, j * 0.19, 5 - j * 1.4);
      box(r, 0x702d29, 0, -0.09, 0, 18, 0.18, 1.4);
      for (let i = -10; i <= 10; i++) if (Math.abs(i) > 1) seat(i * 0.8, 0, red);
    }
    return;
  }
  if (type === '书库') for (let i = -2; i <= 2; i++) shelves(i * 3.25, 4);
  if (type === '教室') {
    box(g, 0x174d42, 0, 1.93, 4.6, 10, 2.2, 0.15);
    box(g, stone, 0, 0.84, 4.4, 10, 0.08, 0.22);
    sign(g, '河南科技大学   ·   高等数学', 0, 2, 4.43, 4, 1.9, 'white', '#315777');
    box(g, wood, 0, 0.54, 3, 2, 1, 0.8);
    cyl(g, stone, 5.6, 2.7, 4.4, 0.38, 0.08).rotation.x = 1.57;
    for (let a of [0, 0.9]) box(g, iron, 5.6, 2.76, 4.34, 0.035, 0.38, 0.04).rotation.z = a;
  }
  if (type === '食堂') {
    for (let j = -3; j <= 3; j++) {
      box(g, iron, j * 3, 1, 6, 2.98, 2, 0.9);
      pane(g, j * 3, 1.8, 5.55, 2.9, 0.04);
      sign(
        g,
        ['牛肉汤', '水席', '米线', '烩面', '小炒', '馄饨', '盖饭'][j + 3],
        j * 3,
        2.85,
        5.4,
        2.95,
        0.74,
        'white',
        '#ad482a',
      );
    }
    sign(g, '餐盘回收处', 10, 1.6, -1, 3, 0.86);
  }
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 4; j++) {
      let x = i * 3.3,
        z = 1 - j * 1.5;
      table(x, z);
      seat(x - 0.6, z - 0.54);
      seat(x + 0.6, z - 0.54);
    }
}
function detail(w, x, y, z, type) {
  let g = group(w.scene, x, y, z);
  furniture(g, type);
  bake(g);
  w.chunks.push([g, x, z, 57]);
}
function entrance(w, g, x, z, n, dorm = false) {
  sign(g, n, x, 3.27, z - 0.43, Math.min(14, n.length * 1.35), 0.91, '#fff5cc', '#78392e');
  box(g, stone, x, 3.9, z - 1, 10, 0.22, 3.8);
  for (let s of [-1, 1]) {
    box(g, iron, x + 3 * s, 1.65, z, 0.22, 3.3, 0.36);
    box(g, stone, x + s * 5, 1.4, z + 2, 3, 2.8, 0.23);
    sign(
      g,
      s === 1 ? '校园公告栏' : dorm ? '宿管值班室' : '楼梯 ↑    电梯 →',
      x + s * 5,
      2.33,
      z + 1.86,
      2.8,
      0.51,
    );
    if (dorm || n.includes('图书馆')) {
      box(g, 0x85929b, x + s * 1.4, 0.54, z + 1, 0.35, 1.08, 1.56);
      box(g, iron, x + s * 1.4, 1.28, z + 0.45, 0.23, 0.44, 0.1);
      box(g, 0x45f5ac, x + s * 1.4, 1.28, z + 0.38, 0.14, 0.08, 0.02);
    }
    for (let i = -2; i < 3; i++) box(g, 0xfffce9, x + s * 5 + i * 0.48, 1.43, z + 1.86, 0.4, 0.65, 0.035);
  }
}
export function buildHall(w, b) {
  const [l, f, r, d] = b.rect,
    x = (l + r) / 2,
    z = (f + d) / 2,
    a = (r - l) / 2,
    h = (d - f) / 2,
    y = b.level,
    n = b.name,
    teach = n.startsWith('公教'),
    dorm = /园\d/.test(n),
    conf = n.includes('会议'),
    food = /食堂|餐厅/.test(n);
  const g = group(w.scene, x, y, z);
  w.zones.push({ x, z, a, b: h, y, n });
  w.routes.push({ x, z: f - 5, name: n });
  const block = (u, v, A, B) => w.block(x + u, z + v, A, B);
  box(g, 0xddd8cd, 0, -0.48, 0, a * 2, 0.99, h * 2);
  for (let s of [-1, 1]) {
    for (let side of [-1, 1]) {
      const width = a - 3,
        c = (side * (a + 3)) / 2;
      if (s === -1) {
        pane(g, c, 1.96, -h, width, 0.1);
        block(c, -h, width, 0.2);
      }
    }
    if (s === 1) {
      pane(g, 0, 1.96, h, a * 2, 0.1);
      block(0, h, 2 * a, 0.2);
    }
    pane(g, a * s, 1.96, 0, 0.1, h * 2);
    block(a * s, 0, 0.2, h * 2);
    for (let i = -a; i <= a; i += 4) {
      if (Math.abs(i) < 3.5) continue;
      box(g, stone, i, b.h / 2, h * s, 0.42, b.h, 0.59);
    }
  }
  entrance(w, g, 0, -h, n, dorm);
  const bottom = teach ? 12 : conf ? 8 : 4;
  box(g, dorm || teach ? red : 0xc7bfae, 0, (b.h + bottom) / 2, 0, 2 * a, Math.max(0.2, b.h - bottom), 2 * h);
  for (let j = bottom; j < b.h; j += 3.6)
    for (let s of [-1, 1]) {
      box(g, stone, 0, j, s * h, 2 * a + 0.6, 0.38, 0.68);
      for (let i = -a + 1.9; i < a; i += 3.8) box(g, 0x40617a, i, j + 1.76, h * s, 2.63, 1.94, 0.19);
    }
  box(g, stone, 0, b.h, 0, 2 * a + 0.8, 0.42, 2 * h + 0.8);
  if (!teach && !conf) {
    for (let s of [-1, 1]) {
      box(g, iron, s * (a - 4), 1.77, h - 2, 4, 3.55, 0.32);
      for (let k of [-1, 1]) box(g, 0xa7b0b4, s * (a - 4) + k * 0.85, 1.61, h - 2.21, 1.68, 3.22, 0.08);
      sign(g, '电梯    1F', s * (a - 4), 3.42, h - 2.25, 2.5, 0.43);
      for (let j = 0; j < 12; j++)
        box(g, stone, s * (a - 8), 0.09 + j * 0.176, h - 6 + j * 0.32, 3, 0.18, 0.33);
    }
  }
  if (conf) {
    for (let i = -30; i <= 30; i += 3) if (Math.abs(i) > 2) box(g, 0xc79c60, i, 6, -h - 0.72, 0.37, 12, 1.1);
    detail(w, x, y, z, '报告厅');
    w.steps.push([x, z + 9, 9.5, 1.5, 0.64]);
  } else if (dorm) {
    detail(w, x - 11, y, z, '寝室');
    sign(g, '样板寝室', -11, 3, -4.5, 3, 0.63);
  } else if (h >= 7) detail(w, x + Math.min(a - 10, 12), y, z, food ? '食堂' : '教室');
  if (teach) {
    for (let j = 1; j <= 2; j++) {
      let level = j * 4;
      for (let s of [-1, 1]) {
        box(g, stone, s * 23, level - 0.13, 0, 40, 0.26, 20);
        for (let k = -41; k < 43; k += 3)
          if (!w.linkGap(x + k, z + s * 10)) pane(g, k, level + 1.97, s * 10, 2.99, 0.06);
        if (!w.linkGap(x + s * 43, z)) pane(g, s * 43, level + 2, 0, 0.08, 20);
      }
      box(g, stone, 0, level - 0.13, 6, 6, 0.26, 8);
      box(g, stone, 0, level - 0.13, -8, 6, 0.26, 4);
      let dir = j === 1 ? 1 : -1;
      for (let k = 0; k < 24; k++)
        box(g, 0xc9baa6, 0, level - 4 + (k + 0.5) / 6, -2 + dir * (-4 + (k + 0.5) / 3), 5, 0.17, 0.35);
      detail(w, x + 18, y + level, z, '教室');
    }
  }
  if (conf) for (let j = 0; j < 9; j++) w.steps.push([x, z + 5 - j * 1.4, 9, 0.7, j * 0.19]);
  bake(g);
  w.chunks.push([g, x, z, 410]);
}
const links = [
  [-170, 660, -143, 660],
  [-247, 670, -247, 710],
  [-100, 670, -100, 714],
  [-218, 730, -218, 783],
  [-135, 734, -135, 783],
];
export function linkGap(x, z) {
  return links.some(([a, b, c, d]) => x >= a - 3 && x <= c + 3 && z >= b - 3 && z <= d + 3);
}
export function vertical(w) {
  const bridge = group(w.scene);
  for (let [a, b, c, d] of links) {
    let len = c - a + d - b,
      g = group(bridge, (a + c) / 2, 1, (b + d) / 2, c === a ? Math.PI / 2 : 0);
    for (let y of [4, 8, 12]) {
      box(g, stone, 0, y - 0.14, 0, len, 0.28, 5.8);
      if (y < 12)
        for (let s of [-1, 1]) {
          box(g, glass, 0, y + 0.62, s * 2.75, len, 1.24, 0.1);
          box(g, iron, 0, y + 1.28, s * 2.75, len, 0.08, 0.12);
          for (let i = -len / 2; i < len / 2; i += 3) box(g, iron, i, y + 2, s * 2.75, 0.09, 4, 0.09);
        }
    }
  }
  bake(bridge);
  w.chunks.push([bridge, -180, 720, 370]);
  const g = group(w.scene),
    x = -161,
    z = 79;
  for (let s of [-1, 1]) {
    pane(g, x + 25.5 * s, 1.98, 53, 45, 0.1);
    w.block(x + 25.5 * s, 53, 45, 0.18);
  }
  entrance(w, g, x, 53, '开元图书馆');
  for (let s of [-1, 1]) {
    box(g, iron, x + s * 7, 1.05, 58, 1.6, 2.1, 0.86);
    sign(g, '自助借还', x + s * 7, 1.6, 57.54, 1.42, 0.55);
  }
  let cab = group(w.scene, x, 0, z),
    doors = [];
  box(cab, 0x858b93, 0, -0.14, 0, 5, 0.28, 5);
  box(cab, stone, 0, 4.4, 0, 5, 0.2, 5);
  box(cab, iron, 0, 2.2, 2.5, 5, 4.4, 0.1);
  for (let s of [-1, 1]) box(cab, 0x9da6a9, 2.48 * s, 2.2, 0, 0.1, 4.4, 5);
  box(cab, 0xc2b69f, 0, 2.15, 2.4, 4.8, 4.26, .06);
  for (let i = -2; i <= 2; i++) box(cab, iron, i*.94, 2.15, 2.34, .024, 4.26, .042);
  for (let s of [-1, 1]) {
    box(cab, 0xe1d4b7, 2.35*s, 1, 0, .12, .1, 4.6);
    box(cab, 0xfff7da, 1.4*s, 4.23, 0, .3, .08, 4.8);
  }
  box(cab, iron, -1.57, 1.55, 2.29, .7, 1.76, .1);
  const displays = [];
  for(let i=0;i<5;i++){
    sign(cab,String(i+1),-1.57,.98+i*.25,2.22,.22,.21,'#f9f4ca','#566470');
    displays.push(sign(cab, (i+1)+' F',-1.57,2.23,2.21,.58,.29,'#fff19a','#112135'));
  }
  w.anim.push(()=>displays.forEach((display,i)=>display.visible=i===Math.round(cab.position.y/5)));
  for (let i = 0; i < 5; i++) {
    let Y = i * 5;
    for (let s of [-1, 1]) {
      box(g, stone, x + 23 * s, Y - 0.16, 113, 41, 0.32, 119);
      box(g, iron, x + s * 2.58, Y + 2.5, z, 0.12, 5, 5.4);
      let door = box(w.scene, 0xb2bfc5, x + s * 1.25, Y + 2, z - 2.5, 2.5, 4, 0.15);
      doors.push({ door, s, i });
    }
    box(g, stone, x, Y - 0.16, 65, 5, 0.32, 23);
    box(g, stone, x, Y - 0.16, 127, 5, 0.32, 91);
    box(g, iron, x, Y + 2.5, z + 2.6, 5, 5, 0.14);
    sign(g, i + 1 + ' F', x, Y + 4.34, z - 2.63, 1.45, 0.53);
    sign(g, '▲ ▼', x + 3, Y + 1.4, z - 2.62, 0.65, 0.42);
    for (let k of [-195, -175, -148, -126])
      for (let t of [59, 85, 110, 135, 160]) {
        box(g, stone, k, Y + 2.5, t, 0.66, 5, 0.66);
        box(g, 0xfffce6, k + 3, Y + 4.55, t, 5, 0.095, 0.36);
      }
    for (let u of [-185, -134])
      for (let v of [69, 95, 118]) {
        detail(w, u, Y, v, '书库');
        let chunk = w.chunks.at(-1);
        chunk[0].userData.floor = Y;
      }
  }
  bake(g);
  w.chunks.push([g, x, z, 362]);
  w.zones.push({ x: -142, z: 113, a: 65, b: 60, n: '图书馆', y: 0 });
  const lift = (w.lift = {
    x,
    z,
    cab,
    y: 0,
    target: 0,
    open: 1,
    inside: (p) => Math.abs(p.x - x) < 2.3 && Math.abs(p.z - z) < 2.3,
  });
  w.anim.push(() => {
    for (let { door, s, i } of doors)
      door.position.x = x + s * (1.25 + (Math.abs(lift.y - i * 5) < 0.02 ? lift.open * 2.45 : 0));
  });
}
export function floor(w, p, x, z) {
  const q = w.zones.find((q) => Math.abs(x - q.x) < q.a && Math.abs(z - q.z) < q.b);
  if (q?.n === '图书馆') {
    let L = w.lift;
    if (L.inside({ x, z })) return L.y;
    return clamp(Math.floor((p.y + 1.7) / 5), 0, 4) * 5;
  }
  if (q?.n.startsWith('公教')) {
    let u = x - q.x,
      v = z - q.z,
      h = p.y - q.y;
    if (Math.abs(u) < 2.65 && v >= -6 && v <= 2) {
      let t = (v + 6) / 2;
      return q.y + (Math.abs(h - t) < Math.abs(h - 8 + t) ? t : 8 - t);
    }
    return q.y + clamp(Math.floor((h + 1.6) / 4), 0, 2) * 4;
  }
  if (linkGap(x, z) && p.y > 3.4) return p.y > 7 ? 9 : 5;
  let h = w.bridgeHeight(x, z);
  for (let [u, v, a, b, k] of w.steps) if (Math.abs(u - x) < a && Math.abs(v - z) < b) return h + k;
  return h;
}
export function elevator(L, p, dt) {
  if (L.y !== L.target) {
    L.open = Math.max(0, L.open - dt * 1.9);
    if (!L.open) {
      L.y += clamp(L.target - L.y, -dt * 3, dt * 3);
      if (Math.abs(L.target - L.y) < 0.001) {
        L.y = L.target;
        bell();
      }
    }
  } else L.open = Math.min(1, L.open + dt * 2);
  L.cab.position.y = L.y;
  if (L.inside(p)) p.y = L.y;
}
