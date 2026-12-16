import { T, canvas, group, box, sign, cyl, bake, instances, tile } from './kit.js';
import { bell } from './sound.js';
const metal = 0x344956,
  pale = 0xe7e4db,
  orange = 0xf8b632,
  glass = new T.MeshLambertMaterial({ color: 0x82c5de, transparent: true, opacity: 0.28, depthWrite: false });
export function district(w) {
  const monitor = canvas(512, 256, (ctx, W, H) => {
    ctx.fillStyle = '#a5cde1';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#668055';
    ctx.fillRect(0, 100, W, 156);
    ctx.fillStyle = '#7d8789';
    ctx.beginPath();
    ctx.moveTo(237, 100);
    ctx.lineTo(276, 100);
    ctx.lineTo(451, H);
    ctx.lineTo(61, H);
    ctx.fill();
    for (let i = 0; i < 9; i++)
      for (let s of [-1, 1]) {
        let x = 256 + s * (32 + i * 26),
          y = 100 + i * 14;
        ctx.fillStyle = '#675448';
        ctx.fillRect(x, y - 50, 6, 50);
        ctx.fillStyle = '#416839';
        ctx.beginPath();
        ctx.arc(x, y - 47, 13 + 3 * i, 0, 6.29);
        ctx.fill();
      }
    ctx.fillStyle = 'white';
    ctx.font = 'bold 25px monospace';
    ctx.fillText('CAM  ·  DEMO', 14, 34);
  });
  const lcd = new T.MeshBasicMaterial({ map: monitor });

  for (let [x, z, a, name] of w.gates) {
    const y = w.land(x, z),
      g = group(w.scene, x, y, z, a),
      co = Math.cos(a),
      si = Math.sin(a);
    const loc = (u, v) => [x + u * co + v * si, z - u * si + v * co];
    function block(u, v, A, B) {
      w.block(...loc(u, v), Math.abs(co) * A + Math.abs(si) * B, Math.abs(si) * A + Math.abs(co) * B);
    }
    if (x) {
      box(g, 0xbebcba, 0, 4.9, 0, 30, 0.58, 4);
      sign(g, '河南科技大学 · ' + name, 0, 4.89, -2.04, 12, 0.56, '#ffdf87', '#39484b');
      for (let s of [-1, 1]) {
        box(g, metal, s * 14, 2.39, 0, 1, 4.8, 3);
        block(s * 14, 0, 1, 3);
      }
    }
    for (let s of [-1, 1]) {
      const u = s * 11.8;
      box(g, metal, u, 3, 1, 4, 0.34, 4.8);
      box(g, pale, u, 0.08, 1, 3.3, 0.16, 4);
      sign(g, '校园安保', u, 3, -1.41, 2.4, 0.33);
      for (let j of [-1, 1]) {
        box(g, glass, u + j * 1.62, 1.5, 1, 0.07, 3, 4);
        block(u + j * 1.62, 1, 0.07, 4);
        for (let k of [-1, 1]) box(g, metal, u + j * 1.6, 1.5, 1 + k * 2, 0.11, 3, 0.11);
      }
      box(g, glass, u, 1.5, -1, 3.2, 3, 0.08);
      block(u, -1, 3.2, 0.1);
      box(g, 0x996a46, u, 0.91, 0.29, 2.85, 0.12, 0.93);
      box(g, pale, u + 0.92, 1, 0.6, 0.45, 0.05, 0.45);
      box(g, 0xd34833, u - 0.8, 1, 0.62, 0.17, 0.1, 0.18);
      for (let j = -1; j <= 1; j++) {
        box(g, metal, u + j * 0.86, 1.43, 0.2, 0.81, 0.56, 0.12);
        box(g, lcd, u + j * 0.86, 1.43, 0.27, 0.74, 0.45, 0.02);
      }
      sign(g, '来访登记   ·   值班制度', u, 2.42, -0.9, 2.7, 0.45, '#27537a', '#ecf1e5', 0);
      for (let [v, width, car] of [
        [1.2, 1.9, false],
        [3.55, 1.9, false],
        [7.85, 4, true],
      ]) {
        let start = s * (v - width / 2);
        box(g, metal, start, 0.56, -3.6, 0.32, 1.1, 1.35);
        block(start, -3.6, 0.32, 1.35);
        box(g, car ? orange : 0x50edc4, start, 1.32, -3.9, 0.25, 0.42, 0.11);
        let [U, V] = loc(start, -3.6),
          arm = group(w.scene, U, y + 1, V, a);
        box(arm, pale, (s * width) / 2, 0, 0, width, 0.12, 0.1);
        for (let j = 0.25; j < width; j += 0.6) box(arm, 0xcb3e35, s * j, 0, 0, 0.24, 0.13, 0.11);
        bake(arm);
        let [cx, cz] = loc(s * v, -3.6);
        w.doors.push({ cx, cz, s, arm, car, width, si, co, open: 0 });
      }
    }
    bake(g);
    w.chunks.push([g, x, z, 290]);
  }
  const street = group(w.scene, -525, 0, 0);
  tile(street, 0xbca68b, 0, 0.06, -42, 42, 322, 3);
  tile(street, 0x535862, 0, 0.08, -42, 13, 322, 4);
  w.roads.push({
    w: 13,
    pts: [
      [-525, 124],
      [-525, -198],
    ],
  });
  for (let s of [-1, 1])
    for (let i = 0; i < 15; i++) {
      let z = 8 - i * 10,
        g = group(street, s * 16, 0, z, (-s * Math.PI) / 2 + Math.PI);
      let n = [
        '龙祥烤串',
        '洛阳牛肉汤',
        '鲜果超市',
        '文印复印',
        '柠檬茶铺',
        '理发店',
        '烤冷面',
        '水席小馆',
        '文具书屋',
        '馋嘴烧烤',
        '奶茶研究所',
        '炒酸奶',
        '新安烫面角',
        '夜宵排档',
        '小碗汤',
      ][s > 0 ? i : 14 - i];
      let c = ['#b53628', '#184d43', '#dc8132', '#32547b', '#874937'][i % 5];
      box(g, i % 2 ? 0xd9c5aa : 0xb6a69b, 0, 5, 0, 10, 10, 9);
      box(g, metal, 0, 1.8, -4.53, 9.4, 3.6, 0.1);
      for (let k = -4; k <= 4; k += 2) {
        box(g, 0x648391, k, 7, -4.56, 1.6, 2, 0.12);
        box(g, pale, k, 1.8, -4.68, 0.08, 3.6, 0.1);
      }
      sign(g, n, 0, 4.25, -4.7, 9.94, 1.57, 'white', c);
      for (let j = 0; j < 16; j++)
        box(g, j % 2 ? pale : 0xb94539, j * 0.6 - 4.5, 3.3, -5, 0.61, 0.1, 1.7).rotation.x = -0.18;
      box(g, 0x98714e, 0, 0.61, -5, 6, 1.2, 1);
      for (let j = -2; j <= 2; j++) {
        let a = j * 1.14;
        if (i % 3 === 0) {
          box(g, orange, a, 1.43, -5.1, 1, 0.39, 1);
          for (let k = -1; k <= 1; k++)
            cyl(g, j % 2 ? 0x759535 : 0xd95532, a + k * 0.29, 1.68, -5.42, 0.144, 0.23, 7);
        } else if (i % 3 === 1) {
          cyl(g, pale, a, 1.44, -5.21, 0.18, 0.42);
          box(g, orange, a, 1.68, -5.21, 0.34, 0.05, 0.34);
        } else {
          box(g, metal, a, 1.43, -5.14, 0.89, 0.43, 0.6);
          box(g, orange, a, 1.68, -5.14, 0.83, 0.08, 0.52);
        }
      }
      for (let s of [-1, 1]) {
        cyl(g, 0xff6232, s * 3, 2.84, -5.8, 0.29, 0.58, 9);
        box(g, orange, s * 3, 2.4, -5.8, 0.08, 0.37, 0.08);
      }
      w.stops.push({ x: -525 + s * 9, z, name: n, shop: n + ' · 打卡', price: 2 });
    }
  for (let s of [-1, 1]) w.block(-525 + s * 16, -62, 10, 150);
  for (let i = 0; i < 22; i++) {
    box(street, pale, 0, 0.091, 17 - i * 10, 0.17, 0.012, 4);
    for (let s of [-1, 1]) {
      box(street, pale, s * 6.45, 0.1, 17 - i * 10, 0.12, 0.042, 10);
      if (i % 2 === 0) {
        cyl(street, metal, s * 7.35, 2.26, 17 - i * 10, 0.084, 4.5, 7);
        box(street, metal, s * 7.35, 4.55, 17 - i * 10, 1.4, 0.12, 0.49);
        box(street, 0xfff4bf, s * 7.35, 4.45, 17 - i * 10, 1.25, 0.09, 0.4);
      }
    }
  }
  sign(street, '龙祥街   LONGXIANG ST', -8, 3, 30, 5, 0.89, 'white', '#176497', 0);
  box(street, metal, -8, 1.5, 30, 0.11, 3, 0.11);
  bake(street);
  w.chunks.push([street, -525, -60, 293]);
  const shed = new T.Group(),
    sites = [];
  box(shed, 0x49738b, 0, 2.65, 0, 13, 0.16, 4.8).rotation.x = 0.1;
  sign(shed, '电动自行车充电区   ·   有序停放', 0, 2.81, -2.42, 10, 0.46);
  for (let i = -6; i <= 6; i++) {
    box(shed, pale, i, 0.059, 0, 0.07, 0.035, 4);
    if (i % 2 === 0) {
      box(shed, metal, i, 1.27, 1.8, 0.13, 2.54, 0.13);
      box(shed, 0x5b9682, i, 1.24, 1.65, 0.48, 0.55, 0.22);
      for (let s of [-1, 1]) box(shed, 0x222627, i + s * 0.1, 1.21, 1.52, 0.12, 0.16, 0.06);
    }
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++)
      box(shed, i % 2 ? 0xe3bb48 : pale, 7 + i * 0.49, 0.25 + j * 0.42, 0, 0.47, 0.4, 0.65);
  sign(shed, '快递柜', 8, 2.3, -0.36, 2.45, 0.4);
  sign(shed, '社区公告栏', -8, 1.7, 0, 3, 0.83);
  for (let i = 0; i < 4; i++)
    box(shed, [0x416db9, 0x52886e, 0xa94536, metal][i], -9 + i * 0.69, 0.48, -0.5, 0.65, 0.96, 0.67);
  box(shed, metal, -8, 2.34, 0, 3.4, 0.12, 2);
  bake(shed);
  for (let q of w.zones.filter((q) => /园\d/.test(q.n))) {
    let x = q.x + q.a - 11,
      z = q.z - q.b - 6;
    sites.push([x, z, 0, 1, w.land(x, z)]);
    let g = group(w.scene, q.x - 10, q.y, q.z - q.b);
    sign(g, '校园超市     ·     文印服务', 0, 2.86, -0.53, 10, 0.84, 'white', '#246657');
    box(g, orange, 0, 2.39, -0.76, 10, 0.09, 1.5);
    box(g, metal, 0, 0.53, -0.74, 9, 1, 1.2);
    bake(g);
    w.chunks.push([g, q.x, q.z, 106]);
  }
  w.sheds = sites;
  instances(w.scene, shed, sites);
  for (let [x, z] of w.garages) {
    let g = group(w.scene, x, w.land(x, z), z);
    box(g, 0x606973, 0, -2.21, 14, 8, 0.21, 28.35).rotation.x = 0.149;
    box(g, 0x437f79, 0, -4.33, 46, 40, 0.26, 36);
    for (let s of [-1, 1]) {
      box(g, metal, s * 4, -1.7, 14, 0.24, 5.8, 28);
      w.block(x + s * 4, z + 14, 0.24, 28);
      w.block(x + s * 20, z + 46, 0.22, 36);
      box(g, pale, s * 20, -2.25, 46, 0.25, 4, 36);
      box(g, pale, s * 12, -2.25, 28, 16, 4, 0.2);
    }
    w.block(x, z + 64, 40, 0.22);
    box(g, pale, 0, -2.25, 64, 40, 4, 0.21);
    box(g, pale, 0, -0.43, 48, 40, 0.22, 32);
    for (let s of [-1, 1]) box(g, metal, 3.92 * s, 1.5, 0, 0.21, 3, 0.22);
    box(g, metal, 0, 3, 2, 9, 0.23, 6);
    sign(g, 'P    地下停车场     ↓    限高 2.2 m', 0, 3, -1.2, 8, 0.81, 'white', '#175d9a');
    for (let i = -8; i < 8; i++) box(g, i % 2 ? orange : metal, i * 0.5 + 0.25, 2.31, 0, 0.5, 0.2, 0.14);
    for (let i = 0; i < 28; i++) box(g, 0x969b98, 0, -0.15 * i + 0.01, i, 7.9, 0.028, 0.13);
    for (let i = -5; i <= 5; i++)
      for (let s of [-1, 1]) {
        box(g, pale, i * 3, -4.18, 46 + s * 12, 0.09, 0.02, 8);
        if (i % 2 === 0) {
          box(g, pale, i * 3, -2.3, 46 + s * 7, 0.74, 3.8, 0.74);
          box(g, orange, i * 3, -3, 46 + s * 7, 0.78, 0.53, 0.78);
          box(g, 0xffffee, i * 3, -0.65, 46 + s * 5, 3, 0.12, 0.33);
        }
      }
    bake(g);
    w.chunks.push([g, x, z, 210]);
  }
  const h = group(w.scene, 625, w.land(625, 1080), 1080);
  for (let i = -1; i <= 1; i++) {
    let H = i ? 36 : 56;
    box(h, pale, i * 48, H / 2, 0, 46, H, 34);
    for (let j = 4; j < H; j += 3.8) box(h, 0x46728a, i * 48, j, 0, 46.4, 2, 34.4);
  }
  sign(h, '河南科技大学第一附属医院（开元院区）', 0, 58, -17.3, 77, 4, '#cf3434', '#fff');
  bake(h);
  w.chunks.push([h, 625, 1080, 510]);
}
export function gates(w, p, dt, notify) {
  for (let d of w.doors) {
    let dx = p.x - d.cx,
      dz = p.z - d.cz,
      near =
        Math.abs(dx * d.co - dz * d.si) < d.width * 0.5 + 0.18 &&
        Math.abs(dx * d.si + dz * d.co) < (p.ride ? 10 : 3);
    if (near && !d.open) {
      bell();
      notify(d.car ? '车辆通道 · 抬杆放行' : '滴 — 验证通过', 1.6);
    }
    d.open = Math.min(1, Math.max(0, d.open + dt * (near ? 3 : -1.6)));
    d.arm.rotation.z = d.s * d.open * 1.56;
  }
}
