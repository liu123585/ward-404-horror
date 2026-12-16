import { T, group, sky, clamp, orb, sign, box, bake, isIOS } from './kit.js';
import { Campus } from './world.js';
import { person, bike, cast, walkers } from './people.js';
import * as sound from './sound.js';
import { activity } from './play.js';
let game;
import { guide } from './guide.js';
const $ = (id) => document.getElementById(id),
  app = $('app'),
  canvas = $('world'),
  hud = $('hud'),
  home = $('home'),
  panel = $('panel');
const mobile =
  matchMedia('(pointer:coarse)').matches ||
  (navigator.maxTouchPoints > 0 &&
    (/Android|iPhone|iPad|Mobile|HarmonyOS/i.test(navigator.userAgent) ||
      matchMedia('(any-pointer:coarse) and (hover:none)').matches));
document.body.classList.toggle('mobile', mobile);
$('apple').hidden = !mobile || !/iPad|iPhone|Macintosh/.test(navigator.userAgent) || navigator.standalone;
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: !isIOS,
  powerPreference: isIOS ? 'default' : 'high-performance',
});
renderer.shadowMap.enabled = !isIOS;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(59, 1, 0.08, isIOS ? 650 : 900);
camera.rotation.order = 'YXZ';
const sun = sky(scene, mobile),
  P = { y: 0, vy: 0, x: -8.5, z: -49, yaw: 0, speed: 0, ride: false },
  keys = new Set();
let world,
  self,
  scooter,
  crowd,
  drawMap,
  mode = 'home',
  playing = false,
  panelFrom = 'home',
  force = false,
  turned = false,
  time = 0,
  step = 0;
let view = 0.138,
  pitch = -0.071,
  joyX = 0,
  joyY = 0,
  near,
  cash = 100,
  count = 0,
  until = 0,
  latest = 0,
  ratio = isIOS ? Math.min(1.2, devicePixelRatio) : mobile ? Math.min(1.5, devicePixelRatio) : Math.min(2, devicePixelRatio),
  lastView = 0,
  quality = 0;
