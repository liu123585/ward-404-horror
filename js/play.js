import { T, box, group, cyl, sign, bake, clamp, put, orb } from './kit.js';
import { person } from './people.js';
import { tone, speak } from './sound.js';
import { floor, elevator } from './halls.js';
import { gates } from './district.js';
export function activity(w, P, models, notify) {
  let scene = w.scene,
    actors = [],
    heat = 0,
    timeout = 0,
    last = -10,
    hit = false,
    shake = 0,
    next = 0;
  const rings = [],
    drops = [];
  for (let i = 0; i < 8; i++) {
    let o = put(
      scene,
      new T.RingGeometry(0.42, 0.45, 28),
      new T.MeshBasicMaterial({ color: 0xedffff, transparent: true }),
      0,
      0,
      0,
    );
    o.rotation.x = -Math.PI / 2;
    o.visible = false;
    rings.push(o);
  }
  for (let i = 0; i < 17; i++) {
    let m = orb(scene, 0xe1faff, 0, 0, 0, 0.057, 0.11, 0.057);
    m.visible = false;
    drops.push(m);
  }
  const guards = [1, 2].map((k) => person(scene, models[k])),
    car = group(scene);
  box(car, 0xe8f0f6, 0, 0.68, 0, 1.8, 0.75, 3.3);
  box(car, 0x304756, 0, 1.36, -0.21, 1.7, 0.74, 2.2);
  for (let s of [-1, 1])
    for (let j of [-1, 1]) cyl(car, 0x252930, s * 0.87, 0.4, j, 0.38, 0.23).rotation.z = 1.57;
  sign(car, '校园巡逻', 0, 0.8, 1.67, 1.42, 0.36, 'white', '#225693', 0);
  bake(car);
  const lights = [0x248dff, 0xfd4444].map((c, i) =>
    box(car, new T.MeshBasicMaterial({ color: c }), i - 0.5, 1.8, 0, 0.72, 0.18, 0.34),
  );
  const patrol = [car, ...guards.map((a) => a.root)];
  for (let [x, z] of [
    [-16, -8],
    [16, -8],
    [-19, -8],
    [19, -8],
    [-525, 105],
    [-330, 1277],
  ]) {
    let g = group(scene, x, w.land(x, z) + 0.045, z);
    if (z < 0) {
      put(g, new T.CylinderGeometry(0.055, 0.25, 0.68, 12), 0xe8622b, 0, 0.34, 0);
      cyl(g, 0xffffff, 0, 0.35, 0, 0.16, 0.1);
    } else {
      box(g, 0x438573, 0, 0.46, 0, 0.62, 0.92, 0.63);
      box(g, 0x295449, 0, 0.95, 0, 0.72, 0.09, 0.72);
    }
    bake(g);
    w.props.push(g);
  }
  function escalate(t) {
    heat = Math.min(3, heat + 1);
    timeout = t + 15;
    notify('同学请靠边停车！', 2);
    speak('同学，请靠边停车！', 3);
  }
  function punch(t) {
    if (P.ride || P.swim || t - last < 0.32) return;
    P.combo = t - last < 0.95 ? (P.combo + 1) % 3 : 0;
    last = t;
    hit = false;
    tone(380, 60, 0, 0.17, 0.08);
  }
  function talk(a, t) {
    let p = a.owner,
      o = a.root.position;
    Object.assign(p, { talk: t + 3.4, fx: o.x, fz: o.z });
    const list = p.guard
      ? [
          '同学，进门慢点。',
          '校园卡收好啦。',
          '天热，别忘带水。',
          '小北门出去就能吃夜宵。',
          '车停在棚子里啊。',
          '等行人先走。',
        ]
      : [
          p.dialog,
          '琴湖的风一吹，早八都清醒了。',
          '下次一起去看牡丹吧。',
          '今天二食堂排队了吗？',
          '我这杯柠檬水才四块！',
          '去龙祥街整碗牛肉汤？',
        ];
    list.push(
      P.ride
        ? '捎我一段呗，快迟到了！'
        : new Date().getHours() < 9
          ? '早八还有五分钟，快走！'
          : '走路去公教正好消食。',
      P.z > 1000 ? '菁园的快递取了吗？' : P.z < 150 ? '图书馆还有座吗？' : '你看琴湖边的柳树。',
    );
    let k = Math.floor(Math.random() * list.length);
    if (k === p.line) k = (k + 1) % list.length;
    p.line = k;
    speak(list[k], p.k);
    notify(p.name + '　' + list[k], 4);
  }
  function leap() {
    if (P.ride || P.air) return;
    P.vy = P.swim ? 7.6 : 5.6;
    P.air = true;
    P.swim = false;
    tone(170, 310, 0, 0.12, 0.05);
  }
  function allowed(x, z, r) {
    if (w.solid(x, z, r, false, P.y)) return false;
    if (P.ride)
      for (let a of actors) {
        if (
          a.root.visible &&
          !(a.owner.down > 0 && a.root.rotation.z > 0.1) &&
          Math.abs(a.root.position.y - P.y) < 1.4 &&
          Math.hypot(a.root.position.x - x, a.root.position.z - z) < 0.77
        )
          return false;
      }
    if (w.lift.inside(P) && w.lift.target !== w.lift.y && !w.lift.inside({ x, z })) return false;
    if (w.ramp(P.x, P.z) < -3.8 && !w.ramp(x, z)) return false;
    if (
      w.linkGap(P.x, P.z) &&
      P.y > 3.5 &&
      !w.linkGap(x, z) &&
      !w.zones.some((q) => Math.abs(x - q.x) < q.a && Math.abs(z - q.z) < q.b)
    )
      return false;
    let h = floor(w, P, x, z);
    if (h > P.y + 0.36 && !P.swim && w.lake(P.x, P.z) == null) return false;
    if (P.swim && w.lake(x, z) == null) return false;
    if (P.y - h > 2 && !P.air && !P.swim && w.lake(x, z) == null) return false;
    for (let d of w.doors)
      if (
        d.open < 0.72 &&
        Math.abs((x - d.cx) * d.co - (z - d.cz) * d.si) < d.width * 0.5 &&
        Math.abs((x - d.cx) * d.si + (z - d.cz) * d.co) < r + 0.06
      )
        return false;
    return true;
  }
  function integrate(dt, t, scooter) {
    elevator(w.lift, P, dt);
    gates(w, P, dt, notify);
    let ground = floor(w, P, P.x, P.z),
      water = w.deck(P.x, P.z) == null ? w.lake(P.x, P.z) : null;
    if (water != null && ground < water - 0.89 && P.y <= water - 0.68 && P.vy <= 0) {
      if (!P.swim) {
        P.splash = t;
        for (let i = 0; i < 13; i++) tone(170 + Math.random() * 420, 64, i * 0.016, 0.17, 0.053);
        if (P.ride) {
          P.ride = false;
          P.speed = 0;
          scooter.root.visible = false;
        }
      }
      P.swim = true;
      P.air = false;
      P.vy = 0;
      P.y = water - 0.85 + 0.04 * Math.sin(4 * t);
    } else if (!P.air && P.swim && water != null) {
      P.y = water - 0.85;
    } else {
      P.swim = false;
      if (P.air || P.y > ground + 0.34) {
        P.air = true;
        P.y += P.vy * dt - 6.2 * dt * dt;
        P.vy -= 12.4 * dt;
      }
      if (!P.air || P.y <= ground) {
        if (P.air) P.land = t;
        P.air = false;
        P.y = ground;
        P.vy = 0;
      }
    }
    const age = t - last;
    P.punch = age < 0.36 ? Math.sin(age * 8.7266) : 0;
    if (P.swim && t > next) {
      next = t + 0.21;
      let m = rings.shift();
      rings.push(m);
      m.position.set(P.x, water + 0.02, P.z);
      m.birth = t;
    }
    for (let m of rings) {
      let v = t - m.birth;
      m.visible = v < 1.2;
      if (m.visible) {
        m.scale.setScalar(0.6 + v * 2);
        m.material.opacity = 0.75 - v * 0.6;
      }
    }
    drops.forEach((m, i) => {
      let v = t - P.splash;
      m.visible = v < 0.54;
      if (m.visible)
        m.position.set(
          P.x + Math.cos(i * 4) * v * 2,
          P.y + 0.92 + v * (3 + (i % 3)) - 9 * v * v,
          P.z + Math.sin(i * 4) * v * 2,
        );
    });
  }
  function tick(list, dt, t) {
    actors = list;
    let strike = !hit && t - last > 0.115 && t - last < 0.35;
    if (strike) hit = true;
    let sx = Math.sin(P.yaw),
      sz = Math.cos(P.yaw);
    for (let m of w.props) {
      let q = m.position,
        v = m.userData;
      if (strike && Math.hypot(q.x - P.x - sx, q.z - P.z - sz) < 1.5) {
        Object.assign(v, { speed: 6, x: sx, z: sz, vy: 3 });
        tone(140, 38, 0, 0.24, 0.24);
        shake = 0.08;
      }
      if (v.speed > 0.02) {
        q.x += v.x * v.speed * dt;
        q.z += v.z * v.speed * dt;
        v.speed *= Math.exp(-3 * dt);
        v.vy -= 10 * dt;
        q.y = Math.max(w.land(q.x, q.z) + 0.16, q.y + v.vy * dt);
        m.rotation.z = Math.min(1.45, m.rotation.z + dt * 4);
      }
    }
    for (let a of actors) {
      if (!a.root.visible) continue;
      let p = a.owner,
        q = a.root.position,
        dx = q.x - P.x,
        dz = q.z - P.z,
        r = Math.hypot(dx, dz);
      if (a.star) {
        a.star.visible = p.down > t;
        a.star.quaternion.copy(a.root.quaternion).invert();
        a.star.rotation.y += P.yaw + Math.PI;
      }
      if (p.down > t || Math.abs(q.y - P.y) > 1.6) continue;
      if (
        (strike && r < 2.25 && dx * sx + dz * sz > -0.15) ||
        (P.ride && Math.abs(P.speed) > 0.7 && r < 1.23)
      ) {
        let force = P.ride ? Math.min(4, Math.abs(P.speed) * 0.32) : 0.67;
        Object.assign(p, {
          down: t + 2,
          originX: q.x,
          originZ: q.z,
          fx: q.x + sx * force,
          fz: q.z + sz * force,
          flee: p.guard ? 0 : t + 5,
          quipped: false,
        });
        if (!a.star) a.star = sign(a.root, '★ ★ ★', 0, 2, 0, 1.1, 0.35, '#ffd935', null, 0);
        P.speed *= -0.14;
        shake = 0.13;
        tone(190, 39, 0, 0.17, 0.25);
        escalate(t);
      }
      if (p.down < t && !p.quipped) {
        p.quipped = true;
        notify(p.guard ? '同学请停一下！' : '我刚买的蜜雪冰城洒了！', 2);
      }
    }
    let inside = w.zones.some((q) => Math.abs(P.x - q.x) < q.a && Math.abs(P.z - q.z) < q.b);
    if (t > timeout) heat = 0;
    patrol.forEach((m, i) => {
      const active = heat > 0 && i <= heat && !inside && !P.swim;
      if (active && !m.visible) m.position.set(P.x + 7 - i * 4, 0, P.z - 16 - i * 3);
      m.visible = active;
      if (!active) return;
      let q = m.position,
        angle = Math.atan2(P.x - q.x, P.z - q.z),
        r = Math.hypot(q.x - P.x, q.z - P.z),
        speed = i ? 4.8 : 8;
      if (r < 9) timeout = t + 15;
      if (r > (i ? 1.5 : 3)) {
        let x = q.x + Math.sin(angle) * speed * dt,
          z = q.z + Math.cos(angle) * speed * dt;
        if (!w.solid(x, z)) q.set(x, w.bridgeHeight(x, z), z);
      } else if (i && t > (P.warn || 0)) {
        P.warn = t + 2;
        P.speed = 0;
        shake = 0.1;
        let u = P.x + Math.sin(angle) * 0.58,
          v = P.z + Math.cos(angle) * 0.58;
        if (allowed(u, v, 0.3)) {
          P.x = u;
          P.z = v;
        }
        notify('校园保卫处 · 安全出行，文明骑车！');
      }
      m.rotation.y = angle;
      if (i)
        guards[i - 1].pose(
          t * 13,
          false,
          r > 1.5,
          r <= 1.5 ? { punch: Math.abs(Math.sin(t * 5)), combo: 0 } : {},
          t,
        );
    });
    lights.forEach((m, i) => (m.visible = Math.sin(t * 5) * (i ? 1 : -1) > 0));
    const stars = document.getElementById('stars');
    if (stars.textContent.length !== heat) stars.textContent = '★'.repeat(heat);
    shake *= Math.exp(-10 * dt);
    return shake * Math.sin(t * 91);
  }
  return { tick, integrate, allowed, leap, talk, punch };
}
