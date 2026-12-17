import { T, canvas, group, box, sign, cyl, bake, instances, tile } from './kit.js';
import { bell } from './sound.js';
const metal = 0x344956,
  pale = 0xe7e4db,
  orange = 0xf8b632,
  glass = new T.MeshLambertMaterial({ color: 0x82c5de, transparent: true, opacity: 0.28, depthWrite: false });
import { markets } from './market.js';

// The university documents separate pedestrian and motor access (notice 64119).
// Lane dimensions are gameplay clearances in the existing opening, not a site survey.
const laneName = { walk:'步行通道', cycle:'非机动车道', car:'机动车道' };
const northZ = -3.6;
function northLanes(w, g, y, side, block) {
  const silver = 0xacb9c3, blue = 0x195aa2, green = 0x047864;
  // Existing booth footprint: low panels, glazing, window rails and a projecting fascia.
  const u = side * 11.8;
  box(g, silver, u, .56, -1.05, 3.3, .9, .09);
  box(g, metal, u, 1.03, -1.11, 3.42, .06, .19);
  box(g, silver, u, 3.21, 1, 4.14, .08, 4.96);
  for (let sign of [-1,1]) {
    box(g, silver, u+sign*1.63,.56,1,.09,.91,4.1);
    box(g, metal, u+sign*.57,1.94,-1.06,.05,1.86,.07);
    box(g, metal, u+sign*1.65,1.94,1,.06,1.86,.07);
  }
  // Close the gaps from the outer posts to the existing stone piers.
  for(let i=0;i<17;i++) box(g,silver,side*(10.28+i*.59),.59,northZ,.055,1.13,.07);
  for(const h of [.16,.91,1.14]) box(g,metal,side*15.12,h,northZ,9.82,.065,.08);
  block(side*15.12,northZ,9.82,.14);
  for (const [offset, width] of [[0,.4],[2.06,.52],[5.23,.54],[10.05,.42]]) {
    if (offset === 0 && side < 0) continue;
    const x = side*offset;
    box(g, silver, x,.58,northZ,width,1.12,1.52);
    box(g, metal, x,1.17,northZ,width+.018,.08,1.54);
    block(x, northZ, width, 1.52);
    for (const face of [-1,1]) {
      box(g, green, x,1.08,northZ+face*.77,width*.8,.065,.022);
      if (offset >= 5) continue;
      box(g, metal, x,1.36,northZ+face*.51,.072,.42,.08);
      box(g, 0x112137, x,1.56,northZ+face*.55,.24,.34,.09);
      box(g, 0x83e6fd, x,1.53,northZ+face*.60,.19,.22,.025);
    }
  }
  for (const [kind,center,width] of [['walk',1,1.6],['cycle',3.64,2.64],['car',7.67,4.34]]) {
    const cx = side*center, car = kind==='car';
    const arm = group(w.scene,cx,y,northZ), leaves=[];
    for(const face of [-1,1]) {
      const label=sign(g,laneName[kind],cx,.074,northZ+face*2.3,width*.95,car ? .73 : .53,
        'white',car ? blue : green,face>0 ? 0 : Math.PI);
      label.rotation.x=face>0 ? -Math.PI/2 : Math.PI/2;
    }
    if(car) {
      const pivot=group(arm,-side*width/2,1.03,0);
      box(pivot,pale,side*width/2,0,0,width,.13,.095);
      for(let n=.25;n<width;n+=.56) box(pivot,0xc63630,side*n,0,0,.24,.14,.105);
      leaves.push(bake(pivot));
    } else {
      const half=width/2-.025;
      for (let s of [-1,1]) {
        const leaf=group(arm,s*width/2,.67,0);
        box(leaf,glass,-s*half/2,0,0,half,.77,.07);
        for(const h of [-.36,.36]) box(leaf,silver,-s*half/2,h,0,half,.048,.075);
        box(leaf,kind==='cycle' ? blue : green,-s*half/2,.11,0,half,.093,.085);
        box(leaf,silver,-s*half,0,0,.03,.76,.08);
        leaves.push(bake(leaf));
      }
    }
    w.doors.push({cx,cz:northZ,kind,width,arm,leaves,s:side,car,si:0,co:1,open:0});
  }
}
function requiredLane(p, vehicle) {
  return !p.ride ? 'walk' : vehicle?.narrow ? 'cycle' : 'car';
}
// Project the front and sides of the vehicle, not just the player's centre.
export function northPassage(w,p,x,z,vehicle) {
  if (Math.abs(x)>20.2 || Math.abs(z-northZ)>4.5) return true;
  const lane=requiredLane(p,vehicle);
  const [a,b] = lane==='walk' ? [.3,.3] : lane==='cycle' ? [.39,1.06] :
    vehicle.kind==='truck' ? [1.15,3.1] : vehicle.kind==='parcel' ? [.68,1.36] : [1,2.35];
  const s=Math.abs(Math.sin(p.yaw)),c=Math.abs(Math.cos(p.yaw));
  const breadth = p.ride ? a*c+b*s : a, length=p.ride ? a*s+b*c : b;
  const depth=Math.abs(z-northZ);
  if (depth>=length+.16) return true;
  // A dismount or respawn inside the threshold must be allowed to back out.
  if (depth>Math.abs(p.z-northZ) && (z-northZ)*(p.z-northZ)>=0) return true;
  return w.doors.some(d=>d.kind===lane && d.open>.94 &&
    Math.abs(x-d.cx)+breadth < d.width*.5-.045);
}
function updateLane(d,p,vehicle,dt,notify) {
  const dx=Math.abs(p.x-d.cx), dz=Math.abs(p.z-d.cz);
  d.arm.visible=dx<155 && dz<155;
  if(!d.arm.visible && d.open===0) return;
  const aligned=dx<d.width*.5, wanted=requiredLane(p,vehicle);
  const near=aligned && wanted===d.kind && dz<({walk:3,cycle:6,car:11})[d.kind];
  const wrong=aligned && wanted!==d.kind && dz<(p.ride?5:2.5);
  if (wrong && !d.warned) notify('请走'+laneName[wanted],1.6);
  d.warned=wrong;
  if (near && !d.open) {
    bell();
    notify(laneName[d.kind]+' · 放行',1.2);
  }
  const before=d.open;
  d.open=T.MathUtils.clamp(before+dt*(near?3.6:-1.8),0,1);
  if (d.open===before) return;
  const u=d.open*d.open*(3-2*d.open);
  if(d.car) d.leaves[0].rotation.z=d.s*u*1.55;
  else d.leaves.forEach((leaf,i)=>{
    if (d.kind==='cycle') leaf.scale.x=1-.98*u;
    else leaf.rotation.y=(i?1:-1)*1.55*u;
  });
}