const spots = [
  { name: '开元北门', x: -8.5, z: -49, yaw: 0 },
  { name: '开元图书馆', x: -42, z: 14, yaw: -0.78 },
  { name: '琴湖桥', x: -12, z: 246, yaw: 0 },
  { name: '大鼎广场', x: 0, z: 556, yaw: 0 },
  { name: '公教楼群', x: -117, z: 602, yaw: 0.22 },
  { name: '博园', x: 88, z: 800, yaw: 0 },
  { name: '工科楼群', x: 367, z: 613, yaw: 0 },
  { name: '嘉园餐厅', x: -668, z: 444, yaw: 0 },
  { name: '第二学生食堂', x: -680, z: 717, yaw: 0 },
  { name: '乾园食堂', x: 539, z: 823, yaw: 0 },
  { name: '菁园12号楼', x: -349, z: 1261, yaw: 0 },
  { name: '琴湖拱桥', x: -365, z: 683, yaw: -Math.PI / 2 },
];
const marks = [
  ['龙门石窟', -6, -20],
  ['洛阳牡丹', -59, 31],
  ['隋唐应天门', -9, 259],
  ['洛阳牛肉汤', -345, 1280],
].map(([name, x, z]) => ({ name, x, z, mark: true }));
const distance = (a, b = P) => Math.hypot(a.x - b.x, a.z - b.z);
function resize() {
  turned = mobile && force && innerHeight > innerWidth;
  const w = turned ? innerHeight : innerWidth,
    h = turned ? innerWidth : innerHeight;
  app.classList.toggle('rotate', turned);
  app.style.width = w + 'px';
  app.style.height = h + 'px';
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();
async function landscape() {
  if (!mobile) return;
  force = true;
  resize();
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
  } catch {}
  try {
    await screen.orientation.lock('landscape');
  } catch {}
  resize();
}
$('wide').onclick = landscape;
function notify(msg, duration = 3) {
  $('toast').textContent = msg;
  $('toast').hidden = false;
  until = time + duration;
}
function resetInputs() {
  keys.clear();
  joyX = joyY = 0;
  $('stick').firstElementChild.style.transform = 'none';
}
function lock() {
  if (!mobile && document.pointerLockElement !== canvas)
    try {
      canvas.requestPointerLock?.()?.catch(() => notify('按住鼠标拖动视角，单击画面重新锁定'));
    } catch {}
}
function play() {
  if (!world || !self) return;
  latest = 0;
  sound.enable();
  document.activeElement?.blur();
  if (mobile && !playing) landscape();
  playing = true;
  mode = 'play';
  panel.hidden = home.hidden = true;
  hud.hidden = false;
  resetInputs();
  lock();
}
function openPanel(kind, title) {
  if (mode === 'home' || mode === 'play') panelFrom = mode;
  mode = kind;
  sound.travel(false, false, 0, 0);
  resetInputs();
  document.activeElement?.blur();
  document.exitPointerLock?.();
  hud.hidden = home.hidden = true;
  panel.hidden = false;
  $('guide').hidden = kind !== 'map';
  $('print').hidden = kind !== 'photo';
  $('heading').textContent = title;
  $('options').replaceChildren();
}
function closePanel() {
  panel.hidden = true;
  if (panelFrom === 'home') {
    mode = 'home';
    home.hidden = false;
  } else play();
}
function option(s, fn) {
  let b = document.createElement('button');
  b.textContent = s;
  b.onclick = fn;
  $('options').append(b);
}
function pause() {
  if (mode !== 'play') return;
  openPanel('pause', '开元风云');
  option('继续漫游', play);
  option('校园地图', showMap);
  option('回到北门', () => jump(spots[0]));
  if (mobile) option('一键横屏', landscape);
  option('回到首页', () => {
    panel.hidden = true;
    mode = 'home';
    home.hidden = false;
    playing = false;
  });
}
function jump(s) {
  near = null;
  const [x, z] = safe(s.x, s.z);
  P.y = world.bridgeHeight(x, z);
  P.vy = 0;
  P.swim = P.air = false;
  scooter.root.visible = true;
  Object.assign(P, { x, z, yaw: s.yaw || 0, speed: 0, ride: false });
  view = P.yaw;
  pitch = s === spots[1] ? 0.096 : -0.073;
  park();
  play();
  $('toast').hidden = true;
  until = 0;
}
function safe(x, z, r = 0.7) {
  for (let i = 0; i < 48; i++)
    for (let k = 0; k < 12; k++) {
      let a = x + i * Math.cos(k * 0.524),
        b = z + i * Math.sin(k * 0.524);
      if (!world.solid(a, b, r) && (!world.lake(a, b) || world.deck(a, b) != null)) return [a, b];
    }
  return [P.x, P.z];
}
function park() {
  const [x, z] = safe(P.x - 1.03 * Math.cos(P.yaw), P.z + 1.03 * Math.sin(P.yaw));
  scooter.root.position.set(x, 0.052 + world.bridgeHeight(x, z), z);
  scooter.root.rotation.y = P.yaw + 0.29;
}
function showMap() {
  if (!drawMap) return;
  openPanel('map', '开元校区 · 选择地点前往');
  drawMap($('atlas'), P, true);
}
function useBike() {
  if (P.swim || P.air) return;
  scooter.root.visible = true;
  if (P.y - world.bridgeHeight(P.x, P.z) > 1) return;
  if (P.ride) {
    const [x, z] = safe(P.x + 1.3 * Math.cos(P.yaw), P.z - 1.3 * Math.sin(P.yaw));
    P.x = x;
    P.z = z;
    P.ride = false;
  } else {
    if (distance(scooter.root.position) < 3) {
      P.x = scooter.root.position.x;
      P.z = scooter.root.position.z;
    }
    P.ride = true;
    P.yaw = view = Math.abs(P.z + 49) < 2 && Math.abs(P.x + 9) < 2 ? 0 : view;
    pitch = -0.125;
  }
  sound.bell(P.ride);
  P.speed = 0;
  view = P.yaw;
  $('ride').textContent = P.ride ? '下车' : '骑车';
}
function interact() {
  const L = world.lift;
  if (L.inside(P) && L.open > 0.8) {
    openPanel('lift', '图书馆 · 选择楼层');
    for (let i = 0; i < 5; i++)
      option(i + 1 + ' 楼 · ' + (i ? '自习区与书库' : '大厅'), () => {
        L.target = i * 5;
        play();
      });
    return;
  }
  if (Math.abs(P.x - L.x) < 4 && Math.abs(P.z - L.z + 3) < 2) {
    L.target = Math.round(P.y / 5) * 5;
    notify('已呼叫电梯');
    return;
  }
  if (!near) {
    notify('走近同学、店铺或洛阳印记再互动');
    return;
  }
  if (near.dialog) {
    if (!near.actor.owner) return;
    game.talk(near.actor, time);
    return;
  }
  if (near.enter) {
    near.enter();
    return;
  }
  if (near.shop) {
    if (cash < near.price) return notify('余额不足');
    sound.bell();
    cash -= near.price;
    notify(near.price ? '已购买' + near.shop + '　−¥' + near.price : '快递已取出，记得带回宿舍！');
  } else {
    sound.bell();
    near.done = true;
    near.button.textContent = '已收集 · ' + near.name;
    near.model.visible = false;
    count++;
    notify(count === 4 ? '集齐四枚洛阳印记，开元留念！' : '收集了「' + near.name + '」印记');
  }
  $('cash').textContent = '¥ ' + cash;
  $('count').textContent = '印记 ' + count + '/4';
  near = null;
}
let photoURL;
function snap(portrait = false) {
  const oldSize = renderer.getSize(new T.Vector2()),
    old = camera.aspect;
  const c = document.createElement('canvas'),
    p = c.getContext('2d'),
    w = (c.width = portrait ? 1080 : 1920),
    h = (c.height = portrait ? 1920 : 1080);
  try {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    p.drawImage(canvas, 0, 0);
    p.fillStyle = '#10272de8';
    p.fillRect(0, h - 106, w, 106);
    p.fillStyle = '#f8df93';
    p.font = 'bold 34px Microsoft YaHei';
    p.fillText('开元风云  /  ' + $('location').textContent, 40, h - 41);
    p.font = '26px Microsoft YaHei';
    p.textAlign = 'right';
    p.fillStyle = 'white';
    p.fillText('中国·洛阳·开元大道263号', w - 40, h - 43);
    openPanel('photo', '校园留影');
    option(portrait ? '切换横图' : '切换竖图', () => snap(!portrait));
    if (photoURL) URL.revokeObjectURL(photoURL);
    $('save').hidden = true;
    c.toBlob((b) => {
      if (!b) return;
      photoURL = URL.createObjectURL(b);
      $('save').href = $('photo').src = photoURL;
      $('save').hidden = false;
      if (!mobile && !portrait) $('save').click();
    }, 'image/png');
  } finally {
    renderer.setPixelRatio(ratio);
    renderer.setSize(oldSize.x, oldSize.y, false);
    camera.aspect = old;
    camera.updateProjectionMatrix();
  }
}
function action(k) {
  if (k === 'Escape') {
    if (mode === 'play') pause();
    else if (!panel.hidden) closePanel();
    return;
  }
  if (k === 'KeyM' && mode === 'map') {
    closePanel();
    return;
  }
  if (mode !== 'play') return;
  if (k === 'Space') game.leap();
  if (k === 'Punch') game.punch(time);
  if (k === 'KeyF') useBike();
  if (k === 'KeyV') snap();
  if (k === 'KeyE') interact();
  if (k === 'KeyM' || k === 'KeyH') showMap();
}
window.addEventListener('keydown', (e) => {
  if (!e.repeat) {
    keys.add(e.code);
    action(e.code);
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => {
  resetInputs();
  if (mode === 'play' && !mobile) pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') pause();
});
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && mode === 'play' && !mobile) pause();
});
$('start').onclick = play;
$('pause').onclick = pause;
$('close').onclick = closePanel;
document.querySelectorAll('[data-map]').forEach((el) => (el.onclick = showMap));
document.querySelectorAll('[data-code]').forEach((el) => {
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    keys.add(el.dataset.code);
    action(el.dataset.code);
  };
  el.onlostpointercapture = () => keys.delete(el.dataset.code);
});
const stick = $('stick');
function stickMove(e) {
  if (!stick.hasPointerCapture(e.pointerId)) return;
  const rect = stick.getBoundingClientRect(),
    x = e.clientX - rect.x - rect.width / 2,
    y = e.clientY - rect.y - rect.height / 2;
  let r = Math.max(rect.width * 0.33, Math.hypot(x, y));
  joyX = (turned ? y : x) / r;
  joyY = (turned ? -x : y) / r;
  stick.firstElementChild.style.transform = 'translate(' + joyX * 75 + '%,' + joyY * 75 + '%)';
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  stickMove(e);
};
stick.onpointermove = stickMove;
stick.onlostpointercapture = () => {
  joyX = joyY = 0;
  stick.firstElementChild.style.transform = 'none';
};
function look(x, y, m) {
  view -= x * m;
  pitch = clamp(pitch - y * m, -0.91, 0.57);
  lastView = time;
}
document.addEventListener('mousemove', (e) => {
  if (
    !mobile &&
    mode === 'play' &&
    (document.pointerLockElement || e.buttons) &&
    Math.max(Math.abs(e.movementX), Math.abs(e.movementY)) <= 180
  )
    look(e.movementX, e.movementY, 0.0026);
});
let finger;
canvas.onpointerdown = (e) => {
  if (mode !== 'play') return;
  if (!mobile) {
    if (e.button === 0 && document.pointerLockElement === canvas) game.punch(time);
    lock();
    return;
  }
  finger = [e.pointerId, e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (mode !== 'play' || finger?.[0] !== e.pointerId) return;
  const dx = e.clientX - finger[1],
    dy = e.clientY - finger[2];
  look(turned ? dy : dx, turned ? -dx : dy, 0.005);
  finger = [e.pointerId, e.clientX, e.clientY];
};
canvas.onlostpointercapture = () => (finger = null);
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function move(dt, draw = true) {
  const forward = clamp(axis('KeyW', 'KeyS') - joyY, -1, 1),
    turn = clamp(axis('KeyD', 'KeyA') + joyX, -1, 1),
    fast = keys.has('ShiftLeft') || keys.has('ShiftRight');
  let dx = 0,
    dz = 0;
  if (P.ride) {
    const goal = keys.has('Space') ? 0 : forward * (forward < 0 ? 4 : fast ? 16 : 9.6);
    P.speed = T.MathUtils.damp(P.speed, goal, keys.has('Space') ? 9 : forward ? 2 : 3.2, dt);
    const a = -turn * dt * (1.84 - Math.min(0.97, Math.abs(P.speed) * 0.06)) * (P.speed < -0.1 ? -1 : 1);
    P.yaw += a;
    view += a;
    if (time - lastView > 1.35 && Math.abs(P.speed) > 0.2)
      view += Math.atan2(Math.sin(P.yaw - view), Math.cos(P.yaw - view)) * Math.min(1, dt * 3.3);
    dx = P.speed * Math.sin(P.yaw) * dt;
    dz = P.speed * Math.cos(P.yaw) * dt;
  } else {
    const speed =
      ((P.swim ? (fast ? 3.9 : 2.2) : fast ? 6.6 : 3.3) * dt) / Math.max(1, Math.hypot(forward, turn));
    dx = (Math.sin(view) * forward - Math.cos(view) * turn) * speed;
    dz = (Math.cos(view) * forward + Math.sin(view) * turn) * speed;
    if (dx || dz) {
      let a = Math.atan2(dx, dz) - P.yaw;
      P.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 17));
    }
  }
  const len = Math.hypot(dx, dz),
    n = Math.max(1, Math.ceil(len / 0.18)),
    r = P.ride ? 0.51 : 0.3;
  let startX = P.x,
    startZ = P.z;
  for (let i = 0; i < n; i++) {
    if (dx && game.allowed(P.x + dx / n, P.z, r)) P.x += dx / n;
    if (dz && game.allowed(P.x, P.z + dz / n, r)) P.z += dz / n;
  }
  const walked = Math.hypot(P.x - startX, P.z - startZ);
  if (!P.air && !P.swim) sound.travel(true, P.ride, walked, P.speed);
  else if (draw) sound.travel(false, false, 0, 0);
  game.integrate(dt, time, scooter);
  const ground = P.y;
  if (P.ride) {
    if (walked < len * 0.4) P.speed *= Math.exp(-dt * 30);
    scooter.root.position.set(P.x, 0.058 + ground, P.z);
    scooter.root.rotation.set(0, P.yaw, turn * P.speed * 0.009, 'YXZ');
    for (const wheel of scooter.wheels) wheel.rotation.x += (walked * Math.sign(P.speed)) / 0.304;
  }
  step += walked * (P.swim ? 2.6 : fast ? 3.1 : 4.5) + (P.swim ? dt * 1.2 : 0);
  if (!draw) return;
  self.root.rotation.y = P.yaw;
  self.root.position.set(
    P.x - (P.ride ? 0.21 : 0) * Math.sin(P.yaw),
    0.057 + ground - 0.1 * Math.max(0, 1 - (time - (P.land ?? -1)) * 6),
    P.z - (P.ride ? 0.21 : 0) * Math.cos(P.yaw),
  );
  self.pose(step, P.ride, walked > 0.00001, P, time);
  const lenCam = world.lift.inside(P) ? 1.7 : P.ride ? 5.45 : 3.92;
  let back = 0.42;
  while (
    back < lenCam &&
    !world.solid(P.x - Math.sin(view) * back, P.z - Math.cos(view) * back, 0.12, true, P.y)
  )
    back += 0.18;
  camera.position.set(
    P.x - Math.sin(view) * back,
    Math.max(0.45, 1.34 - back * Math.sin(pitch)) + ground,
    P.z - Math.cos(view) * back,
  );
  camera.rotation.set(pitch, Math.PI + view, 0, 'YXZ');
}
function ui(castNow) {
  let candidate = null,
    limit = 4.6;
  for (let q of [
    ...world.stops,
    ...marks,
    ...castNow
      .filter((a) => a.root.visible)
      .map((a) => ({ ...a.owner, actor: a, x: a.root.position.x, z: a.root.position.z })),
  ]) {
    if (
      q.done ||
      (q.actor && Math.abs(q.actor.root.position.y - P.y) > 2) ||
      (!q.actor && Math.abs(world.bridgeHeight(q.x, q.z) - P.y) > 2)
    )
      continue;
    const d = distance(q);
    if (d < limit) {
      limit = d;
      candidate = q;
    }
  }
  near = candidate;
  $('prompt').textContent = near
    ? (mobile ? '' : '[E] ') +
      (near.shop
        ? near.shop + (near.price ? '　¥' + near.price : '')
        : near.mark
          ? '收集 · ' + near.name
          : near.name)
    : '';
  const tag = $('nameplate');
  tag.hidden = true;
  if (near?.dialog) {
    const v = new T.Vector3(near.x, near.actor.root.position.y + 2.13, near.z).project(camera);
    if (v.z < 1 && Math.abs(v.x) < 0.94 && Math.abs(v.y) < 0.92) {
      tag.hidden = false;
      tag.textContent = near.name;
      tag.style.left = (v.x + 1) * 50 + '%';
      tag.style.top = (1 - v.y) * 50 + '%';
    }
  }
  $('location').textContent = [...spots].sort((a, b) => distance(a) - distance(b))[0].name;
  let L = world.lift;
  if (Math.abs(P.x - L.x) < 4 && Math.abs(P.z - L.z) < 5)
    $('prompt').textContent =
      (mobile ? '互动' : '[E]') +
      (L.inside(P) ? ' 选择楼层' : ' 呼叫电梯') +
      ' · ' +
      (1 + Math.round(L.y / 5)) +
      ' F';
  $('pace').hidden = !P.ride;
  $('speed').textContent = Math.round(Math.abs(P.speed) * 3.6);
  $('ride').textContent = P.ride ? '下车' : '骑车';
  if (mobile) {
    document.querySelector('[data-code="Space"]').textContent = P.ride ? '刹车' : P.swim ? '上岸' : '跳跃';
  }
  $('toast').hidden = time >= until;
  $('tips').textContent = P.ride
    ? 'WASD　驾驶　　Shift　加速　　空格　刹车　　F　下车　　V　拍照　　M　地图'
    : 'WASD 移动　Shift 加速　空格 跳跃　左键 连招　F 骑车　E 互动　V 拍照　M 地图';
  drawMap($('mini'), P);
}
let prev = 0,
  acc = 0;
