import { group, box, cyl, orb } from './kit.js';
import { bell, tone } from './sound.js';
import { station } from './venues.js';
import { sports } from './courts.js';
import { floor } from './halls.js';

function campus(w, staff, places) {
  const access = [], directory = new Map();
  w.coverage = access;
  function point(n, x, y, z, label, kind, radius = 2.2) {
    const s = station(w, x, y, z, label, kind, { site: n, radius });
    if (!directory.has(n)) directory.set(n, s);
    return s;
  }
  for (const q of w.zones) {
    const { n, x, y, z, a, b } = q;
    if (q.counters) { directory.set(n, q.counters[0].point); continue; }
    if (q === w.courts.hall || q === w.courts.court) continue;
    if (n === '图书馆') {
      for (const u of [-168, -154]) {
        point(n, u, 0, 56.8, '自助借还 · 选书', 'book');
        point(n, u, 0, 63.3, '读者服务 · 借阅咨询', 'book');
      }
      for (let i = 0; i < w.lift.floors; i++) {
        const Y = i * w.lift.step;
        for (const u of [-185, -134]) for (const v of [69, 95, 118]) {
          for (let k = -2; k <= 2; k++) {
            point(n, u + 3.25 * k, Y, v + 2.99, '书架 · 选书借阅', 'book', 1.96);
            for (const dz of [0, -3])
              point(n, u + 3.25 * k, Y, v + dz, '阅览桌 · 自习', 'study', 2.26);
          }
        }
      }
      places.push({ name: '图书馆 · 自助借还', x: -168, z: 56.8 },
        { name: '图书馆 · 自习', x: -185, z: 69 });
      continue;
    }
    const front = z - b;
    if (/园\d/.test(n)) {
      for (const side of [-1, 1]) for (const v of [-1.6, 1.6])
        point(n, x - 11 + side * 1.9, y, z + v, '宿舍 · 床铺与书桌', 'dorm', 2.5);
      point(n, x - 11, y, z + 3.2, '晾衣杆 · 收衣服', 'laundry', 1.65);
      point(n, x - 5, y, front + 3.1, '宿舍 · 返寝登记', 'checkin', 1.25);
    } else if (n.includes('会议')) {
      for (const v of [-14, -11, -7, -3, 1, 5]) {
        const [a, b] = q.at(0, v);
        point(n, a, floor(w, { x, y, z }, a, b), b, '报告厅 · 参加讲座', 'lecture', 3.25);
      }
      const [nx, nz] = q.at(5, 3 - q.door);
      point(n, nx, y, nz, '公告栏 · 楼内导览', 'notice', 1.81).route = directory.get(n);
      continue;
    } else if (n === '体育馆' || n === '博园') {
      point(n, x, y, front + 5, n === '体育馆' ? '体育馆 · 热身训练' : '博园 · 自习签到',
        n === '体育馆' ? 'gym' : 'study', 3.5);
    }
    if (!/园\d|会议/.test(n) && b >= 7) {
      const teaching = n.startsWith('公教');
      const u = teaching ? w.buildings.find(o => o.name === n)?.classroomOffset ?? 18 : Math.min(a - 10, 13);
      const v = teaching ? 0 : Math.min(0, 10 - b);
      for (let i = 0; i < (teaching ? 3 : 1); i++) {
        for (let k = -2; k <= 2; k++) {
          for (const dz of [-3, 0, 2.84]) {
            const lesson = point(n, x + u + k * 3.3, y + 4 * i, z + v + dz,
              dz > 0 ? '讲台 · 课堂答题' : '课桌 · 上课 / 自习', 'class', 2.32);
            if (!k && dz === 0 && i === 0) directory.set(n, lesson);
          }
        }
      }
    }
    if (!directory.has(n)) point(n, x, y, front + 3.5, n + ' · 签到', 'checkin');
    const notice = point(n, x + 5, y, front + 3, '公告栏 · 楼内导览', 'notice', 1.81);
    notice.route = directory.get(n);
  }
  // No invented interiors in the exterior-only source layer. Attach services
  // to an accessible edge, and leave anonymous meshes anonymous.
  const edge = b => {
    const [l, f, r, d] = b.rect;
    for (const delta of [1.7, 3.7, 6, 9]) for (const shift of [0.5, 0.25, 0.75, 0.09, 0.91]) {
      const u = l + (r - l) * shift, v = f + (d - f) * shift;
      for (const [x, z] of [[u, f - delta], [u, d + delta], [l - delta, v], [r + delta, v]]) {
        if (w.solid(x, z, 0.89) || w.lake(x, z) != null ||
            w.zones.some(q => Math.abs(q.x - x) < q.a && Math.abs(q.z - z) < q.b)) continue;
        return [x, w.bridgeHeight(x, z), z];
      }
    }
  };
  for (const s of staff.stations) if (s.role === 'doctor') {
    const name = s.site.includes('校医院') ? '校医院' : s.site;
    point(name, s.x + 1.6, s.y, s.z - 2.2, name + ' · 挂号', 'clinic', 2.05);
  }
  for (const [i, b] of w.buildings.entries()) {
    const n = b.name || '楼名待核实 · ' + (i + 1);
    let s = b.exteriorOnly ? null : directory.get(n);
    if (!s) {
      const pos = edge(b);
      if (pos) {
        const [kind, label] = /^德园/.test(n) ? ['dorm', '返寝休息'] :
          /病房|门急诊|医技/.test(n) ? ['clinic', '挂号'] :
          /茶水/.test(n) ? ['drink', '接水'] : /浴池/.test(n) ? ['bath', '洗浴'] :
          /食堂/.test(n) ? ['retail', '购买简餐'] : /办公/.test(n) ? ['checkin', '办事登记'] :
          ['stamp', '记录到访'];
        s = point(n, ...pos, n + ' · ' + label, kind, 2.65);
        if (b.name && b.labelPart !== false) places.push({ ...s, name: n + ' · ' + label });
      }
    }
    access.push({ n, point: s, exterior: !b.name || b.exteriorOnly || /茶水|浴池|医院/.test(n) });
  }
  for (const s of w.stops) {
    if (s.service || s.directory || !/超市|便利店|零食|水果|乐购/.test(s.name)) continue;
    s.service = point(s.name, s.x, s.y ?? w.bridgeHeight(s.x, s.z), s.z, s.name + ' · 购物', 'retail', 3.4);
  }
  for (const n of ['公教1号楼', '菁园12号楼', '体育馆', '校医院']) {
    const s = directory.get(n);
    if (s) places.push({ name: n + ' · ' + s.name.split(' · ').at(-1), x: s.x, y: s.y, z: s.z });
  }
}