export function district(w) {
  const monitor = canvas(512, 256, (ctx, W, H) => {
    ctx.fillStyle = '#a5cde1';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#668055';
    ctx.fillRect(0, 100, W, 156);
    ctx.fillStyle = '#7d8789';
    ctx.beginPath();
    ctx.moveTo(237, 100);
    ctx.lineTo(276, 100);
    ctx.lineTo(451, H);
    ctx.lineTo(61, H);
    ctx.fill();
    for (let i = 0; i < 9; i++)
      for (let s of [-1, 1]) {
        let x = 256 + s * (32 + i * 26),
          y = 100 + i * 14;
        ctx.fillStyle = '#675448';
        ctx.fillRect(x, y - 50, 6, 50);
        ctx.fillStyle = '#416839';
        ctx.beginPath();
        ctx.arc(x, y - 47, 13 + 3 * i, 0, 6.29);
        ctx.fill();
      }
    ctx.fillStyle = 'white';
    ctx.font = 'bold 25px monospace';
    ctx.fillText('开元北门   ·   校园画面', 14, 34);
  });
  const lcd = new T.MeshBasicMaterial({ map: monitor });

  for (let [x, z, a, name] of w.gates) {
    const y = w.land(x, z),
      g = group(w.scene, x, y, z, a),
      co = Math.cos(a),
      si = Math.sin(a);
    const loc = (u, v) => [x + u * co + v * si, z - u * si + v * co];
    function block(u, v, A, B) {
      w.block(...loc(u, v), Math.abs(co) * A + Math.abs(si) * B, Math.abs(si) * A + Math.abs(co) * B);
    }
    if (x) {
      box(g, 0xbebcba, 0, 4.9, 0, 30, 0.58, 4);
      sign(g, '河南科技大学 · ' + name, 0, 4.89, -2.04, 12, 0.56, '#ffdf87', '#39484b');
      for (let s of [-1, 1]) {
        box(g, metal, s * 14, 2.39, 0, 1, 4.8, 3);
        block(s * 14, 0, 1, 3);
      }
    }
    for (let s of [-1, 1]) {
      const u = s * 11.8;
      box(g, metal, u, 3, 1, 4, 0.34, 4.8);
      box(g, pale, u, 0.08, 1, 3.3, 0.16, 4);
      sign(g, '校园安保', u, 3, -1.41, 2.4, 0.33);
      for (let j of [-1, 1]) {
        box(g, glass, u + j * 1.62, 1.5, 1, 0.07, 3, 4);
        block(u + j * 1.62, 1, 0.07, 4);
        for (let k of [-1, 1]) box(g, metal, u + j * 1.6, 1.5, 1 + k * 2, 0.11, 3, 0.11);
      }
      box(g, glass, u, 1.5, -1, 3.2, 3, 0.08);
      block(u, -1, 3.2, 0.1);
      box(g, 0x996a46, u, 0.91, 0.29, 2.85, 0.12, 0.93);
      for (let j of [-1, 1]) {
        box(g, metal, u + j * 1.25, 0.48, 0.28, 0.08, 0.96, 0.74);
        box(g, metal, u + j * 1.1, 2.96, 2.8, 0.06, 0.2, 0.06);
      }
      box(g, metal, u, 0.99, 0.61, 0.68, 0.04, 0.21);
      for (let j = -5; j <= 5; j++) box(g, 0x87949a, u + j * 0.055, 1.016, 0.61, 0.042, 0.01, 0.17);
      box(g, metal, u, 0.52, 1.7, 0.62, 0.12, 0.58);
      box(g, metal, u, 0.83, 1.98, 0.62, 0.66, 0.09);
      cyl(g, metal, u, 0.28, 1.7, 0.07, 0.56);
      box(g, 0x235581, u + 0.92, 0.99, 0.6, 0.51, 0.035, 0.49);
      for (let j = 0; j < 7; j++) box(g, 0x647486, u + 0.92, 1.029, 0.44 + j * 0.05, 0.38, 0.005, 0.006);
      box(g, pale, u + 0.92, 1, 0.6, 0.45, 0.05, 0.45);
      box(g, 0xd34833, u - 0.8, 1, 0.62, 0.17, 0.1, 0.18);
      for (let j = -1; j <= 1; j++) {
        box(g, metal, u + j * 0.86, 1.43, 0.2, 0.81, 0.56, 0.12);
        box(g, lcd, u + j * 0.86, 1.43, 0.27, 0.74, 0.45, 0.02);
      }
      sign(g, '来访登记   ·   值班制度', u, 2.42, -0.9, 2.7, 0.45, '#27537a', '#ecf1e5', 0);
      if (!x && !z) {
        northLanes(w,g,y,s,block);
        continue;
      }
      for (let [v, width, car] of [
        [1.2, 1.9, false],
        [3.55, 1.9, false],
        [7.85, 4, true],
      ]) {
        let start = s * (v - width / 2);
        box(g, metal, start, 0.56, -3.6, 0.32, 1.1, 1.35);
        block(start, -3.6, 0.32, 1.35);
        box(g, car ? orange : 0x50edc4, start, 1.32, -3.9, 0.25, 0.42, 0.11);
        for (let face of [-1, 1]) {
          sign(
            g,
            car ? '车辆通道' : '刷脸  /  校园卡',
            s * v,
            0.073,
            -3.6 + face * 2.15,
            width * 0.88,
            0.53,
            'white',
            car ? '#31578a' : '#177b77',
            face > 0 ? 0 : Math.PI,
          ).rotation.x = face > 0 ? -Math.PI / 2 : Math.PI / 2;
          if (!car) {
            box(g, metal, start, 1.48, -3.6 + face * 0.48, 0.3, 0.5, 0.09);
            box(g, 0x65ffe4, start, 1.47, -3.6 + face * 0.54, 0.21, 0.24, 0.035);
            box(g, 0x101724, start, 1.67, -3.6 + face * 0.54, 0.075, 0.075, 0.03);
          }
        }
        let [U, V] = loc(start, -3.6),
          arm = group(w.scene, U, y + 1, V, a);
        box(arm, pale, (s * width) / 2, 0, 0, width, 0.12, 0.1);
        for (let j = 0.25; j < width; j += 0.6) box(arm, 0xcb3e35, s * j, 0, 0, 0.24, 0.13, 0.11);
        bake(arm);
        let [cx, cz] = loc(s * v, -3.6);
        w.doors.push({ cx, cz, s, arm, car, width, si, co, open: 0 });
      }
    }
    bake(g);
    w.chunks.push([g, x, z, 290]);
  }
  markets(w);
  const shed = new T.Group(),
    sites = [];
  box(shed, 0x9c9b93, 0, -0.12, 0, 13.2, 0.32, 4.65);
  for (let i = -6; i <= 6; i += 3) box(shed, metal, i, 2.49, 0, 0.075, 0.08, 4.65).rotation.x = 0.1;
  box(shed, 0x49738b, 0, 2.65, 0, 13, 0.16, 4.8).rotation.x = 0.1;
  sign(shed, '电动自行车充电区   ·   有序停放', 0, 2.81, -2.42, 10, 0.46);
  for (let i = -6; i <= 6; i++) {
    box(shed, pale, i, 0.059, 0, 0.07, 0.035, 4);
    if (i % 2 === 0) {
      box(shed, metal, i, 1.27, 1.8, 0.13, 2.54, 0.13);
      box(shed, 0x62ffb2, i, 1.42, 1.52, 0.26, 0.045, 0.03);
      for (let k = 0; k < 6; k++)
        box(
          shed,
          metal,
          i + 0.22 + 0.105 * Math.cos((k * Math.PI) / 3),
          0.87 + Math.sin((k * Math.PI) / 3) * 0.22,
          1.55,
          0.04,
          0.235,
          0.045,
        ).rotation.z = ((k * Math.PI) / 3) * 0.65;
      box(shed, 0x5b9682, i, 1.24, 1.65, 0.48, 0.55, 0.22);
      for (let s of [-1, 1]) box(shed, 0x222627, i + s * 0.1, 1.21, 1.52, 0.12, 0.16, 0.06);
    }
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++)
      box(shed, i % 2 ? 0xe3bb48 : pale, 7 + i * 0.49, 0.25 + j * 0.42, 0, 0.47, 0.4, 0.65);
  sign(shed, '快递柜', 8, 2.3, -0.36, 2.45, 0.4);
  sign(shed, '社区公告栏', -8, 1.7, 0, 3, 0.83);
  for (let i = 0; i < 4; i++)
    box(shed, [0x416db9, 0x52886e, 0xa94536, metal][i], -9 + i * 0.69, 0.48, -0.5, 0.65, 0.96, 0.67);
  box(shed, metal, -8, 2.34, 0, 3.4, 0.12, 2);
  bake(shed);
  for (let q of w.zones.filter((q) => /园\d/.test(q.n))) {
    let x = q.x + q.a - 11,
      z = q.z - q.b - 6;
    sites.push([x, z, 0, 1, w.land(x, z)]);
  }
  w.sheds = sites;
  instances(w.scene, shed, sites);
  for (let [x, z] of w.garages) {
    const grade = w.land(x, z), g = group(w.scene, x, grade, z);
    const basementWall = (u, v, width, depth) =>
      w.block(x + u, z + v, width, depth, grade - 0.25, grade - w.garageDepth - 0.4);
    box(g, 0x606973, 0, -2.21, 14, 8, 0.21, 28.35).rotation.x = 0.149;
    for (let s of [-1, 1]) {
      for (let j = 1; j < 28; j += 2)
        box(g, j % 4 === 1 ? metal : orange, s * 3.85, 0.41 - 0.15 * j, j, 0.1, 0.42, 2.04).rotation.x =
          0.149;
      sign(g, '出口 ↑', s * 10, -1.95, 28.13, 4, 0.92, 'white', '#00705d', 0);
    }
    box(g, 0x437f79, 0, -4.33, 46, 40, 0.26, 36);
    for (let s of [-1, 1]) {
      box(g, metal, s * 4, -1.7, 14, 0.24, 5.8, 28);
      w.block(x + s * 4, z + 14, 0.24, 28);
      basementWall(s * 20, 46, 0.25, 36);
      basementWall(s * 12, 28, 16, 0.2);
      box(g, pale, s * 20, -2.25, 46, 0.25, 4, 36);
      box(g, pale, s * 12, -2.25, 28, 16, 4, 0.2);
    }
    basementWall(0, 64, 40, 0.21);
    box(g, pale, 0, -2.25, 64, 40, 4, 0.21);
    box(g, pale, 0, -0.43, 46, 40, 0.22, 36);
    // Mark the back lip of the opening, without obstructing the ramp below.
    for (const s of [-1, 1]) box(g, metal, s * 3.9, 0.5, 28, 0.18, 1, 0.2);
    box(g, orange, 0, 0.92, 28, 8, 0.16, 0.2);
    w.block(x, z + 28, 8, 0.2, grade + 1, grade - 0.25);
    for (let s of [-1, 1]) box(g, metal, 3.92 * s, 1.5, 0, 0.21, 3, 0.22);
    box(g, metal, 0, 3, 2, 9, 0.23, 6);
    sign(g, 'P    地下停车场     ↓    限高 2.2 m', 0, 3, -1.2, 8, 0.81, 'white', '#175d9a');
    for (let i = -8; i < 8; i++) box(g, i % 2 ? orange : metal, i * 0.5 + 0.25, 2.31, 0, 0.5, 0.2, 0.14);
    for (let i = 0; i < 28; i++) box(g, 0x969b98, 0, -0.15 * i + 0.01, i, 7.9, 0.028, 0.13);
    for (let i = -5; i <= 5; i++)
      for (let s of [-1, 1]) {
        box(g, pale, i * 3, -4.18, 46 + s * 12, 0.09, 0.02, 8);
        if (i % 2 === 0) {
          box(g, pale, i * 3, -2.3, 46 + s * 7, 0.74, 3.8, 0.74);
          box(g, orange, i * 3, -3, 46 + s * 7, 0.78, 0.53, 0.78);
          box(g, 0xffffee, i * 3, -0.65, 46 + s * 5, 3, 0.12, 0.33);
        }
      }
    bake(g);
    w.chunks.push([g, x, z, 210]);
  }
  const h = group(w.scene, 625, w.land(625, 1080), 1080);
  for (let i = -1; i <= 1; i++) {
    let H = i ? 36 : 56;
    box(h, pale, i * 48, H / 2, 0, 46, H, 34);
    for (let j = 4; j < H; j += 3.8) box(h, 0x46728a, i * 48, j, 0, 46.4, 2, 34.4);
  }
  sign(h, '河南科技大学第一附属医院（开元院区）', 0, 58, -17.3, 77, 4, '#cf3434', '#fff');
  bake(h);
  w.chunks.push([h, 625, 1080, 510]);
}
export function gates(w, p, dt, notify, vehicle) {
  for (let d of w.doors) {
    if (d.kind) {
      updateLane(d,p,vehicle,dt,notify);
      continue;
    }
    let dx = p.x - d.cx,
      dz = p.z - d.cz,
      near =
        (!p.ride || d.car) &&
        Math.abs(dx * d.co - dz * d.si) < d.width * 0.5 + 0.18 &&
        Math.abs(dx * d.si + dz * d.co) < (p.ride ? 10 : 3);
    d.arm.visible = Math.abs(dx) < 150 && Math.abs(dz) < 150;
    if (near && !d.open) {
      bell();
      notify(d.car ? '车辆通道 · 抬杆放行' : '滴 — 验证通过', 1.6);
    }
    d.open = Math.min(1, Math.max(0, d.open + dt * (near ? 3 : -1.6)));
    d.arm.rotation.z = d.s * d.open * 1.56;
  }
}
