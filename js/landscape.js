import { T, TAU, box, cyl, rod, tile, put, group, bake, canvas, surface, instances, rnd, asset } from './kit.js';
const loader = new T.TextureLoader(),
  pending = [];
function tex(name) {
  let texture;
  pending.push(
    new Promise((resolve, reject) => {
      texture = loader.load(asset('./assets/textures/' + name + '.jpg'), resolve, undefined, reject);
    }),
  );
  return texture;
}
const bark = tex('plane-bark'),
  white = 0xd7d6cb,
  leaf = tex('Diffuse'),
  alpha = tex('Alpha');
export const treesReady = Promise.all(pending);
leaf.colorSpace = bark.colorSpace = T.SRGBColorSpace;
const clock = { value: 0 };
export function canopy() {
  let m = new T.MeshLambertMaterial({
    map: leaf,
    alphaMap: alpha,
    side: T.DoubleSide,
    alphaTest: 0.29,
    alphaToCoverage: true,
    color: 0xcef893,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.wind = clock;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <alphamap_fragment>',
      `vec2 q = vAlphaMapUv - 0.5;
      vec2 foliageUv = fract(2.9 * vAlphaMapUv);
      float detail = texture2D(alphaMap, foliageUv).g;
      float edge = length(q) + .035*sin(q.x*46.)*cos(q.y*39.);
      diffuseColor.a *= detail * (1. - smoothstep(.35,.495,edge));
      diffuseColor.rgb *= vec3(.76,1.14,.82) * (0.8 + .35 * detail);`,
    );
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.x+=sin(wind*1.6+instanceMatrix[3].x+position.y*.63)*.024*position.y;',
      );
  };
  return m;
}
function tree() {
  const g = new T.Group();
  cyl(g, white, 0, 0.56, 0, 0.266, 1.64, 8);
  cyl(g, bark, 0, 2.45, 0, 0.24, 2.2, 8);
  for (let k = 0; k < 6; k++) {
    const a = k * 2.4,
      r = 1.8 + k * 0.125,
      x = r * Math.sin(a),
      z = r * Math.cos(a);
    rod(g, bark, [0, 2.4 + k * 0.24, 0], [x * 0.72, 5 + k * 0.36, z * 0.72], 0.136);
    rod(g, bark, [x * 0.72, 5 + k * 0.36, z * 0.72], [x, 6.8 + k * 0.36, z], 0.078);
  }
  const leaves = canopy();
  for (let i = 0; i < 5; i++) {
    let a = i * 2.4,
      x = i === 4 ? 0 : Math.sin(a) * 2.05,
      z = i === 4 ? 0 : Math.cos(a) * 2.05;
    for (let j = 0; j < 3; j++) {
      const m = put(g, new T.PlaneGeometry(), leaves, x, i === 4 ? 9.25 : 6.85 + i * 0.26, z, 7.14, 6.2);
      m.rotation.set(j === 2 ? -1.27 : 0.18, a + j * 1.57, (i * 3 + j) * 2.4, 'YXZ');
    }
  }
  return bake(g);
}
function lamp() {
  const g = new T.Group(),
    c = 0xd3d7ce;
  cyl(g, 0x40515b, 0, 0.25, 0, 0.18, 0.94);
  for (let f of [-1, 1]) {
    let last = [f * 0.09, 0, 0];
    for (let i = 0; i < 8; i++) {
      let a = (i / 7) * 1.29,
        pt = [(3.2 + f * 0.12) * (1 - Math.cos(a)) + f * 0.09, 5.2 + (3.2 + f * 0.12) * Math.sin(a), 0];
      rod(g, c, last, pt, 0.056);
      last = pt;
    }
  }
  box(g, 0x566574, 2.48, 8.26, 0, 1.4, 0.15, 0.49);
  box(g, 0xfff6da, 2.5, 8.18, 0, 1.12, 0.055, 0.38);
  return bake(g);
}
export function foliage(w, treeSites, lightSites) {
  const t = tree(),
    l = lamp(),
    b = new T.Group();
  const geo = new T.PlaneGeometry();
  const leaves = canopy();
  for (let j = 0; j < 3; j++) put(b, geo, leaves, 0, 0.52, 0, 2.7, 1.45).rotation.y = j * 1.05;
  bake(b);
  const willow = new T.Group();
  cyl(willow, bark, 0, 1.85, 0, 0.28, 4.3, 8);
  for (let i = 0; i < 12; i++) {
    let a = i * 2.4,
      x = 3 * Math.sin(a),
      z = 3 * Math.cos(a);
    rod(willow, bark, [0, 2.6, 0], [x * 0.56, 5.32, z * 0.56], 0.128);
    for (let s of [-1, 1]) {
      const u = x + s * 0.23 * z,
        v = z - s * 0.23 * x;
      rod(willow, bark, [x * 0.56, 5.32, z * 0.56], [u, 5.9, v], 0.071);
      rod(willow, bark, [u, 5.9, v], [u * 1.08, 4.35, v * 1.08], 0.029);
    }
    put(willow, geo, leaves, x * 0.65, 6, z * 0.65, 4, 3).rotation.y = a;
    for (let j = 0; j < 3; j++) put(willow, geo, leaves, x + j * 0.4, 4, z, 1.35, 5.6).rotation.y = a + j;
  }
  bake(willow);
  w.anim.push((x, z, t) => (clock.value = t));
  const chunks = new Map();
  const add = (id, site) => {
    let [x, z] = site,
      k = Math.floor(x / 115) + ':' + Math.floor(z / 115);
    if (!chunks.has(k)) chunks.set(k, [[], [], [], []]);
    site[4] = w.land(x, z);
    chunks.get(k)[id].push(site);
  };
  for (const [x, z] of treeSites) {
    add(
      [
        [12, 0],
        [-12, 0],
        [0, 12],
        [0, -12],
      ].some(([u, v]) => w.lake(x + u, z + v) != null)
        ? 3
        : 0,
      [x, z, rnd() * TAU, (Math.abs(x) < 23 && z > 32 ? 1.16 : 0.82) + rnd() * 0.39],
    );
    if (rnd() < 0.6) add(2, [x, z, rnd() * TAU, 0.7 + rnd() * 0.5]);
  }
  for (const p of lightSites) add(1, p);
  for (const [key, sites] of chunks) {
    const [x, z] = key.split(':').map(Number),
      g = group(w.scene);
    sites.forEach((ls, i) => {
      if (ls.length) instances(g, [t, l, b, willow][i], ls);
    });
    let far = group(w.scene),
      low = new T.Group();
    cyl(low, bark, 0, 2.5, 0, 0.26, 5, 4);
    for (let j = 0; j < 2; j++) put(low, geo, leaves, 0, 7.4, 0, 8.5, 7.7).rotation.set(0, j * 1.57, j * 2.3);
    instances(far, low, [...sites[0], ...sites[3]]);
    w.anim.push((u, v) => {
      let d = Math.hypot(u - x * 115 - 57, v - z * 115 - 57);
      g.visible = d < 166;
      far.visible = d >= 166 && d < 345;
    });
  }
}
export function roads(w) {
  // Keep coincident junctions in the same depth order from a high FLY view.
  const asphalt = new T.MeshLambertMaterial({map:surface('#626873',0,0,34),
      polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-.2}),
    walk = new T.MeshLambertMaterial({map:surface('#c2aca0',128,64,23,true),
      polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:.2});
  const chunks = new Map(),
    trees = [],
    lights = [],
    marks = [],
    stripes = [],
    taken = new Set();
  const chunk = (x, z) => {
    let key = Math.round(x / 165) + ':' + Math.round(z / 165);
    if (!chunks.has(key)) chunks.set(key, group(w.scene));
    return chunks.get(key);
  };
  const canPlant = (x, z) => {
    const garden=w.garden;
    if((garden&&Math.abs(x-garden.x)<garden.a&&Math.abs(z-garden.z)<garden.b) ||
      w.chargeBays?.some(p=>Math.abs(x-p.x)<5&&Math.abs(z-p.z)<13)) return false;
    if (
      (Math.abs(x) < 21 && z < 310) ||
      (z < 17 && Math.abs(x) < 68) ||
      (z < 209 && z > 10 && x > -224 && x < -47) ||
      w.fields.some(q=>Math.abs(x-q.x)<q.a+1 && Math.abs(z-q.z)<q.b+2) ||
      (Math.abs(x+928)<29 && z>686 && z<712) ||
      (Math.abs(x) < 55 && z > 400 && z < 668) || w.inApproach(x,z) ||
      (x > 478 && x < 607 && z > 897 && z < 939) ||
      (z < 100 && Math.abs(x + 525 - 0.403 * (z - 64)) < 25) ||
      w.linkGap(x, z) || w.conference.floor(x, z) != null || w.bridgeClearance(x,z) ||
      w.lake(x, z) != null ||
      w.zones.some((q) => Math.abs(x - q.x) < q.a + 7 && Math.abs(z - q.z) < q.b + 8) ||
      w.garages.some(([u, v]) => Math.abs(x - u) < 23 && Math.abs(z - v - 30) < 39) ||
      w.gates.some(([u, v]) => Math.abs(x - u) < 19 && Math.abs(z - v) < 23) ||
      (Math.abs(x + 525) < 28 && z < 170) ||
      (Math.abs(x+525)<12 && z>=170 && z<240) ||
      (x>-530 && x< -469 && z>133 && z<161) ||
      (Math.abs(z-935)<16 && x < -930) ||
      (Math.abs(x+140)<12 && z>1392 && z<1540) ||
      w.solid(x, z, 0.38)
    )
      return false;
    const key = Math.round(x / 5) + ',' + Math.round(z / 5);
    if (taken.has(key)) return false;
    taken.add(key);
    return true;
  };
  for (const r of w.roads) {
    if (r.guideOnly) continue;
    let next = 3,
      dist = 0;
    for (let j = 1; j < r.pts.length; j++) {
      if (r === w.roads[81]) continue;
      let [ax, az] = r.pts[j - 1],
        [bx, bz] = r.pts[j];
      // End the road meshes at the stairwell retaining walls, including their end caps.
      if (r === w.roads[220] && Math.abs(ax - 499) < 2) {
        if (az < 922 && bz > 922) bz = 915;
        else if (az < 928 && bz > 928) az = 935;
      }
      if (r === w.roads[221] && ax < 490 && bx > 490 && Math.abs(bz - 925) < 2) bx = 484;
      const dx = bx - ax,
        dz = bz - az,
        L = Math.hypot(dx, dz),
        x = (ax + bx) / 2,
        z = (az + bz) / 2;
      if (L < 0.12 || Math.abs(x) > 1060 || z > 1770 || z < -200) continue;
      if (
        (z < 76 && Math.abs(x + 525 - 0.403 * (z - 64)) < 19)
      )
        continue;
      const angle = Math.atan2(dx, dz),
        nx = dz / L,
        nz = -dx / L,
        width = r.w,
        main = width >= 7,
        g = chunk(x, z);
      tile(g, walk, x, 0.012, z, width + (main ? 5.1 : 0.92), L + width * 0.78, 3, angle);
      if (!main) continue;
      tile(g, asphalt, x, 0.026, z, width, L + width * 0.67, 4, angle);
      for (let s of [-1, 1]) {
        const offset = s * (width / 2 - 0.21);
        tile(g, 0xf4eee0, x + offset * nx, 0.047, z + offset * nz, 0.105, L, 1, angle);
      }
      for (let k = 3; k < L - 2; k += 7) {
        const px = ax + (k * dx) / L, pz = az + (k * dz) / L;
        if (!w.inApproach(px,pz)) marks.push([px,pz,angle]);
      }
      const spacing=13.5;
      for (let k = next; k < L; k += spacing) {
        dist++;
        for (let s of [-1, 1]) {
          let d = s * (width / 2 + 2.1),
            tx = ax + (dx * k) / L + nx * d,
            tz = az + (dz * k) / L + nz * d;
          if (
            (Math.abs(tx) < 11 && tz < 579) ||
            (Math.abs(tx) < 75 && Math.abs(tz - w.dingZ) < 70) ||
            (Math.abs(tx) < 22 && tz < 45)
          )
            continue;
          if (canPlant(tx, tz)) {
            if (dist % 4 === 0) lights.push([tx, tz, angle + (s > 0 ? Math.PI : 0)]);
            else {
              trees.push([tx, tz]);
              w.block(tx, tz, 0.46, 0.46);
            }
          }
        }
      }
      next = (next - (L % spacing) + spacing) % spacing;
    }
  }
  // Entrance and the planted median along the twin north drives.
  const g = chunk(0, 0);
  for (const s of [-1, 1]) {
    tile(g, asphalt, s * 12.4, 0.04, 23.4, 10, 16.2, 4);
    for (let i = 0; i < 12; i++) stripes.push([s * (8.1 + i * 0.75), 18, 0]);
    for (let i = 0; i < 11; i++) trees.push([s * (28 + i * 4.7), 6 + rnd() * 3]);
    for (let i = 0; i < 18; i++) trees.push([s * (54 + rnd() * 6), -48 + rnd() * 40]);
  }
  const bed = 0x538337;
  for (let j = 0; j < 7; j++) {
    const z = 33 + 29 * j,
      b = chunk(0, z);
    box(b, 0xd3cabb, 0, 0.19, z, 14, 0.34, 24);
    box(b, bed, 0, 0.53, z, 13.45, 0.53, 23.5);
    w.steps.push([0, z, 7, 12, 0.82]);
    const buds = new T.IcosahedronGeometry(1, 0);
    for (let i = 0; i < 700; i++) {
      const px = (rnd() - 0.5) * 12.95,
        pz = (rnd() - 0.5) * 22.8;
      put(
        b,
        buds,
        [0xbf3543, 0xeab343, 0xe34360, 0xffd470][(Math.floor(Math.abs(px) + pz + 30) + j) % 4],
        px,
        0.794 + rnd() * 0.12,
        pz + z,
        0.17,
        0.115,
        0.158,
      );
    }
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 23; j++) {
      let z = 35 + 8.35 * j;
      if (j % 4 === 0) lights.push([s * 18.6, z, s > 0 ? Math.PI : 0]);
      else {
        trees.push([s * 19.25, z]);
        w.block(s * 19.25, z, 0.5, 0.5);
      }
    }
    for (let j = 0; j < 7; j++) lights.push([s * 6.4, 39 + j * 29, s > 0 ? 0 : Math.PI]);
    for (let i = 0; i < 3; i++) trees.push([s * (25 + i * 8), -21]);
    for (let i = 0; i < 50; i++) {
      const x = s * (28 + rnd() * 8),
        z = 19 + i * 9;
      if (canPlant(x, z) && !w.onRoad(x, z, 2)) trees.push([x, z]);
    }
  }
  w.streetTrees=trees.length;
  for (let i = 0; i < 345; i++) {
    const x = rnd() * 1580 - 790,
      z = rnd() * 1410 + 58;
    if (
      Math.abs(x) < 28 ||
      w.buildings.some((b) => b.estimated && Math.abs(x - b.c[0]) < 48 && Math.abs(z - b.c[1]) < 38) ||
      w.onRoad(x, z, 3) ||
      (Math.abs(x) < 80 && Math.abs(z - w.dingZ) < 82)
    )
      continue;
    if (canPlant(x, z)) trees.push([x, z]);
  }
  for (let water of w.waters)
    for (let [x, z] of water.pts.filter((_,i)=>i%3===0)) {
      let a = x + rnd() * 13 - 6,
        b = z + rnd() * 13 - 6;
      if (!w.onRoad(a, b, 2) && canPlant(a, b)) trees.push([a, b]);
    }
  for (const [key, g] of chunks) {
    const [x, z] = key.split(':').map(Number);
    bake(g);
    w.drape(g);
    w.chunks.push([g, x * 165, z * 165, 435]);
  }
  const proto = new T.Group();
  box(proto, 0xffd995, 0, 0.052, 0, 0.14, 0.009, 3.1).castShadow = false;
  for (let pt of marks) pt[4] = w.land(pt[0], pt[1]);
  instances(w.scene, proto, marks);
  const stripe = new T.Group();
  box(stripe, 0xf0eee3, 0, 0.053, 0, 0.4, 0.01, 3.4).castShadow = false;
  instances(w.scene, stripe, stripes);
  w.treeCount=trees.length;
  foliage(w, trees, lights);
}
