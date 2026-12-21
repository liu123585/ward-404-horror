import { T, group, put } from './kit.js';
import { roofParts } from './qian-roof-m7-data.js';

// Only overhead visual details. Keep the existing playable envelope, stairs,
// collision and roof elevation. Source geometry is fitted to the game footprint.
export function qianRoofM7(facade, q) {
  if (q.n !== '乾园餐厅') return;
  const root = group(facade, 0, 12.275, 0);
  root.name = '乾园餐厅 · M7 屋面折边及采光顶';
  const width = Math.max(.1, q.a - .28), depth = Math.max(.1, q.b - .28);
  for (const part of roofParts) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(part.positions, 3));
    geo.setIndex(part.indices);
    geo.scale(width, .82, depth);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    const color = new T.Color().setRGB(...part.color);
    put(root, geo, new T.MeshLambertMaterial({color}), 0, 0, 0);
  }
}
