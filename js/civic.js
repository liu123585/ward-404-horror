import { T, box, cyl, sign, bake, group, clamp, glaze } from './kit.js';

// The source is an almost circular ring (B43). Positions use the guide's
// compass, not unrotated world -Z. Forecourt dimensions are scene estimates.
export function forecourt(b, tilt) {
  const [l, f, r, d] = b.rect, x = (l + r) / 2, z = (f + d) / 2;
  const radius = Math.min(r - l, d - f) / 2, cut = Math.asin(7 / radius);
  const door = radius * Math.cos(cut), yaw = -Math.PI / 4 - tilt;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
  const local = (a, b) => [c * (a - x) - s * (b - z), s * (a - x) + c * (b - z)];
  const outside = (u, t) => at(u, -door - t);
  const drop = (u, t) => {
    const depth = clamp(Math.min(t - 4, 26 - t), 0, 6);
    return Math.abs(u) < 5 ? 0.15 * Math.round(depth * 2) : depth * 0.3;
  };
  const [px, pz] = outside(0, 15);
  const contains = (a, b) => Math.abs(a - px) < 23 && Math.abs(b - pz) < 23;
  return {
    x, z, radius, cut, door, yaw, at, local, outside, drop, px, pz,
    cutout(a, b) {
      if (!contains(a, b)) return false;
      const [u, v] = local(a, b), t = -v - door;
      return Math.abs(u) < 10.6 && t > 2.5 && t < 27.5;
    },
    floor(a, h) {
      if (!contains(a, h)) return null;
      const [u, v] = local(a, h), t = -v - door;
      if (Math.abs(u) <= 13 && t >= 0 && t <= 30)
        return b.level - (Math.abs(u) < 10 ? drop(u, t) : 0);
      return null;
    },
  };
}

function court(w, g, site) {
  const { door, outside, drop, yaw } = site;
  const stone = 0xdbcab3, edge = 0x716457, iron = 0x30414b;
  const floor = group(g, 0, 0, -door);
  // Visible treads and parallel smooth lanes share the same depth sampler.
  for (const t of [2, 28]) box(floor, stone, 0, -0.17, -t, 26, 0.34, 4);
  box(floor, stone, 0, -1.98, -15, 20, 0.36, 10);
  for (let i = 0; i <= 12; i++) for (const dir of [-1, 1]) {
    const t = dir < 0 ? 4 + i / 2 : 26 - i / 2;
    const middle = t - dir * (i === 0 ? 0.125 : i === 12 ? -0.125 : 0);
    const depth = drop(0, t), width = i === 0 || i === 12 ? 0.25 : 0.5;
    box(floor, i % 2 ? 0xcebdab : stone, 0, -depth - 0.16, -middle, 10, 0.32, width);
    box(floor, edge, 0, -depth + 0.006, -middle + dir * (width / 2 - 0.055), 10, 0.012, 0.055);
  }
  for (let j = -4; j <= 4; j++) {
    box(floor, edge, j * 2, -1.797, -15, 0.018, 0.006, 10);
    box(floor, edge, 0, -1.797, -15 + j, 20, 0.006, 0.018);
  }
  for (const side of [-1, 1]) {
    box(floor, stone, side * 11.5, -1.2, -15, 3, 2.4, 22);
    for (const dir of [-1, 1]) {
      const run = Math.hypot(6, 1.8);
      box(floor, 0xa8a6a0, side * 7.5, -1.0044, -(15 + dir * 8), 5, 0.2, run + 0.075).rotation.x = dir * Math.atan(0.3);
    }
    for (let j = 0; j <= 11; j++) {
      const t = 4 + 2 * j, u = side * 10, y = -drop(7, t);
      box(floor, iron, u, (1.03 + y) / 2, -t, 0.12, 1.03 - y, 0.12);
      if (j < 11) for (const h of [1, 0.47])
        box(floor, iron, u, h, -t - 1, 0.09, 0.08, 2.04);
    }
    w.oriented(...outside(side * 10, 15), yaw, 0.18, 22.1);
    for (const t of [6, 15, 24]) {
      const u = side * 11.48;
      box(floor, edge, u, 0.26, -t, 1.65, 0.52, 3.7);
      box(floor, 0x527c46, u, 0.73, -t, 1.52, 0.5, 3.55);
      w.oriented(...outside(u, t), yaw, 1.65, 3.7);
      for (let j = -4; j <= 4; j++)
        cyl(floor, j % 2 ? 0xf19888 : 0xffdc94, u + 0.38 * Math.cos(j * 3), 1, -t + j * 0.36, 0.15, 0.17, 6);
    }
    for (const t of [10.2, 19.8]) {
      const u = side * 11.5;
      cyl(floor, iron, u, 1.96, -t, 0.09, 4);
      cyl(floor, 0xffedb4, u, 4.08, -t, 0.26, 0.56);
      cyl(floor, iron, u, 4.39, -t, 0.35, 0.09);
      w.oriented(...outside(u, t), yaw, 0.2, 0.2);
    }
  }
  const [x, z] = outside(0, 15);
  w.routes.push({ x, z, yaw, name: '会议中心 · 下沉广场' });
}

