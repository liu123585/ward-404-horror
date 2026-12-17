import { T, group, box, cyl, sign, bake, tile, clamp } from './kit.js';
import { bell } from './sound.js';
const cream = 0xfff5d9,
  iron = 0x273c49,
  wood = 0xad7443;
const colors = ['#286459', '#9b262c', '#cb6525', '#30456a', '#934630', '#257483', '#b7404c'];
const glow = new T.MeshBasicMaterial({ color: 0xfff0c1 });
function stop(w, p, x, y, z, yaw = 0) {
  const name = p.name,
    shop = /菜鸟|快递|驿站/.test(name) ? '取件' : name + ' · 打卡';
  const offer = /蜜雪冰城/.test(name)
    ? ['冰鲜柠檬水', 4]
    : /必胜客/.test(name)
      ? ['披萨', 18]
      : /肯德基/.test(name)
        ? ['炸鸡', 12]
        : p.zone === 'tea'
          ? ['美子の茶', 6]
          : null;
  w.stops.push({
    x,
    y,
    z,
    name,
    poi: p,
    yaw,
    shop: offer ? name + ' · ' + offer[0] : shop,
    price: offer?.[1] ?? 0,
    enter: offer
      ? null
      : () => {
          bell();
          w.message(shop === '取件' ? name + ' · 已取件' : name + ' · 打卡成功');
        },
  });
}
// Fit the shop signs to each frontage in surveyed order, retaining the untouched map pins.
function space(list, lo, hi, gap, key) {
  list.sort((a, b) => a[key] - b[key]);
  if (!list.length) return;
  const step = Math.min(gap, (hi - lo) / Math.max(1, list.length - 1));
  const pools = [];
  for (let i = 0; i < list.length; i++) {
    pools.push({ v: list[i][key] - step * i, n: 1 });
    while (pools.length > 1 && pools.at(-2).v > pools.at(-1).v) {
      const b = pools.pop(),
        a = pools.at(-1);
      a.v = (a.v * a.n + b.v * b.n) / (a.n + b.n);
      a.n += b.n;
    }
  }
  let i = 0;
  for (let a of pools)
    for (let k = 0; k < a.n; k++) {
      list[i].slot = clamp(a.v, lo, hi - step * (list.length - 1)) + step * i;
      i++;
    }
  return step;
}
function front(g, p, width, i, street = false) {
  const name = p.name.split(/[（(]/)[0] || p.name,
    c = /蜜雪|肯德基|必胜客/.test(name)
      ? '#bf202c'
      : /库迪/.test(name)
        ? '#bd352c'
        : /瑞幸|菜鸟/.test(name)
          ? '#174da1'
          : colors[i % colors.length];
  const food = p.type.startsWith('05'),
    parcel = /快递|驿站|菜鸟/.test(name);
  box(g, iron, 0, 1.55, 0.63, width, 3.1, 0.23);
  box(g, food ? 0x93613a : 0x345669, 0, 1.48, 0.47, width - 0.22, 2.45, 0.08);
  for (let s of [-1, 1]) box(g, cream, s * (width / 2 - 0.075), 1.5, 0.22, 0.12, 3, 0.59);
  box(g, wood, 0, 0.52, 0, width - 0.18, 1.04, 0.78);
  box(g, cream, 0, 1.06, 0, width - 0.08, 0.07, 0.86);
  sign(g, name, 0, 2.79, -0.18, width - 0.04, 0.78, 'white', c);
  box(g, glow, 0, 2.36, 0, width - 0.22, 0.055, 0.38);
  if (!street) {
    const drink = /咖啡|鲜茶|蜜雪|益禾堂|幸运咖/.test(name);
    const label = parcel ? '扫码取件' : drink ? '点单   /   取餐' : food ? '取餐窗口' : '服务台';
    sign(g, label, 0, 0.72, -0.404, 1.8, 0.34, 'white', c);
    box(g, iron, width * 0.31, 1.3, -0.09, 0.065, 0.43, 0.09);
    box(g, iron, width * 0.31, 1.54, -0.09, 0.54, 0.36, 0.075).rotation.x = -0.16;
    box(g, 0x91c3c6, width * 0.31, 1.54, -0.135, 0.48, 0.29, 0.02).rotation.x = -0.16;
    for (let s of [-1, 1]) {
      for (let n = 0; n < 5; n++)
        box(g, 0x805138, s * (width * 0.5 - 0.18 - 0.11 * n), 0.52, -0.395, 0.042, 0.94, 0.045);
    }
    if (drink) {
      box(g, 0xb7bdbc, -width * 0.31, 1.47, 0.05, 0.98, 0.73, 0.56);
      box(g, iron, -width * 0.31, 1.4, -0.248, 0.84, 0.45, 0.06);
      for (let s of [-1, 1]) {
        const t = -width * 0.31 + s * 0.205;
        cyl(g, 0x573224, t, 1.948, 0.08, 0.147, 0.24, 10);
        cyl(g, 0xc7c7c7, t, 1.583, -0.318, 0.045, 0.125, 8);
        cyl(g, cream, t, 1.257, -0.31, 0.096, 0.163, 10);
      }
      for (let k = -1; k <= 1; k++) {
        box(g, iron, k * 0.96, 2, 0.277, 0.94, 0.57, 0.074);
        sign(g, ['鲜萃', '手作', '冷饮'][k + 1], k * 0.96, 2, 0.226, 0.85, 0.43, '#603b2a', '#ffeac4');
      }
    } else {
      for (let j = 0; j < 2; j++) {
        box(g, iron, 0, 1.79 + j * 0.28, 0.23, width - 0.42, 0.037, 0.41);
        for (let i = -5; i <= 5; i++)
          box(
            g,
            parcel ? 0xc79861 : [0xdeab56, 0xce654b, 0x628a85, cream][(i + 5 + j) % 4],
            i * width * 0.075,
            1.925 + j * 0.28,
            0.19,
            width * 0.064,
            0.214,
            0.27,
          );
      }
    }
  }
  if (street) {
    box(g, i % 2 ? 0xc7b499 : 0xc0beb3, 0, 4.7, 2.1, width, 3.1, 4);
    for (const s of [-1, 1]) box(g, 0x405762, s * width * 0.235, 4.71, 0.03, width * 0.38, 1.74, 0.12);
    for (let j = 0; j < 8; j++)
      box(
        g,
        j % 2 ? cream : c,
        width * ((j + 0.5) / 8 - 0.5),
        2.23,
        -0.46,
        width / 8 + 0.01,
        0.065,
        1.21,
      ).rotation.x = -0.15;
    if (food) {
      for (let s of [-1, 1]) {
        cyl(g, 0xd84525, s * width * 0.38, 1.91, -0.86, 0.148, 0.39, 8);
        cyl(g, 0xf6bc56, s * width * 0.38, 1.65, -0.86, 0.028, 0.18, 6);
      }
      if (i % 3 === 0) {
        cyl(g, wood, 0, 0.74, -1.8, 0.46, 0.08, 10);
        cyl(g, iron, 0, 0.39, -1.8, 0.065, 0.77, 6);
        for (let s of [-1, 1]) cyl(g, 0xb12d22, s * 0.72, 0.27, -1.8, 0.2, 0.54, 8);
      }
    }
  }
  for (let k = -1; k <= 1; k++) {
    if (food) {
      cyl(g, cream, k * 0.35, 1.25, -0.17, 0.118, 0.29, 8);
      cyl(g, c, k * 0.35, 1.32, -0.17, 0.125, 0.052, 8);
    } else
      for (let j = 0; j < 2; j++) {
        box(
          g,
          parcel ? 0xbd8656 : [0x77b9ae, 0xe99e52, 0xca5247][k + 1],
          k * 0.63,
          1.26 + j * 0.34,
          0.02,
          0.56,
          0.31,
          0.42,
        );
        box(g, cream, k * 0.63, 1.28 + j * 0.34, -0.2, 0.22, 0.12, 0.02);
      }
  }
}
function street(w) {
  const angle = Math.atan(0.403),
    c = Math.cos(angle),
    s = Math.sin(angle);
  const loc = (u, v) => [-525 + c * u + s * v, 64 - s * u + c * v];
  const shops = w.pois
    .filter((p) => p.zone === 'street')
    .map((p) => ({ p, u: (p.x + 525) * c - (p.z - 64) * s, v: (p.x + 525) * s + (p.z - 64) * c }));
  const g = group(w.scene, -525, 0, 64, angle);
  // End the street texture under the gate apron instead of above its asphalt.
  tile(g, 0xc9b69d, 0, 0.034, -181, 36, 382, 4);
  tile(g, 0x515965, 0, 0.048, -181, 12, 382, 3);
  for (let i = 1; i < 54; i++) box(g, cream, 0, 0.062, 5 - i * 7, 0.12, 0.012, 3);
  for (let side of [-1, 1]) {
    const row = shops.filter((a) => (a.u < 0 ? -1 : 1) === side);
    // Narrow only the packed stretches, avoiding lateral jumps across the road.
    const pitch = space(row, -368, 1, 3.24, 'v');
    for (let i = 0; i < row.length; i++) {
      const gap = Math.min(row[i].slot - (row[i - 1]?.slot ?? -375), (row[i + 1]?.slot ?? 7) - row[i].slot);
      row[i].width = clamp(gap, pitch, 5.1);
    }
    box(g, 0xbfae9c, side * 16, 3, -184, 7, 6, 374);
    // Recessed residential bays fill the gaps between the mapped storefronts.
    for (let j = 0; j < 62; j++) {
      const v = -3 - j * 6;
      const bay = group(g, side * 12.46, 0, v, (side * Math.PI) / 2);
      const [bx, bz] = loc(side * 13.65, v);
      w.block(bx, bz, 2.28, 6.15);
      box(bay, 0x8f765f, 0, 6, 0, 6, 0.27, 1.3);
      for (let k of [-1, 1]) {
        box(bay, 0x476071, k * 1.36, 4.52, -0.08, 2.02, 1.79, 0.09);
        box(bay, cream, k * 1.36, 4.52, -0.14, 0.055, 1.79, 0.05);
        box(bay, cream, k * 1.36, 3.62, -0.19, 2.24, 0.11, 0.35);
      }
      if (row.some((shop) => Math.abs(shop.slot - v) < 4.8)) continue;
      box(bay, iron, 0, 1.49, -0.05, 5.2, 2.98, 0.16);
      for (let k of [-1, 1]) {
        box(bay, 0x64828b, 1.24 * k, 1.45, -0.18, 2.35, 2.76, 0.08);
        box(bay, cream, 0.29 * k, 1.32, -0.26, 0.04, 0.68, 0.05);
      }
      box(bay, 0x683828, 0, 3.04, -0.47, 5.48, 0.18, 1.5);
      for (let k of [-1, 1]) {
        cyl(bay, 0xc83d24, k * 1.85, 2.56, -0.99, 0.24, 0.59, 10);
        box(bay, 0xe9a738, k * 1.85, 2.06, -0.99, 0.064, 0.43, 0.06);
      }
      if (j % 2 === 0) {
        box(bay, wood, 0, 0.74, -2.81, 2.6, 1.1, 1.22);
        box(bay, 0xa6312c, 0, 2.53, -2.81, 2.98, 0.12, 1.65);
        for (let k of [-1, 1]) box(bay, iron, k * 1.22, 1.9, -2.81, 0.06, 1.23, 0.08);
        for (let k = -3; k <= 3; k++)
          for (let n = 0; n < 3; n++)
            cyl(bay, [0xf2ac33, 0xc53c19, 0x7f942f][n], k * 0.316, 1.4, -3.15 + n * 0.32, 0.141, 0.22, 7);
      }
    }
    for (let i = 0; i < row.length; i += 8) {
      const batch = group(w.scene, -525, 0, 64, angle);
      for (let j = i; j < Math.min(i + 8, row.length); j++) {
        const { p, slot, width } = row[j],
          object = group(batch, side * 11, 0, slot, (side * Math.PI) / 2);
        front(object, p, width - 0.025, j, true);
        const [x, z] = loc(side * 11.85, slot),
          [u, v] = loc(side * 8.65, slot);
        w.block(x, z, 2.5, width);
        stop(w, p, u, 0, v, angle + (side * Math.PI) / 2);
      }
      bake(batch);
      w.chunks.push([batch, ...loc(side * 11, row[i].slot + 13), 112]);
    }
    for (let j = 0; j < 19; j++) {
      cyl(g, iron, side * 6.35, 2.3, -j * 20, 0.063, 4.6, 7);
      box(g, glow, side * 6.35, 4.55, -j * 20, 1.42, 0.12, 0.36);
      if (j % 3 === 0)
        sign(g, '龙翔商业街', side * 6.35, 3.21, -j * 20 + 0.09, 2.2, 0.54, 'white', '#aa352d', 0);
    }
  }
  bake(g);
  w.chunks.push([g, -590, -105, 390]);
  const approach = group(w.scene, -525, 0, 95);
  // The continuous plaza apron in district.js owns the surface up to 龙翔街.
  for (let s of [-1, 1]) {
    box(approach, iron, s * 7.35, 2.85, -21, 0.27, 5.7, 0.27);
    for (let j = 0; j < 4; j++) cyl(approach, 0xce4424, s * (6.7 - j * 0.84), 4.63, -21, 0.22, 0.55, 10);
  }
  box(approach, 0x733122, 0, 5.7, -21, 15.6, 0.45, 0.75);
  sign(approach, '龙 翔 商 业 街', 0, 5.65, -20.53, 7.2, 1.26, '#ffedbd', '#922c20', 0);
  sign(approach, '龙翔街   LONGXIANG ST', -8, 3, -12, 5, 0.78, 'white', '#145d88', 0);
  box(approach, iron, -8, 1.5, -12, 0.1, 3, 0.1);
  bake(approach);
  w.chunks.push([approach, -525, 95, 192]);
  w.roads.push({ guideOnly:true, w: 12, pts: [[-525, 120], [-525, 64], loc(0, -369)] });
}
function passage(w) {
  const y = w.marketY,
    g = group(w.scene, 0, y, 0);
  const pad = group(w.scene, 488.45, y, 943);
  box(pad, 0x89938d, 0, -0.14, 0, 9, 0.24, 3.2);
  for (let j = -3.5; j <= 3.5; j++) box(pad, cream, j * 1.38, -0.009, 0, 0.056, 0.013, 3);
  sign(pad, '乾园   ·   个人电动车停放区', 0, 2.13, 1.52, 5.13, 0.49, 'white', '#186356');
  for (let s of [-1, 1]) box(pad, iron, s * 2.36, 1, 1.58, 0.082, 2.21, 0.082);
  bake(pad);
  w.chunks.push([pad, 488, 943, 112]);
  for (let i = 0; i < 24; i++) {
    box(g, 0xc9c2ab, 490.25 + i * 0.5, -0.18 * i - 0.276, 925, 0.502, 0.192, 6);
    box(g, 0xb18c51, 490.06 + i * 0.5, -0.18 * (i + 1) + 0.017, 925, 0.115, 0.022, 6);
  }
  box(g, 0xc8bfaf, 552, -4.42, 925, 100, 0.2, 22);
  for (let side of [-1, 1]) {
    box(g, 0xd6cfc1, 498, -1.72, 925 + side * 3.09, 16, 5.24, 0.18);
    box(g, iron, 498, 1.02, 925 + side * 3.09, 16, 0.08, 0.14);
    w.block(498, 925 + side * 3.09, 16, 0.16);
    box(g, iron, 490, 1.8, 925 + side * 3, 0.2, 3.6, 0.2);
    if (side === 1) box(g, 0xb1a890, 553.8, -2.23, 933, 96, 4.25, 0.36);
    else {
      box(g, 0xb1a890, 510, -2.23, 917, 8, 4.25, 0.36);
      box(g, 0xb1a890, 562, -2.23, 917, 80, 4.25, 0.36);
    }
    box(g, 0xd4c3a8, 518 + 4 * side, -2.23, 908, 0.21, 4.25, 18);
    for (let j = 0; j < 4; j++) {
      const t = 902 + j * 4;
      box(g, wood, 518 + 3 * side, -3.59, t, 1.22, 1.46, 2.85);
      box(g, cream, 518 + 3 * side, -2.81, t, 1.31, 0.12, 2.98);
      for (let k of [-1, 1]) cyl(g, iron, 518 + 1.84 * side, -3.95, t + 0.68 * k, 0.34, 0.74, 10);
      box(g, glow, 518 + 1.3 * side, -0.55, t, 0.25, 0.08, 2.78);
    }
    box(g, 0xcc9960, 553.8, -4.29, 925 + side * 4.7, 96, 0.035, 0.11);
  }
  box(g, 0xcbbb99, 518, -4.42, 907, 8, 0.2, 22);
  box(g, 0xdfd5c7, 518, -0.29, 907, 8, 0.23, 22);
  box(g, 0x204d42, 518, -2.25, 899, 8, 4.3, 0.23);
  sign(g, '美子の茶    ·    地面店 ↑', 518, -2.28, 899.16, 5.58, 0.93, '#ffe6be', '#214d42', 0);
  sign(g, '休息区   |   上方美子の茶', 518, -1.02, 917.22, 6.48, 0.85, 'white', '#155853', 0);
  for (let j = 0; j < 24; j++)
    for (let side of [-1, 1]) {
      box(g, 0x986749, 508 + j * 3.95, -2.4, 925 + side * 7.7, 0.125, 3.91, 0.31);
      box(g, glow, 508 + j * 3.95, -0.61, 925 + side * 3.82, 2.96, 0.07, 0.13);
    }
  box(g, iron, 601.4, -2.2, 925, 0.25, 4.35, 16);
  box(g, 0xdbd4c5, 554, -0.29, 925, 96, 0.23, 16);
  for (let s of [-1, 1]) {
    box(g, 0x5f6966, 498, 0.06, 925 + s * 4.46, 16, 0.12, 2.78);
    box(g, glow, 498, 0.74, 925 + s * 3.0, 15.9, 0.06, 0.08);
  }
  sign(g, '乾园地下商业街   ↓   B1', 489.86, 3.43, 925, 6.32, 0.87, '#ffecb2', '#174957', -Math.PI / 2);
  sign(g, 'B1   乾园商业街', 601.21, -2.15, 925, 6.4, 1.1, 'white', '#146760', -Math.PI / 2);
  for (let j = 0; j < 16; j++) {
    box(g, glow, 509 + j * 6, -0.5, 925, 4.2, 0.08, 0.4);
    for (let side of [-1, 1]) box(g, 0x766055, 509 + j * 6, -0.54, 925 + side * 3.4, 0.13, 0.21, 6.3);
  }
  const list = w.pois.filter((p) => p.zone === 'underground');
  for (let side of [-1, 1]) {
    const row = list.filter((p) => (p.z < 924 ? -1 : 1) === side).map((p) => ({ x: p.x, p }));
    const width = space(row, side < 0 ? 526 : 510, 597, 5.68, 'x');
    for (let [i, { p, slot }] of row.entries()) {
      front(group(g, slot, -4.32, 925 + side * 6.6, side === 1 ? 0 : Math.PI), p, width - 0.1, i);
      stop(w, p, slot, y - 4.32, 925 + side * 4.5, side === 1 ? 0 : Math.PI);
    }
  }
  bake(g);
  w.chunks.push([g, 548, 925, 118]);
  const p = w.tea,
    shop = group(w.scene, p.x, y, p.z, Math.PI);
  box(shop, 0xb6afa0, 0, -0.03, -1.39, 10, 0.23, 6.45);
  for (let s of [-1, 1]) {
    box(shop, wood, 3 * s, 0.52, -3.14, 1.84, 0.13, 0.46);
    for (let j of [-1, 1]) box(shop, iron, 3 * s + 0.61 * j, 0.29, -3.14, 0.08, 0.57, 0.31);
    for (let k = 0; k < 9; k++)
      box(shop, k % 2 ? cream : 0x3c8464, s * (0.23 + k * 0.45), 2.92, -1.18, 0.456, 0.083, 1.24).rotation.x =
        -0.19;
  }
  box(shop, 0xffefd7, 0, 1.69, 1.45, 8.3, 3.38, 2.8);
  box(shop, 0x28534c, 0, 1.72, -0.02, 7.9, 2.7, 0.25);
  box(shop, wood, 0, 0.55, -0.4, 7.7, 1.1, 1);
  box(shop, cream, 0, 1.14, -0.4, 7.9, 0.1, 1.12);
  box(shop, 0x307163, 0, 3.7, 0, 8.7, 0.98, 3.25);
  sign(shop, '美 子 の 茶', 0, 3.73, -1.65, 6.4, 0.89, '#fffed9', '#23604f');
  sign(shop, '美子的茶   ·   乾园', 0, 1.95, -0.18, 3.2, 0.66, '#22584a', '#fff8db');
  for (let i = -3; i <= 3; i++) {
    cyl(shop, cream, i * 0.76, 1.35, -0.64, 0.14, 0.3);
    cyl(shop, 0x3d946b, i * 0.76, 1.42, -0.64, 0.15, 0.07);
    cyl(shop, glow, i, 2.92, -1, 0.12, 0.44);
  }
  for (let s of [-1, 1]) box(shop, wood, s * 3.92, 1.66, -1, 0.17, 3.32, 0.18);
  w.block(p.x, p.z - 1, 8.3, 4);
  stop(w, p, p.x, y, p.z + 2.5, Math.PI);
  bake(shop);
  w.chunks.push([shop, p.x, p.z, 186]);
}
export function markets(w) {
  street(w);
  passage(w);
  const occupied = [];
  for (const p of w.pois) {
    if (p.front || !['jing', 'jia', 'second', 'qian'].includes(p.zone)) continue;
    let point;
    for (let r = 0; r < 20 && !point; r += 1)
      for (let i = 0; i < 12; i++) {
        const x = p.x + Math.cos((i * Math.PI) / 6) * r,
          z = p.z + Math.sin((i * Math.PI) / 6) * r;
        if (
          w.solid(x, z, 1.7) ||
          w.solid(x, z - 2, 0.5) ||
          w.lake(x, z) != null ||
          w.zones.some((q) => Math.abs(x - q.x) < 5 && Math.abs(z - q.z) < q.b + 5) ||
          occupied.some(([u, v]) => Math.abs(x - u) < 5.1 && Math.abs(z - v) < 3.3)
        )
          continue;
        point = [x, z];
        break;
      }
    const [x, z] = point || [p.x, p.z],
      y = w.land(x, z),
      g = group(w.scene, x, y, z);
    front(g, p, 4.8, occupied.length);
    bake(g);
    w.chunks.push([g, x, z, 76]);
    occupied.push([x, z]);
    stop(w, p, x, y, z - 1.75);
  }
}