export function services(w, P, staff, api) {
  const { notify, play, openPanel, option, pay, jump, balance } = api;
  const places = [], sport = sports(w, P, api.view, notify);
  campus(w, staff, places);
  const tray = group(w.scene), dish = group(tray);
  box(tray, 0x398785, 0, 0, 0, 0.61, 0.045, 0.39);
  cyl(tray, 0xf8eee4, 0, 0.06, 0, 0.145, 0.082);
  orb(dish, 0xffbb55, 0, 0.13, 0, 0.128, 0.058, 0.12);
  tray.visible = false;
  let pending = null, serving = null, borrowed = null, studied = 0, registration = 0, clinic = null;
  const completed = new Set();
  const recover = amount => {
    P.stamina = Math.min(100, P.stamina + amount);
    return '体力 ' + Math.round(P.stamina) + '%';
  };
  function menu(title, options) {
    openPanel('service', title);
    for (const [text, act] of options) option(text, () => { play(); act(); });
    option('返回', play);
  }
  function order(s) {
    if (pending) return notify('已点餐，请到「' + pending.pickup.store.title + '」取餐口按 E');
    if (serving) return notify(serving.empty ? '请先送回空餐盘' : '餐盘在手，找张餐桌按 E 用餐');
    const { store } = s;
    const title = store.unknown ? '模拟简餐 · 档口待核实' : store.title;
    menu(title + ' · 游戏余额 ¥' + balance(), store.dishes.map((name, i) => {
      const cost = store.price + i * 2;
      return [name + '　¥' + cost, () => {
        if (pending || serving || !pay(cost)) return;
        pending = { name, empty: false, energy: 30 + i * 10, pickup: s.pickup };
        bell();
        notify('已刷卡 −¥' + cost + ' · 面对窗口，向右到取餐口按 E');
      }];
    }));
  }
  function study() {
    studied += borrowed ? 2 : 1;
    notify((borrowed ? '阅读《' + borrowed + '》' : '完成一节自习') + ' · 学习进度 ' + studied);
  }
  function rest() { notify('休息完毕 · ' + recover(100)); }
  function visit(s) {
    completed.add(s.site);
    notify(s.site + ' · 已登记，累计到访 ' + completed.size + ' 处');
  }
  function use(s) {
    switch (s.kind) {
      case 'food': return order(s);
      case 'pickup':
        if (!pending) return notify('请先到同一窗口的点餐口选餐');
        if (pending.pickup !== s) return notify('请到「' + pending.pickup.store.title + '」取餐口');
        serving = pending;
        pending = null;
        bell();
        return notify('已取' + serving.name + '，到餐桌按 E 用餐');
      case 'condiment':
        return notify(serving && !serving.empty ? '已添加调料' : '请先取餐');
      case 'seat':
        if (pending) return notify('请先到「' + pending.pickup.store.title + '」取餐口按 E');
        if (!serving) return menu('就餐区 · 请先去窗口选餐', [
          ['坐下休息', () => notify('短暂休息 · ' + recover(4))],
          ['开关本层吊灯', () => {
            const light = s.lights;
            light.userData.on = !light.userData.on;
            light.color.setHex(light.userData.on ? 0xfff6d4 : 0x686763);
            notify(light.userData.on ? '吊灯已开启' : '吊灯已关闭');
          }],
        ]);
        if (serving.empty) return notify('就餐结束，请到入口附近的回收处归还餐盘');
        serving.empty = true;
        return notify('吃完' + serving.name + ' · ' + recover(serving.energy) + ' · 请回收餐盘');
      case 'return':
        if (!serving) return notify('没有要归还的餐盘');
        if (!serving.empty) return notify('餐盘里还有饭，请先到座位用餐');
        serving = null;
        bell(); return notify('餐盘已归还');
      case 'piano':
        [261.63, 329.63, 392, 523.25, 493.88, 392, 329.63, 293.66, 261.63].forEach((hz, j) => {
          tone(hz, hz, j * 0.23, 0.64, 0.14);
          tone(hz * 2, hz * 2, j * 0.23, 0.35, 0.043);
        });
        return notify('菁园二楼 · 钢琴小曲');
      case 'screen':
        s.channel ^= 1;
        return notify(s.channel ? '大屏幕 · 午间音乐' : '大屏幕 · 开元校园');
      case 'fan':
        s.speed = (s.speed + 1) % 3;
        tone(765, 765, 0, 0.14, 0.1);
        return notify('空调 · ' + ['关', '低风', '高风'][s.speed]);
      case 'flush':
        tone(135, 47, 0, 0.65, 0.13);
        return notify('已冲水，请到洗手台洗手');
      case 'wash':
        if (s.name.includes('镜子')) return menu(s.name, [
          ['洗手', () => notify('双手已洗净')], ['照镜子，整理仪容', () => notify('仪容整洁 · ' + recover(2))],
        ]);
        return notify('双手已洗净');
      case 'drink': return notify('已接饮用水 · ' + recover(8));
      case 'card': return notify('游戏校园卡余额 ¥' + balance());
      case 'lift': return notify('请走到电梯门前，进轿厢再选层');
      case 'stairs': {
        const q = s.q;
        const landings = w.services.filter(p => p.q === q && p.kind === s.kind);
        return menu(q.n + ' · 选择楼层', landings.map((p, i) => [
          (i + 1) + 'F' + (p === s ? ' · 本层' : '') + (q === w.courts.hall && i ? ' · 羽毛球馆' : ''),
          () => { jump(p); bell(); },
        ]));
      }
      case 'directory': {
        const items = s.q.counters.map(c => [c.point.floor + 'F · ' + c.point.name, () => jump(c.point)]);
        const waiting = w.stops.filter(p => p.directory &&
          Math.abs(p.x - s.q.x) < s.q.a && Math.abs(p.z - s.q.z) < s.q.b);
        for (const p of waiting) items.push([p.name, p.enter]);
        return menu(s.site + ' · 窗口导览', items);
      }
      case 'retail':
        return menu(s.name + ' · 游戏余额 ¥' + balance(), (s.name === '饮料冰柜' ?
          [['饮用水', 2, 8], ['饮料', 4, 12]] : [['饮用水', 2, 8], ['面包', 5, 15], ['简餐', 9, 25]])
          .map(([name, cost, amount]) => [name + '　¥' + cost, () => {
            if (!pay(cost)) return;
            bell(); notify('已购买' + name + ' · ' + recover(amount));
          }]));
      case 'book':
        if (borrowed) return menu('已借《' + borrowed + '》', [['归还', () => { borrowed = null; notify('还书成功'); }]]);
        return menu('自助借阅 · 选择图书', ['高等数学', '大学英语', '中国文学史'].map(name =>
          [name, () => { borrowed = name; bell(); notify('已借《' + name + '》，去阅览桌自习可加双倍进度'); }]));
      case 'study': return study();
      case 'class':
        return menu(s.site + ' · 课堂：x² 的导数是？', [
          ['2x', () => { studied += 3; notify('答对了，完成上课 · 学习进度 ' + studied); }],
          ['x', () => notify('再想一想，幂次要移到系数前面')], ['留在教室自习', study],
        ]);
      case 'dorm': return menu(s.site + ' · 返寝', [['上床睡觉', rest], ['书桌自习', study]]);
      case 'laundry': return notify('衣服已收好 · ' + recover(4));
      case 'bath': return notify('洗浴结束 · ' + recover(35));
      case 'clinic':
        if (clinic?.site === s.site) return menu('模拟挂号单 #' + clinic.number, [
          ['完成就诊', () => { clinic = null; notify('就诊完成 · ' + recover(100)); }],
          ['取消挂号', () => { clinic = null; notify('已取消挂号'); }],
        ]);
        return menu(s.site + ' · 模拟挂号', ['普通门诊', '运动康复'].map(dept =>
          [dept, () => { clinic = { site: s.site, number: ++registration }; notify(dept + ' #' + registration + ' · 按 E 完成就诊'); }]));
      case 'gym': return notify('完成热身训练 · ' + recover(12));
      case 'lecture': studied += 2; return notify('已听完讲座 · 学习进度 ' + studied);
      case 'checkin':
      case 'stamp': return visit(s);
      case 'notice': return menu(s.site + ' · 楼内导览', [[s.route.name, () => jump(s.route)], ['签到', () => visit(s)]]);
    }
  }
  function nearby() {
    if (P.ride || P.flying || P.swim || P.board) return null;
    const game = sport.nearby();
    if (game) return game;
    let best = null, distance = Infinity;
    for (const s of w.services) {
      if (Math.abs(P.y - s.y) > 1.7 || Math.abs(P.x - s.x) > s.radius || Math.abs(P.z - s.z) > s.radius) continue;
      const d = (P.x - s.x) ** 2 + (P.z - s.z) ** 2;
      if (d < distance && d < s.radius ** 2) { best = s; distance = d; }
    }
    if (!best) return null;
    return { name: best.name, enter: () => use(best), station: best };
  }
  function tick(dt, time) {
    sport.tick(dt, time);
    P.mealPose = tray.visible = !!serving && !P.ride && !P.flying && !P.swim && !P.hoopPose && !P.racketPose;
    if (!tray.visible) return;
    dish.visible = !serving.empty;
    tray.rotation.y = P.yaw;
    tray.position.set(P.x + 0.48 * Math.sin(P.yaw), P.y + 1.01, P.z + 0.48 * Math.cos(P.yaw));
  }
  return { places, nearby, tick };
}