export function conference(w, b, entrance, detail) {
  const site = w.conference;
  const { x, z, yaw, door, radius, cut, at, outside, local } = site;
  const y = b.level, n = b.name;
  const g = group(w.scene, x, y, z, yaw);

  const stone = 0xe2d5be, iron = 0x293d4e, brass = 0xbd9053;
  const angle = (Math.PI * 2 - cut * 2) / 36;
  // One chord of the ring is the door. Never leave an old north-facing wall or collider behind it.
  for (let i = 0; i < 36; i++) {
    const a = cut + (i + 0.5) * angle, width = 2 * radius * Math.sin(angle / 2);
    const d = radius * Math.cos(angle / 2), u = d * Math.sin(a), v = -d * Math.cos(a);
    const bay = group(g, u, 0, v, -a);
    glaze(bay,0,3.95,0,width,7.9,.16,{frame:0x536273,divisions:width/4});
    box(bay, brass, width / 2, 4, 0, 0.24, 8, 0.48);
    box(bay, iron, 0, 3.8, 0, width, 0.2, 0.24);
    w.oriented(...at(u, v), yaw - a, width + 0.09, 0.32);
  }
  cyl(g, stone, 0, -0.27, 0, radius, 0.58, 72);
  cyl(g, 0xd3bf9f, 0, (b.h + 8) / 2, 0, radius, b.h - 8, 72);
  for (const h of [8, 11.8, 15.6, b.h]) {
    cyl(g, stone, 0, h, 0, radius + 0.62, 0.4, 72);
    if (h < b.h) cyl(g, 0x3c5562, 0, h + 1.95, 0, radius + 0.07, 1.6, 72);
  }
  cyl(g, 0x5b6b75, 0, b.h + 0.55, 0, radius * 0.68, 0.76, 48);
  const doors=[{at:-5.18,half:1.14,name:'侧门（游戏示意）'},{at:0,half:3.6,name:'主门'},{at:5.18,half:1.14,name:'侧门（游戏示意）'}];
  let u0=-7;
  const panelTo=(end)=>{
    const span=end-u0;
    if(span<.01)return;
    const u=(end+u0)*.5;
    glaze(g,u,4,-door,span,8,.17,{frame:0x536273,divisions:span/4});
    w.oriented(...at(u,-door),yaw,span,.20);
  };
  for(const d of doors){
    panelTo(d.at-d.half);
    entrance(w,g,d.at,-door,n,false,d);
    glaze(g,d.at,5.69,-door,2*d.half,4.62,.17,{frame:0x536273,divisions:2});
    u0=d.at+d.half;
  }
  panelTo(7);
  for (const s of [-1, 1]) {
    box(g, brass, 6.7 * s, 3.7, -door - 2, 0.43, 7.4, 0.51);
    w.oriented(...outside(6.7 * s, 2), yaw, 0.43, 0.51);
    box(g, brass, 8 * s, 0.042, -20, 0.13, 0.024, 19);
    w.oriented(...at(10.73 * s, -2.8), yaw, 0.26, 24);
  }
  box(g, iron, 0, 7.36, -door - 1.34, 17, 0.54, 5.6);
  box(g, iron, 0, 8.56, -door - 1, 14, 2.2, 0.35);
  sign(g, '会 议 中 心', 0, 8.56, -door - 1.2, 12, 2.04, '#ffe1a3', '#293d4e');
  box(g, 0x8a2731, 0, 0.05, -(door + 11) / 2, 5, 0.035, door - 11);
  detail(w, x, y, z, '报告厅', yaw);
  const steps = [];
  const step = (v, a, d, h) => {
    box(g, 0x8e302e, 0, h / 2, v, a * 2, h, d);
    steps.push([v, a, d / 2, h]);
  };
  for (let j = 0; j < 8; j++) step(-10.36 + j * 0.46, 9, 0.46, (j + 1) * 0.19);
  for (let j = 0; j < 9; j++) steps.push([5 - j * 1.4, 9, 0.7, j * 0.19]);
  for (let j = 0; j < 3; j++) step(6 + j * 0.6, 2.5, 0.6, (j + 1) * 0.16);
  steps.push([9, 9.5, 1.5, 0.65]);
  w.oriented(...at(0, 10.22), yaw, 15.4, 0.37);
  const q = { x, y, z, n, a: radius, b: radius, at, outside, yaw, door,
    contains: (a, b) => Math.hypot(a - x, b - z) <= radius && local(a, b)[1] >= -door,
    floorAt(p, a, b) {
      const [u, v] = local(a, b);
      for (const [h, r, d, k] of steps) if (Math.abs(v - h) <= d + 1e-6 && Math.abs(u) < r) return y + k;
      return y + 0.02;
    },
  };
  const [dx, dz] = outside(0, 2);
  w.zones.push(q);
  w.routes.push({ name: n, x: dx, z: dz, yaw });
  court(w, g, site);
  bake(g);
  w.chunks.push([g, x, z, 430]);
}
