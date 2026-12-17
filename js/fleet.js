import { startBoarding, advanceBoarding } from './boarding.js';
import { T, clamp, box, sign, group, bake } from './kit.js';
import { vehicle, animate, seated, specs } from './vehicles.js';
import { person } from './people.js';
import { tone, speak, bell } from './sound.js';
import { gauge } from './dial.js';
// Some cached or game-supplied vehicle records predate the steering/energy fields.
function driveDefaults(v) {
  const [, radius, wheelbase, normal, top] = specs[v.kind] || specs.cycle;
  const positive = (x, fallback) => Number.isFinite(x) && x > 0 ? x : fallback;
  v.r = positive(v.r, radius);
  v.base = positive(v.base, wheelbase);
  v.normal = positive(v.normal, normal);
  v.max = positive(v.max, top);
  v.response = positive(v.response, 8.5);
  v.accel = positive(v.accel, 4.6);
  if (!Number.isFinite(v.energy)) v.energy = v.kind === 'ev' ? 73 : 100;
  if (!Number.isFinite(v.angle)) v.angle = 0;
  if (!Number.isFinite(v.steer)) v.steer = 0;
  if (!Number.isFinite(v.lean)) v.lean = 0;
}
const colors = [0xf4f4f0, 0x232f40, 0xbac5cb, 0x2862a2],
  cycleColors = [0x128aff, 0xffc119, 0x18cfb3];
