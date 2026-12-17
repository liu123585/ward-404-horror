import { T, box, cyl, group, sign, bake, clamp, canvas, put, tile, surface } from './kit.js';
import { bell } from './sound.js';
import { librarySpec } from './landmarks.js';
import { dining } from './dining.js';
const stone = 0xe1dbc9,
  iron = 0x35485c,
  wood = 0xbc8651,
  red = 0x993e34,
  glass = new T.MeshLambertMaterial({ color: 0x5897bb, transparent: true, opacity: 0.29, depthWrite: false });
const pane = (g, x, y, z, a, b) => box(g, glass, x, y, z, a, 3.65, b);
const flooring = surface('#d6d2c6', 128, 128, 12);
const lamp = new T.MeshBasicMaterial({ color: 0xfff6d8 });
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
  for (let x of [-5, 0, 5]) if (type !== '报告厅') box(g, lamp, x, 3.53, 0, 3, 0.08, 0.26);
  if (type === '寝室') {
    for (let s of [-1, 1])
      for (let z of [-1.6, 1.6]) {
        let x = 3 * s;
        box(g, wood, x, 1.7, z, 1.2, 0.16, 2.3);
        box(g, 0x78b2bf, x, 1.85, z, 1.18, 0.16, 2.2);
        for (let a of [-1, 1])
          for (let b of [-1, 1]) box(g, iron, x + a * 0.57, 1, z + b * 1.09, 0.07, 2, 0.07);
        box(g, wood, x, 0.76, z, 1, 0.09, 2);
        box(g, 0xfff2d9, x, 2, z + 0.78, 1.05, 0.15, 0.46);
        box(g, iron, x - 0.59 * s, 2.19, z - 0.19, 0.05, 0.055, 1.53);
        for (let k = 0; k < 3; k++) box(g, iron, x - 0.59 * s, 1.96, z - 0.94 + k * 0.75, 0.04, 0.48, 0.04);
        for (let k = 0; k < 5; k++) box(g, iron, x - 0.61 * s, 0.25 + k * 0.32, z - 0.84, 0.09, 0.045, 0.48);
        box(g, iron, x, 1.17, z, 0.06, 0.56, 0.78);
        box(g, 0x5984a2, x - 0.04 * s, 1.17, z, 0.014, 0.47, 0.69);
        box(g, iron, x - 0.31 * s, 0.83, z, 0.25, 0.034, 0.66);
        for (let j = 0; j < 4; j++)
          box(g, [red, stone, iron, 0x3c7c71][j], x, 0.84 + j * 0.056, z - 0.46, 0.36, 0.055, 0.26);
        seat(x - s, z);
        cyl(g, iron, x, 1, z + 0.6, 0.03, 0.45);
        box(g, 0xffffcd, x, 1.22, z + 0.6, 0.44, 0.08, 0.13);
      }
    box(g, iron, 0, 2.7, 3.6, 7, 0.04, 0.04);
    for (let i = -2; i <= 2; i++) box(g, i % 2 ? 0x769bb5 : stone, i, 2.23, 3.6, 0.62, 0.93, 0.04);
    return;
  }
  if (type === '报告厅') {
    const screen = canvas(2048, 640, (ctx, W, H) => {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#092952');
      grad.addColorStop(1, '#008098');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 32; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 390 + i * 6);
        ctx.bezierCurveTo(790, 180 + i * 15, 1400, 900 - i * 9, W, 160 + i * 13);
        ctx.strokeStyle = '#83efff55';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f7d9a3';
      ctx.font = '600 42px sans-serif';
      ctx.fillText('河 南 科 技 大 学     /     KAIYUAN  FORUM', W / 2, 155);
      ctx.fillStyle = 'white';
      ctx.font = 'bold 128px Microsoft YaHei';
      ctx.fillText('开 元 讲 堂', W / 2, 352);
      ctx.font = '42px Microsoft YaHei';
      ctx.fillText('明 德 博 学    ·    日 新 笃 行', W / 2, 465);
    });
    box(g, iron, 0, 4.2, 10.22, 15.4, 5.05, 0.37);
    put(g, new T.PlaneGeometry(15, 4.69), new T.MeshBasicMaterial({ map: screen }), 0, 4.2, 10).rotation.y =
      Math.PI;
    for (let s of [-1, 1]) {
      for (let j = 0; j < 12; j++)
        cyl(g, j % 2 ? 0x882028 : 0x651f26, s * (7.88 + j * 0.27), 3.96, 9.86, 0.2, 7.9, 8);
      for (let j = 0; j < 10; j++) {
        box(g, 0x773328, s * 10.73, 3.98, 8 - j * 2.4, 0.26, 7.94, 2.38);
        box(g, lamp, s * 10.56, 4.52, 8 - j * 2.4, 0.1, 2.1, 0.075);
      }
      for (let j = 0; j < 7; j++) box(g, lamp, s * 4.6, 7.74, 7 - j * 3, 8, 0.12, 0.14);
    }
    box(g, wood, 6, 1.22, 8.2, 1.22, 1.2, 0.68);
    sign(g, '河南科技大学', 6, 1.46, 7.84, 1.13, 0.28, '#ffe4a1', '#703528');
    box(g, wood, 0, 0.32, 9, 19, 0.65, 3);
    for (let j = 0; j < 9; j++) {
      let r = group(g, 0, j * 0.19, 5 - j * 1.4);
      box(r, 0x702d29, 0, -0.09, 0, 18, 0.18, 1.4);
      for (let i = -10; i <= 10; i++)
        if (Math.abs(i) > 1) {
          const u = i * 0.8;
          box(r, red, u, 0.47, 0, 0.67, 0.16, 0.62);
          box(r, 0x9f2430, u, 0.85, -0.32, 0.65, 0.88, 0.16).rotation.x = -0.11;
          box(r, iron, u, 0.24, 0, 0.42, 0.45, 0.18);
          box(r, wood, u + 0.36, 0.68, 0, 0.09, 0.09, 0.62);
        }
    }
    return;
  }
  if (type === '书库') for (let i = -2; i <= 2; i++) shelves(i * 3.25, 4);
  if (type === '书库') {
    for (let s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        box(g, iron, s * 3.3, 1.13, 1 - j * 3, 0.04, 0.72, 0.06);
        box(g, lamp, s * 3.3, 1.48, 1 - j * 3, 1.55, 0.07, 0.21);
        box(g, 0x486488, s * 3.9, 0.86, 1 - j * 3, 0.52, 0.09, 0.4);
      }
  }
  if (type === '教室') {
    for (let i = -3; i <= 3; i++) box(g, stone, i * 0.42, 0.93, 4.33, 0.21, 0.044, 0.045);
    box(g, iron, 0, 1.15, 3.11, 0.95, 0.15, 0.47).rotation.x = 0.25;
    sign(g, '∫  f(x) dx   =   F(x) + C', 3.44, 2.19, 4.51, 2.72, 0.47, '#ffffee', '#174d42');
    sign(g, '01    微 积 分', -3.46, 2.25, 4.51, 2.35, 0.48, '#ffffee', '#174d42');
    box(g, 0x174d42, 0, 1.93, 4.6, 10, 2.2, 0.15);
    box(g, stone, 0, 0.84, 4.4, 10, 0.08, 0.22);
    sign(g, '河南科技大学   ·   高等数学', 0, 2, 4.43, 4, 1.9, 'white', '#315777');
    box(g, wood, 0, 0.54, 3, 2, 1, 0.8);
    cyl(g, stone, 5.6, 2.7, 4.4, 0.38, 0.08).rotation.x = 1.57;
    for (let a of [0, 0.9]) box(g, iron, 5.6, 2.76, 4.34, 0.035, 0.38, 0.04).rotation.z = a;
  }
  if (type === '食堂') {
    for (let j = -3; j <= 3; j++) {
      box(g, 0xbac3c2, j * 3, 0.53, 6, 2.98, 1.06, 0.9);
      box(g, iron, j * 3, 1.09, 5.8, 2.98, 0.08, 1.23);
      box(g, lamp, j * 3, 2.35, 5.82, 2.65, 0.06, 0.14);
      for (let s of [-1, 1]) box(g, iron, j * 3 + s * 1.46, 1.81, 5.56, 0.05, 1.56, 0.05);
      for (let k = -1; k <= 1; k++) {
        box(g, 0x798692, j * 3 + k * 0.83, 1.16, 5.79, 0.77, 0.12, 0.58);
        box(g, [0xc5762a, 0x769346, 0xe0ae48][k + 1], j * 3 + k * 0.83, 1.23, 5.79, 0.68, 0.04, 0.5);
      }
      box(g, glass, j * 3, 2.04, 5.55, 2.86, 0.65, 0.04);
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
    box(g, iron, 10, 0.56, -0.43, 2.98, 1.12, 0.98);
    for (let j = 0; j < 6; j++) box(g, 0x9cadb4, 9.25, 1.16 + j * 0.047, -0.53, 0.84, 0.045, 0.62);
    sign(g, '餐盘回收处', 10, 1.6, -1, 3, 0.86);
  }
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 4; j++) {
      let x = i * 3.3,
        z = 1 - j * 1.5;
      if (type === '食堂' && i === 0) continue;
      table(x, z);
      if (type === '食堂' && (i + j) % 3 === 0) {
        box(g, 0x68a19c, x, 0.86, z, 0.77, 0.05, 0.48);
        cyl(g, stone, x, 0.95, z, 0.185, 0.13, 10);
      }
      seat(x - 0.6, z - 0.54);
      seat(x + 0.6, z - 0.54);
    }
}
function detail(w, x, y, z, type) {
  w.furniture ??= new Map();
  if (!w.furniture.has(type)) {
    const proto = new T.Group();
    furniture(proto, type);
    w.furniture.set(type, bake(proto));
  }
  const g = w.furniture.get(type).clone();
  g.position.set(x, y, z);
  w.scene.add(g);
  g.userData.floor = y;
  g.userData.range = type === '报告厅' ? 9 : 3.8;
  w.chunks.push([g, x, z, type === '报告厅' ? 88 : 54]);
}
function entrance(w, g, x, z, n, dorm = false) {
  // Keep sliding leaves out of the static batches so their travel is independent.
  const cx = g.position.x + x,
    cz = g.position.z + z;
  const doors = group(w.scene, cx, g.position.y, cz - 0.18);
  const leaves = [-1, 1].map((s) => {
    const leaf = group(doors, s * 1.43, 0, 0);
    box(leaf, glass, 0, 1.51, 0, 2.85, 2.98, 0.065);
    for (let edge of [-1, 1]) {
      box(leaf, iron, edge * 1.405, 1.52, 0, 0.047, 3, 0.08);
      box(leaf, iron, 0, 1.52 + edge * 1.45, 0, 2.8, 0.09, 0.08);
    }
    box(leaf, 0x257872, 0, 1.27, 0, 2.81, 0.105, 0.085);
    box(leaf, stone, -s * 1.24, 1.16, -0.11, 0.05, 0.6, 0.055);
    return bake(leaf);
  });
  let last = 0,
    open = 0;
  w.anim.push((px, pz, t) => {
    const dx = Math.abs(px - cx),
      dz = Math.abs(pz - cz);
    const dt = Math.min(0.2, t - last);
    last = t;
    doors.visible = dx < 82 && dz < 82;
    if (!doors.visible) {
      open = 0;
      return;
    }
    const near = dx < 4.6 && dz < 5.4 && Math.abs(w.eye - g.position.y) < 2.5;
    open = clamp(open + dt * (near ? 3.6 : -1.65), 0, 1);
    const travel = 1.43 + 2.83 * open * open * (3 - 2 * open);
    leaves[0].position.x = -travel;
    leaves[1].position.x = travel;
  });
  sign(g, n, x, 3.27, z - 0.43, Math.min(14, n.length * 1.35), 0.91, '#fff5cc', '#78392e');
  box(g, stone, x, 3.9, z - 1, 10, 0.22, 3.8);
  for (let s of [-1, 1]) {
    box(g, iron, x + 3 * s, 1.65, z, 0.22, 3.3, 0.36);
    box(g, stone, x + s * 5, 1.4, z + 2, 3, 2.8, 0.23);
    sign(
      g,
      s === 1 ? '校园公告栏' : dorm ? '宿管值班室' : n.endsWith('餐厅') ? '楼梯 →  /  就餐 ↑' : '楼梯 ↑    电梯 →',
      x + s * 5,
      2.33,
      z + 1.86,
      2.8,
      0.51,
    );
    if (dorm && s === -1) {
      box(g, iron, x - 5, 1.52, z + 1.82, 2.76, 1.04, 0.07);
      box(g, 0x88afbc, x - 5, 1.52, z + 1.76, 2.61, 0.91, 0.08);
      box(g, wood, x - 5, 1, z + 1.48, 3, 0.12, 0.76);
      box(g, iron, x - 5, 1.54, z + 1.7, 0.07, 0.99, 0.04);
      box(g, 0xfff0dd, x - 4.32, 1.09, z + 1.4, 0.48, 0.05, 0.36);
    }
    if (dorm || n.includes('图书馆')) {
      box(g, 0x85929b, x + s * 1.4, 0.54, z + 1, 0.35, 1.08, 1.56);
      box(g, iron, x + s * 1.4, 1.28, z + 0.45, 0.23, 0.44, 0.1);
      box(g, 0x45f5ac, x + s * 1.4, 1.28, z + 0.38, 0.14, 0.08, 0.02);
    }
    if (!dorm || s > 0)
      for (let i = -2; i < 3; i++) box(g, 0xfffce9, x + s * 5 + i * 0.48, 1.43, z + 1.86, 0.4, 0.65, 0.035);
  }
}
export function buildHall(w, b) {
  if (dining(w, b, entrance)) return;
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
  const partition = (u, v, A, B) => w.block(x + u, z + v, A, B, y + 3.65);
  tile(g, flooring, 0, 0.023, 0, 2 * a, 2 * h, 4.6);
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
      if (Math.abs(i) < 3.5 || (teach && w.linkGap(x + i, z + s * h))) continue;
      box(g, stone, i, b.h / 2, h * s, 0.42, b.h, 0.59);
    }
  }
  entrance(w, g, 0, -h, n, dorm);
  // A continuous central aisle leads from the entrance to the lift lobby.
  if (!conf) {
    for (let side of [-1, 1]) {
      box(g, 0x987857, side * 2.79, 0.033, 0, 0.13, 0.024, h * 2);
      for (let k = -h + 5; k < h - 1; k += 5.5) {
        box(g, lamp, side * 1.46, 3.8, k, 0.16, 0.095, 3.2);
        if (!teach && h > 12) box(g, stone, side * 3.22, 1.98, k, 0.45, 3.96, 0.45);
      }
    }
  }
  const bottom = teach ? 12 : conf ? 8 : 4;
  box(g, dorm || teach ? red : 0xc7bfae, 0, (b.h + bottom) / 2, 0, 2 * a, Math.max(0.2, b.h - bottom), 2 * h);
  // The guide specifies floor counts, not measured metres. Keep all estimate windows below the roof.
  const rows = b.floors ? b.floors - (teach ? 3 : 1) : Math.max(1, Math.round((b.h - bottom) / 3.6));
  const pitch = (b.h - bottom) / rows;
  for (let row = 0; row < rows; row++) {
    const j = bottom + row * pitch;
    for (let s of [-1, 1]) {
      box(g, stone, 0, j, s * h, 2 * a + 0.6, 0.38, 0.68);
      for (let i = -a + 1.9; i < a; i += 3.8) box(g, 0x40617a, i, j + pitch / 2, h * s, 2.63, 1.94, 0.19);
    }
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
    box(g, 0x35485c, 0, 7.29, -h - 2, 27, 0.47, 5.8);
    sign(g, '开 元 会 议 中 心', 0, 8.79, -h - 1.44, 22, 2.24, '#ffe4a8', '#493631');
    for (let s of [-1, 1]) {
      for (let i = 0; i < 4; i++) box(g, 0xc8b396, s * (7 + i * 2.05), 3.55, -h - 4, 0.4, 7.1, 0.4);
      box(g, lamp, s * 6.6, 7.01, -h - 2.7, 12, 0.08, 0.12);
      box(g, 0x823036, s * 8, 0.047, -18, 0.17, 0.03, 19);
    }
    box(g, 0x8a2731, 0, 0.042, -19, 5, 0.033, 24);
    detail(w, x, y, z, '报告厅');
    for (let j = 0; j < 8; j++) {
      const v = -10.2 + j * 0.47,
        k = (j + 1) * 0.19;
      box(g, 0x8e302e, 0, k / 2, v, 18, k, 0.48);
      w.steps.push([x, z + v, 9, 0.241, k]);
    }
    for (let j = 0; j < 3; j++) {
      const v = 6.17 + j * 0.53,
        k = (j + 1) * 0.16;
      box(g, wood, 0, k / 2, v, 5, k, 0.54);
      w.steps.push([x, z + v, 2.5, 0.272, k]);
    }
    w.steps.push([x, z + 9, 9.5, 1.5, 0.64]);
  } else if (dorm) {
    detail(w, x - 11, y, z, '寝室');
    for (let s of [-1, 1]) {
      box(g, 0xe4dcc7, -11 + s * 4.45, 2, 0, 0.14, 4, 8.7);
      block(-11 + s * 4.45, 0, 0.14, 8.7);
      box(g, 0xe4dcc7, -11 + s * 2.8, 2, -4.34, 3.24, 4, 0.14);
      block(-11 + s * 2.8, -4.34, 3.24, 0.14);
    }
    box(g, glass, -11, 2, 4.32, 8.9, 4, 0.1);
    block(-11, 4.32, 8.9, 0.1);
    sign(g, '样板寝室', -11, 3.32, -4.5, 3, 0.63);
  } else if (food) {
    for (let i = 0; i < Math.floor((h * 2 - 5) / 17); i++) {
      const row = z - h + 12 + i * 17;
      if (i === 0) detail(w, x, y, row, '食堂');
      else for (let s of [-1, 1]) detail(w, x + s * 13, y, row, '食堂');
    }
  } else if (h >= 7) {
    const u = teach ? (b.classroomOffset ?? 18) : Math.min(a - 10, 13),
      v = teach ? 0 : Math.min(0, 10 - h);
    detail(w, x + u, y, z + v, '教室');
    for (let s of [-1, 1]) {
      for (let offset of [-1, 1]) {
        const cz = v + offset * 3.66;
        box(g, stone, u + s * 8.65, 1.86, cz, 0.13, 3.72, 4.58);
        partition(u + s * 8.65, cz, 0.13, 4.58);
      }
      box(g, glass, u, 2, v + s * 5.9, 17.18, 3.95, 0.08);
      partition(u, v + s * 5.9, 17.18, 0.1);
      sign(g, '多媒体教室   101', u + s * 8.74, 2.97, v, 2.66, 0.45, 'white', '#214f69', (s * Math.PI) / 2);
    }
  }
  if (teach) {
    for (let j = 1; j <= 2; j++) {
      let level = j * 4;
      for (let s of [-1, 1]) {
        // Two offset flights share a landing, leaving a full-height opening above each run.
        const left = -1.55,
          right = 4.65;
        const edge = s < 0 ? left : right;
        box(g, stone, (s * a + edge) / 2, level - 0.13, 0, a - Math.abs(edge), 0.26, 20);
        for (let k = -a + 1.5; k < a; k += 3)
          if (!w.linkGap(x + k, z + s * 10)) pane(g, k, level + 1.97, s * 10, 2.99, 0.06);
        if (!w.linkGap(x + s * a, z)) pane(g, s * a, level + 2, 0, 0.08, 20);
      }
      box(g, stone, 1.55, level - 0.13, 6, 6.2, 0.26, 8);
      box(g, stone, 1.55, level - 0.13, -8, 6.2, 0.26, 4);
      if (j === 2) box(g, stone, 0, level - 0.13, -2, 3.1, 0.26, 8);
      const dir = j === 1 ? 1 : -1,
        sx = j === 1 ? 0 : 3.1;
      for (let k = 0; k < 24; k++) {
        const f = -2 + dir * (-4 + (k + 0.5) / 3);
        box(g, 0xc9baa6, sx, level - 4 + (k + 0.5) / 6, f, 3.1, 0.17, 0.35);
        box(g, 0x987754, sx, level - 4 + (k + 1) / 6, f - dir * 0.14, 3.04, 0.012, 0.045);
        if (k % 3 === 0)
          for (let side of [-1, 1])
            box(g, iron, sx + side * 1.48, level - 3.46 + k / 6, f, 0.045, 1.06, 0.045);
      }
      for (let side of [-1, 1])
        box(g, iron, sx + side * 1.48, level - 0.94, -2, 0.08, 0.08, 8.94).rotation.x = -dir * Math.atan(0.5);
      sign(
        g,
        j === 1 ? '2F   空中连廊   ·   右转上三楼' : '3F   空中连廊',
        sx,
        level + 1.94,
        dir === 1 ? 9.8 : -9.8,
        5,
        0.65,
        'white',
        '#155563',
        dir === 1 ? Math.PI : 0,
      );
      detail(w, x + (b.classroomOffset ?? 18), y + level, z, '教室');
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
  [-224, 730, -224, 783],
  [-128, 734, -128, 783],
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
        for (let i = -len / 2 + 3; i < len / 2; i += 6) {
          box(g, lamp, i, y + 3.65, 0, 2.9, 0.07, 0.16);
          box(g, iron, i, y + 3.57, 0, 0.1, 0.13, 5.6);
        }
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
  const { floors, step } = librarySpec;
  const g = group(w.scene),
    x = -161,
    z = 79;
  for (let s of [-1, 1]) {
    pane(g, x + 25.5 * s, 1.98, 53, 45, 0.1);
    w.block(x + 25.5 * s, 53, 45, 0.18);
  }
  w.block(-108, 53, 11, 0.18);
  for (let i = 0; i < floors; i++) pane(g, -108, i * step + 2, 53, 11, 0.09);
  w.block(-79, 83, 2, 8);
  w.routes.push({ x, z: 47, name: '图书馆正门' });
  entrance(w, g, x, 53, '开元图书馆');
  for (let s of [-1, 1]) {
    box(g, iron, x + s * 7, 1.05, 58, 1.6, 2.1, 0.86);
    sign(g, '自助借还', x + s * 7, 1.6, 57.54, 1.42, 0.55);
  }
  const lobby = group(w.scene, x, 0, 65);
  for (let s of [-1, 1]) {
    const u = s * 8.2;
    box(lobby, wood, u, 0.58, 0, 7.3, 1.16, 1.44);
    box(lobby, stone, u, 1.19, 0, 7.6, 0.12, 1.6);
    for (let j = -16; j <= 16; j++) box(lobby, 0x845938, u + j * 0.22, 0.59, -0.74, 0.055, 1.09, 0.04);
    for (let i of [-1, 1]) {
      box(lobby, iron, u + i * 2, 1.47, 0, 0.08, 0.46, 0.06);
      box(lobby, iron, u + i * 2, 1.74, 0, 0.92, 0.54, 0.11);
      box(lobby, 0x497891, u + i * 2, 1.74, -0.062, 0.84, 0.47, 0.02);
      box(lobby, lamp, u + i * 2, step - 0.42, 0, 3, 0.075, 0.25);
    }
    for (let i of [-1, 1]) box(lobby, iron, u + i * 2.25, 3.72, -0.6, 0.03, 1.12, 0.03);
    sign(
      lobby,
      s < 0 ? '读者服务  /  SERVICE' : '借阅咨询  /  INFO',
      u,
      3.1,
      -0.64,
      5.6,
      0.82,
      'white',
      '#176369',
    );
    box(lobby, iron, s * 4.65, 1.32, 5.6, 1.38, 2.64, 0.24);
    for (let i = 0; i < floors; i++)
      sign(
        lobby,
        i + 1 + 'F  ' + ['读者大厅', '自习区', '中文书库', '外文书库', '阅览区'][i],
        s * 4.65,
        0.59 + i * 0.425,
        5.46,
        1.28,
        0.39,
        '#ffefcd',
        '#264755',
      );
  }
  bake(lobby);
  lobby.userData.floor = 0;
  w.chunks.push([lobby, x, 65, 76]);
  let cab = group(w.scene, x, 0, z),
    doors = [];
  box(cab, 0x858b93, 0, -0.14, 0, 5, 0.28, 5);
  box(cab, stone, 0, 4.4, 0, 5, 0.2, 5);
  box(cab, iron, 0, 2.2, 2.5, 5, 4.4, 0.1);
  for (let s of [-1, 1]) box(cab, 0x9da6a9, 2.48 * s, 2.2, 0, 0.1, 4.4, 5);
  box(cab, 0xc2b69f, 0, 2.15, 2.4, 4.8, 4.26, 0.06);
  for (let i = -2; i <= 2; i++) box(cab, iron, i * 0.94, 2.15, 2.34, 0.024, 4.26, 0.042);
  for (let s of [-1, 1]) {
    box(cab, 0xe1d4b7, 2.35 * s, 1, 0, 0.12, 0.1, 4.6);
    box(cab, 0xfff7da, 1.4 * s, 4.23, 0, 0.3, 0.08, 4.8);
  }
  box(cab, iron, -1.57, 1.55, 2.29, 0.7, 1.76, 0.1);
  const displays = [];
  for (let i = 0; i < floors; i++) {
    sign(cab, String(i + 1), -1.57, 0.98 + i * 0.25, 2.22, 0.22, 0.21, '#f9f4ca', '#566470');
    displays.push(sign(cab, i + 1 + ' F', -1.57, 2.23, 2.21, 0.58, 0.29, '#fff19a', '#112135'));
  }
  w.anim.push(() =>
    displays.forEach((display, i) => (display.visible = i === Math.round(cab.position.y / step))),
  );
  for (let i = 0; i < floors; i++) {
    let Y = i * step;
    for (let s of [-1, 1]) {
      const outer = s < 0 ? -205 : -78,
        inner = x + s * 2.5;
      box(g, stone, (outer + inner) / 2, Y - 0.16, 113, Math.abs(outer - inner), 0.32, 119);
      if (i === 0) pane(g, s < 0 ? -205 : -79, 1.97, 113, 0.09, 119);
      box(g, iron, x + s * 2.58, Y + step / 2, z, 0.12, step, 5.4);
      let door = box(w.scene, 0xb2bfc5, x + s * 1.25, Y + 2, z - 2.5, 2.5, 4, 0.15);
      doors.push({ door, s, i });
    }
    box(g, stone, x, Y - 0.16, 65, 5, 0.32, 23);
    box(g, stone, x, Y - 0.16, 127, 5, 0.32, 91);
    box(g, iron, x, Y + step / 2, z + 2.6, 5, step, 0.14);
    sign(g, i + 1 + ' F', x, Y + 4.1, z - 2.63, 1.45, 0.29);
    sign(g, '▲ ▼', x + 3, Y + 1.4, z - 2.62, 0.65, 0.42);
    for (let k of [-195, -175, -148, -126])
      for (let t of [59, 85, 110, 135, 160]) {
        box(g, stone, k, Y + step / 2, t, 0.66, step, 0.66);
        box(g, 0xfffce6, k + 3, Y + step - 0.42, t, 5, 0.095, 0.36);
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
    floors,
    step,
    x,
    z,
    cab,
    y: 0,
    target: 0,
    open: 1,
    inside: (p) => Math.abs(p.x - x) < 2.3 && Math.abs(p.z - z) < 2.3,
  });
  w.anim.push((px, pz) => {
    const near = Math.abs(w.eye - lift.y) < 8;
    cab.visible = near && Math.abs(px - x) < 90 && Math.abs(pz - z) < 90;
    for (let { door, s, i } of doors) {
      door.visible = Math.abs(w.eye - i * step) < 8 && Math.abs(px - x) < 105 && Math.abs(pz - z) < 105;
      door.position.x = x + s * (1.25 + (Math.abs(lift.y - i * step) < 0.02 ? lift.open * 2.45 : 0));
    }
  });
}
export function floor(w, p, x, z) {
  if (w.entry(x, z)) return w.marketY - 0.18 * Math.min(24, Math.floor((x - 490) * 2) + 1);
  if (w.below(p) && w.arcade(x, z)) return w.marketY - 4.32;
  const q = w.zones.find((q) => Math.abs(x - q.x) < q.a && Math.abs(z - q.z) < q.b);
  if (q?.floorAt) return q.floorAt(p, x, z);
  if (q?.n === '图书馆') {
    let L = w.lift;
    if (L.inside({ x, z })) return L.y;
    return clamp(Math.floor((p.y + 1.7) / L.step), 0, L.floors - 1) * L.step;
  }
  if (q?.n.startsWith('公教')) {
    let u = x - q.x,
      v = z - q.z,
      h = p.y - q.y;
    if (v >= -6 && v <= 2) {
      const t = (v + 6) / 2;
      if (Math.abs(u) < 1.55 && h < 6) return q.y + t;
      if (Math.abs(u - 3.1) < 1.55 && h > 2.5) return q.y + 8 - t;
    }
    return q.y + clamp(Math.floor((h + 1.6) / 4), 0, 2) * 4;
  }
  if (linkGap(x, z) && p.y > 3.4) return p.y > 7 ? 9 : 5;
  let h = w.bridgeHeight(x, z, p.y);
  for (let [u, v, a, b, k] of w.steps) if (Math.abs(u - x) < a && Math.abs(v - z) < b) return h + k;
  return h;
}
export function elevator(L, p, dt) {
  if (L.y !== L.target && L.inside(p) && p.z < L.z - 1.85) p.z = Math.min(L.z - 1.85, p.z + dt * 1.5);
  if (L.y !== L.target) {
    L.open = Math.max(0, L.open - dt * 1.9);
    if (!L.open) {
      const delta = L.target - L.y;
      const speed = Math.min(3, Math.sqrt(8 * Math.abs(delta)), (L.speed || 0) + 4 * dt);
      L.speed = speed;
      L.y += clamp(delta, -dt * speed, dt * speed);
      if (Math.abs(L.target - L.y) < 0.001) {
        L.y = L.target;
        L.speed = 0;
        bell();
      }
    }
  } else L.open = Math.min(1, L.open + dt * 2);
  L.cab.position.y = L.y;
  if (L.inside(p)) p.y = L.y;
}
