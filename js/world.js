import { T, box, cyl, rod, put, tile, sign, group, bake, canvas, mat, surface, rnd, clamp } from './kit.js';
import { details } from './details.js';
import { roads } from './landscape.js';
import { gateway, library, plaza, arch } from './landmarks.js';

// Source file lacks CRS/scale metadata. Fit to the two carriageways at road 342.
// Local +Z points into the campus. Keep this calibration separate from raw OSM.
export const tilt = Math.atan(0.183),
  scale = 2.5;
const co = Math.cos(tilt),
  si = Math.sin(tilt);
export function project([x, z]) {
  x += 7.12;
  z += 324.07;
  return [scale * (co * x - si * z), scale * (si * x + co * z)];
}
const bounds = (pts) => [
  Math.min(...pts.map((p) => p[0])),
  Math.min(...pts.map((p) => p[1])),
  Math.max(...pts.map((p) => p[0])),
  Math.max(...pts.map((p) => p[1])),
];
function inside(pts, x, z) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = pts[i],
      [c, d] = pts[j];
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
function segmentDistance(x, z, a, b, c, d) {
  const dx = c - a,
    dz = d - b,
    t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(x - a - t * dx, z - b - t * dz);
}
function facade(brick, dorm) {
  return canvas(1024, 512, (g, W, H) => {
    const fill = (c, x, y, w, h) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    fill(brick ? '#ac6653' : '#d6d2c7', 0, 0, W, H);
    const r = brick ? 9 : 64;
    for (let j = 0; j < H; j += r)
      for (let i = -((j / r) % 2) * r; i < W; i += r * 2)
        fill('rgba(20,17,20,' + rnd() * 0.12 + ')', i, j, r * 2 - 1, r - 1);
    fill('#938f89', 0, 0, W, 34);
    fill('#e2dfd5', 0, 0, W, 18);
    for (let x = 0; x < W; x += 512) {
      fill('#282d37', x + 69, 90, 374, 306);
      fill('#e5e4d9', x + 76, 97, 360, 290);
      for (let j = 0; j < 3; j++) {
        const a = x + 85 + j * 116,
          sky = g.createLinearGradient(0, 102, 0, 380);
        sky.addColorStop(0, '#284257');
        sky.addColorStop(0.55, '#7694aa');
        sky.addColorStop(1, '#415564');
        fill(sky, a, 106, 106, 272);
        fill('#c7d0ce', a, 193, 106, 8);
        fill('#ffffff36', a + 1, 201, 9, 177);
      }
      fill('#d7d4c3', x + 55, 389, 401, 19);
      fill('#453b3755', x + 61, 408, 397, 13);
      if (dorm) {
        fill('#606263', x, 274, 512, 12);
        for (let i = 2; i < 510; i += 27) fill('#525457', x + i, 282, 6, 158);
        fill('#e5dcca', x, 430, 512, 59);
      }
    }
  });
}
const walls = [facade(false, false), facade(true, false), facade(true, true)].map(
  (map) => new T.MeshLambertMaterial({ map, side: T.DoubleSide }),
);
function shell(g, b) {
  const { pts, h } = b,
    p = [],
    uv = [],
    n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i],
      [a, d] = pts[(i + 1) % n],
      l = Math.hypot(a - x, d - z);
    if (l < 0.05) continue;
    const u = Math.max(0.5, Math.round(l / 3.8) * 0.5),
      v = Math.round(h / 3.55);
    p.push(x, 0, z, a, 0, d, a, h, d, x, 0, z, a, h, d, x, h, z);
    uv.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  put(g, geo, walls[/[嘉乾菁]园/.test(b.name) ? 2 : b.style === 'brick' ? 1 : 0], 0, 0, 0);
  const roof = new T.ShapeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))));
  roof.rotateX(-Math.PI / 2);
  put(g, roof, 0x969997, 0, h, 0);
}
const names = [
  '材料科学与工程学院',
  '信息工程学院 · 人工智能学院',
  '土木建筑学院',
  '数学与统计学院',
  '化学化工学院',
  '综合教学楼',
];
export class Campus {
  constructor(scene, d) {
    this.scene = scene;
    this.chunks = [];
    this.blocks = [];
    this.stops = [];
    this.dingZ = 595;
    this.roads = d.roads.map((r) => ({ ...r, w: r.w * scale, pts: r.pts.map(project) }));
    this.segments = [];
    for (const r of this.roads)
      for (let i = 1; i < r.pts.length; i++) this.segments.push([...r.pts[i - 1], ...r.pts[i], r.w * 0.5]);
    this.waters = d.waters.map((r) => ({ ...r, pts: r.pts.map(project) }));
    this.buildings = d.buildings.map((b) => ({
      ...b,
      pts: b.pts.map(project),
      name: b.name.replace(/^工科(\d)$/, '工科$1号楼').replace(/^([菁乾]园\d+)$/, '$1号楼'),
      c: project([b.cx, b.cz]),
    }));
    this.water();
    const ground = surface('#88ad57', 0, 0, 42);
    tile(scene, ground, 0, -0.054, 740, 3500, 3500, 5);
    this.build();
    gateway(this);
    library(this);
    plaza(this);
    arch(this);
    this.bridge();
    this.shops(d.pois);
    details(this);
    roads(this);
  }
  block(x, z, w, d) {
    this.blocks.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
  }
  onRoad(x, z, r = 0) {
    return this.segments.some(
      ([a, b, c, d, w]) =>
        x > Math.min(a, c) - w - r &&
        x < Math.max(a, c) + w + r &&
        z > Math.min(b, d) - w - r &&
        z < Math.max(b, d) + w + r &&
        segmentDistance(x, z, a, b, c, d) < w + r,
    );
  }
  solid(x, z, r = 0.38, ignoreWater = false) {
    if (x < -1030 || x > 900 || z < -100 || z > 1680) return true;
    for (const [a, b, c, d, p] of this.blocks)
      if (
        x + r > a &&
        x - r < c &&
        z + r > b &&
        z - r < d &&
        (!p ||
          inside(p, x, z) ||
          inside(p, x + r, z) ||
          inside(p, x - r, z) ||
          inside(p, x, z + r) ||
          inside(p, x, z - r))
      )
        return true;
    if (!ignoreWater && this.bridgeHeight?.(x, z) > 0) return false;
    if (
      !ignoreWater &&
      this.waters.some((w) => inside(w.pts, x, z)) &&
      !(Math.abs(x) < 19 && z > 211 && z < 331) &&
      !this.onRoad(x, z)
    )
      return true;
    return false;
  }
  water() {
    const map = canvas(512, 512, (g) => {
      g.fillStyle = '#438785';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3300; i++) {
        g.fillStyle = rnd() < 0.5 ? '#defaf63e' : '#124e5e40';
        g.fillRect(rnd() * 512, rnd() * 512, 4 + rnd() * 37, 1 + rnd() * 2);
      }
    });
    map.repeat.set(0.043, 0.086);
    this.ripple = map;
    for (const w of this.waters) {
      const geom = new T.ShapeGeometry(new T.Shape(w.pts.map(([x, z]) => new T.Vector2(x, -z))));
      geom.rotateX(-Math.PI / 2);
      put(this.scene, geom, map, 0, -0.006, 0);
    }
  }
  bridge() {
    const g = group(this.scene);
    tile(g, 0xb9ad98, 0, 0.05, 268, 12, 64);
    for (let s of [-1, 1]) {
      for (let i = 0; i < 9; i++) tile(g, 0xffdd85, s * 12.3, 0.066, 240 + i * 7, 0.14, 3.35);
      tile(g, 0xb9ad98, s * 12.3, 0.056, 268, 13.5, 64);
      tile(g, surface('#626873', 0, 0, 30), s * 12.3, 0.061, 268, 9, 64);
      for (let i = 0; i < 23; i++) {
        const z = 237 + i * 2.8;
        box(g, 0xe3dace, 19 * s, 0.72, z, 0.35, 1.44, 0.35);
        box(g, 0xf5e9d6, 19 * s, 1.43, z, 0.44, 0.13, 0.44);
        if (i < 22) {
          box(g, 0xd3c5b7, 19 * s, 0.46, z + 1.4, 0.22, 0.76, 2.7);
          box(g, 0xe3dace, 19 * s, 1.16, z + 1.4, 0.25, 0.22, 2.8);
        }
      }
      sign(g, '琴 湖 桥', 18.84 * s, 0.48, 269, 2.4, 0.69, '#ffc555', '#958474', (s * Math.PI) / 2);
      this.block(19 * s, 268, 0.35, 64);
    }
    bake(g);
  }
  build() {
    const groups = new Map();
    for (let b of this.buildings) {
      const [x, z] = b.c,
        ix = Math.round(x / 190),
        iz = Math.round(z / 190),
        key = ix + ':' + iz;
      if (!groups.has(key)) groups.set(key, group(this.scene));
      const g = groups.get(key);
      shell(g, b);
      this.blocks.push([...bounds(b.pts), b.pts]);
      if (b.name) {
        const match = b.name.match(/工科(\d)/);
        const [a, f, c] = bounds(b.pts);
        let pos = (a + c) / 2;
        sign(
          g,
          b.name,
          pos,
          b.h + 1.28,
          f,
          Math.min(c - a, Math.max(9, b.name.length * 1.9)),
          2.4,
          '#fffbdd',
          '#644c45',
        );
        if (match) sign(g, names[match[1] - 1], pos, b.h - 1.9, f - 0.5, 18, 2.3);
      }
    }
    for (let [k, g] of groups) {
      const [x, z] = k.split(':').map(Number);
      bake(g);
      this.chunks.push([g, x * 190, z * 190, 445]);
    }
    this.teaching();
  }
  teaching() {
    const g = group(this.scene),
      stone = 0xe5dcd0;
    // Estimated footprints west of the ceremonial axis, not part of the OSM layer.
    const sites = [
      [-213, 660],
      [-100, 660],
      [-261, 720],
      [-90, 724],
      [-177, 793],
      [452, 788],
    ];
    sites.forEach(([x, z], i) => {
      const name = i === 5 ? '工科2号楼' : '公教' + (i + 1) + '号楼';
      const pts = [
        [-43, -10],
        [43, -10],
        [43, 10],
        [-43, 10],
      ].map(([a, b]) => [x + a, z + b]);
      const b = { pts, name, c: [x, z], h: 21, style: 'brick', estimated: true };
      this.buildings.push(b);
      shell(g, b);
      this.block(x, z, 86, 20);
      for (let s of [-1, 1]) {
        for (let k = -40; k <= 40; k += 8) box(g, stone, x + k, 10.5, z + s * 11, 0.95, 21, 1.28);
        for (let k of [4.1, 11, 18.1, 21.4]) box(g, stone, x, k, z + s * 11, 88, 0.56, 1.9);
        box(g, 0x3a5161, x, 2, z + s * 10.45, 8, 4, 0.8);
        box(g, stone, x, 4.22, z + s * 12, 14, 0.55, 7);
      }
      sign(g, name, x, 19.6, z - 12, 14, 2.1, '#fff7ed', '#813d33');
      if (i === 5) sign(g, names[1], x, 5.9, z - 12, 19, 1.7);
    });
    for (const [x, z, len, a] of [
      [-156.5, 660, 28, 0],
      [-100, 692, 45, Math.PI / 2],
      [-247, 690, 41, Math.PI / 2],
    ]) {
      let h = group(g, x, 0, z, a);
      box(h, 0x79a6b8, 0, 9, 0, len, 3.8, 5);
      for (let s of [-1, 1]) box(h, stone, 0, 9 + s * 2, 0, len, 0.42, 5.6);
      for (let i = -len / 2; i < len / 2; i += 2) box(h, 0xc4c2bc, i, 9, 0, 0.13, 4, 5.16);
    }
    bake(g);
    this.chunks.push([g, -90, 710, 720]);
  }
  shops(pois) {
    const g = group(this.scene);
    const places = [
      ['嘉园餐厅', -668, 464],
      ['菁园12号楼', -349, 1286],
      ['乾园食堂', 539, 846],
      ['第二学生食堂', -682, 736],
      ['第二学生食堂', -670, 736],
      ['嘉园12号楼', -535, 539],
      ['菁园11号楼', -432, 1425],
    ];
    places.forEach(([zone, x, z], i) => {
      const name = i < 5 ? pois[i + 3].name : i === 5 ? '快递中心' : '菜鸟驿站',
        color = i === 6 ? '#126fbd' : i === 5 ? '#007267' : '#c12326';
      // OSM POIs often lie inside the restaurant. Place the till on the reachable side.
      while (this.solid(x, z, 5, true) && z > 400) z -= 2;
      box(g, 0xf2e7cf, x, 1.9, z, 9, 3.8, 5);
      box(g, 0x24424b, x, 1.65, z - 2.54, 8.7, 2.92, 0.1);
      for (let j = -4; j <= 4; j += 2) box(g, 0xdfd7c8, x + j, 1.7, z - 2.66, 0.11, 3, 0.12);
      box(g, color, x, 3.54, z - 2.85, 9.4, 1.13, 0.92);
      sign(g, name, x, 3.52, z - 3.33, 7, 1, 'white', color);
      for (let k = 0; k < 18; k++)
        box(g, k % 2 ? 0xfff4df : color, x - 4.25 + k * 0.5, 2.74, z - 3.34, 0.5, 0.08, 1.68).rotation.x =
          -0.22;
      box(g, paleColor, x, 0.57, z - 2.96, 6.8, 1.14, 0.78);
      this.block(x, z, 9, 6.3);
      this.stops.push({
        x,
        z: z - 4.6,
        name: zone + ' · ' + name,
        shop: i < 3 ? '冰鲜柠檬水' : i === 3 ? '炸鸡' : i === 4 ? '披萨' : '取件',
        price: i < 3 ? 4 : i === 3 ? 12 : i === 4 ? 18 : 0,
        poi: i < 5 ? project([pois[i + 3].x, pois[i + 3].z]) : null,
      });
    });
    bake(g);
  }
  update(x, z, t) {
    this.ripple.offset.x = t * 0.015;
    for (let [g, a, b, r] of this.chunks) g.visible = Math.abs(a - x) < r && Math.abs(b - z) < r;
  }
}
const paleColor = 0xf5eee5;
