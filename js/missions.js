import { T, group, box, sign } from './kit.js';
import { person } from './people.js';
import { vehicle, seated, animate } from './vehicles.js';
import { bell, tone, speak } from './sound.js';
import { extraCourses } from './mission-routes.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const names = ['早八生死 90 秒', '开元跑腿外卖之王', '琴湖 & 广场竞速赛', '开元风云人物'];
const prizes = [90, 180, 260, 320];
const saveKey='kaiyuan.missions.v2';

function courses(w,progress) {
  const {outline,north}=w.flagRing;
  const onRing=(side,a)=>outline(side*a/(2*Math.PI));
  const zone = (name) => w.zones.find((q) => q.n === name);
  const shop = (pattern) => w.stops.find((s) => pattern.test(s.name));
  const stop = (name, x, z, radius = 4, y = w.bridgeHeight(x, z)) => ({ name, x, z, radius, y });
  const door = (site, name, offset = 5) => {
    const q = zone(site);
    return stop(name, q.x, q.z - q.b - offset);
  };
  const ice = shop(/^菁园12号楼.*蜜雪冰城/), tea = shop(/^美子[の的]茶$/);
  const main = zone('会议中心');
  const lift = w.lift;
  const platform=zone('公教2号楼').platform2;
  const earlyClass=zone('公教1号楼').classrooms?.find(r=>r.floor===2&&r.roomU>8);
  const starts = [
    stop(names[0], -8, 396, 2.5),
    stop(names[1], ice.x, ice.z - 7, 2.5),
    stop(names[2], ...onRing(-1,0), 2.5),
    stop(names[3], ...main.outside(-6.5, 15), 2.5),
  ];
  starts.forEach((q, i) => { q.index = i + 1; q.yaw = [0, 0, -Math.PI / 2, main.yaw][i]; });
  const arc=n=>stop('沿旗杆环道绕行',...onRing(n<8?-1:1,(n<8?n:16-n)*Math.PI/8));
  const routes = [
    [
      stop('骑车穿过国旗广场北侧', ...north[0], 7),
      stop('沿西侧道路南行', ...onRing(-1,Math.PI/2), 7),
      stop('在公教2号楼门前按 F 下车', -286, 691, 7),
      stop('走步梯到公教2号楼二楼平台', platform?.x??-286, platform?.z??711, 2.2, platform?.y??5),
      stop('过东侧连廊，在 T 字口向北转', -230, 708, 3, zone('公教2号楼').y+4),
      stop('走进公教1号楼二楼教室', earlyClass?.spot.x??-163, earlyClass?.spot.z??660, 1.7, earlyClass?.spot.y??5),
    ],
    [
      stop('取饮品 · 菁园12号楼蜜雪冰城', ice.x, ice.z, 3.2),
      door('菁园8号楼', '送达 · 菁园8号楼'),
      door('菁园餐厅', '取阿姨的盒饭 · 菁园餐厅门前', 6.5),
      door('嘉园9号楼', '送达 · 嘉园9号楼'),
      stop('取饮品 · 乾园美子的茶', tea.x, tea.z + 1, 3.2),
      door('乾园9号楼', '送达 · 乾园9号楼', 7),
    ],
    [
      ...[1, 2, 3, 4, 5, 6, 7].map(arc),
      stop('沿湖折返', -60, 412), stop('沿湖折返', -88, 369),
      stop('沿湖折返', -52, 369), stop('沿湖折返', -12, 369),
      stop('折向国旗广场', 12, 386), stop('折向国旗广场', ...north[1]), stop('进入东弯', ...outline(7/16), 6),
      ...[10, 11, 12, 13, 14, 15, 16].map(arc),
    ],
    [
      stop('国旗广场 · 北侧', ...north[0], 6),
      stop('世纪广场 · 大鼎', 0, w.dingZ - 18, 6),
      stop('图书馆直梯 · 乘至 5 楼，出电梯', lift.x, lift.z - 5, 2.5, (lift.floors - 1) * lift.step),
      stop('穿过小北门，前往龙翔街', -526, 70, 5),
    ],
  ];
  starts.forEach((q,i)=>Object.assign(q,{id:'legacy-'+(i+1),prize:prizes[i]}));
  for(const plan of extraCourses(w,progress)) {
    starts.push({...plan.start,index:starts.length+1,yaw:plan.yaw??0,
      name:plan.name,id:plan.id,prize:plan.prize,race:!!plan.race});
    routes.push(plan.route);
  }
  return {starts,routes};
}

