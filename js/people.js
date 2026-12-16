import { T, TAU, box, cyl, rod, orb, group, put, tile, shadow, bake, sign, clamp } from './kit.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.module.js';
import { clone } from '../vendor/SkeletonUtils.js';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export async function cast(onLoad = () => {}) {
  return Promise.all(
    ['li', 'zhang', 'zhao', 'chen'].map(async (key) => {
      const model = (await loader.loadAsync('./assets/models/npc/npc_' + key + '.glb')).scene;
      model.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.frustumCulled = false;
          o.material.metalness = 0;
          o.material.roughness = 0.82;
        }
      });
      onLoad();
      return model;
    }),
  );
}
export function person(parent, model, height = 1.76) {
  const root = group(parent),
    body = clone(model);
  root.add(body);
  body.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(body, true),
    size = height / (bounds.max.y - bounds.min.y);
  body.scale.multiplyScalar(size);
  body.position.y = -bounds.min.y * size;
  root.updateMatrixWorld(true);
  const bindY = body.position.y;
  function joint(side, name, end) {
    const bone = body.getObjectByName(side + name),
      tip = body.getObjectByName(side + end);
    const axis = tip
      .getWorldPosition(new T.Vector3())
      .sub(bone.getWorldPosition(new T.Vector3()))
      .normalize();
    const bind = bone.getWorldQuaternion(new T.Quaternion()),
      q = new T.Quaternion(),
      v = new T.Vector3(),
      p = new T.Quaternion();
    return (x, y, z) => {
      const target = v.set(x, y, z).normalize();
      q.setFromUnitVectors(axis, target).multiply(bind);
      bone.parent.getWorldQuaternion(p).invert();
      bone.quaternion.copy(p.multiply(root.quaternion).multiply(q));
    };
  }
  // Solve a two-bone chain in rider space against the actual moving grips/pedals.
  function chain(side, names, axis) {
    const [a, b, c] = names.map((n) => body.getObjectByName(side + n).getWorldPosition(new T.Vector3()));
    const u = a.distanceTo(b),
      v = b.distanceTo(c),
      d = new T.Vector3(),
      mid = new T.Vector3();
    return (first, second, x, y, z, offset) => {
      d.set(x, y - offset, z).sub(a);
      const r = clamp(d.length(), Math.abs(u - v) + 0.001, u + v - 0.001);
      d.normalize();
      const along = (r * r + u * u - v * v) / (2 * r);
      mid
        .copy(axis)
        .addScaledVector(d, -axis.dot(d))
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0, u * u - along * along)))
        .addScaledVector(d, along);
      first(mid.x, mid.y, mid.z);
      d.multiplyScalar(r).sub(mid);
      second(d.x, d.y, d.z);
    };
  }
  const limbs = ['Right', 'Left'].map((s, i) => ({
    side: i * 2 - 1,
    reach: chain(s, ['Arm', 'ForeArm', 'Hand'], new T.Vector3((i * 2 - 1) * 0.4, -1, -0.2)),
    pedal: chain(s, ['UpLeg', 'Leg', 'Foot'], new T.Vector3(0, 0, 1)),
    arm: joint(s, 'Arm', 'ForeArm'),
    elbow: joint(s, 'ForeArm', 'Hand'),
    thigh: joint(s, 'UpLeg', 'Leg'),
    knee: joint(s, 'Leg', 'Foot'),
    ankle: joint(s, 'Foot', 'ToeBase'),
  }));
  const helmet = group(root, 0, 1.538, 0.047);
  put(
    helmet,
    new T.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI * 0.61),
    0xffda49,
    0,
    0,
    0,
    0.129,
    0.155,
    0.164,
  );
  cyl(helmet, 0x232f33, 0, -0.052, 0, 0.121, 0.022, 32).scale.z = 0.155;
  orb(helmet, 0x253644, 0, 0.001, 0.134, 0.125, 0.014, 0.078);
  for (let f of [-1, 1]) {
    rod(helmet, 0x21343a, [f * 0.104, -0.044, 0.014], [f * 0.07, -0.134, 0.042], 0.01);
    orb(helmet, 0x233043, f * 0.04, 0.101, -0.101, 0.012, 0.011, 0.039);
  }
  bake(helmet);
  const shade = tile(root, shadow, 0, 0.025, 0, 1.06, 0.78, 1);
  shade.geometry.attributes.uv.copy(new T.PlaneGeometry().attributes.uv);
  function pose(t = 0, ride = false, moving = false, act = {}, now = 0) {
    body.position.y = bindY + (ride ? -0.113 : moving ? -0.023 * Math.abs(Math.sin(t)) : 0);
    body.position.y += moving ? 0 : Math.sin(now * 3) * 0.007;
    body.rotation.x = act.swim ? 1.12 : 0;
    if (act.swim) body.position.y += 0.48;
    const vehicle = act.vehicle;
    if (vehicle) {
      body.position.y = bindY + (vehicle.kind === 'cycle' ? -0.047 : -0.128);
      helmet.position.y = 1.538 + body.position.y - bindY + 0.113;
    }
    for (const l of limbs) {
      let s = l.side,
        k = moving ? Math.sin(t) * s : 0;
      if (vehicle && (!vehicle.open || vehicle.kind === 'patrol')) {
        l.reach(l.arm, l.elbow, s * 0.21, 1.18 + s * vehicle.steer * 0.19, 0.46, body.position.y - bindY);
        l.pedal(l.thigh, l.knee, s * 0.14, 0.39, 0.46, body.position.y - bindY);
      } else if (vehicle) {
        const a = vehicle.steer,
          k = vehicle.crank?.rotation.x ?? 0;
        const x = s * 0.29 * Math.cos(a) - 0.26 * Math.sin(a),
          z =
            vehicle.base * 0.5 -
            0.26 * Math.cos(a) -
            s * 0.29 * Math.sin(a) +
            (vehicle.kind === 'parcel' ? -0.01 : 0.215);
        l.reach(l.arm, l.elbow, x, 1.17, z - 0.055, body.position.y - bindY);
        if (vehicle.crank)
          l.pedal(
            l.thigh,
            l.knee,
            0.15 * s,
            0.424 + 0.168 * s * Math.cos(k),
            0.137 + 0.168 * s * Math.sin(k),
            body.position.y - bindY,
          );
        else l.pedal(l.thigh, l.knee, 0.147 * s, 0.36, 0.33, body.position.y - bindY);
      } else if (ride) {
        l.arm(0.31 * s, -0.69, 0.74);
        l.elbow(0.057 * s, -0.06, 1);
        l.thigh(0.18 * s, -0.09, 1);
        l.knee(0.04 * s, -1, -0.28);
      } else {
        l.arm(0.175 * s, -1, -0.17 - k * 0.44);
        l.elbow(-0.1 * s, -1, 0.3 - k * 0.43);
        l.thigh(0.07 * s, -1, k * 0.55);
        l.knee(0.02 * s, -1, k * 0.48 - Math.max(0, s * Math.cos(t)) * (moving ? 0.52 : 0));
      }
      if (act.swim) {
        l.arm(s * 0.76, Math.cos(t) * 0.6, Math.sin(t) * s);
        l.elbow(-s * 0.4, -0.42, Math.sin(t) * s);
        l.thigh(0.1 * s, -0.22, -1);
        l.knee(0, k * 0.48, -1);
      } else if (act.air) {
        l.thigh(0.12 * s, -0.66, s * 0.68);
        l.knee(0, -1, -0.7);
        l.arm(s, -0.2, 0.15);
      } else if (act.punch) {
        let j = act.punch;
        if (act.combo === 2 && s > 0) {
          l.thigh(0.12, -1 + j, j);
          l.knee(0, -1 + j, j);
        } else if ((act.combo === 0 ? 1 : -1) === s) {
          l.arm(s * 0.2, -1 + j, j);
          l.elbow(act.combo === 1 ? 0.7 : 0, -0.45 + j * 0.45, 1);
        }
      } else if (now - act.down < 0.64) {
        l.arm(s * 0.8, -0.74, 0);
        l.elbow(-s * 0.82, -0.26, 0.35);
      } else if (act.talk > now || act.flee > now) {
        if (s > 0 || act.line % 2 || act.flee > now) {
          l.arm(s * 0.62, -0.46, 0.8);
          l.elbow(
            s * 0.35,
            act.flee > now ? 1 : act.line % 3 === 0 ? -0.18 : 0.48 + Math.sin(now * 6) * 0.65,
            0.62,
          );
        }
      }
      l.ankle(0, -0.43, 1);
    }
    helmet.visible = ride && !!vehicle?.open && vehicle.kind !== 'patrol';
    shade.visible = !ride;
  }
  pose();
  return { root, pose, body };
}
export function walkers(w, models, low) {
  const people = [],
    pool = [],
    names = [
      '晨读的学姐',
      '工科生小程',
      '摄影社阿远',
      '图书馆志愿者',
      '研一学长',
      '社团小林',
      '跑团学长',
      '同桌小夏',
    ];
  const talk = [
    '早上的琴湖最安静。沿这条路往里走，过桥就能看到树荫。',
    '去工科楼记得看楼号，绕一圈可就要迟到了。',
    '要拍北门全景，往开元大道退一点，校名才能拍全。',
    '走进大北门，右手边就是图书馆。',
    '今天去二食堂？我先去找个座儿。',
    '菁园十二号楼下，老规矩，冰鲜柠檬水。',
    '我绕琴湖跑了一圈，准备去喝碗牛肉汤。',
    '下课去取快递吧，我在菁园十一号楼等你。',
  ];
  const add = (x, z, dx, dz, k = people.length) =>
    people.push({ x, z, dx, dz, k, name: names[k % 8], dialog: talk[k % 8] });
  add(-16, -10, 0, 0, 2);
  add(14, -9, 0, 0, 3);
  add(-6, -14, 9, 0, 0);
  add(26, -8, 9, 0, 1);
  for (let s of [-1, 1]) for (let i = 0; i < 17; i++) add(s * 17.75, 30 + i * 32, 0, 9);
  for (let i = 0; i < 8; i++) add(-57 - i * 12, 32, 6, 0);
  for (let [x, z] of w.gates) {
    add(x + 5, z + 5, 0, 0);
    Object.assign(people.at(-1), { guard: true, name: '校园保安' });
  }
  for (let q of w.routes) add(q.x + 4, q.z, 2, 0);
  for (let spot of w.stops) add(spot.x - 3, spot.z - 2, 0, 0);
  for (const [x, z] of [
    [0, 595],
    [-100, 660],
    [-213, 660],
    [92, 851],
    [-348, 1286],
    [387, 658],
    [-154, 302],
    [170, 376],
    [-615, 491],
    [348, 755],
  ])
    for (let i = 0; i < 8; i++) add(x - 35 + i * 10, z - 28, 4, 0);
  for (let i = 0; i < (low ? 5 : 10); i++) {
    const avatar = person(w.scene, models[(i + 1) % 4], 1.65 + (i % 4) * 0.043);
    if (i % 3 !== 1) {
      const backpack = group(avatar.root, 0, 1.24, -0.147);
      const fabric = [0x23394f, 0xc3974e, 0x56664a, 0x843b31, 0x305554][i % 5];
      box(backpack, fabric, 0, 0, 0, 0.32, 0.38, 0.134);
      orb(backpack, fabric, 0, 0.18, 0, 0.161, 0.069, 0.069);
      box(backpack, 0x272f38, 0, -0.076, -0.084, 0.27, 0.146, 0.042);
      box(backpack, 0xf3e7cb, 0, 0.041, -0.076, 0.07, 0.04, 0.02);
      for (let s of [-1, 1]) rod(backpack, fabric, [s * 0.121, 0.16, 0], [s * 0.125, 0.196, 0.182], 0.02);
      bake(backpack);
    }
    pool.push(avatar);
  }
  let next = 0,
    nearby = [];
  return (player, t, dt) => {
    if (t >= next) {
      next = t + 0.28;
      nearby = people
        .filter((p) => Math.hypot(p.x - player.x, p.z - player.z) < 56)
        .sort(
          (a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z),
        )
        .slice(0, pool.length);
      for (let a of pool)
        if (!nearby.includes(a.owner)) {
          a.owner = null;
          a.root.visible = false;
        }
      for (let p of nearby) if (!pool.some((a) => a.owner === p)) pool.find((a) => !a.owner).owner = p;
    }
    for (let a of pool) {
      const p = a.owner;
      if (!p) continue;
      const l = Math.hypot(p.dx, p.dz),
        u = ((t * 1.31) / (l || 1) + p.k * 1.51) % 4,
        f = u < 2 ? 1 : -1;
      let x = p.x + (1 - Math.abs(u - 2)) * p.dx,
        z = p.z + (1 - Math.abs(u - 2)) * p.dz;
      if (p.dodge > t && !(p.down > t)) {
        let f = 1 - Math.exp(-dt * 5);
        x = p.fx += (p.tx - p.fx) * f;
        z = p.fz += (p.tz - p.fz) * f;
        p.x = x;
        p.z = z;
      } else if (p.talk > t || p.down > t || p.flee > t) {
        if (p.flee > t && p.down <= t) {
          let angle = Math.atan2(p.fx - player.x, p.fz - player.z),
            a = p.fx + dt * 4 * Math.sin(angle),
            b = p.fz + dt * 4 * Math.cos(angle);
          if (!w.solid(a, b) && w.lake(a, b) == null) {
            p.fx = a;
            p.fz = b;
          }
        }
        let f = clamp((p.down - t - 1.64) / 0.36, 0, 1);
        x = p.fx + (p.originX != null && p.down > t ? (p.originX - p.fx) * f * f : 0);
        z = p.fz + (p.originZ != null && p.down > t ? (p.originZ - p.fz) * f * f : 0);
        p.x = x;
        p.z = z;
        p.dx = p.dz = 0;
      }
      if (w.solid(x, z) || (w.lake(x, z) != null && w.deck(x, z) == null)) {
        a.root.visible = false;
        continue;
      }
      a.root.visible = true;
      a.root.position.set(x, 0.051 + w.bridgeHeight(x, z), z);
      const yaw = l
        ? Math.atan2(f * p.dx, f * p.dz)
        : Math.atan2(player.x - x, player.z - z) + (p.flee > t ? Math.PI : 0);
      a.root.rotation.y +=
        Math.atan2(Math.sin(yaw - a.root.rotation.y), Math.cos(yaw - a.root.rotation.y)) *
        (1 - Math.exp(-dt * 10));
      a.root.rotation.x = 0;
      a.root.rotation.z = p.down > t ? Math.min(1.43, (p.down - t) * 4, (2 + t - p.down) * 6) : 0;
      if (p.down > t) a.root.position.y += 0.23 + Math.max(0, Math.sin((p.down - t - 1.52) * 6.5)) * 1.1;
      if (Math.hypot(x - player.x, z - player.z) < 30 || !a.last || t - a.last > 0.11) {
        a.pose(
          t * (p.flee > t ? 13 : 6.3) + p.k,
          false,
          (l > 0 || p.flee > t || p.dodge > t + 1.45) && !(p.down > t),
          p,
          t,
        );
        a.last = t;
      }
    }
    return pool;
  };
}
