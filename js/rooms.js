import { T, box, cyl, orb, tile, sign, rod, group, bake, surface, clamp } from './kit.js';
// Sample interiors use a separate first-person scene, independent of the map's solid footprints.
export function room(type) {
  const scene = new T.Scene(),
    g = group(scene),
    obstacles = [],
    school = type === '教室',
    library = type === '阅览室',
    dorm = !school && !library,
    four = type === '四人间';
  const length = dorm ? 9 : 15,
    r = dorm ? 3.35 : 6.8,
    wall = 0xf3efdf,
    wood = 0xb78354,
    oak = 0xe2b375,
    steel = 0x435660;
  scene.background = new T.Color(0xb0dffa);
  scene.add(new T.HemisphereLight(0xfff7e6, 0xc4e4fc, 2.1));
  const sun = new T.DirectionalLight(0xfff2d5, 1.35);
  sun.position.set(7, 10, 8);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.1, far: 45 });
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  function block(x, z, w, d) {
    obstacles.push([x, z, w / 2 + 0.22, d / 2 + 0.22]);
  }
  tile(g, surface('#dbcdb7', 128, 128, 16), 0, 0, length / 2, r * 2, length, 2.8);
  box(g, wall, 0, 1.9, 0, r * 2, 3.8, 0.16);
  box(g, wall, 0, 3.84, length / 2, r * 2, 0.12, length);
  for (let s of [-1, 1]) {
    box(g, wall, s * r, 1.9, length / 2, 0.16, 3.8, length);
    box(g, 0x98afa8, s * (r - 0.1), 0.5, length / 2, 0.08, 1, length);
    for (let z = 1; z < length; z += 3.4) {
      box(g, steel, s * r * 0.45, 3.62, z, 2, 0.08, 0.31);
      box(g, new T.MeshBasicMaterial({ color: 0xfffcde }), s * r * 0.45, 3.56, z, 1.9, 0.05, 0.26);
      if (!dorm) {
        box(g, steel, s * (r - 0.13), 2.14, z, 0.12, 2.39, 2.78);
        box(g, 0xb3d3e3, s * (r - 0.2), 2.14, z, 0.04, 2.19, 2.6);
        box(g, wall, s * (r - 0.23), 2.14, z, 0.06, 2.25, 0.08);
      }
    }
  }
  function desk(x, z, screen = false) {
    block(x, z - 0.17, 1.38, 1.22);
    box(g, oak, x, 0.78, z, 1.38, 0.07, 0.67);
    for (let s of [-1, 1]) {
      box(g, steel, x + s * 0.58, 0.4, z, 0.06, 0.77, 0.5);
      box(g, steel, x + s * 0.21, 0.24, z - 0.53, 0.05, 0.45, 0.4);
    }
    box(g, wood, x, 0.48, z - 0.53, 0.54, 0.06, 0.44);
    box(g, wood, x, 0.71, z - 0.73, 0.54, 0.42, 0.05);
    if (screen) {
      box(g, steel, x, 0.94, z + 0.2, 0.07, 0.32, 0.09);
      box(g, 0x243445, x, 1.19, z + 0.19, 0.68, 0.42, 0.06);
      box(g, 0x5d8cb2, x, 1.2, z + 0.15, 0.62, 0.34, 0.02);
      box(g, steel, x, 0.84, z - 0.14, 0.44, 0.03, 0.16);
    } else box(g, 0xf9f7ec, x + 0.12, 0.833, z, 0.31, 0.035, 0.23);
  }
  if (!dorm) {
    box(g, wall, 0, 1.9, length, 2 * r, 3.8, 0.14);
    box(g, steel, 0, 2.08, length - 0.14, 7.4, 2.12, 0.09);
    sign(
      g,
      library ? '开元图书馆  ·  请保持安静' : '明德博学    日新笃行',
      0,
      2.08,
      length - 0.2,
      7.16,
      1.94,
      '#f8f5e9',
      '#214e40',
      Math.PI,
      'KaiTi,serif',
    );
    for (let j = 0; j < 6; j++)
      for (let x of [-4.3, -2.9, -1.5, 1.5, 2.9, 4.3]) desk(x, 2.8 + j * 1.57, library && j % 2 === 1);
    box(g, wood, 0, 0.54, length - 1.6, 1.9, 1.08, 0.88);
    block(0, length - 1.6, 1.9, 0.88);
  } else {
    for (let s of [-1, 1])
      for (let j = 0; j < (four ? 2 : 3); j++) {
        const x = s * 2.44,
          z = 1.58 + j * 2.22;
        block(x, z, 1.5, 2.12);
        for (let f of [-1, 1])
          for (let a of [-1, 1]) box(g, steel, x + 0.63 * f, 1.15, z + a * 1.02, 0.07, 2.3, 0.07);
        for (let h of four ? [1.88] : [0.51, 1.88]) {
          box(g, wood, x, h, z, 1.28, 0.095, 2.1);
          box(g, j % 2 ? 0x88a6b9 : 0x94b3a6, x, h + 0.096, z, 1.27, 0.135, 2.05);
          box(g, wall, x, h + 0.21, z + 0.68, 1, 0.16, 0.47);
          box(g, 0x52768a, x, h + 0.22, z - 0.68, 1.19, 0.21, 0.51);
        }
        for (let k = 0; k < 7; k++)
          rod(g, steel, [x - 0.67 * s, 0.29 * k, z - 0.94], [x - 0.67 * s, 0.29 * k, z - 0.5], 0.019);
        for (let f of [-0.94, -0.5]) box(g, steel, x - 0.67 * s, 0.94, z + f, 0.05, 1.88, 0.05);
        if (four) desk(x, z + 0.32, true);
      }
    if (four) {
      box(g, 0xc4d4cb, 2.2, 1.46, 6.95, 2.15, 2.92, 2.48);
      block(2.2, 6.95, 2.15, 2.48);
      box(g, 0x577578, 2.18, 1.24, 5.68, 1.2, 2.48, 0.07);
      sign(g, '独立卫浴', 2.18, 1.7, 5.62, 1, 0.3);
      box(g, wall, -3, 2.95, 6.25, 0.49, 0.48, 1.73);
      box(g, steel, -2.74, 2.84, 6.25, 0.05, 0.09, 1.54);
    }
    tile(g, 0xb6b6b1, 0, 0.006, length + 1.1, r * 2, 2.2);
    for (let x = -r; x <= r; x += 0.26) box(g, iron(), x, 0.55, length + 2.18, 0.038, 1.1, 0.04);
    box(g, steel, 0, 1.1, length + 2.18, r * 2, 0.06, 0.08);
    for (let s of [-1, 1]) {
      box(g, wall, s * r, 1, length + 1, 0.14, 2, 2.2);
      box(g, steel, s * 0.9, 1.83, length, 0.1, 3.66, 0.12);
    }
    for (let j = -7; j <= 7; j++) {
      const x = j * 2.7;
      orb(g, 0x68904b, x, -1.5, length + 8, 2.3, 2.5, 2.3);
      box(g, 0xd5c4a5, x, -1, length + 18, 2.72, 8, 0.7);
      for (let y = 0; y < 4; y++) box(g, 0x667f90, x, y * 1.6 - 3, length + 17.5, 1.6, 1, 0.31);
    }
  }
  bake(g);
  return {
    scene,
    type,
    x: 0,
    z: 1,
    move(dx, dz) {
      const valid = (x, z) =>
        Math.abs(x) < r - 0.33 &&
        z > 0.44 &&
        z < length + (dorm ? 1.8 : -0.45) &&
        !(dorm && Math.abs(z - length) < 0.25 && Math.abs(x) > 0.72) &&
        !obstacles.some(([a, b, w, d]) => Math.abs(x - a) < w && Math.abs(z - b) < d);
      if (valid(this.x + dx, this.z)) this.x += dx;
      if (valid(this.x, this.z + dz)) this.z += dz;
    },
  };
}
function iron() {
  return 0x49616b;
}