function notice(hud) {
  const panel = document.createElement('div'), success = document.createElement('div');
  panel.style.cssText = 'position:absolute;top:clamp(61px,9vh,88px);left:20px;max-width:56%;' +
    'background:#112744e8;border-left:4px solid #ffc944;border-radius:12px;padding:9px 14px;' +
    'font:600 clamp(12px,1vw,16px)/1.65 Microsoft YaHei,sans-serif;color:white;white-space:pre-line;';
  success.style.cssText = 'position:absolute;top:49%;left:50%;transform:translate(-50%,-50%);' +
    'text-align:center;color:#ffd361;font:1000 clamp(22px,4.7vw,93px)/1.2 Arial,sans-serif;' +
    'text-shadow:0 4px 0 #482e09,0 7px 26px #000;white-space:nowrap;pointer-events:none;';
  const prize = document.createElement('div');
  prize.style.cssText = 'font:800 clamp(14px,1.8vw,30px)/2 Microsoft YaHei,sans-serif;color:#fff5cd;';
  success.append('MISSION PASSED · 任务完成', prize);
  panel.hidden = success.hidden = true;
  hud.append(panel, success);
  return { panel, success, prize };
}

// Rivals ride the same ordered gates as the player. Distances are along each leg
// (not a wall-clock win timer); the small lateral offsets give them separate lanes.
function raceTeam(w, models, start, route) {
  const points = [start, ...route], split = [0];
  for (let i = 1; i < points.length; i++) split.push(split[i - 1] + distance(points[i], points[i - 1]));
  const riders = [0xd84a46, 0x41bb96, 0x374eab].map((color, i) => {
    const female = i === 1;
    return { v: vehicle(w.scene, 'ev', color, 801 + i), pace: [6.8, 6.5, 6.2][i],
      a: person(w.scene, models[+female], female ? 1.68 : 1.76, { female, outfit: i + 1 }) };
  });
  function reset() {
    for (const r of riders) {
      r.v.root.visible = r.a.root.visible = false;
      r.s = 0;
      r.leg = 1;
    }
  }
  reset();
  function advance(P, dt, time, index) {
    let rank = 1;
    const progress = Math.max(split[index], split[index + 1] - distance(P, points[index + 1]));
    riders.forEach((r, i) => {
      r.s = Math.min(split.at(-1), r.s + dt * r.pace);
      if (r.s > progress) rank++;
      while (r.leg < route.length && r.s >= split[r.leg]) r.leg++;
      const from = points[r.leg - 1], to = points[r.leg];
      const yaw = Math.atan2(to.x - from.x, to.z - from.z), d = r.s - split[r.leg - 1];
      const lane = [-1.8, -0.56, 0.7][i];
      const x = from.x + d * Math.sin(yaw) + lane * Math.cos(yaw);
      const z = from.z + d * Math.cos(yaw) - lane * Math.sin(yaw);
      r.v.root.position.set(x, w.bridgeHeight(x, z) + 0.055, z);
      r.v.root.rotation.set(0, yaw, 0, 'YXZ');
      r.v.root.visible = r.a.root.visible = distance(P, r.v.root.position) < 130;
      if (r.v.root.visible) {
        animate(r.v, dt * r.pace);
        seated(r.a, r.v, time);
      }
    });
    return { rank, lost: riders.some((r) => r.s >= split.at(-1)) };
  }
  return { reset, advance };
}

