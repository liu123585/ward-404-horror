import { T, clamp, put, surface, box, group, bake } from './kit.js';
// WGS84 registration from OSM way 953701612. 25 scene units, decimetres.
export function terrain(w, raw) {
  const grid = new Float32Array(raw.length);
  for (let i = 0; i < grid.length; i++) {
    let sum = 0;
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++)
        sum += (raw[i + x + 93 * z] ?? raw[i]) * (3 - Math.abs(x)) * (3 - Math.abs(z));
    grid[i] = sum / 810 - 150;
  }
  const base = (x, z) => {
    let u = clamp((x + 1150) / 25, 0, 91.99),
      v = clamp((z + 400) / 25, 0, 89.99),
      j = Math.floor(u) + 93 * Math.floor(v);
    u %= 1;
    v %= 1;
    return (grid[j] * (1 - u) + grid[j + 1] * u) * (1 - v) + (grid[j + 93] * (1 - u) + grid[j + 94] * u) * v;
  };
  const pads = [],
    add = (x, z, a, b, y = base(x, z)) => pads.push({ x, z, a, b, y });
  for (let b of w.buildings) {
    const xs = b.pts.map((p) => p[0]),
      zs = b.pts.map((p) => p[1]),
      a = Math.min(...xs),
      c = Math.max(...xs),
      f = Math.min(...zs),
      d = Math.max(...zs);
    b.rect = [a, f, c, d];
    b.level = base(...b.c);
    add((a + c) / 2, (f + d) / 2, (c - a) / 2 + 2, (d - f) / 2 + 2, b.level);
  }
  add(0, 0, 64, 54, 0);
  add(-142, 113, 99, 96, 0);
  add(0, 595, 70, 70, 0);
  add(0, 268, 21, 33, 0);
  add(-388, 684, 20, 5, 0);
  add(169, 520, 23, 5, 0);
  add(-171, 721, 141, 90, 1);
  add(452, 788, 45, 13);
  add(-525, -47, 33, 169, 0);
  w.garages = [
    [-40, 104],
    [260, 800],
  ];
  for (let [x, z] of w.garages) add(x, z + 32, 23, 37);
  w.gates = [
    [0, 0, 0, '开元北门'],
    [-525, 120, 0, '小北门'],
    [-984, 935, Math.PI / 2, '西门'],
    [-140, 1500, Math.PI, '南门'],
  ];
  for (let [x, z] of w.gates.slice(2)) add(x, z, 18, 18);
  const buckets = new Map(),
    key = (x, z) => Math.floor(x / 64) + Math.floor(z / 64) * 100;
  for (let p of pads)
    for (let i = Math.floor((p.x - p.a - 19) / 64); i <= Math.floor((p.x + p.a + 19) / 64); i++)
      for (let j = Math.floor((p.z - p.b - 19) / 64); j <= Math.floor((p.z + p.b + 19) / 64); j++) {
        let k = i + j * 100;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(p);
      }
  const mask = document.createElement('canvas');
  mask.width = 2304;
  mask.height = 2100;
  const ctx = mask.getContext('2d');
  ctx.translate(1152, 320);
  for (let { pts } of w.waters) {
    ctx.beginPath();
    for (let [x, z] of pts) ctx.lineTo(x, z);
    ctx.fill();
  }
  let pixels = ctx.getImageData(0, 0, 2304, 2100).data;
  const wet = (x, z) => pixels[(Math.floor(x + 1152) + Math.floor(z + 320) * 2304) * 4 + 3] > 127;
  w.lake = (x, z) => (wet(x, z) ? (z > 900 ? 1.6 : -1.65) : null);
  const smooth = (t) => t * t * (3 - 2 * t);
  w.land = (x, z) => {
    let h = base(x, z),
      blend = 0;
    for (let p of buckets.get(key(x, z)) || []) {
      const v = 1 - Math.max(0, Math.abs(x - p.x) - p.a, Math.abs(z - p.z) - p.b) / 18;
      if (v > blend) {
        blend = v;
        h = T.MathUtils.lerp(base(x, z), p.y, smooth(v));
      }
    }
    if (wet(x, z)) {
      let n = 0;
      for (let d of [2, 4, 6]) if (wet(x + d, z) && wet(x - d, z) && wet(x, z + d) && wet(x, z - d)) n++;
      return w.lake(x, z) - 0.28 - 0.57 * n;
    }
    if (Math.abs(z - 684.52) < 3 && Math.abs(x + 387.46) < 20) return 0;
    if (Math.abs(z - 520) < 3 && x >= 147 && x <= 191) return 0;
    if (Math.abs(x) < 20 && z >= 232 && z <= 305) return 0;
    if (z > 228 && z < 1050)
      for (let d of [2, 4, 7, 10])
        if (wet(x + d, z) || wet(x - d, z) || wet(x, z + d) || wet(x, z - d)) {
          let k = z > 900 ? 1.6 : -1.65;
          return k + 0.12 + ((h - k - 0.12) * (d - 2)) / 9;
        }
    return h;
  };
  w.ramp = (x, z) => {
    for (let [a, b] of w.garages) {
      let u = Math.abs(x - a),
        v = z - b;
      if (v >= 0 && v <= 64 && u <= (v < 28 ? 4 : 20)) return -4.2 * Math.min(1, v / 28);
    }
    return 0;
  };
  w.deck = (x, z) =>
    Math.abs(x) < 19.1 && z >= 236 && z <= 300
      ? 0
      : Math.abs(z - 684.52) < 2.47 && Math.abs(x + 387.46) < 14.36
        ? 2.75 * (1 - ((x + 387.46) / 14.36) ** 2)
        : Math.abs(z - 520) < 2.5 && x >= 151 && x <= 187
          ? Math.sin(((x - 151) * Math.PI) / 36) * 0.62
          : null;
  w.bridgeHeight = (x, z) => w.deck(x, z) ?? w.land(x, z) + w.ramp(x, z);
  w.drape = (g) => {
    g.traverse((m) => {
      if (!m.isMesh) return;
      let a = m.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        let x = a.getX(i),
          z = a.getZ(i);
        a.setY(i, a.getY(i) + w.land(x, z) + w.ramp(x, z));
      }
      m.geometry.computeVertexNormals();
    });
  };
  const grass = surface('#89ad55', 0, 0, 47);
  for (let x = -1152; x < 1152; x += 128)
    for (let z = -384; z < 1792; z += 128) {
      let fine = w.waters.some((b) =>
        b.pts.some(([u, v]) => Math.abs(x + 64 - u) < 150 && Math.abs(z + 64 - v) < 150),
      );
      let n = fine ? 64 : 32,
        geo = new T.PlaneGeometry(128, 128, n, n);
      geo.rotateX(-Math.PI / 2);
      let a = geo.attributes.position,
        uv = geo.attributes.uv;
      for (let i = 0; i < a.count; i++) {
        let u = x + 64 + a.getX(i),
          v = z + 64 + a.getZ(i);
        let hole = w.garages.some(([cx, cz]) => Math.abs(u - cx) <= 4 && v >= cz && v <= cz + 32);
        a.setY(i, w.land(u, v) - 0.09 + (hole ? -Math.min(4.3, Math.max(0, -w.ramp(u, v))) : 0));
        uv.setXY(i, u / 6, v / 6);
      }
      geo.computeVertexNormals();
      let m = put(w.scene, geo, grass, x + 64, 0, z + 64);
      m.castShadow = false;
      w.chunks.push([m, x + 64, z + 64, 530]);
    }
  const g = group(w.scene);
  for (let i = 0; i < 90; i++) {
    let x = 151 + i * 0.4,
      y = w.deck(x, 520);
    box(g, i % 2 ? 0xac794c : 0xbb8957, x, y - 0.08, 520, 0.39, 0.18, 5);
    for (let s of [-1, 1]) {
      box(g, 0x734732, x, y + 1, 520 + s * 2.34, 0.42, 0.11, 0.12);
      if (i % 5 === 0) box(g, 0x583e2e, x, y + 0.38, 520 + s * 2.34, 0.15, 1.3, 0.15);
    }
  }
  for (let s of [-1, 1]) w.block(169, 520 + s * 2.34, 36, 0.15);
  bake(g);
}
