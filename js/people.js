import { reactionPose } from './reactions.js';
import { fitLook } from './wardrobe.js';
import { T, TAU, cyl, rod, orb, group, put, tile, shadow, bake, clamp } from './kit.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.module.js';
import { clone } from '../vendor/SkeletonUtils.js';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export async function cast(onLoad = () => {}) {
  return Promise.all(
    ['li', 'zhang', 'zhao', 'chen'].map(async (key, index) => {
      const model = (await loader.loadAsync('./assets/models/npc/npc_' + key + '.glb')).scene;
      // Fleet riders also get campus dress, without changing the boarding or vehicle code.
      model.userData.student = { female: index % 2 === 1, outfit: index };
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
export function person(parent, model, height = 1.76, look = model.userData.student) {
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
  const carry = look && fitLook(body, height, look);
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
  if (look) helmet.scale.setScalar(1.12 * height / 1.76);
  const shade = tile(root, shadow, 0, 0.025, 0, 1.06, 0.78, 1);
  shade.geometry.attributes.uv.copy(new T.PlaneGeometry().attributes.uv);
  const head = body.getObjectByName('Head'),
    neck = head?.quaternion.clone();
  function pose(t = 0, ride = false, moving = false, act = {}, now = 0) {
    const run = clamp(((act.gait || 0) - 3.25) / 3.35, 0, 1),
      stride = moving ? clamp((act.gait ?? 3) / 2.6, 0, 1) : 0;
    const b = act.boarding,
      vehicle = act.vehicle,
      dip = act.crouch || 0,
      swim = act.swimBlend || 0;
    const gesture =
      act.talk > now
        ? clamp(Math.min((now - (act.talkStart ?? now - 0.45)) * 5, (act.talk - now) * 4), 0, 1)
        : 0;
    const beat = now * 6,
      down = act.down > now,
      lean = b
        ? b.bend * (b.v.open ? 0.25 : 0.47)
        : swim * 1.1 + run * 0.18 + dip * 0.18 + (act.climb?.age ? 0.48 : 0);
    body.rotation.x = lean;
    body.position.z = -0.88 * Math.sin(lean);
    body.position.y =
      bindY +
      0.88 * (1 - Math.cos(lean)) -
      (moving ? 0.036 * stride * Math.abs(Math.sin(t)) : -0.006 * Math.sin(now * 3)) -
      0.16 * dip -
      0.108 * swim;
    if (vehicle) {
      body.position.y += (vehicle.kind === 'cycle' ? -0.047 : -0.128) * (b?.seat ?? 1);
      helmet.position.y = (look ? height * .95 : 1.651) + body.position.y - bindY;
    }
    if (head) {
      head.quaternion.copy(neck);
      head.rotateX(gesture * Math.sin(beat * 0.77) * 0.14);
    }
    for (const l of limbs) {
      let s = l.side,
        k = moving ? Math.cos(t - 0.17) * s * stride : 0;
      if (vehicle && !vehicle.open) {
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
      } else {
        const amp = 0.55 + run * 0.63;
        l.arm(0.16 * s, -1, -0.12 - k * amp);
        l.elbow(-0.12 * s, -1 + run * 0.8, 0.29 + run * 0.6 - k * amp);
        const phase = (t / (2 * Math.PI) + (s === 1 ? 0 : 0.5)) % 1,
          stance = 0.56 - 0.15 * run;
        const progress = phase < stance ? phase / stance : (phase - stance) / (1 - stance);
        const swing = phase < stance ? 0 : Math.sin(progress * Math.PI);
        const reach = (1.47 + 0.71 * run) * stance;
        const z = phase < stance ? 0.5 - progress : progress * progress * (3 - 2 * progress) - 0.5;
        l.pedal(
          l.thigh,
          l.knee,
          s * 0.106,
          0.118 + stride * swing * (0.16 + 0.24 * run),
          stride * z * reach - 0.046,
          body.position.y - bindY,
        );
      }
      if (b) {
        if (b.v.open) {
          const lift = b.swing;
          if (s < 0 && lift > 0.01) {
            l.thigh(-1.6 * lift, -1 + 1.35 * lift, -0.6 * lift);
            l.knee(-0.5 * lift, -1, -lift);
          }
          if (b.swing > 0.03) {
            const d = b.seat;
            l.reach(l.arm, l.elbow, s * 0.29 - (1 - d) * 0.29, 1.16, 0.46, body.position.y - bindY);
            if (s > 0)
              l.pedal(l.thigh, l.knee, 0.15, 0.12 + d * 0.47, 0.04 + d * 0.09, body.position.y - bindY);
          }
        } else if (b.door > 0.03) {
          const grab = b.door;
          if (s > 0) {
            const reach = Math.sin(grab * 1.56);
            l.reach(
              l.arm,
              l.elbow,
              0.28 + 0.09 * reach,
              1.06 + 0.14 * grab,
              0.41 + 0.11 * reach,
              body.position.y - bindY,
            );
          }
          // Lead with the inside foot and keep the outside leg planted longer.
          const step = s < 0 ? Math.min(1, b.seat * 1.55) : Math.max(0, (b.seat - 0.32) / 0.68);
          const lift = 0.118 + 0.272 * step + 0.16 * Math.sin(Math.PI * step);
          l.pedal(l.thigh, l.knee, s * 0.14, lift, -0.046 + 0.506 * step, body.position.y - bindY);
        }
        if (b.takeover && b.swing > 0.15) l.elbow(s * 0.28, 0.12, 1);
      } else if (act.swim) {
        l.arm(s * (0.45 + 0.56 * Math.abs(Math.cos(t))), Math.cos(t) * 0.68 * s, Math.sin(t) * s);
        l.elbow(-s * 0.38, -0.38 + 0.48 * s * Math.cos(t), s * Math.sin(t + 0.37));
        l.thigh(0.1 * s, -0.22, -1);
        l.knee(0, -0.18 + Math.cos(t * 2) * s * 0.34, -1);
      } else if (act.climb) {
        l.arm(s * 0.37, -0.3, 1);
        l.elbow(0, -1, 0.21);
        l.thigh(0.1 * s, -0.35, 1);
        l.knee(0, -1, 0);
      } else if (act.air) {
        l.thigh(0.12 * s, -0.83, 0.64 + s * 0.35);
        l.knee(0, -1, -0.7);
        l.arm(s, -0.2, 0.15);
      } else if (act.punch) {
        let j = act.punch;
        if (act.combo === 2 && s > 0) {
          if (act.lowKick) {
            // Lift the knee, then plant the foot toward the prone target.
            l.thigh(.12,-1+j*.94,j*1.12);
            l.knee(.02,-1,j*.68);
          } else {
            l.thigh(.12,-1+j*1.13,j);
            l.knee(0,-1+j,j);
          }
          l.arm(s*.4,-1+j*.7,-j);
        } else if ((act.combo === 0 ? 1 : -1) === s) {
          l.arm(s * 0.2, -1 + j, j);
          l.elbow(act.combo === 1 ? 0.7 : 0, -0.45 + j * 0.45, 1);
        }
      } else if (down || (act.flee > now && now > act.recover)) {
        l.arm(0.8 * s, 0.19, 0.3);
        l.elbow(-0.64 * s, 1, 0.13);
      } else if (act.recover > now) {
        const dust = clamp((act.recover - now - 0.36) * 2, 0, 1);
        l.arm(s * 0.75, -0.8, 0.24);
        l.elbow(-s * 0.89, -0.1 + dust * Math.sin(beat * 3) * 0.72, 0.4);
      } else if (gesture) {
        const g = gesture,
          j = act.line % 4;
        if (j === 2 || s > 0) {
          l.arm(
            s * (0.16 + g * (j === 2 ? 0.8 : 0.4)),
            -1 + g * (j === 3 ? 0.44 : 1),
            g * (j === 1 ? 1 : 0.4),
          );
          l.elbow(
            s * g * (j === 0 ? Math.sin(beat * 1.8) * 0.61 : j === 2 ? 0.44 : 0.06),
            -1 + g * (j === 0 ? 2 : j === 1 ? 1.08 : 1.46 + 0.16 * Math.cos(beat)),
            0.29 + g * (j === 1 ? 0.9 : 0.07),
          );
        }
      }
      if (!ride && !b && !act.swim && !act.punch && !act.air && !act.climb &&
          (act.mealPose || act.hoopPose || act.racketPose)) {
        const offset = body.position.y - bindY;
        if (act.hoopPose?.release > 0) {
          l.reach(l.arm, l.elbow, 0.13 * s, 1.44 + 0.37 * act.hoopPose.release, 0.42, offset);
        } else if (s > 0 && act.hoopPose?.bounce != null) {
          l.reach(l.arm, l.elbow, 0.39, 0.8 + 0.3 * act.hoopPose.bounce, 0.06, offset);
        } else if (s > 0 && act.racketPose) {
          l.reach(l.arm, l.elbow, 0.43, 1.02, 0.23, offset);
        } else if (act.mealPose) {
          l.reach(l.arm, l.elbow, s * 0.26, 0.965, 0.43, offset);
        }
      } else if (carry && s < 0 && !down && !(act.recover > now)) {
        const book = look.prop === 'book';
        l.reach(l.arm, l.elbow, book ? -.075 : -.215, book ? 1.18 : 1.12 + .035 * Math.sin(beat),
          book ? .18 : .245, body.position.y - bindY);
      }
      l.ankle(0, -0.43, 1);
    }
    carry?.(root);
    helmet.visible = ride && !!vehicle?.open;
    shade.visible = !ride && !act.swim && !act.air;
  }
  pose();
  return { root, pose, body, look };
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
    '今天去菁园餐厅？我先去找个座儿。',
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
    if (x === 0 && z === 0) continue; // North booth has a dedicated uniformed guard.
    add(x + 5, z + 5, 0, 0);
    Object.assign(people.at(-1), { guard: true, name: '校园保安' });
  }
  for (let q of w.routes) add(q.x + 4, q.z, 2, 0);
  for (let spot of w.stops.filter(
    (q, i) => q.poi?.zone !== 'underground' && (q.poi?.zone !== 'street' || i % 9 === 0),
  ))
    add(spot.x - 3, spot.z - 2, 0, 0);
  for (const [x, z] of [
    [0, w.dingZ - 22],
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
    const female = i % 2 === 0;
    const outfit = (Math.floor(i / 2) + (female ? 1 : 0)) % 4;
    const prop = ['book','pack','cup','pack',null][i % 5];
    pool.push(person(w.scene, models[female ? 1 : 0], (female ? 1.65 : 1.74) + (i % 3) * .027,
      { female, outfit, prop, skirt: female && outfit === 1 }));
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
      if (reactionPose(w,a,player,t,dt)) continue;
      const l = Math.hypot(p.dx, p.dz),
        u = (((t - (p.pause || 0)) * 1.31) / (l || 1) + p.k * 1.51) % 4,
        f = u < 2 ? 1 : -1;
      let x = p.x + (1 - Math.abs(u - 2)) * p.dx,
        z = p.z + (1 - Math.abs(u - 2)) * p.dz;
      if (p.talk > t) {
        p.pause = (p.pause || 0) + dt;
      }
      if (p.dodge > t) {
        const fraction=1-Math.exp(-dt*5);
        x=p.x=p.fx+=(p.tx-p.fx)*fraction;
        z=p.z=p.fz+=(p.tz-p.fz)*fraction;
      } else if (p.talk>t) {
        x=p.fx; z=p.fz;
      }
      if (w.solid(x, z) || (w.lake(x, z) != null && w.deck(x, z) == null)) {
        a.root.visible = false;
        continue;
      }
      a.root.visible = true;
      a.root.position.set(x, 0.051 + w.bridgeHeight(x, z), z);
      const yaw =
        l && !(p.talk > t)
          ? Math.atan2(f * p.dx, f * p.dz)
          : Math.atan2(player.x - x, player.z - z) + (p.flee > t ? Math.PI : 0);
      a.root.rotation.y +=
        Math.atan2(Math.sin(yaw - a.root.rotation.y), Math.cos(yaw - a.root.rotation.y)) *
        (1 - Math.exp(-dt * 10));
      a.root.rotation.x = 0;
      a.root.rotation.z = 0;
      if (Math.hypot(x - player.x, z - player.z) < 30 || !a.last || t - a.last > 0.11) {
        p.gait = p.flee > t ? 4 : l ? 1.31 : 0;
        a.pose(
          (t - (p.pause || 0)) * (p.flee > t ? 14 : 5.6) + p.k,
          false,
          (l > 0 || p.flee > t || p.dodge > t + 1.45) && !(p.down > t || p.talk > t || p.recover > t),
          p,
          t,
        );
        a.last = t;
      }
    }
    return pool;
  };
}
