import { T, box, cyl, sign, bake, group, clamp, glaze, canvas, put } from './kit.js';

// The source is an almost circular ring (B43). Positions use the guide's
// compass, not unrotated world -Z. Forecourt dimensions are scene estimates.
export function forecourt(b, tilt) {
  const [l, f, r, d] = b.rect, x = (l + r) / 2, z = (f + d) / 2;
  const radius = Math.min(r - l, d - f) / 2, cut = Math.asin(7 / radius);
  const door = radius * Math.cos(cut), yaw = -Math.PI / 4 - tilt;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
  const local = (a, b) => [c * (a - x) - s * (b - z), s * (a - x) + c * (b - z)];
  const outside = (u, t) => at(u, -door - t);
  const depth = 4.2, bottom = 15, lip = 31, stairs = 24, half = 10.5, stepsHalf = 5.25;
  const drop = (u, t) => {
    const q = clamp((lip - t) / (lip - bottom), 0, 1);
    return depth * (Math.abs(u) < stepsHalf ? Math.min(stairs, Math.floor(q * stairs + 1e-8)) / stairs : q);
  };
  const [px, pz] = outside(0, (lip + bottom) / 2);
  const plazaBounds = (a, b) => Math.abs(a - px) < 24 && Math.abs(b - pz) < 24;
  const shellBounds = (a, b) => Math.abs(a - x) < radius + 2 && Math.abs(b - z) < radius + 2;
  return {
    x, z, radius, cut, door, yaw, at, local, outside, drop, px, pz, depth, bottom, lip, stairs, half, stepsHalf,
    get grade() { return b.level; },
    cutout(a, b, margin = 0.65) {
      const plaza = plazaBounds(a, b), shell = shellBounds(a, b);
      if (!plaza && !shell) return false;
      const [u, v] = local(a, b), t = -v - door;
      // Mesh margin is hidden beneath the plaza rim and podium slab.
      return (shell && t <= 0.45 && Math.hypot(u, v) < radius + margin) ||
        (plaza && Math.abs(u) < half + margin && t > -0.2 && t <= lip + margin);
    },
    floor(a, h) {
      if (!plazaBounds(a, h)) return null;
      const [u, v] = local(a, h), t = -v - door;
      return Math.abs(u) <= half && t >= -1e-8 && t <= lip ? b.level - drop(u, t) : null;
    },
  };
}

function court(w, g, site) {
  const { door, outside, yaw, depth, bottom, lip, stairs, half, stepsHalf, grade } = site;
  const stone = 0xd9c9b4, edge = 0x807366, iron = 0x354850, warm = 0xffd48c;
  const plaza = group(g, 0, 0, -door);
  plaza.name = '会议中心 · 下沉广场（高差与尺度为游戏估算）';
  const podium = (u,y,t,a,h,d,m=stone) => box(plaza,m,u,y,-t,a,h,d);
  const [x, z] = outside(0, 15);
  w.routes.push({ x, z, yaw, name: '会议中心 · 下沉广场' });

  // Open to the sky; the broad landing leads straight through the B1 entrance.
  podium(0,-depth-.13,bottom/2,2*half,.26,bottom+.04);
  podium(0,-.13,lip+1.05,2*(half+1.35),.26,2.16);
  for(let u=-10;u<=10;u+=2) podium(u,-depth+.002,bottom/2,.024,.007,bottom-.12,edge);
  for(let t=1;t<bottom;t+=2) podium(0,-depth+.002,t,2*half-.08,.007,.024,edge);
  for (let i = 0; i < stairs; i++) {
    const stride = (lip-bottom)/stairs, t = lip-(i+.5)*stride, d = i*depth/stairs;
    podium(0,-d-(depth-d+.26)/2,t,2*stepsHalf,depth-d+.26,stride+.002,i%2?0xd2c1ac:stone);
    podium(0,-d+.004,t-stride/2+.044,2*stepsHalf,.009,.06,edge);
  }
  const run=lip-bottom, lane=half-stepsHalf;
  for(const s of [-1, 1]) {
    // Smooth side approach follows exactly the same grade as the physical walk surface.
    podium(s*(stepsHalf+lane/2),-depth/2-.13,(lip+bottom)/2,lane,.25,Math.hypot(run,depth)+.06,0xb9b4ab)
      .rotation.x=Math.atan(depth/run);
    podium(s*(half+.72),-depth/2-.11,(lip+.12)/2,1.44,depth+.25,lip+.14,0xb6a999);
    podium(s*(half+.67),.045,(lip+.15)/2,1.45,.16,lip+.18,stone);
    for(const h of [.6,1.08]) podium(s*(half+.10),h,(lip-.14)/2,.105,.075,lip-.22,iron);
    for(let t=.45;t<lip;t+=2) podium(s*(half+.10),.57,t,.105,1.15,.105,iron);
    w.oriented(...outside(s*(half+.30),lip/2),yaw,.63,lip,grade+1.16,grade-depth-.30);
    for (const t of [3.6, 8, 12.4, 18, 24]) {
      const d=site.drop(half-.10,t);
      podium(s*(half-.026),-d+1.58,t,.08,.25,.39,iron);
      podium(s*(half-.073),-d+1.61,t,.025,.10,.28,warm);
    }
  }
  for (const u of [-8,8]) {
    podium(u,-depth+.38,6.25,2.3,.77,1.24,edge);
    podium(u,-depth+.78,6.25,2.25,.12,1.18,0x64805b);
    w.oriented(...outside(u,6.25),yaw,2.3,1.24,grade-depth+.85,grade-depth);
  }
  for (const s of [-1,1]) {
    const u=s*(half+.62), t=lip+1.3;
    podium(u,.85,t,.18,1.72,.19,iron);
    sign(plaza,'下沉广场 ↓　会议中心 B1',u,1.62,-t+.08,2.45,.51,'#fff3d5','#385359');
  }
}

