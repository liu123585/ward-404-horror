import { slab } from './lifts.js';
import { box, rod, sign, group, bake, clamp } from './kit.js';

// Interaction coordinates refer to the usable side, never the middle of furniture.
export function station(w, x, y, z, name, kind, data = {}) {
  const point = { x, y, z, name, kind, radius: 2.1, ...data };
  w.services.push(point);
  return point;
}

// Two adjacent runs sharing a landing. The floor sampler, stair treads, railings,
// upstairs slab openings and the optional E shortcut all share this geometry.
export function stairs(w, q, count, step, u, v, run, width = 2.7) {
  const { x, y, z, a, b, n } = q;
  const g = group(w.scene, x, y, z);
  const flight = i => u + i * width;
  q.levels = count;
  q.step = step;
  q.floorAt = (p, px, pz) => {
    const h = p.y - y, along = (pz - z - v) / run;
    if (along >= 0 && along <= 1) {
      for (let i = 0; i < count - 1; i++) {
        const dir = i % 2 ? 1 - along : along;
        const ramp = (i + dir) * step;
        if (Math.abs(px - x - flight(i)) < width / 2 && Math.abs(ramp - h) < 1.9)
          return y + ramp;
      }
    }
    return y + clamp(Math.round(h / step), 0, count - 1) * step;
  };
  const panel = (l, f, r, d, h) =>
    slab(g,q,q.tile || 0xe5e1d5,l,f,r,d,h);
  panel(-a, -b, a, b, 0);
  for (let i = 0; i < count - 1; i++) {
    const c = flight(i), l = c - width / 2, r = c + width / 2;
    const h = i * step, next = h + step, end = v + run;
    const start = i % 2 ? end : v, dir = i % 2 ? -1 : 1;
    panel(-a, -b, l, b, next);
    panel(r, -b, a, b, next);
    panel(l, -b, r, v, next);
    panel(l, end, r, b, next);
    const steps = Math.ceil(step / 0.19);
    for (let j = 0; j < steps; j++) {
      const rise = (j + 1) * step / steps;
      box(g, 0xbdb8a9, c, h + rise / 2, start + dir * (j + 0.5) * run / steps,
        width, rise, run / steps + 0.004);
    }
    for (const edge of [l, r]) {
      rod(g, 0x486477, [edge, h + 1, start], [edge, next + 1, start + dir * run], 0.055);
      box(g, 0x496574, edge, next + 1, v + run / 2, 0.09, 0.09, run);
      for (let j = 0; j <= 5; j++)
        box(g, 0x738690, edge, h + step * j / 5 + 0.5, start + dir * run * j / 5, 0.06, 1, 0.06);
      w.block(x + edge, z + v + run / 2, 0.09, run, y + next + step - 0.4, y + h - 0.4);
    }
    // Guard both the high end of the stair base and the lip of the opening.
    box(g, 0x496574, c, next + 1, start, width, 0.09, 0.09);
    w.block(x + c, z + start, width, 0.12, y + next + step - 0.4, y + next - 0.4);
    w.block(x + c, z + start + dir * run, width, 0.12, y + h + step - 0.5, y + h - 0.4);
    sign(g, '↑  ' + (i + 2) + 'F', c, h + 2.85, start, 2.25, 0.53, '#fff', '#235154', dir > 0 ? Math.PI : 0);
  }
  for (let i = 0; i < count; i++) {
    const sz = v + (i % 2 ? run + 1.6 : -1.6);
    station(w, x + u + width * (count - 2) / 2, y + i * step, z + sz,
      n + ' · 楼梯 ' + (i + 1) + 'F', 'stairs', { q, radius: 2.5 });
  }
  bake(g);
  w.chunks.push([g, x, z, 300]);
}