export function missions(w,P,models,fleet,hud,notify,credit,progress) {
  const {starts,routes}=courses(w,progress);
  const { panel, success, prize } = notice(hud);
  // Only the current objective is visible, with two flags framing the checkpoint.
  const flags=group(w.scene);
  for(const side of [-1,1]){
    const post=group(flags);
    box(post,0x18394b,0,1.25,0,.08,2.5,.08);
    box(post,0x18bca8,0,1.88,0,.32,1.32,.12);
    box(post,0xf3fffa,0,2.35,0,.33,.14,.13);
    box(post,0xf3fffa,0,1.41,0,.33,.14,.13);
    post.userData.side=side;
  }
  flags.visible=false;
  let active=0, step=0, timer=0, target, finishAt=0, team, racing=false, rank=1, lap=0, splits=[];
  const bikes = [];
  let completed = 0;
  try{completed=Number(localStorage.getItem(saveKey)??localStorage.getItem('kaiyuan.missions.v1'))&4095;}catch{}
  starts.forEach((q,i)=>{if(completed&(1<<i)) progress.note('mission',q.id);});
  function bike(i) {
    // One registered event scooter per start; no duplicates for retries.
    let v = bikes[i];
    if (v && v === fleet.active) return;
    if (!v || !fleet.list.includes(v)) {
      v=vehicle(w.scene,'ev',[0x377cd6,0xff8556,0x079778,0xffbf24][i%4],900+i);
      bikes[i] = v;
      fleet.list.push(v);
      if (i === 3) {
        Object.assign(v, { name: '限定 · 金翼电驴', max: 18.6, normal: 15.2, accel: 7.6 });
        for (const side of [-1, 1])
          box(v.root, 0x1a3048, side * 0.224, 0.51, -0.34, 0.042, 0.089, 0.51).rotation.x = 0.23;
        sign(v.root, '金 翼', 0, 0.7, -0.89, 0.32, 0.12, '#ffec8c', '#12314b', Math.PI);
      }
    }
    const q=starts[i===3?2:i], side=i<2?1.48:0;
    let x=q.x+side,z=q.z+(i===3?4.4:i===2?1.52:0);
    if(q.race){
      for(const k of [1,-1,1.42,-1.42]){
        const X=q.x+2.04*k*Math.cos(q.yaw),Z=q.z-2.04*k*Math.sin(q.yaw);
        if(!w.solid(X,Z,.55,false,w.bridgeHeight(X,Z))&&w.lake(X,Z)==null){x=X;z=Z;break;}
      }
    }
    v.root.visible = true;
    v.root.position.set(x, w.bridgeHeight(x, z) + 0.055, z);
    v.root.rotation.set(0, q.yaw, 0, 'YXZ');
    v.spawn = v.root.position.clone();
    v.homeYaw = q.yaw;
    v.energy = 100;
    v.steer = v.lean = 0;
  }
  if (completed & 4) bike(3);
  const title = document.createElement('span');
  title.textContent = '开元风云人物';
  title.hidden = !(completed & 8);
  document.getElementById('place').append(title);
  w.missionPins = [];
  const inside = (q) => distance(P, q) <= q.radius && Math.abs(P.y - q.y) < 1.35;
  function aim() {
    const route = routes[active - 1];
    target = route[step];
    w.missionPins = [{ ...target, active: true, index: step + 1 }];
    const last=step?route[step-1]:starts[active-1];
    flags.position.set(target.x,target.y,target.z);
    flags.rotation.y=Math.atan2(target.x-last.x,target.z-last.z);
    for(const post of flags.children)post.position.x=post.userData.side*target.radius;
    flags.visible=true;
  }
  function accept(q) {
    if(active||!starts.includes(q)||distance(P,q)>6||P.board||P.flying)return false;
    active = q.index;
    step = 0;
    timer=([90,480][active-1]??0);
    lap=0;splits=[];
    rank = 1;
    racing = false;
    success.hidden = true;
    if((active<=3||q.race)&&!P.ride)bike(active-1);
    if (active === 3) team ??= raceTeam(w, models, starts[2], routes[2]);
    aim();
    bell();
    if (active === 4) {
      const line = '有四个地方，看看你能不能找齐！';
      notify('校长：' + line, 2);
      speak(line);
    } else notify('已接取 · ' + q.name + '　Esc 可退出', 2);
    return true;
  }
  function end(message) {
    if (!active) return;
    active = 0;
    target = null;
    team?.reset();
    panel.hidden = true;
    flags.visible=false;
    w.missionPins = [];
    if (message) notify(message, 3.5);
  }
  function pass(t) {
    const q=starts[active-1],amount=q.prize;
    const isNew=(completed&(1<<(active-1)))===0;
    completed|=1<<(active-1);
    progress.note('mission',q.id);
    if(q.id==='library-five')progress.note('library5');
    const pb=q.race&&progress.record(q.id,lap,splits);
    try { localStorage.setItem(saveKey, String(completed)); } catch {}
    if(isNew||active<=4) credit(amount);
    if (active === 3) bike(3);
    title.hidden = !(completed & 8);
    prize.textContent=(isNew||active<=4?'校园币 +'+amount:'已记录重跑')+
      (q.race?'　'+progress.clock(lap)+(pb?' · 新个人最佳':' · 见本机成绩') :
      active===3?'　解锁限定金翼电驴 · 广场起点旁':active===4?'　称号解锁 · 开元风云人物':'');
    success.hidden = false;
    finishAt = t + 4;
    [392, 494, 587, 784, 988, 1175].forEach((f, i) => {
      tone(f, f * 1.002, i * 0.098, i < 5 ? 0.28 : 0.85, 0.13);
      tone(f / 2, f / 2, i * 0.098, 0.33, 0.08);
    });
    end();
  }
  function requirement() {
    const kind = P.ride ? fleet.active?.kind : '';
    if (active === 1) {
      if (step < 2 && !kind) return '先按 F 上车';
      if (step >= 2 && kind) return step === 2 ? '骑到楼前按 F 下车' : '按 F 下车步行';
    }
    if (active === 2 && !['ev', 'parcel'].includes(kind)) return '按 F 骑私人电驴或快递三轮';
    if (active === 3 && kind !== 'ev') return '按 F 骑电驴';
    if (active === 3 && !racing) return '骑到起点发车';
    if(starts[active-1].race) {
      if(kind!=='ev'||P.passenger) return '请骑电驴，副座不可比赛';
      if(!racing) return '骑到起点才开始计时';
    } else if(active>=5&&kind) return '请下车步行';
    return target?.rule?.()||'';
  }
  function tick(dt, time) {
    if (time >= finishAt) success.hidden = true;
    if(!active)return;
    const q=starts[active-1];
    if(P.flying)return end('飞行巡查不计入任务，从暂停菜单可重试。');
    if(q.race&&!racing&&P.ride&&!P.passenger&&!P.board&&fleet.active?.kind==='ev'&&distance(P,q)<5.5){
      racing=true;notify('已发车 · 按顺序经过每道计时门',2.05);
    }
    if(q.race&&racing) lap+=dt;
    if (timer > 0 && (timer -= dt) <= 0)
      return end(active === 1 ? '老师已经点完名啦！从暂停菜单可重试。' : '订单超时，从暂停菜单可重试。');
    if (active === 3) {
      if (!racing && P.ride && !P.board && fleet.active?.kind === 'ev' && distance(P, starts[2]) < 5) {
        racing = true;
        notify('发车！按顺序通过计时门，争取第一。', 1.6);
      }
      const result = team.advance(P, racing ? dt : 0, time, step);
      if (result.lost) return end('被同学抢先冲线了，回起点再来！');
      rank = result.rank;
    }
    if (!requirement() && !P.board && !P.air && !P.swim && inside(target)) {
      if (active === 2) {
        if (step % 2 === 0) {
          if (fleet.active.kind === 'ev') fleet.active.energy = 100;
          notify(step === 2 ? '盒饭装好，趁热送！' : '饮品取到啦，别洒了！', 2);
        } else notify('订单已送达！', 1.5);
      }
      if(q.race)splits.push(lap);
      if (++step === routes[active - 1].length) return pass(time);
      aim();
      bell();
    }
    const extra=q.race&&racing?'　'+progress.clock(lap):timer>0?'　'+Math.ceil(timer)+' 秒':active===3?'　第 '+rank+'/4 名':'';
    const hint=requirement();
    const caption=q.name+ '　' + step + '/' + routes[active - 1].length + extra +
      '\n' + (hint ? hint + ' · ' : '') + target.name + '　' + Math.ceil(distance(P, target)) + ' m';
    panel.hidden = false;
    if (panel.textContent !== caption) panel.textContent = caption;
  }
  return {
    starts,routes,tick,accept,
    get target(){return target;},
    get step(){return step;},
    get completed(){return completed;},
    get active(){return active;},
    get timed(){return !!active&&(active<=3||!!starts[active-1].race);},
    cancel() { end('已退出任务，可随时在「玩法比赛」中重新开始。'); },
  };
}
