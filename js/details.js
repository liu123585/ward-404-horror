import { T, group, box, cyl, rod, put, sign, bake, rnd, tile, surface, instances, TAU } from './kit.js';
const rim = 0xd0cec3,
  green = 0x497643,
  iron = 0x303c43,
  wood = 0x9d6841;
function planter() {
  const g = new T.Group();
  box(g, 0xa6a69c, 0, 0.23, 0, 6.5, 0.46, 1.7);
  box(g, rim, 0, 0.5, 0, 6.7, 0.16, 1.87);
  box(g, green, 0, 0.72, 0, 6.35, 0.4, 1.57);
  const bud = new T.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 72; i++) {
    const x = rnd() * 6.24 - 3.12,
      z = rnd() * 1.42 - 0.71;
    put(g, bud, i % 2 ? 0x5e913e : green, x, 0.94, z, 0.24, 0.14 + rnd() * 0.23, 0.23);
    put(g, bud, [0xf64467, 0xffbd35, 0xfff1cd, 0xee4444][i % 4], x, 1.08 + rnd() * 0.18, z, 0.1, 0.105, 0.12);
  }
  return bake(g);
}
function bench() {
  const b = new T.Group();
  for (let i = 0; i < 5; i++) box(b, wood, 0, 0.49, i * 0.11 - 0.22, 2.18, 0.065, 0.094);
  for (let i = 0; i < 3; i++) box(b, wood, 0, 0.69 + i * 0.13, 0.27, 2.18, 0.11, 0.068);
  for (let s of [-1, 1]) {
    box(b, iron, s * 0.88, 0.26, 0, 0.11, 0.52, 0.35);
    box(b, iron, s * 0.88, 0.67, 0.31, 0.08, 0.69, 0.07);
    box(b, iron, s * 0.88, 0.61, 0, 0.059, 0.071, 0.58);
  }
  return bake(b);
}
export function details(w) {
  const frame = group(w.scene),
    walk = surface('#ccc3ac', 128, 64, 24, true),
    plants = [],
    rests = [];
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      plants.push([s * (25 + j * 7), -7, 0, 0.94]);
      plants.push([s * (24 + j * 7), -23, 0, 0.94]);
    }
    for (let i = 0; i < 12; i++) {
      const z = 38 + i * 39;
      if (z > 228 && z < 312) continue;
      plants.push([s * 21.5, z, Math.PI / 2]);
      rests.push([s * 21.5, z + 5, (s * Math.PI) / 2]);
    }
    if (s === 1)
      for (let x of [-196, -179, -150, -111, -94, -77]) {
        plants.push([x, 32]);
        rests.push([x, 35, Math.PI]);
      }
    for (let j = 0; j < 17; j++) {
      let a = ((j + 0.4) * Math.PI) / 17;
      if (Math.abs(Math.cos(a)) < 0.15 || Math.sin(a) < 0.19) continue;
      plants.push([s * 58 * Math.sin(a), 595 + 58 * Math.cos(a), s * a]);
    }
  }
  for (let q of w.stops) {
    let g = group(frame, q.x, 0, q.z);
    tile(g, walk, 0, 0.063, 3, 14, 10, 2.6);
    if (q.price && !q.name.startsWith('菁园12号楼')) {
      for (let i = 0; i < 3; i++) {
        let x = (i - 1) * 1.6;
        box(g, iron, x, 2.08, 1.88, 1.54, 0.82, 0.18);
        sign(
          g,
          q.price === 4 ? ['冰鲜柠檬水', '茉莉绿茶', '冰淇淋'][i] : ['经典套餐', '今日推荐', '饮品'][i],
          x,
          2.29,
          1.77,
          1.43,
          0.36,
          '#382218',
          '#ffe7c5',
        );
        sign(
          g,
          q.price === 4 ? ['¥ 4', '¥ 4', '¥ 2'][i] : '欢迎光临',
          x,
          1.9,
          1.77,
          1.43,
          0.41,
          '#ffdc9e',
          '#663333',
        );
        cyl(g, 0xfff4dd, x, 1.31, 1.32, 0.109, 0.27);
        cyl(g, 0xe94843, x, 1.45, 1.32, 0.12, 0.033);
        cyl(g, 0xeeeeee, x, 1.55, 1.32, 0.013, 0.23);
      }
      sign(g, '点 单', -1.7, 0.75, 1.19, 1.13, 0.51, '#fff', '#b72626');
      sign(g, '取 餐', 1.7, 0.75, 1.19, 1.13, 0.51, '#fff', '#b72626');
    }
  }
  for (let b of w.buildings.filter((b) => b.estimated)) {
    const [x, z] = b.c;
    tile(frame, walk, x, 0.058, z - 22, 98, 23, 3.6);
    tile(frame, walk, x, 0.059, z - 39, 10, 23, 3.6);
    for (let s of [-1, 1]) {
      plants.push([x + 18 * s, z - 18]);
      plants.push([x + 34 * s, z - 18]);
      rests.push([x + 26 * s, z - 19]);
    }
  }
  for (const [x, z, text] of [
    [-23, 31, '开元图书馆  →'],
    [22, 27, '琴湖桥   ↑'],
    [-21, 196, '文科楼   →'],
    [21, 305, '大鼎广场   ↑'],
    [-365, 530, '嘉园   →'],
  ]) {
    box(frame, iron, x, 1.44, z, 0.112, 2.88, 0.115);
    box(frame, 0x044c49, x, 2.47, z, 4, 0.83, 0.15);
    sign(frame, text, x, 2.47, z - 0.08, 3.82, 0.73, '#fff', '#105956');
    sign(frame, '河南科技大学', x, 1.82, z - 0.08, 3.06, 0.48, '#fff', '#105956');
  }
  for (let [x, z, a = 0, k = 1] of plants)
    w.steps.push([
      x,
      z,
      k * (0.9 + 2.4 * Math.abs(Math.cos(a))),
      k * (0.9 + 2.4 * Math.abs(Math.sin(a))),
      0.95 * k,
    ]);
  for (let pt of [...plants, ...rests]) pt[4] = w.land(pt[0], pt[1]);
  const proto = planter();
  for (let j = -1; j < 7; j++) {
    let g = group(w.scene);
    let points = plants.filter((p) => Math.floor(p[1] / 100) === j);
    if (points.length) instances(g, proto, points);
    w.chunks.push([g, 0, 50 + 100 * j, 195]);
  }
  instances(w.scene, bench(), rests);
  bake(frame);
  w.drape(frame);
}
