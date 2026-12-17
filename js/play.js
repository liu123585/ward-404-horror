import { T, box, group, cyl, sign, bake, clamp, put, orb } from './kit.js';

import { tone, speak, cue } from './sound.js';
import { floor, elevator } from './halls.js';
import { gates } from './district.js';
export function activity(w, P, models, notify) {
  let scene = w.scene,
    actors = [],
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
  function punch(t) {
    if (P.board || P.air || P.windup || P.ride || P.swim || t - last < 0.27) return;
    P.combo = t - last < 0.95 ? (P.combo + 1) % 3 : 0;
    last = t;
    hit = false;
    cue('swing');
    tone(380, 60, 0, 0.17, 0.08);
  }
  function talk(a, t) {
    let p = a.owner,
      o = a.root.position;
    if (p.down > t || p.flee > t) return;
    Object.assign(p, { talkStart: t, fx: o.x, fz: o.z, dodge: 0 });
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
          '今天菁园餐厅排队了吗？',
          '我这杯柠檬水才四块！',
          '去龙祥街整碗牛肉汤？',
        ];
    const hour = new Date().getHours();
    const place =
      P.x < -460 && P.z < 140
        ? '去龙祥街整碗牛肉汤？'
        : P.z > 1000
          ? '菁园的快递取了吗？'
          : P.z < 150
            ? '图书馆还有座吗？'
            : P.x > 290
              ? '去工科楼记得看楼号，绕一圈可就要迟到了。'
              : '你看琴湖边的柳树。';
    const state = P.ride
      ? '捎我一段呗，快迟到了！'
      : hour >= 6 && hour < 9
        ? '早八还有五分钟，快走！'
        : '走路去公教正好消食。';
    const choices = [state, place, ...list].filter((x) => !p.recent?.includes(x));
    const msg =
      choices[
        Math.floor(Math.random() * (Math.random() < 0.58 ? Math.min(2, choices.length) : choices.length))
      ];
    p.recent = [msg, ...(p.recent || [])].slice(0, 3);
    p.line = ((p.line ?? Math.floor(Math.random() * 4)) + 1) % 4;
    p.talk = t + clamp(0.55 + msg.length * 0.17, 2, 5);
    speak(msg, p.k);
    notify(p.name + '　' + msg.replace('龙祥街', '龙翔街'), p.talk - t);
  }
  function leap() {
    if (P.ride || P.board || P.air || P.windup > 0) return;
    if (P.swim) {
      let best;
      for (let j = 0; j < 24; j++) {
        let a = P.yaw + (j * Math.PI) / 12;
        for (let d = 0.45; d < 3.8; d += 0.3) {
          let x = P.x + Math.sin(a) * d,
            z = P.z + Math.cos(a) * d;
          if (w.lake(x, z) != null || w.solid(x, z)) continue;
          let y = w.land(x, z);
          if (y - P.y < 2 && (!best || d < best.d)) best = { x, z, y, d, from: [P.x, P.y, P.z], age: 0 };
          break;
        }
      }
      if (best) {
        P.climb = best;
        P.swim = false;
        P.air = true;
        P.vx = P.vz = 0;
        P.yaw = Math.atan2(best.x - P.x, best.z - P.z);
      } else notify('游近岸边，再按空格上岸', 1.4);
      return;
    }
    P.windup = 0.085;
  }
  function allowed(x, z, r) {
    if (w.entry(x, z) && P.ride) return false;
    if (w.below(P) && !w.entry(x, z) && !w.arcade(x, z, r)) return false;
    if (w.solid(x, z, r, false, P.y)) return false;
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
    if (P.climb) return false;
    if (P.swim && w.lake(x, z) == null && h - P.y > 1.22) return false;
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
  function integrate(dt, t, fleet) {
    if (P.windup > 0) {
      P.windup = Math.max(0, P.windup - dt);
      if (!P.windup) {
        P.air = true;
        P.vy = 5.6;
        tone(145, 258, 0, 0.09, 0.06);
      }
    }
    P.crouch =
      P.windup > 0
        ? Math.sin((1 - P.windup / 0.085) * Math.PI * 0.76)
        : Math.max(0, 1 - (t - (P.land ?? -2)) / 0.16);
    if (P.climb) {
      const b = P.climb,
        u = Math.min(1, (b.age += dt) / 0.51),
        k = u * u * (3 - 2 * u);
      P.x = T.MathUtils.lerp(b.from[0], b.x, k);
      P.z = T.MathUtils.lerp(b.from[2], b.z, k);
      P.y = T.MathUtils.lerp(b.from[1], b.y, k) + 0.47 * Math.sin(Math.PI * u);
      if (u === 1) {
        P.climb = null;
        P.air = false;
        P.vy = 0;
        P.land = t;
        cue('step');
      }
    }
    elevator(w.lift, P, dt);
    gates(w, P, dt, notify);
    let ground = floor(w, P, P.x, P.z),
      water = w.deck(P.x, P.z) == null ? w.lake(P.x, P.z) : null;
    if (P.climb) {
      P.swim = false;
    } else if (water != null && ground < water - 0.79 && P.y <= water - 0.68 && P.vy <= 0) {
      if (!P.swim) {
        P.splash = t;
        P.splashAt = [P.x, water, P.z];
        cue('splash');
        for (let i = 0; i < 13; i++) tone(170 + Math.random() * 420, 64, i * 0.016, 0.17, 0.053);
        if (P.ride) {
          P.ride = false;
          P.speed = 0;
          fleet.leave(true);
        }
      }
      P.swim = true;
      P.air = false;
      P.vy = 0;
      P.y = T.MathUtils.damp(P.y, water - 0.85 + 0.045 * Math.sin(4 * t), 14, dt);
    } else if (!P.air && P.swim && water != null) {
      P.y = T.MathUtils.damp(P.y, water - 0.83, 14, dt);
    } else {
      P.swim = false;
      if (P.air || P.y > ground + 0.34) {
        P.air = true;
        P.y += P.vy * dt - 6.2 * dt * dt;
        P.vy -= 12.4 * dt;
      }
      if (!P.air || P.y <= ground) {
        if (P.air) {
          P.land = t;
          cue('step');
        }
        P.air = false;
        P.y = ground;
        P.vy = 0;
      }
    }
    P.swimBlend = T.MathUtils.damp(P.swimBlend || 0, P.swim ? 1 : 0, 14, dt);
    const age = t - last;
    P.punch = age < 0.36 && !P.board && !P.ride ? Math.sin(age * 8.7266) : 0;
    if (P.swim && t > next) {
      next = t + 0.21;
      let m = rings.shift();
      rings.push(m);
      m.position.set(P.x - 0.32 * Math.sin(P.yaw), water + 0.02, P.z - 0.32 * Math.cos(P.yaw));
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
          P.splashAt[0] + Math.cos(i * 4) * v * 2,
          P.splashAt[1] + 0.03 + v * (3 + (i % 3)) - 9 * v * v,
          P.splashAt[2] + Math.sin(i * 4) * v * 2,
        );
    });
  }
  function bounce(a, t, sx, sz, speed, crash) {
    const p = a.owner,
      q = a.root.position;
    if (p.down > t || p.recover > t) return;
    const force = clamp(0.83 + speed * 0.32, 0.83, 5);
    let x = q.x,
      z = q.z;
    for (let d = 0.12; d < force; d += 0.12) {
      const u = q.x + d * sx,
        v = q.z + d * sz;
      if (w.solid(u, v) || w.lake(u, v) != null) break;
      x = u;
      z = v;
    }
    Object.assign(p, {
      down: t + 2.36,
      recover: t + 3.3,
      originX: q.x,
      originZ: q.z,
      fx: x,
      fz: z,
      impact: t,
      lift: Math.min(0.97, speed * 0.085),
      dodge: 0,
      talk: 0,
      flee: 0,
      quipped: false,
      run: !crash && Math.random() < 0.65,
    });
    if (!a.star) {
      a.star = sign(a.root, '✦  ✧  ✦', 0, 2, 0, 1.12, 0.37, '#ffda4d', null, 0);
      a.star.material.side = T.DoubleSide;
    }
    shake = 0.055 + Math.min(0.1, speed * 0.01);
    cue('impact');
    tone(172, 42, 0, 0.16, 0.24);
  }
  function contact(v, x, z, yaw, speed, t) {
    if (!speed) return false;
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      side = v.narrow ? 0.58 : v.kind === 'parcel' ? 0.93 : v.kind === 'truck' ? 1.37 : 1.19,
      len = v.narrow ? 1.22 : v.kind === 'parcel' ? 1.62 : v.kind === 'truck' ? 3.12 : 2.57;
    for (let a of actors) {
      if (!a.owner || !a.root.visible) continue;
      let q = a.root.position,
        dx = q.x - x,
        dz = q.z - z,
        u = dx * c - dz * s,
        h = dx * s + dz * c;
      if (
        Math.abs(q.y - v.root.position.y) > 1.55 ||
        Math.abs(u) > side ||
        Math.abs(h) > len ||
        h * speed < 0
      )
        continue;
      if (Math.abs(speed) > 0.22 && !(a.owner.down > t)) {
        const dir = Math.sign(speed),
          l = u < 0 ? -0.64 : 0.64;
        bounce(a, t, 0.77 * s * dir + c * l, 0.77 * c * dir - s * l, Math.abs(speed), true);
      }
      return true;
    }
    return false;
  }
  function tick(list, dt, t, fleet) {
    actors = list;
    const strike = !P.board && !P.ride && !hit && t - last >= 0.115 && t - last < 0.5;
    if (strike) hit = true;
    const sx = Math.sin(P.yaw),
      sz = Math.cos(P.yaw);
    function toss(m, v) {
      let q = m.position,
        b = m.userData;
      if (strike && Math.abs(q.y - P.y) < 1.25 && Math.hypot(q.x - P.x - sx, q.z - P.z - sz) < 1.27) {
        Object.assign(b, {
          vx: sx * (P.combo === 2 ? 8 : 5),
          vz: sz * (P.combo === 2 ? 8 : 5),
          vy: P.combo === 2 ? 4 : 2.65,
          flight: true,
        });
        if (v) v.flying = true;
        cue('impact');
        tone(164, 52, 0, 0.15, 0.17);
        shake = 0.085;
      }
      if (!b.flight) return;
      for (let left = dt; left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120),
          x = q.x + b.vx * h,
          z = q.z + b.vz * h;
        if (!w.solid(x, z, 0.18) && w.lake(x, z) == null) {
          q.x = x;
          q.z = z;
        } else {
          b.vx *= -0.32;
          b.vz *= -0.32;
        }
        b.vy -= 12 * h;
        q.y += b.vy * h;
        m.rotation.z = Math.min(1.53, m.rotation.z + h * 5);
        const ground = w.bridgeHeight(q.x, q.z) + (v ? 0.28 : 0.2);
        if (q.y <= ground && b.vy < 0) {
          q.y = ground;
          b.vy *= -0.27;
          b.vx *= 0.56;
          b.vz *= 0.56;
          if (b.vy < 0.26) {
            b.flight = false;
            if (v) {
              v.flying = false;
              v.fallen = true;
            }
            break;
          }
        }
      }
    }
    for (let m of w.props) toss(m);
    for (let v of fleet.list)
      if (v.kind === 'cycle' && v !== fleet.active && !v.traffic && v !== P.board?.v && (strike || v.flying))
        toss(v.root, v);
    for (let a of actors) {
      if (a.star) a.star.visible = false;
      if (!a.root.visible || !a.owner) continue;
      let p = a.owner,
        q = a.root.position,
        dx = q.x - P.x,
        dz = q.z - P.z;
      if (strike && Math.abs(q.y - P.y) < 1.5 && Math.hypot(dx, dz) < 2.12 && dx * sx + dz * sz > 0)
        bounce(a, t, sx, sz, P.combo === 2 ? 5 : 2, false);
      if (p.down > t && a.star) {
        a.star.visible = true;
        a.star.quaternion.copy(a.root.quaternion).invert();
        a.star.rotateY(P.yaw + Math.PI);
        a.star.position.set(0.16 * Math.sin(t * 6), 2, 0.32 * Math.cos(t * 6));
      }
      if (p.down <= t && !p.quipped) {
        p.quipped = true;
        p.flee = p.run ? t + 3.6 : 0;
        if (t - p.down < 0.4) {
          const line = ['同学，进门慢点。', '我这杯柠檬水才四块！', '早八还有五分钟，快走！'][p.k % 3];
          notify(p.name + '　' + line, 2.2);
          speak(line, p.k);
        }
      }
    }
    shake *= Math.exp(-10 * dt);
    return shake * Math.sin(t * 91);
  }
  return { tick, integrate, allowed, leap, talk, punch, contact };
}