// 2017 campus-media exterior: continuous blue curtain wall, light metal
// mullions and one projecting circular canopy, not three opaque stone belts.
// This generated reflection contains no photographic pixels.
let forumGlass;
function forumSkin() {
  if (forumGlass) return forumGlass;
  const map = canvas(256, 256, (c, W, H) => {
    const sky = c.createLinearGradient(0, 0, 0, H);
    for (const [k, v] of [[0, '#142937'], [.27, '#294c66'], [.61, '#49738a'], [.85, '#315a72'], [1, '#193b50']])
      sky.addColorStop(k, v);
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#bcd7dc22'; c.fillRect(W*.1, 0, W*.045, H);
    c.fillStyle = '#0a18283c'; c.fillRect(W*.92, 0, W*.08, H);
    c.fillStyle = '#18344944'; c.fillRect(0, H*.42, W, H*.14);
  });
  return forumGlass = [0xc0d2da,0xa8c0cd,0xd0dfdf,0x9ab3c0,0xbad4da].map(color =>
    new T.MeshPhongMaterial({map,color,emissive:0x10232d,emissiveIntensity:.24,shininess:76,specular:0x47677e,side:T.DoubleSide}));
}
function upperCurtain(bay, w, b, i) {
  const Y = b.h - .23, start = 8.13, h = Y - start, glass = forumSkin();
  const pane = put(bay, new T.PlaneGeometry(w + .016, h), glass[(i*3+Math.floor(i/4))%5], 0, start + h/2, -.025);
  pane.rotation.y = Math.PI; pane.castShadow = false;
  for (const v of [start + h*.43, start + h*.46]) box(bay,0xa9aaa2,0,v,-.075,w,.072,.16);
  box(bay,0xbdbbb0,-w/2,start+h/2,-.145,.12,h+.18,.32);
  box(bay,0x8e999a,0,start+h*.70,-.055,w,.068,.12);
}
export function conference(w, b, entrance, detail) {
  const site = w.conference;
  const { x, z, yaw, door, radius, cut, at, outside, local } = site;
  const grade = b.level, y = grade - site.depth, n = b.name;
  const g = group(w.scene, x, grade, z, yaw);
  const lower = group(w.scene, x, y, z, yaw);
  lower.name = '会议中心 · B1 地下报告厅';

  const stone = 0xe2d5be, iron = 0x293d4e;
  const bays = 60, angle = (Math.PI * 2 - cut * 2) / bays;
  // One chord of the ring is the door. Never leave an old north-facing wall or collider behind it.
  for (let i = 0; i < bays; i++) {
    const a = cut + (i + 0.5) * angle, width = 2 * radius * Math.sin(angle / 2);
    const d = radius * Math.cos(angle / 2), u = d * Math.sin(a), v = -d * Math.cos(a);
    const bay = group(g, u, 0, v, -a);
    glaze(bay,0,3.95,0,width,7.9,.16,{frame:0x354c59,divisions:1});
    box(bay, 0xbdbbb0, -width/2, 4, -.14, .15, 8, .32);
    box(bay, 0x8f9893, 0, 3.9, -.06, width, .085, .16);
    upperCurtain(bay,width,b,i);
    // Reuse the original 36 collider chords below, independent of the visual glazing bays.
  }
  const chordStep=(Math.PI*2-2*cut)/36;
  for(let i=0;i<36;i++){
    const a=cut+(i+.5)*chordStep, d=radius*Math.cos(chordStep/2);
    const u=d*Math.sin(a), v=-d*Math.cos(a), span=2*radius*Math.sin(chordStep/2)+.10;
    const bay=group(lower,u,0,v,-a);
    box(bay,0xb2a797,0,site.depth/2,0,span,site.depth,.32);
    w.oriented(...at(u,v),yaw-a,span,.32,grade+b.h,y);
  }
  // Cap the circular basement, but do not lay terrain across its volume.
  cyl(g, stone, 0, -.135, 0, radius+.82, .31, 96);
  cyl(lower, 0xc5b9a6, 0, -.15, 0, radius+.25, .34, 96);
  // A straight threshold spans the joint between the round shell and the lower plaza.
  box(lower,0xc5b9a6,0,-.10,-door+.31,14,.24,.73);
  cyl(g, 0x1d3039, 0, (b.h+8)/2, 0, radius-Math.max(.46,radius-door+.28), b.h-8, 96);
  cyl(g, 0xb8b8ad, 0, 8.11, 0, radius+1.11, .24, 96);
  cyl(g, 0x62696b, 0, 7.955, 0, radius+1.055, .09, 96);
  cyl(g, 0xbabbb3, 0, b.h-.12, 0, radius+.02, .27, 96);
  cyl(g, 0x717875, 0, b.h-.055, 0, radius-.18, .12, 96);
  const upperFront = group(g,0,0,-door);
  for(let i=0;i<4;i++){
    const bay=group(upperFront,-7+3.5*(i+.5),0,0);
    upperCurtain(bay,3.5,b,i);
  }
  glaze(g,0,4,-door,14,8,.17,{frame:0x536273,divisions:4});
  w.oriented(...at(0,-door),yaw,14,.20,grade+8,grade-.33);
  const doors = [
    {at:-5.18,half:1.14,name:'B1 · 侧门（游戏示意）',label:'B1 · 侧门',labelWidth:2.27},
    {at:0,half:3.6,name:'B1 · 地下主入口',label:'会议中心 · B1 地下主入口',labelWidth:7.15},
    {at:5.18,half:1.14,name:'B1 · 侧门（游戏示意）',label:'B1 · 侧门',labelWidth:2.27},
  ];
  let u0=-7;
  const panelTo=(end)=>{
    const span=end-u0;
    if(span<.01)return;
    const u=(end+u0)*.5;
    box(lower,0xb8aa95,u,site.depth/2,-door,span,site.depth,.35);
    w.oriented(...at(u,-door),yaw,span,.35,grade-.25,y);
  };
  for(const d of doors){
    panelTo(d.at-d.half);
    entrance(w,lower,d.at,-door,n,false,d);
    box(lower,0x576264,d.at,3.61,-door,2*d.half,1.01,.30);
    u0=d.at+d.half;
  }
  panelTo(7);
  for (const s of [-1, 1]) {
    // Stone returns close the space between the basement doorway and the plaza walls.
    box(lower,0xb8aa95,8.72*s,site.depth/2,-door,3.48,site.depth,.47);
    w.oriented(...at(8.72*s,-door),yaw,3.48,.47,grade-.22,y);
    w.oriented(...at(10.73*s,-2.8),yaw,.26,24,grade-.25,y);
  }
  box(g, 0x929994, 0, 7.36, -door - 1.34, 17, 0.23, 5.6);
  box(g, iron, 0, 8.56, -door - 1, 14, 2.2, 0.35);
  sign(g, '会 议 中 心', 0, 8.56, -door - 1.2, 12, 2.04, '#ffe1a3', '#293d4e');
  box(lower, 0x8a2731, 0, 0.05, -(door + 11) / 2, 5, 0.035, door - 11);
  for (let v=-door+2;v<-10;v+=2.7)
    box(lower,0xffe6b7,0,site.depth-.34,v,6.2,.07,.12);
  detail(w, x, y, z, '报告厅', yaw);
  const steps = [];
  const step = (v, a, d, h) => {
    box(lower, 0x8e302e, 0, h / 2, v, a * 2, h, d);
    steps.push([v, a, d / 2, h]);
  };
  for (let j = 0; j < 8; j++) step(-10.36 + j * 0.46, 9, 0.46, (j + 1) * 0.19);
  for (let j = 0; j < 9; j++) steps.push([5 - j * 1.4, 9, 0.7, j * 0.19]);
  for (let j = 0; j < 3; j++) step(6 + j * 0.6, 2.5, 0.6, (j + 1) * 0.16);
  steps.push([9, 9.5, 1.5, 0.65]);
  w.oriented(...at(0,10.22),yaw,15.4,.37,grade-.29,y);
  const q = { x, y, z, n, a: radius, b: radius, at, outside, yaw, door,
    contains: (a, b) => Math.hypot(a - x, b - z) <= radius && local(a, b)[1] >= -door,
    heightAt: p => p.y<grade-.32 ? grade-.30-p.y : 8,
    floorAt(p, a, b) {
      if(p.y>=grade-.32) return grade+.02;
      const [u, v] = local(a, b);
      for (const [h, r, d, k] of steps) if (Math.abs(v - h) <= d + 1e-6 && Math.abs(u) < r) return y + k;
      return y + 0.02;
    },
  };
  const [dx, dz] = outside(0, 2);
  w.zones.push(q);
  const [gx,gz] = outside(0,site.lip+1.5);
  w.routes.push({ name: n, x: gx, z: gz, yaw });
  w.routes.push({ name:'会议中心 · B1 地下主入口', x:dx, z:dz, yaw });
  court(w, g, site);
  bake(g); bake(lower);
  w.chunks.push([g, x, z, 430],[lower, x, z, 145]);
}