const pick = (items) => items[Math.floor(Math.random() * items.length)];
export function fleet(w, P, models, notify) {
  const list = [],
    scene = w.scene;
  let current = null,
    actors = [],
    lastHorn = -2;
  const dry = (x, z) => !w.solid(x, z, 0.38) && (w.lake(x, z) == null || w.deck(x, z) != null);
  const nearShed = (x, z) => w.sheds.some(([a, b]) => Math.abs(x - a) < 6.45 && Math.abs(z - b) < 2.55);
  let serial = 0;
  function add(kind, x, z, yaw = 0, color = colors[list.length % 4], levelOffset = 0) {
    const id = kind === 'ev' ? serial++ : 0;
    if (kind === 'ev')
      color = new T.Color()
        .setHSL(
          (id * 0.381966 + 0.023) % 1,
          0.32 + 0.105 * (id % 5),
          0.22 + 0.115 * (Math.floor(id / 3) % 6),
          T.SRGBColorSpace,
        )
        .getHex();
    const v = vehicle(scene, kind, color, id);
    driveDefaults(v);
    v.root.position.set(x, w.bridgeHeight(x, z) + levelOffset + 0.055, z);
    v.root.rotation.order = 'YXZ';
    v.root.rotation.y = yaw;
    v.spawn = v.root.position.clone();
    v.homeYaw = yaw;
    list.push(v);
    return v;
  }
  add('cycle', -9.74, -48.6, 0.22, cycleColors[1]);
  for (let [x, z] of [
    [-35, -16],
    [35, -16],
    [-71, 28],
    [-114, 630],
    [-331, 1275],
    [-684, 719],
    [360, 608],
    [-528, 18],
    [-521, -66],
    [-517, 135],
    [-20, 205],
    [22, 379],
  ]) {
    for (let j = -2; j <= 2; j++) if (dry(x + j, z)) add('cycle', x + j, z, -0.36, cycleColors[(j + 2) % 3]);
  }
  for (let [x, z] of w.sheds)
    for (let side of [-1, 1]) add('ev', x + side * 2.5, z, Math.PI, side > 0 ? 0x812d42 : 0x37546b);
  for (let [x, z] of w.garages)
    for (let i = -4; i <= 4; i++)
      for (let s of [-1, 1]) {
        if (i === 0 || i === 2) continue;
        add(
          i % 2 ? 'suv' : 'sedan',
          x + i * 3 + 1.5,
          z + 46 + s * 12,
          s < 0 ? 0 : Math.PI,
          colors[(i + 4) % 4],
          -w.garageDepth,
        );
      }
  for (let [x, z] of [
    [-26, -31],
    [25, -36],
    [-83, 26],
    [-136, 631],
    [345, 608],
    [-529, -43],
    [275, 784],
  ]) {
    for (let j = 0; j < 3; j++)
      if (dry(x + (x === -529 ? 0 : 3 * j), z + (x === -529 ? 6 * j : 0)))
        add(
          j === 1 ? 'suv' : 'sedan',
          x + (x === -529 ? 0 : 3 * j),
          z + (x === -529 ? 6 * j : 0),
          0,
          colors[(list.length + j) % 4],
        );
  }
  for (let [x, z] of [
    [-531, 73],
    [-434, 1418],
    [-530, 529],
    [-22, -19],
  ])
    add('parcel', x, z, 0, 0x2375ae);
  add('truck', 18, -35, 0, 0xf1f1e5);
  for (let i = 0; i < 6; i++) add('ev', 485 + i * 1.38, 943, Math.PI);
  for (let [i, kind] of ['cycle', 'sedan', 'truck', 'suv', 'parcel', 'cycle', 'sedan', 'ev'].entries()) {
    const dir = i % 2 ? 1 : -1;
    let v = add(
      kind,
      -dir * (kind === 'cycle' ? 15.8 : 12.3),
      40 + i * 52,
      dir > 0 ? 0 : Math.PI,
      kind === 'cycle' ? cycleColors[i % 3] : colors[i % 4],
    );
    v.traffic = {
      pace: 1,
      dir,
      lane: Math.abs(v.root.position.x),
      speed: kind === 'truck' ? 3.1 : kind === 'cycle' ? 4.6 : 6.3,
    };
    v.owner = person(scene, models[i % 4]);
  }
  const notice = group(scene, -13.8, 0, -39);
  for (let s of [-1, 1]) box(notice, 0x667684, s * 1.55, 1.14, 0, 0.081, 2.28, 0.09);
  box(notice, 0xf3f9fc, 0, 1.75, 0, 4.56, 1.64, 0.12);
  box(notice, 0x145799, 0, 1.75, -0.07, 4.47, 1.56, 0.04);
  for (let [i, msg] of [
    '温馨提示：校园内禁止骑行共享电动车，',
    '请文明骑行共享单车或合规登记的个人电动车',
  ].entries())
    sign(notice, msg, 0, 2.01 - i * 0.52, -0.105, 4.24, 0.46, 'white', '#145799');
  bake(notice);
  w.block(-13.8, -39, 4.55, 0.18);
  function nearest() {
    if (P.flying || P.board || P.ride || P.swim || P.air || P.windup > 0) return null;
    let best = null,
      r = 3.5;
    for (let v of list) {
      if (!v.root.visible || v.flying) continue;
      let q = v.root.position,
        d = Math.hypot(P.x - q.x, P.y + 0.055 - q.y, P.z - q.z);
      if (d <= r && Math.abs(P.y + 0.055 - q.y) < 1.35) {
        best = v;
        r = d;
      }
    }
    return best;
  }
  function leave(water = false) {
    if (P.board?.v.door) P.board.v.door.rotation.y = 0;
    if (P.board?.takeover && !P.board.released) P.board.v.owner.root.visible = false;
    P.board = null;
    P.braking = false;
    if (!current) return;
    const v = current;
    v.charging = false;
    if (water) {
      v.root.position.copy(v.bank || v.spawn);
      v.root.rotation.set(0, v.bankYaw ?? v.homeYaw, 0, 'YXZ');
    } else if (v.narrow) v.root.rotation.z = 0; // Only right the bike; P.yaw is now the pedestrian heading.
    v.lean = v.steer = 0;
    animate(v, 0);
    current = null;
    P.ride = false;
    P.speed = 0;
    gauge(null);
  }
  function toggle() {
    if (P.board || P.braking || P.air || P.swim || P.windup > 0) return false;
    if (current && Math.abs(P.speed) > 0.05) {
      P.braking = true;
      return true;
    }
    const v = current || nearest();
    if (!v) return false;
    driveDefaults(v);
    if (current) sync(0, true); // Commit the final braking substep before the driver turns to leave.
    const b = startBoarding(P, v, !!current, w);
    if (!b) {
      notify('驾驶位旁没有站立空间');
      return false;
    }
    P.board = b;
    P.vx = P.vz = P.speed = 0;
    P.punch = 0;
    if (v.traffic) {
      v.traffic = null;
      b.takeover = true;
      v.owner.root.visible = true;
    }
    if (v.fallen) {
      v.root.rotation.z = 0;
      v.root.position.y = w.bridgeHeight(v.root.position.x, v.root.position.z) + 0.055;
      v.fallen = false;
    }
    return true;
  }
  function transition(dt) {
    const b = P.board;
    if (!b) return;
    const v = b.v,
      done = advanceBoarding(P, b, dt);
    if (b.takeover && !b.released && b.age > b.approach + (v.open ? 0.03 : 0.17)) {
      b.released = true;
      v.stumble = 2.6;
      v.ownerStart = v.owner.root.position.clone();
      const line = pick(['同学，那是我的车！', '我刚停好，你就开走啦？', '哎，给我留个座儿！']);
      notify(line, 2.6);
      speak(line);
    }
    if (!done) return;
    if (b.exit) {
      leave();
      P.yaw = b.yaw - (v.open ? 0.24 : 1.27);
    } else {
      current = v;
      P.ride = true;
      P.yaw = b.yaw;
      P.board = null;
    }
  }
  function drive(dt, forward = 0, turn = 0, fast = false, stop = false) {
    if (!current || !Number.isFinite(dt) || dt <= 0) return 0;
    driveDefaults(current);
    if (!Number.isFinite(P.speed)) P.speed = 0;
    if (!Number.isFinite(forward)) forward = 0;
    if (!Number.isFinite(turn)) turn = 0;
    if (P.braking) {
      stop = true;
      turn = 0;
    }
    const v = current,
      bike = v.kind === 'cycle',
      ev = v.kind === 'ev';
    v.charging = ev && nearShed(P.x, P.z);
    if (v.charging) v.energy = Math.min(100, v.energy + dt * 24);
    let speed = fast || bike ? v.max : v.normal;
    if (ev && v.energy <= 0) speed = 1.35;
    let target = stop ? 0 : forward * (forward < 0 ? Math.min(3, speed) : speed);
    const rate = P.braking
      ? 36
      : stop
        ? 13
        : !forward
          ? 2.1
          : target * P.speed < 0
            ? 9
            : v.kind === 'truck'
              ? 2
              : bike
                ? 3.2
                : (v.accel ?? 4.6);
    P.speed += clamp(target - P.speed, -dt * rate, dt * rate);
    if (P.braking && Math.abs(P.speed) < 0.05) {
      P.braking = false;
      P.speed = 0;
      toggle();
      return 0;
    }
    v.steer = T.MathUtils.damp(
      v.steer,
      -turn * Math.min(0.56, Math.atan((1.85 * v.base) / (Math.abs(P.speed) || 0.01))),
      v.response,
      dt,
    );
    const omega = (P.speed * Math.tan(v.steer)) / v.base;
    v.lean = T.MathUtils.damp(
      v.lean,
      v.narrow ? -clamp(Math.atan((P.speed * omega) / 9.81), -0.42, 0.42) : 0,
      7,
      dt,
    );
    return Number.isFinite(omega) ? omega * dt : 0;
  }
  function sync(d, draw) {
    let v = current;
    if (!v) return;
    if (v.kind === 'ev' && !v.charging) v.energy = Math.max(0, v.energy - Math.abs(d) * 0.044);
    animate(v, d);
    if (draw) {
      const sx = Math.sin(P.yaw) * v.base * 0.5,
        sz = Math.cos(P.yaw) * v.base * 0.5;
      const h = (x, z) => w.bridgeHeight(x, z, P.y);
      const pitch = clamp(Math.atan2(h(P.x - sx, P.z - sz) - h(P.x + sx, P.z + sz), v.base), -0.26, 0.26);
      v.root.position.set(P.x, P.y + 0.055, P.z);
      if (w.lake(P.x, P.z) == null && !w.ramp(P.x, P.z, P.y)) {
        v.bank ??= new T.Vector3();
        v.bank.copy(v.root.position);
        v.bankYaw = P.yaw;
      }
      v.root.rotation.set(pitch, P.yaw, v.lean, 'YXZ');
    }
  }
  function horn(t) {
    if (!current || t - lastHorn < 0.48) return;
    lastHorn = t;
    let k = current.kind;
    if (k === 'cycle') {
      for (let n of [0, 0.145]) for (let f of [1570, 2490, 3240]) tone(f, f * 0.995, n, 0.39, 0.094);
    } else if (k === 'ev' || k === 'parcel') for (let n of [0, 0.17]) tone(920, 915, n, 0.137, 0.18);
    else {
      let f = k === 'truck' ? 115 : 202;
      for (let ratio of [1, 1.25, 2, 2.5, 3])
        tone(f * ratio, f * ratio * 0.984, 0, k === 'truck' ? 0.72 : 0.48, 0.16);
    }
    let count = 0;
    for (let a of actors) {
      if (!a.root.visible || !a.owner || a.owner.role || a.owner.reaction || a.owner.down > t) continue;
      const q = a.root.position,
        x = q.x - P.x,
        z = q.z - P.z,
        s = Math.sin(P.yaw),
        c = Math.cos(P.yaw);
      if (x * s + z * c <= 0 || Math.hypot(x, z) > 10 || Math.abs(q.y - P.y) > 1.6) continue;
      let side = x * c - z * s >= 0 ? 1 : -1;
      for (let d of [2.65, 1.6, -1.6]) {
        let u = q.x + side * c * d,
          b = q.z - side * s * d;
        if (dry(u, b)) {
          Object.assign(a.owner, { dodge: t + 2.1, tx: u, tz: b, fx: q.x, fz: q.z, dx: 0, dz: 0 });
          count++;
          break;
        }
      }
    }
    if (count) {
      let msg = pick([
        '同学，进门慢点。',
        '捎我一段呗，快迟到了！',
        '早八还有五分钟，快走！',
        '我这杯柠檬水才四块！',
      ]);
      notify(msg, 2.4);
      speak(msg);
    }
  }
  function update(dt, t, cast, contact) {
    actors = cast;
    for (let v of list) {
      let q = v.root.position;
      if (v.traffic) {
        v.traffic.pace = Math.min(1, v.traffic.pace + dt * .55);
        const { dir } = v.traffic, speed = v.traffic.speed * v.traffic.pace;
        let d = speed * dt;
        const lane = v.traffic.lane;
        if (contact && v.root.visible)
          for (let n = 0; n <= d; n += 0.16) {
            if (
              contact(
                v,
                q.x + Math.sin(v.root.rotation.y) * n,
                q.z + Math.cos(v.root.rotation.y) * n,
                v.root.rotation.y,
                speed,
                t,
              )
            ) {
              v.traffic.pace = Math.max(.55, v.traffic.pace * .76);
              d *= .76;
              break;
            }
          }
        const dx = P.x - q.x,
          dz = P.z - q.z;
        if (
          Math.hypot(dx, dz) < 3.4 &&
          dx * Math.sin(v.root.rotation.y) + dz * Math.cos(v.root.rotation.y) > 0
        )
          d = 0;
        // Cross to the opposite carriageway beyond the median, without teleporting or reversing in place.
        if (v.traffic.curve != null) {
          const a = Math.min(Math.PI, v.traffic.curve + d / lane);
          v.traffic.curve = a;
          v.steer = Math.atan(v.base / lane);
          q.x = -dir * lane * Math.cos(a);
          q.z = (dir > 0 ? 425 : 18) + dir * lane * Math.sin(a);
          v.root.rotation.y = (dir > 0 ? 0 : Math.PI) + a;
          if (a >= Math.PI) {
            v.traffic.dir = -dir;
            v.traffic.curve = null;
            v.steer = 0;
          }
        } else {
          q.z += dir * d;
          if (q.z > 425 || q.z < 18) v.traffic.curve = 0;
        }
        q.y = w.bridgeHeight(q.x, q.z) + 0.055;
        animate(v, d);
      }
      const dist = Math.hypot(P.x - q.x, P.z - q.z);
      v.root.visible = v === current || dist < 145;
      if (v.kind === 'ev' && v !== current && v.energy < 100 && nearShed(q.x, q.z))
        v.energy = Math.min(100, v.energy + dt * 24);
      if (v.traffic && v.owner) {
        if (dist < 52) seated(v.owner, v, t);
        else v.owner.root.visible = false;
      }
      if (v.stumble > 0) {
        const a = v.owner,
          p = a.root.position,
          age = 2.6 - v.stumble,
          turn = v.root.rotation.y;
        const u = clamp(age / 0.58, 0, 1),
          back = 1 - (1 - u) ** 2;
        p.copy(v.ownerStart);
        p.x += Math.cos(turn) * back * 2.45 - Math.sin(turn) * u * 0.9;
        p.z -= Math.sin(turn) * back * 2.45 + Math.cos(turn) * u * 0.9;
        p.y =
          T.MathUtils.lerp(v.ownerStart.y, w.bridgeHeight(p.x, p.z) + 0.055, back) +
          0.09 * Math.abs(Math.sin(u * Math.PI * 2));
        a.root.rotation.set(0, turn - u * 1.2, Math.sin(u * Math.PI) * 0.36, 'YXZ');
        a.pose(u * Math.PI * 4, false, u < 1, { talk: t + v.stumble, line: 2 }, t);
        v.stumble -= dt;
        a.root.visible = v.stumble > 0;
      }
    }
    const n = nearest(),
      el = document.getElementById('board');
    let msg = n ? '按 F ' + (n.narrow ? '骑行' : '上车') + ' · ' + n.name : '';
    if (el.textContent !== msg) el.textContent = msg;
    gauge(current, P.speed, t);
  }
  return {
    list,
    nearest,
    toggle,
    transition,
    drive,
    sync,
    update,
    leave,
    horn,
    get active() {
      return current;
    },
  };
}
