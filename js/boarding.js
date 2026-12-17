import { T, clamp } from './kit.js';
import { cue, bell } from './sound.js';
const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
const mix = T.MathUtils.lerp;
const angle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
// Vehicle +X is the left (driver's) door. A straight-on approach defaults to driving.
export function passengerSide(P, v) {
  const q = v.root.position, yaw = v.root.rotation.y;
  return !!v.passengerDoor && (P.x - q.x) * Math.cos(yaw) - (P.z - q.z) * Math.sin(yaw) < -0.16;
}
export function startBoarding(P, v, exit, w, passenger = exit ? !!P.passenger : passengerSide(P, v)) {
  const side = passenger ? -1 : 1;
  const q = v.root.position,
    yaw = v.root.rotation.y,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const truck = v.kind === 'truck',
    footX = side * (v.open ? 0.61 : truck ? 1.69 : 1.42),
    footZ = truck ? 1.72 : v.open ? -0.24 : -0.16;
  const foot = { x: q.x + c * footX + s * footZ, z: q.z + c * footZ - s * footX };
  foot.y = w.bridgeHeight(foot.x, foot.z, q.y);
  if (w.solid(foot.x, foot.z, 0.3, false, foot.y) || Math.abs(foot.y - q.y) > 0.62 ||
      (w.lake(foot.x,foot.z) != null && w.deck(foot.x,foot.z) == null)) return null;
  const from = { x: P.x, y: P.y, z: P.z, yaw: P.yaw };
  // Measure the approach in the selected door’s frame.
  const localX = side * ((from.x - q.x) * c - (from.z - q.z) * s),
    localZ = (from.x - q.x) * s + (from.z - q.z) * c;
  const path = [from];
  if (!exit && localX < (v.open ? -0.18 : 0.9)) {
    const end = (localZ + (truck ? 1.7 : 0) > 0 ? 1 : -1) * (v.open ? 1.19 : truck ? 3.2 : 2.68);
    const corner = (u) => ({ x: q.x + u * c + end * s, z: q.z + end * c - u * s, y: foot.y });
    if (localX < 0 && Math.abs(localZ) < Math.abs(end)) path.push(corner(-footX));
    path.push(corner(footX));
  }
  path.push(foot);
  let dist = 0;
  for (let i = 1; i < path.length; i++) {
    let p = path[i],
      a = path[i - 1];
    p.len = Math.hypot(p.x - a.x, p.z - a.z);
    dist += p.len;
  }

  return {
    v,
    passenger, side, hinge: passenger ? v.passengerDoor : v.door,
    exit,
    from,
    foot,
    path,
    dist,
    yaw,
    age: 0,
    approach: exit ? 0 : Math.max(0.11, dist / 5.6),
    duration: v.open ? (exit ? 0.55 : 0.445) : 0.82,
    seat: exit ? 1 : 0,
    walk: 0,
    door: 0,
  };
}
export function advanceBoarding(P, b, dt) {
  const { v, foot, from, yaw, exit, approach, duration } = b,
    q = v.root.position;
  b.age += dt;
  const u = approach ? ease(b.age / approach) : 1;
  const a = clamp((b.age - approach) / duration, 0, 1),
    phase = exit ? 1 - a : a;
  const seat = (b.seat = v.open ? ease((phase - 0.05) / 0.92) : ease((phase - 0.27) / 0.48));
  b.walk = Math.sin(u * Math.PI);
  b.stride = u * b.dist * 4.7;
  b.swing = Math.sin(Math.PI * seat);
  b.bend = v.open ? b.swing : Math.sin(Math.PI * seat) * 0.86;
  if (b.hinge) {
    const open = ease(phase / 0.29) * (1 - ease((phase - 0.73) / 0.27));
    if (open > 0.04 && !b.opened) {
      cue('unlatch');
      b.opened = true;
    }
    if (open < 0.035 && b.opened && !b.closed) {
      cue('shut');
      b.closed = true;
    }
    b.hinge.rotation.y = -b.side * open * 1.16;
    b.door = open;
  }
  let remaining = u * b.dist,
    i = 1;
  while (i < b.path.length - 1 && remaining > b.path[i].len) remaining -= b.path[i++].len;
  const p = b.path[i - 1],
    n = b.path[i],
    f = n.len ? remaining / n.len : 1;
  P.x = mix(mix(p.x, n.x, f), q.x, seat);
  P.z = mix(mix(p.z, n.z, f), q.z, seat);
  P.y = mix(mix(p.y, n.y, f), q.y - 0.055, seat);
  const walkYaw = Math.atan2(n.x - p.x, n.z - p.z);
  const entryYaw = yaw - b.side * (v.open ? 0.24 : 1.27) * (1 - seat);
  const goal = angle(walkYaw, entryYaw, ease((u - 0.68) / 0.32));
  P.yaw = exit ? entryYaw : angle(P.yaw, goal, 1 - Math.exp(-dt * 28));
  if (v.open && a >= 0.95 && !b.closed) {
    bell(!exit);
    b.closed = true;
  }
  return a >= 1;
}
export function boardingPose(actor, P, b, t) {
  const { v, seat, swing } = b;
  const x = v.open ? 0 : b.side * 0.385,
    z = v.open ? (v.kind==='skate'?0:v.kind === 'parcel' ? 0.01 : -0.215) : v.kind === 'truck' ? 1.96 : 0.04;
  const y = v.open ? 0 : v.kind === 'truck' ? 0.48 : v.kind === 'suv' ? -0.025 : -0.205;
  const s = Math.sin(b.yaw),
    c = Math.cos(b.yaw);
  actor.root.rotation.set(0, P.yaw, 0, 'YXZ');
  actor.root.position.set(
    P.x + seat * (x * c + z * s),
    P.y + 0.055 + seat * y + swing * (v.open ? 0.086 : v.kind === 'truck' ? 0.16 : -0.07),
    P.z + seat * (z * c - x * s),
  );
  actor.pose(b.stride, seat > 0.6, b.walk > 0.01, { boarding: b, vehicle: seat > 0.001 ? v : null }, t);
}
