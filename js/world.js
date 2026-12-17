import { terrain } from './terrain.js';
import { buildHall, vertical, linkGap } from './halls.js';
import { district } from './district.js';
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
  constructor(scene, d, dem) {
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
      name: (b.name.startsWith('肿')
        ? '河南科技大学第一附属医院（开元院区）'
        : b.name === '食堂'
          ? '乾园食堂'
          : b.name
      )
        .replace(/^工科(\d)$/, '工科$1号楼')
        .replace(/^([菁乾]园\d+)$/, '$1号楼'),
      c: project([b.cx, b.cz]),
    }));
    this.linkGap = linkGap;
    this.routes = [];
    this.props = [];
    this.zones = [];
    this.steps = [];
    this.doors = [];
    this.anim = [];

    for (let [i, n] of [
      [45, 4],
      [46, 5],
      [53, 8],
    ])
      this.buildings[i].name = '嘉园' + n + '号楼';
    this.buildings.push({
      name: '嘉园7号楼',
      c: [-684, 428],
      h: 20,
      pts: [
        [-738, 417],
        [-630, 417],
        [-630, 439],
        [-738, 439],
      ],
      estimatedDorm: true,
    });
  }
  async assemble(d, dem, stage) {
    // The retail frontage replaces the generic blocks that spanned the entire street.
    this.buildings = this.buildings.filter((b) => {
      const [l, f, r, d] = bounds(b.pts);
      return b.name || !(l < -518 && r > -532 && f < 0 && d > -145);
    });
    terrain(this, dem);
    this.water();
    await stage(55, '正在构建校园建筑与连廊…');
    this.build();
    gateway(this);
    library(this);
    plaza(this);
    arch(this);
    this.bridge();
    this.shops(d.pois);
    details(this);
    district(this);
    vertical(this);
    await stage(72, '正在铺设道路与林荫绿带…');
    roads(this);
    this.cells = new Map();
    for (let b of this.blocks)
      for (let x = Math.floor((b[0] - 1) / 24); x <= Math.floor((b[2] + 1) / 24); x++)
        for (let z = Math.floor((b[1] - 1) / 24); z <= Math.floor((b[3] + 1) / 24); z++) {
          let k = x + z * 128;
          if (!this.cells.has(k)) this.cells.set(k, []);
          this.cells.get(k).push(b);
        }
  }
  block(x, z, w, d, top) {
    this.blocks.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, null, top]);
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
  solid(x, z, r = 0.38, ignoreWater = false, y = -100) {
    if (y > 3.4 && linkGap(x, z)) return false;
    if (
      y > 3.4 &&
      y < 12 &&
      this.zones.some(
        (q) =>
          q.n.startsWith('公教') &&
          Math.abs(x - q.x) < 3.2 &&
          Math.abs(z - q.z + 2) < 4 &&
          Math.abs(x - q.x - 1.55) < 0.1 + r &&
          y > q.y + 3.7,
      )
    )
      return true;
    const L = this.lift;
    if (L && Math.abs(x - L.x) < 2.65 + r && Math.abs(z - L.z) < 2.67 + r) {
      if (
        Math.abs(x - L.x) > 2.38 - r ||
        z > L.z + 2.34 - r ||
        ((Math.abs(L.y - y) > 0.4 || L.open < 0.8) && z < L.z - 2.1)
      )
        return true;
    }

    if (x < -1030 || x > 900 || z < -303 || z > 1680) return true;
    for (const [a, b, c, d, p, top] of this.cells && r <= 1
      ? this.cells.get(Math.floor(x / 24) + 128 * Math.floor(z / 24)) || []
      : this.blocks)
      if (
        (top == null || y < top) &&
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
      let lake = put(this.scene, geom, map, 0, w.pts[0][1] > 900 ? 1.6 : -1.65, 0);
      lake.castShadow = false;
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
      const g = group(groups.get(key), 0, b.level, 0);
      if (b.name.includes('医院')) {
        this.block(625, 1080, 142, 34);
        continue;
      }
      if (b.name && !/医院|茶水|浴池/.test(b.name)) buildHall(this, b);
      else {
        shell(g, b);
        this.blocks.push([...bounds(b.pts), b.pts]);
      }
      if (b.name) {
        const match = b.name.match(/工科(\d)/);
        const [a, f, c] = b.rect;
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
      const a = i === 4 ? 53 : 43;
      const pts = [
        [-a, -10],
        [a, -10],
        [a, 10],
        [-a, 10],
      ].map(([a, b]) => [x + a, z + b]);
      const b = { pts, name, c: [x, z], h: 21, style: 'brick', estimated: true };
      this.buildings.push(b);
      b.rect = [x - a, z - 10, x + a, z + 10];
      b.level = this.land(x, z);
      buildHall(this, b);
    });
  }
  shops(pois) {
    const places = [
      ['嘉园餐厅', -668, 464],
      ['菁园12号楼', -349, 1286],
      ['乾园食堂', 539, 846],
      ['第二学生食堂', -682, 736],
      ['第二学生食堂', -670, 736],
      ['嘉园12号楼', -535, 539],
      ['菁园11号楼', -432, 1425],
      ['菁园12号楼', -338, 1286],
    ];
    places.forEach(([zone, x, z], i) => {
      const name = i < 5 ? pois[i + 3].name : i === 5 ? '快递中心' : '菜鸟驿站',
        color = i >= 6 ? '#126fbd' : i === 5 ? '#007267' : '#c12326';
      // OSM POIs often lie inside the restaurant. Place the till on the reachable side.
      const g = group(this.scene);
      if (i === 1 || i === 7) {
        const hall = this.zones.find((q) => q.n === zone);
        z = hall.z - hall.b - 2.56;
        x = hall.x - (i === 1 ? 20 : 9.5);
      } else while (this.solid(x, z, 5, true) && z > 400) z -= 2;
      const open = i === 1 || i >= 6;
      if (open) {
        this.routes.push({ name: zone + ' · ' + name, x, z: z - 8 });
        box(g, 0xe4dcd0, x, -0.12, z, 9, 0.35, 5.8);
        for (let s of [-1, 1]) {
          box(g, 0x243643, x + s * 4.17, 1.6, z - 2.44, 0.12, 3.2, 0.13);
          box(g, 0xfffada, x + s * 2.35, 3.58, z, 2.5, 0.07, 0.17);
        }
      }
      if (open) {
        box(g, 0xf9eddb, x, 1.9, z + 2.48, 9, 3.8, 0.12);
        box(g, 0xfff7e7, x, 3.73, z, 9, 0.14, 5);
        for (let s of [-1, 1]) {
          box(g, 0xf9eddb, x + s * 4.45, 1.9, z, 0.16, 3.8, 5);
          this.block(x + s * 4.45, z, 0.16, 5);
        }
        this.block(x, z + 2.48, 9, 0.14);
        if (i >= 6) {
          box(g, 0x1564b4, x - 1, 1.14, z - 2.96, 5.8, 0.12, 0.84);
          box(g, 0xd9ab6b, x - 2.45, 1.42, z - 2.96, 0.82, 0.42, 0.55);
          box(g, 0xfffaf1, x - 2.45, 1.42, z - 3.25, 0.3, 0.16, 0.035);
          sign(g, '取件台   /   自助扫码', x - 1, 0.71, z - 3.38, 3.3, 0.54, 'white', '#1564b4');
          for (let k = 0; k < 4; k++) {
            box(g, 0x2d4858, x, 0.48 + k * 0.61, z + 1.45, 8, 0.09, 1.2);
            for (let j = -5; j <= 5; j++) {
              box(g, j % 2 ? 0xc1935f : 0xe7b87d, x + j * 0.68, 0.77 + k * 0.61, z + 1.43, 0.61, 0.46, 0.82);
              box(g, 0xfffbf2, x + j * 0.68, 0.76 + k * 0.61, z + 1, 0.32, 0.17, 0.03);
            }
          }
          sign(g, '出示取件码', x, 3, z + 1, 3, 0.48);
        } else {
          box(g, 0xd62933, x - 1, 1.14, z - 2.96, 5.8, 0.12, 0.84);
          for (let j = -3; j <= 0; j++) {
            cyl(g, 0xfffaf1, x + j * 0.54, 1.37, z - 2.97, 0.145, 0.31);
            cyl(g, 0xd82528, x + j * 0.54, 1.37, z - 2.97, 0.15, 0.092);
            cyl(g, 0xe34535, x + j * 0.54, 1.65, z - 2.97, 0.018, 0.27);
          }
          for (let j = 0; j < 3; j++) {
            for (let s of [-1, 1])
              box(g, 0x344956, x - 2.75 + j * 2.72 + s, 3.17, z - 0.55, 0.03, 1.01, 0.03);
            box(g, 0xb21825, x - 2.75 + j * 2.72, 2.33, z - 0.55, 2.7, 0.67, 0.09);
            sign(
              g,
              ['冰鲜柠檬水  ¥4', '珍珠奶茶  ¥7', '鲜冰淇淋  ¥2'][j],
              x - 2.75 + j * 2.72,
              2.33,
              z - 0.62,
              2.6,
              0.59,
              '#bc1220',
              '#fff7db',
            );
          }
          sign(g, '蜜雪冰城    ·    取餐口', x - 1, 0.7, z - 3.38, 4.4, 0.57, 'white', '#d62933');
          box(g, 0xaab6bd, x + 2, 1, z + 1.68, 1.55, 2, 1.22);
          sign(g, '制冰机', x + 2, 1.71, z + 1, 1.28, 0.39);
          box(g, 0x303f4a, x + 1, 0.99, z - 2.32, 0.75, 0.57, 0.18);
          cyl(g, 0xf8d53d, x - 4.8, 1, z - 3, 0.69, 0.14).rotation.x = Math.PI / 2;
          sign(g, '柠檬同学', x - 4.8, 0.44, z - 3.1, 1.5, 0.46, 'white', '#d12b33');
          for (let s of [-1, 1])
            cyl(g, 0x312e30, x - 4.8 + s * 0.22, 1.07, z - 3.09, 0.068, 0.08).rotation.x = Math.PI / 2;
        }
      } else {
        box(g, 0xf2e7cf, x, 1.9, z, 9, 3.8, 5);
        box(g, 0x24424b, x, 1.65, z - 2.54, 8.7, 2.92, 0.1);
        for (let j = -4; j <= 4; j += 2) box(g, 0xdfd7c8, x + j, 1.7, z - 2.66, 0.11, 3, 0.12);
      }
      box(g, color, x, 3.54, z - 2.85, 9.4, 1.13, 0.92);
      sign(g, name, x, 3.52, z - 3.33, 7, 1, 'white', color);
      for (let k = 0; k < 18; k++)
        box(g, k % 2 ? 0xfff4df : color, x - 4.25 + k * 0.5, 2.74, z - 3.34, 0.5, 0.08, 1.68).rotation.x =
          -0.22;
      box(g, paleColor, x - (open ? 1 : 0), 0.57, z - 2.96, open ? 5.8 : 6.8, 1.14, 0.78);
      if (open) this.block(x - 1, z - 2.96, 5.8, 0.78);
      else this.block(x, z, 9, 6.3);
      this.stops.push({
        x,
        z: z - 4.6,
        name: zone + ' · ' + name,
        shop: i < 3 ? '冰鲜柠檬水' : i === 3 ? '炸鸡' : i === 4 ? '披萨' : '取件',
        price: i < 3 ? 4 : i === 3 ? 12 : i === 4 ? 18 : 0,
        poi: i < 5 ? project([pois[i + 3].x, pois[i + 3].z]) : null,
      });
      bake(g);
      g.position.y = this.land(x, z);
      this.chunks.push([g, x, z, 102]);
    });
  }
  update(x, z, t) {
    for (let fn of this.anim) fn(x, z, t);
    this.ripple.offset.y = Math.sin(t * 0.7) * 0.013;
    this.ripple.offset.x = t * 0.015;
    for (let [g, a, b, r] of this.chunks)
      g.visible =
        (g.userData.floor == null || Math.abs(g.userData.floor - this.eye) < (g.userData.range ?? 4.6)) &&
        Math.abs(a - x) < r &&
        Math.abs(b - z) < r;
  }
}
const paleColor = 0xf5eee5;
