import { T, box, rod, cyl, orb, put, sign, bake, group, tile, shadow } from './kit.js';
const steel = 0xa6b4b8,
  dark = 0x1b2731,
  rubber = 0x171d23,
  lamp = 0xfff5c5,
  red = 0xef392f;
export const specs = {
  cycle: ['共享单车', 0.342, 1.14, 5.2, 9.8],
  ev: ['个人电动车', 0.276, 1.22, 8, 12],
  sedan: ['轿车', 0.326, 2.63, 11, 19],
  suv: ['SUV', 0.37, 2.74, 11, 18],
  truck: ['环卫车', 0.445, 3.21, 6, 8],
  parcel: ['快递三轮', 0.284, 1.68, 6.2, 9],
  patrol: ['巡逻车', 0.32, 2.1, 8, 12],
};
const templates = new Map();
const windowGlass = new T.MeshPhongMaterial({
  color: 0x355b70,
  shininess: 95,
  transparent: true,
  opacity: 0.68,
  depthWrite: false,
  side: T.DoubleSide,
});
// Cross sections in vehicle space give the glasshouse a sloping windshield and tapered roof.
function cabin(g, suv, col) {
  const top = suv ? 1.8 : 1.55,
    rear = suv ? -1.85 : -1.55,
    front = 1.25,
    r = suv ? -1.53 : -0.96,
    f = 0.51;
  const p = [
    [-0.858, 0.98, rear],
    [0.858, 0.98, rear],
    [0.858, 0.98, front],
    [-0.858, 0.98, front],
    [-0.73, top, r],
    [0.73, top, r],
    [0.73, top, f],
    [-0.73, top, f],
  ];
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3));
  geo.setIndex([0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0]);
  geo.computeVertexNormals();
  put(g, geo, windowGlass, 0, 0, 0);
  box(g, col, 0, top + 0.03, (r + f) / 2, 1.51, 0.082, f - r + 0.05);
  for (let i = 0; i < 4; i++) {
    rod(g, col, p[i], p[i + 4], 0.047);
    rod(g, dark, p[i], p[(i + 1) % 4], 0.03);
  }
  for (let s of [-1, 1]) {
    rod(g, dark, [s * 0.86, 0.98, -0.31], [s * 0.73, top, -0.31], 0.055);
    box(g, 0x283641, s * 0.396, 1.09, -0.32, 0.49, 0.49, 0.15);
    box(g, 0x273341, s * 0.396, 1.29, -0.32, 0.32, 0.22, 0.16);
    box(g, steel, s * 0.65, top + 0.095, (r + f) / 2, 0.036, 0.068, f - r);
    box(g, dark, s * 0.67, 0.47, suv ? -2.32 : -2.25, 0.33, 0.06, 0.09);
  }
}
function build(kind, col) {
  const root = new T.Group(),
    body = group(root),
    [, r, base] = specs[kind],
    cycle = kind === 'cycle',
    ev = kind === 'ev',
    parcel = kind === 'parcel',
    narrow = cycle || ev,
    truck = kind === 'truck',
    cart = kind === 'patrol',
    suv = kind === 'suv';
  const a = truck ? 1.08 : cart ? 0.77 : parcel ? 0.58 : 0.91;
  for (let end of [-1, 1])
    for (let side of narrow || (parcel && end === 1) ? [0] : [-1, 1]) {
      let pivot = group(root, side * (a - 0.062), r, (end * base) / 2);
      pivot.name = end === 1 ? 'turn' : 'rear';
      let wheel = group(pivot);
      wheel.name = 'wheel';
      const width = cycle ? 0.029 : ev || parcel ? 0.073 : 0.117;
      put(wheel, new T.TorusGeometry(r - width, width, 7, 28), rubber, 0, 0, 0).rotation.y = 1.5708;
      if (!cycle) cyl(wheel, steel, 0, 0, 0, r - width * 1.4, width * 1.76, 24).rotation.z = 1.5708;
      for (let i = 0; i < (cycle ? 12 : 5); i++) {
        let s = (i * Math.PI) / (cycle ? 12 : 5);
        box(
          wheel,
          cycle ? steel : dark,
          side * width * 0.89,
          0,
          0,
          0.012,
          cycle ? 0.009 : 0.035,
          r * (cycle ? 1.84 : 1.15),
        ).rotation.x = s;
      }
      cyl(wheel, dark, 0, 0, 0, 0.049, width * 2 + 0.04, 10).rotation.z = 1.5708;
      bake(wheel);
    }
  if (narrow || parcel) {
    let front = group(root, 0, 0, base / 2);
    front.name = 'turn';
    for (let s of [-1, 1]) {
      rod(front, steel, [s * 0.076, r, 0], [s * 0.07, 0.74, -0.057], 0.024);
      rod(front, dark, [s * 0.225, 1.16, -0.26], [s * 0.36, 1.16, -0.26], 0.027);
      if (cycle) {
        rod(body, col, [s * 0.052, r, -base / 2], [0, 0.84, -0.2], 0.024);
        rod(body, col, [s * 0.052, r, -base / 2], [0, 0.333, 0], 0.021);
      } else {
        rod(front, steel, [s * 0.22, 1.16, -0.26], [s * 0.37, 1.36, -0.1], 0.009);
        orb(front, dark, s * 0.37, 1.36, -0.1, 0.084, 0.05, 0.025);
      }
    }
    rod(front, steel, [-0.34, 1.16, -0.26], [0.34, 1.16, -0.26], 0.019);
    rod(front, col, [0, 0.55, -0.05], [0, 1.16, -0.26], 0.039);
    orb(front, lamp, 0, 1.06, -0.067, 0.071, 0.064, 0.076);
    if (cycle) {
      rod(body, col, [0, 0.333, 0], [0, 0.74, 0.5], 0.041);
      rod(body, col, [0, 0.333, 0], [0, 0.88, -0.21], 0.034);
      rod(body, col, [0, 0.66, -0.14], [0, 0.75, 0.5], 0.024);
      for (let j = 0; j < 5; j++)
        for (let s of [-1, 1]) {
          box(front, dark, s * 0.19, 0.79 + j * 0.046, 0.06, 0.012, 0.012, 0.35);
          box(front, dark, 0, 0.79 + j * 0.046, 0.06 + s * 0.17, 0.39, 0.012, 0.012);
        }
      box(front, col, 0, 0.79, 0.06, 0.38, 0.036, 0.34);
      box(front, col, 0, 0.906, 0.234, 0.24, 0.155, 0.015);
      const crank = group(root, 0, 0.333, 0);
      crank.name = 'crank';
      for (let s of [-1, 1]) {
        box(crank, steel, 0.11 * s, 0.084 * s, 0, 0.023, 0.169, 0.024);
        box(crank, dark, 0.153 * s, 0.168 * s, 0, 0.115, 0.036, 0.083);
      }
      bake(crank);
    } else {
      box(body, col, 0, 0.5, -0.26, 0.41, 0.41, 0.67);
      box(body, dark, 0, 0.25, 0.13, 0.44, 0.1, 0.7);
      rod(body, col, [0, 0.27, 0.36], [0, 0.92, base / 2 - 0.12], 0.094);
      if (ev) {
        sign(body, '河科大校园通行证', 0, 0.52, -0.842, 0.392, 0.107, '#15322a', '#c4f4cc');
        box(body, col, 0, 0.64, -0.69, 0.42, 0.37, 0.3);
        box(body, red, 0, 0.73, -0.85, 0.28, 0.057, 0.025);
      }
      if (parcel) {
        box(body, col, 0, 0.52, -0.82, 1.24, 0.31, 1.21);
        for (let s of [-1, 1]) box(body, col, 0.596 * s, 0.855, -0.83, 0.065, 0.57, 1.16);
        for (let i = -1; i <= 1; i++)
          for (let j = 0; j < 3; j++)
            for (let k = 0; k < (j === 0 ? 1 : 2); k++) {
              box(body, 0xc39461, 0.35 * i, 0.845 + 0.32 * k, -0.51 - 0.33 * j, 0.336, 0.31, 0.32);
              box(body, 0xffeac4, 0.35 * i, 1.005 + 0.32 * k, -0.51 - 0.33 * j, 0.07, 0.009, 0.32);
            }
        sign(body, '校园快递', 0, 0.58, -1.44, 1.19, 0.27, 'white', '#2265aa');
      }
    }
    orb(body, dark, 0, cycle ? 0.856 : 0.768, parcel ? 0.01 : -0.215, 0.153, 0.055, 0.213);
    bake(front);
  } else {
    const len = truck ? 5.7 : cart ? 3.32 : suv ? 4.62 : 4.48,
      height = truck ? 1.28 : cart ? 1.86 : suv ? 1.76 : 1.47;
    box(body, dark, 0, r + 0.03, 0, a * 1.75, 0.18, len - 0.21);
    box(body, col, 0, truck ? 0.97 : 0.7, 0, 2 * a, truck ? 0.52 : 0.57, len);
    for (let s of [-1, 1]) {
      box(body, red, s * a * 0.73, truck ? 1 : 0.82, -len / 2 - 0.015, a * 0.48, 0.13, 0.06);
      box(body, lamp, s * a * 0.74, truck ? 1 : 0.8, len / 2 + 0.016, a * 0.47, 0.13, 0.065);
      box(body, dark, s * a, 0.49, 0, 0.05, 0.09, base - 0.7);
      box(body, dark, s * (a + 0.064), 1.15, 0.78, 0.19, 0.093, 0.145);
      for (let j of [-1, 1]) box(body, steel, s * (a + 0.012), 0.91, j * 0.72, 0.035, 0.046, 0.21);
    }
    box(body, dark, 0, 0.62, len / 2 + 0.01, a * 0.95, 0.26, 0.05);
    for (let i = 0; i < 4; i++) box(body, steel, 0, 0.54 + i * 0.054, len / 2 + 0.05, a * 0.87, 0.013, 0.022);
    sign(body, cart ? '校园巡逻' : '豫 C · 2630', 0, 0.64, -len / 2 - 0.03, 0.65, 0.16, 'white', '#1e5689');
    if (truck) {
      box(body, 0xe8ece4, 0, 1.92, 1.91, 2.12, 1.47, 1.79);
      box(body, 0x355363, 0, 2, 1.91, 2.15, 0.76, 1.83);
      box(body, 0x4b9b7e, 0, 1.91, -0.92, 2.14, 1.56, 3.73);
      for (let i = 0; i < 7; i++) box(body, 0x89c2ae, 0, 1.95, -2.45 + i * 0.51, 2.19, 1.53, 0.077);
      sign(body, '校园环卫', 0, 1.97, -2.81, 1.64, 0.45, 'white', '#287560');
      for (let s of [-1, 1]) box(body, 0xffae32, s * 0.76, 2.78, 1.85, 0.23, 0.21, 0.34);
    } else {
      const long = cart ? 2.9 : suv ? 3.26 : 2.65;
      if (!cart) cabin(body, suv, col);
      else {
        box(body, dark, 0, 1, -0.44, 1.36, 0.54, 0.13);
        box(body, dark, 0, 1.21, -1.27, 1.34, 0.54, 0.11);
        sign(body, '校园巡逻', 0, 1.44, -1.31, 1.32, 0.29, '#fff', '#28518b');
      }
      if (cart) box(body, col, 0, height, -0.15, 1.71, 0.094, long);
      if (cart)
        for (let s of [-1, 1])
          for (let j of [-1, 0, 1])
            box(
              body,
              cart ? dark : col,
              s * (cart ? 0.69 : 0.858),
              (height + 0.93) / 2,
              -0.15 + j * (long / 2 - 0.051),
              0.07,
              height - 0.9,
              0.095,
            );
      if (cart)
        for (let s of [-1, 1]) box(body, s > 0 ? 0xfc5438 : 0x1477ff, s * 0.25, 2, 0.47, 0.48, 0.12, 0.22);
    }
  }
  bake(body);
  let shade = tile(root, shadow, 0, 0.022, 0, narrow ? 1.24 : 2.7, narrow ? 2.38 : base + 2);
  shade.geometry.attributes.uv.copy(new T.PlaneGeometry().attributes.uv);
  return root;
}
export function vehicle(scene, kind, col) {
  let key = kind + col;
  if (!templates.has(key)) templates.set(key, build(kind, col));
  const root = templates.get(key).clone(),
    wheels = [],
    turn = [];
  root.traverse((m) => {
    if (m.name === 'wheel') wheels.push(m);
    if (m.name === 'turn') turn.push(m);
  });
  scene.add(root);
  const [name, r, base, normal, max] = specs[kind];
  return {
    root,
    kind,
    name,
    r,
    base,
    normal,
    max,
    turn,
    wheels,
    crank: root.getObjectByName('crank'),
    narrow: ['cycle', 'ev'].includes(kind),
    open: ['cycle', 'ev', 'parcel', 'patrol'].includes(kind),
    energy: kind === 'ev' ? 73 : 100,
    angle: 0,
    steer: 0,
    lean: 0,
  };
}
export function animate(v, d) {
  v.angle += d / v.r;
  for (let m of v.turn) m.rotation.y = v.steer;
  for (let m of v.wheels) m.rotation.x = v.angle;
  if (v.crank) v.crank.rotation.x = v.angle * 0.405;
}
export function seated(a, v, t) {
  a.root.visible = true;
  let q = v.root,
    local = new T.Vector3(
      !v.open ? 0.385 : 0,
      !v.open ? (v.kind === 'truck' ? 0.48 : v.kind === 'suv' ? -0.025 : -0.205) : 0,
      !v.open
        ? v.kind === 'truck'
          ? 1.96
          : 0.04
        : v.kind === 'parcel'
          ? 0.01
          : v.kind === 'patrol'
            ? 0.13
            : -0.215,
    );
  a.root.position.copy(local.applyQuaternion(q.quaternion).add(q.position));
  a.root.quaternion.copy(q.quaternion);
  a.pose(0, true, false, { vehicle: v }, t);
}