// Fixed substeps consume real elapsed time. Rendering remains on every native RAF.
function advance(dt) {
  const h = 1 / 240;
  acc += dt;
  while (acc + 1e-10 >= h) {
    time += h;
    acc -= h;
    move(h, acc + 1e-10 < h);
  }
}
function frame(now) {
  const dt = Math.min(0.25, Math.max(0, (now - prev) / 1000));
  prev = now;
  if (mode === 'play' || mode === 'home') {
    if (mode === 'home') time += dt;
    if (mode === 'home') {
      camera.position.set(3, 3.35, -(camera.aspect < 1.1 ? Math.max(68, 70 / camera.aspect) : 47));
      camera.rotation.set(camera.aspect < 1.1 ? 0.038 : 0.094, Math.PI - 0.065, 0, 'YXZ');
    } else advance(dt);
    world.eye = P.y;
    world.update(mode === 'home' ? 0 : P.x, mode === 'home' ? 0 : P.z, time);
    sun(camera.position);
    let castNow = crowd(mode === 'home' ? { x: 0, z: -30 } : P, time, dt);
    camera.position.y += game.tick(castNow, dt, time);
    for (let m of marks) m.model.rotation.y = time * 0.72;
    camera.updateMatrixWorld();
    if (mode === 'play' && time > latest) {
      ui(castNow);
      latest = time + 0.078;
    }
    renderer.render(scene, camera);
    if (dt > 0.04) quality++;
    else quality = Math.max(0, quality - 1);
    if (quality > 40 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.25);
      resize();
      quality = 0;
    }
  }
  requestAnimationFrame(frame);
}
async function init() {
  const [data, models, dem] = await Promise.all([
    fetch('./assets/data/haust_real_map.json').then((r) => r.json()),
    cast(),
    fetch('./assets/data/relief.bin')
      .then((r) => r.arrayBuffer())
      .then((b) => new Int16Array(b)),
  ]);
  world = new Campus(scene, data, dem);
  game = activity(world, P, models, notify);
  spots.push(
    { name: '小北门', x: -526, z: 132, yaw: Math.PI },
    { name: '龙祥街 · 龙翔商业街', x: -525, z: 23, yaw: Math.PI },
    { name: '西门', x: -1001, z: 935, yaw: 1.57 },
    { name: '南门', x: -140, z: 1516, yaw: Math.PI },
    { name: '亲水木桥', x: 148, z: 520, yaw: 1.57 },
    { name: '图书馆电梯', x: -161, z: 71 },
    { name: '图书馆车库', x: -40, z: 96 },
    { name: '工科车库', x: 260, z: 792 },
    { name: '河南科技大学第一附属医院（开元院区）', x: 630, z: 1027 },
    ...world.routes.filter((q) => !spots.some((s) => s.name === q.name)),
  );
  self = person(scene, models[0]);
  scooter = bike(scene);
  self.root.position.set(P.x, 0.06, P.z);
  self.pose();
  park();
  crowd = walkers(world, models, mobile);
  for (const m of marks) {
    m.model = group(scene, m.x, 1.36 + world.bridgeHeight(m.x, m.z), m.z);
    orb(m.model, 0xffbd37, 0, 0, 0, 0.32, 0.32, 0.08);
    sign(m.model, '洛', 0, 0, -0.092, 0.49, 0.52, '#852c20', null, Math.PI, 'KaiTi,serif');
    sign(m.model, '洛', 0, 0, 0.092, 0.49, 0.52, '#852c20', null, 0, 'KaiTi,serif');
  }
  drawMap = guide(world, [...spots, ...marks]);
  for (const m of marks) {
    const b = document.createElement('button');
    b.textContent = '印记 · ' + m.name;
    b.onclick = () => jump({ x: m.x, z: m.z - 2.5, yaw: 0 });
    m.button = b;
    $('places').append(b);
  }
  for (const q of spots) {
    const b = document.createElement('button');
    b.textContent = q.name;
    b.onclick = () => jump(q);
    $('places').append(b);
  }
  frame(performance.now());
  $('start').disabled = false;
  $('start').textContent = '进入校园　→';
}
init().catch((err) => {
  console.error(err);
  $('start').textContent = '加载失败 · 重新加载';
  $('start').disabled = false;
  $('start').onclick = () => location.reload();
});
