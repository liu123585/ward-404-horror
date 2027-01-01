import {masonry} from './breach.js';
import {campusPhone} from './campus-phone.js';
import {updateConsole} from './coachwork.js';
import {labDesktop} from './lab-desktop.js';
import {roadFeedback} from './road-feedback.js';
let roadFx;
import {campusLight} from './campus-light.js';
let relight;
import { campusPets } from './campus-pets.js';
let pets;
const movingRoofs=new Set();
import { traversal } from './traversal.js';
let powers;
import { mapSaves } from './map-saves.js';
let saves;
import { contactSide, travelPhase, gaitStyle } from './character-gait.js';
import {attachAtlas} from './atlas-controls.js';
import { takeEscalator } from './portals.js';
import { libraryFloors } from './campus-detail.js';
import { watchCampus } from './district.js';
import { nearbyLift } from './lifts.js';
import { boardingPose } from './boarding.js';
import { treesReady } from './landscape.js';
import { fleet } from './fleet.js';
import { seated, animateRoof } from './vehicles.js';
import { campusAction } from './campus-action.js';
import { firstPersonHands } from './first-person.js';
import { T, sky, clamp, box, bake, isIOS, asset } from './kit.js';
import { readTerrain } from './terrain.js';
import { Campus } from './world.js';
import { cast, walkers } from './people.js';
import { classroomLife } from './class-seats.js';
import { classroomSession } from './classroom-session.js';
import { campusLife, dressingRoom } from './campus-life.js';
import { missions } from './missions.js';
import { campusProgress } from './campus-progress.js';
import { services } from './services.js';
import * as sound from './sound.js';
import { activity } from './play.js';
import { inspection } from './inspection.js';
import { STUNTS, playerStunts, stuntWheel, safeStuntState, stuntRoom } from './stunts.js';
import { campusWeather } from './campus-weather.js';
import { campusTour } from './campus-tour.js';
import { campusCompanion } from './campus-companion.js';
import { sightseeingHeli } from './sightseeing-heli.js';
let game,wardrobe,staff,tasks,flight,progress,weather,tour,companion,heli;
import { guide,fromAtlas } from './guide.js';
const $ = (id) => document.getElementById(id),
  app = $('app'),
  canvas = $('world'),
  hud = $('hud'),
  home = $('home'),
  panel = $('panel');
const mobile = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints>0 && matchMedia('(pointer:coarse) and (hover:none)').matches);
document.querySelectorAll('.touch').forEach(el=>el.remove());
document.body.classList.toggle('mobile', mobile);
$('apple').hidden=true;
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: isIOS ? 'default' : 'high-performance',
});
// Keep bright stone and window highlights from clipping to flat white.
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = .96;
renderer.shadowMap.enabled = !isIOS;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(59, 1, 0.08, isIOS ? 650 : 900);
camera.rotation.order = 'YXZ';
import {optics} from './optics.js';
const opticsKY=optics(renderer,scene,camera,mobile);
const viewHands=firstPersonHands(scene,camera);
const sun = sky(scene, mobile, opticsKY.preset),
  P = { y: 0, vy: 0, x: -8.5, z: -49, yaw: 0, speed: 0, ride: false },
  keys = new Set();
let world,
  facilities,
  self,
  traffic,
  crowd, classroomPeople, classroom,
  drawMap,
  mode = 'home',
  playing = false,
  panelFrom = 'home',
  force = false,
  turned = false,
  time = 0,
  step = 0;
let firstPerson=false;
const gear=campusAction(scene,camera,hud,notify);
const mobileGuns=[0,1,2,4,5,6];
const ridingArmed=()=>P.ride&&(P.passenger||['moto','cycle','ev','parcel'].includes(traffic.active?.kind));
const sideView=()=>!P.ride||P.board||orbit?0:keys.has('KeyE')?(keys.has('KeyQ')?2:1):keys.has('KeyQ')?-1:0;
let sideSince=0,lastSide=0;
const canEquip=()=>mode==='play'&&(!P.ride||ridingArmed())&&!P.board&&!P.seat&&!P.chargeUse&&!P.washUse&&
  (!P.tether||P.tether.hook)&&!P.swim&&!P.heli&&!flight?.landing&&!P.escalator&&!P.drinkPose?.show&&!P.mealPose&&!companion?.inMatch&&
  !actWheel.visible&&!stunts.active;
function endExpression(){
  P.expression?.stop();P.expression=null;
}
function laugh(){
  if(!canEquip()||P.flying||P.air||P.climb||P.punch)return;
  endExpression();
  if(gear.slot)equipment(0);
  P.expression=sound.expression(self.look.outfit);
}
let aiming=false;
function sightActive(){return aiming && !!gear.optic && !orbit && !P.heli;}
function opticHint(){
  return gear.optic?'　右键 '+(aiming?'关镜':'开镜')+'（'+(gear.optic<2?'红点':gear.optic+'×')+'）':'';
}
function equipment(n,delta=0){
  if(n!==0&&!canEquip())return;
  P.weaponPose=null;
  const previousSlot=gear.slot;
  if(P.ride&&n!==0){
    if(delta)n=mobileGuns[(mobileGuns.indexOf(previousSlot)+Math.sign(delta)+mobileGuns.length)%mobileGuns.length];
    if(!mobileGuns.includes(n))return;
    delta=0;
  }
  firstPerson=delta?gear.wheel(delta,firstPerson):gear.select(n,firstPerson);
  if(previousSlot===7&&gear.slot!==7&&powers?.busy)powers.release();
  if(previousSlot!==gear.slot||!gear.optic)aiming=false;

}
canvas.addEventListener('wheel',e=>{
  if(mode==='play'&&P.seat?.kind==='classSeat'&&!e.ctrlKey&&e.deltaY){
    e.preventDefault();
    classroom?.scroll(e.deltaY);
    return;
  }
  if(orbit||!canEquip()||e.ctrlKey||!e.deltaY)return;
  e.preventDefault();equipment(null,e.deltaMode===0?e.deltaY:Math.sign(e.deltaY)*100);
},{passive:false});
function releaseAction(e){
  if(e.type==='pointerup'&&e.button!==0&&powers?.busy)return;
  if(powers?.busy)e.type==='pointerup'?powers.letGo():powers.release();
  gear.release();
}
window.addEventListener('pointerup',releaseAction);
window.addEventListener('pointercancel',releaseAction);
let view = 0.138,
  pitch = -0.071,
  near,
  cash = 100,
  until = 0,
  latest = 0,
  ratio = opticsKY.cap(),
  lastView = 0,
  quality = 0, steadyFrames=0, qualityCooldown=0;
const stunts = playerStunts({
  start:def=>sound.stuntSound(def),
  finish:def=>{
    const clap=sound.stuntSound(def,true),cheer=sound.stuntCheer();
    return ()=>{clap?.();cheer?.();};
  },
},scene);
const actWheel = stuntWheel(hud,{keyLabels,
  choices:[...STUNTS,{id:'laugh',title:'捧腹大笑'}],
  rotated:()=>turned,
  begin(){
    if(mode!=='play')return false;
    if(P.washUse||!safeStuntState(P,time)){notify('请先站稳，再打开动作轮盘');return false;}
    if(gear.slot)equipment(0);
    endExpression();stunts.stop();resetInputs();return true;
  },
  choose(def){
    if(mode!=='play')return;
    if(def.id==='laugh')return laugh();
    if(!safeStuntState(P,time)){notify('先站稳，再做动作');return;}
    if(!stuntRoom(world,P,def.room)){
      notify('这里空间不够，请到平坦空地再试');return;
    }
    P.vx=P.vz=P.windup=0;
    P.serviceUse=null;
    stunts.start(def);
    notify(def.title+(def.sub?' · '+def.sub:''),Math.min(2,def.seconds));
  },
});
const spots = [
  { name: '开元北门', x: -8.5, z: -49, yaw: 0 },
  { name: '开元图书馆', x: -42, z: 14, yaw: -0.78 },
  { name: '太学桥', x: -12, z: 246, yaw: 0 },

  { name: '公教楼群', x: -181, z: 621, yaw: 0 },
  { name: '工科楼群', x: 367, z: 613, yaw: 0 },
  { name: '嘉园餐厅', x: -668, z: 444, yaw: 0 },
  { name: '菁园餐厅', x: -680, z: 717, yaw: 0 },
  { name: '乾园餐厅', x: 539, z: 823, yaw: 0 },
  { name: '菁园12号楼', x: -349, z: 1261, yaw: 0 },
  { name: '西侧步行拱桥', x: -365, z: 683, yaw: -Math.PI / 2 },
];
const distance = (a, b = P) => Math.hypot(a.x - b.x, a.z - b.z);
function resize() {
  ratio=Math.min(ratio,opticsKY.cap());
  turned = mobile && force && innerHeight > innerWidth;
  const w = turned ? innerHeight : innerWidth,
    h = turned ? innerWidth : innerHeight;
  app.classList.toggle('rotate', turned);
  app.style.width = w + 'px';
  app.style.height = h + 'px';
  if (!w || !h) return;
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (mode === 'pause') renderer.render(scene, camera);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();
function notify(msg, duration = 3) {
  $('toast').textContent = typeof msg==='string'?keyLabels(msg):msg;
  $('toast').hidden = false;
  until = time + duration;
}
// Hold Alt to orbit. Steering and movement must continue in the original reference frame.
let orbit = null;
function endOrbit() {
  if (!orbit) return;
  view = orbit.view;
  pitch = orbit.pitch;
  orbit = null;
  lastView = time;
}
function resetInputs() {
  aiming=false;
  powers?.release();gear.release();
  endOrbit();
  keys.clear();
  hud.classList.remove('details');
}
function lock() {
  if (!mobile && document.pointerLockElement !== canvas)
    try {
      canvas.requestPointerLock?.()?.catch(() => notify('按住鼠标拖动视角，单击画面重新锁定'));
    } catch {}
}
function play() {
  sound.prepareStunts(STUNTS);
  if (!world || !self) return;
  latest = 0;
  sound.enable();
  document.activeElement?.blur();

  playing = true;
  mode = 'play';
  panel.hidden = home.hidden = true;
  hud.hidden = false;
  resetInputs();
  lock();
}
function openPanel(kind, title) {
  endExpression();
  socialWheel?.close(false);
  if(gear.slot)equipment(0);
  classroom?.pause();
  actWheel.close(false);
  if(stunts.active&&self){
    self.root.rotation.set(0,P.yaw,0,'YXZ');
    self.root.position.set(P.x,P.y+.057,P.z);
    self.pose(step,false,false,P,time);
  }
  stunts.stop();
  if (mode === 'home' || mode === 'play') panelFrom = mode;
  mode = kind;
  panel.dataset.kind = kind;
  sound.rainfall('off');
  sound.roadNoise();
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
function option(s, fn, parent = $('options')) {
  let b = document.createElement('button');
  b.textContent = s;
  b.onclick = fn;
  parent.append(b);
  return b;
}
function showChallenges(){
  openPanel('progress','玩法比赛 · '+progress.state.finished.size+'/12');
  const nav=document.createElement('nav');nav.className='progress-nav';$('options').append(nav);
  option('校园成就',()=>progress.show('awards'),nav);
  option('三园成绩',()=>progress.show('times'),nav);
  option('继续漫游',play,nav);
  const grid=document.createElement('section');grid.className='progress-entries';$('options').append(grid);
  for(const q of tasks.starts) {
    const done=(tasks.completed&(1<<(q.index-1)))!==0;
    option((done?'✓　':'○　')+String(q.index).padStart(2,'0')+'　'+q.name,()=>{
      if(tasks.active===q.index)return play();
      if(tasks.active)tasks.cancel();
      jump(q);
      if(!tasks.accept(q))return notify('起点暂时不可用，请重新选择比赛');
      if(q.index===4){
        const host=staff.stations.find(p=>p.role==='president'&&p.site.includes('会议'));
        if(host)Object.assign(host,{talkStart:time,talk:time+3,line:2});
      }
      latest=0;
    },grid);
  }
}
function saveBalance(delta=0){
  cash=Math.min(999999,Math.max(0,cash+delta));
  $('cash').textContent='¥ '+cash;
  try {localStorage.setItem('kaiyuan.balance.v1',String(cash));}catch{}
}
function pause() {
  if (mode !== 'play') return;
  traffic.cancelChargeUse();
  facilities?.wash?.cancel();
  openPanel('pause','开元风云');
  wardrobe.menu($('options'), (actor) => {
    if(P.jet&&P.flying&&actor.look.outfit!==21&&!flight.landing)flight.toggle();
    self = actor;
    stunts.prepare(self,renderer,camera);
    if (P.board) boardingPose(self, P, P.board, time);
    else if (P.ride) seated(self, traffic.active, time);
    else self.pose(step, false, P.gait > .01, P, time);
    if(firstPerson)follow(P.y,P.ride?1:0,traffic.active);
    renderer.render(scene, camera);
  });
  const links = document.createElement('nav');
  links.setAttribute('aria-label', '游戏功能');
  $('options').append(links);
  const link = (label, fn) => option(label, fn, links);
  link('继续漫游', play);
  if(!mobile)link(screenLabel()+' · Alt + Enter',toggleScreen).dataset.screen='';
  link('校园手机',openPhone);
  link('天气、昼夜与光影', environmentMenu);
  link('键位设置',showControls);
  if(saves)link(saves.tag(),saves.menu);
  link('校园地图',showMap);
  link('校园成就 / 比赛成绩',()=>progress.show());
  link('玩法比赛',showChallenges);
  link('回到北门', () => jump(spots[0]));
  link('回到首页', () => {
    flight.stop();
    pitch = clamp(pitch, -.91, .57);
    tasks.cancel();
    panel.hidden = true;
    mode = 'home';
    home.hidden = false;
    playing = false;
  });
  link(tour.state().complete?'开元环游 · 已完成':tour.state().active?'暂停开元环游':'开始 / 继续开元环游',()=>{tour.toggle();play();});
  const help=document.createElement('p');help.className='campus-keys';
  help.textContent=keyLabels('Tab 操作　·　M 地图　·　F 上下车　·　V 视角　·　X 动作');
  $('options').append(help);
  link(P.heli?'阿帕奇 006 · 自动降落':'阿帕奇 006 · 起飞',()=>{play();toggleHeli();});
  if (tasks.active) link('退出当前任务', () => { tasks.cancel(); play(); });
}
function jump(s) {
  endExpression();
  powers?.release();P.jet=false;
  classroom?.reset();
  tour?.relocated();
  companion?.clear();
  facilities?.wash?.cancel();
  P.serviceUse=null;
  actWheel.close(false);
  stunts.stop();
  facilities?.stand();
  P.seat=null; // relocation never leaves a failed stand attached to an old chair
  P.escalator=null;
  const b=world.boyuan;
  const blocked=b&&!world.masonry?.collapsed(b.x,b.z)&&!world.visitPass&&Math.abs(s.x-b.x)<b.a&&Math.abs(s.z-b.z)<b.b;
  if(blocked) s=b.gate;
  flight.stop();
  if (tasks.timed) tasks.cancel();
  near = null;
  const y = s.poi?.zone === 'underground' ? world.marketY - 4.32 : s.y;
  const [x, z] = safe(s.x, s.z, 0.7, y);
  P.y = y ?? world.bridgeHeight(x, z);
  P.vx = P.vz = P.windup = P.vy = 0;
  P.swimBlend = 0;
  P.climb = null;
  P.gait = 0;
  P.jumpStart=null;P.landingForce=0;
  P.swim = P.air = false;
  P.carTop = null;
  P.propTop = null;
  P.roofHop = 0;
  traffic.leave();
  self.root.visible = true;
  Object.assign(P, { x, z, yaw: s.yaw || 0, speed: 0, ride: false });
  view = P.yaw;
  pitch = s.name === '国旗广场' ? .155 : s === spots[1] ? 0.096 : -0.073;

  play();
  $('toast').hidden = true;
  until = 0;
  if(blocked) notify('保安：同学，请在门口按 E 登记。');
}
function safe(x, z, r = 0.7, y) {
  for (let i = 0; i < 48; i++)
    for (let k = 0; k < 12; k++) {
      let a = x + i * Math.cos(k * 0.524),
        b = z + i * Math.sin(k * 0.524);
      if (!world.solid(a, b, r, false, y) && (!world.lake(a, b) || world.deck(a, b) != null)) return [a, b];
    }
  return [P.x, P.z];
}
let atlasView,atlasSelection=null;
function redrawAtlas() {
  drawMap?.($('atlas'),P,true,atlasSelection,atlasView?.state);
}
function shopDirectory() {
  atlasView=attachAtlas($('atlas'),{in:$('atlasIn'),out:$('atlasOut'),reset:$('atlasReset')},redrawAtlas,(u,v)=>{
    const {x,z}=fromAtlas(u,v);
    for(let r=0;r<=60;r+=1){
      const count=r?24:1;
      for(let i=0;i<count;i++){
        const a=x+r*Math.cos(i*Math.PI/12),b=z+r*Math.sin(i*Math.PI/12);
        const y=world.bridgeHeight(a,b);
        if(!Number.isFinite(y)||world.solid(a,b,.7,false,y)||
          (world.lake(a,b)!=null&&world.deck(a,b,y)==null)||world.footTraffic?.(a,b,y,.6))continue;
        jump({x:a,z:b,y,yaw:view});
        return;
      }
    }
    notify('附近没有安全落脚点，请点选道路或空地。');
  });
  const places = $('places'),
    field = $('placeSearch'),
    defaults = [...places.children];
  const zones = {
    jing: '菁园',
    jia: '嘉园',
    qian: '乾园',
    street: '龙翔街',
    tea: '乾园地面',
    underground: '乾园地下街 B1',
    second: '菁园餐厅',
  };
  const normalize = (s) => s.toLowerCase()
    .replace(/公教([一二三四五])区/g,(_,n)=>'公教'+('一二三四五'.indexOf(n)+1)+'号楼')
    .replace(/s[-－]301/g,'s301').replace(/龙祥/g, '龙翔').replace(/の/g, '的').replace(/\s+/g, '');
  const shops = world.stops
    .filter((s) => s.poi)
    .map((stop) => {
      const p = stop.poi,
        zone = zones[p.zone];
      const b = document.createElement('button');
      b.className = 'shopResult';
      b.textContent = p.name;
      const caption = document.createElement('small');
      caption.textContent=stop.service?.kind==='optics'?'游戏试镜':
        (stop.directory?'前往商户导览':zone)+
        (stop.number?' · '+stop.number+'号（项目POI）':'')+' · '+
        (p.source==='OSM'?'原地图点位':p.hours||'高德未提供营业时间');
      b.append(caption);
      b.title = p.address || zone;
      b.onfocus = b.onmouseenter = () => {atlasSelection=p;redrawAtlas();};
      b.onclick = () => jump(stop);
      return {
        b,
        match: normalize([zone, p.name, stop.name, p.address, stop.service?.name,
          ...(stop.service?.store?.dishes || [])].join(' ')),
        title: normalize(p.name),
      };
    });
  // Supplement the AMap index with campus-source windows and floor facilities.
  // Never pretend a dish or a simulated counter is a registered business.
  for (const s of world.services) {
    if (!s.floor || !['food', 'return', 'flush', 'wash', 'directory', 'drink', 'lift'].includes(s.kind)) continue;
    if (world.stops.some(stop => stop.service === s)) continue;
    const tag = s.site + ' ' + s.floor + 'F';
    const label = s.kind === 'flush' ? s.name.slice(0, 4) + ' · 入口' : s.name.replace(' · 选餐', '');
    const b = document.createElement('button');
    b.className = 'shopResult';
    b.textContent = label;
    const caption = document.createElement('small');
    caption.textContent = tag + (s.store?.firstPhoto ? ' · 一楼实拍' + (s.store.kind==='west'?' / 西侧':s.store.kind==='east'?' / 东侧':' / 店面') : s.store?.photo ? ' · 实拍店招' : s.store?.category ? ' · 游戏菜品区' : '');
    b.append(caption);
    const academic=s.kind==='flush'?(world.academicToilets??[]).find(t=>t.site===s.site&&t.floor===s.floor&&Math.abs(t.fx-s.x)<.025&&Math.abs(t.fz-s.z)<.025):null;
    const target=academic?{x:academic.outX,y:s.y,z:academic.outZ,yaw:academic.yaw}:
      s.kind==='flush'?{x:s.x,z:s.z+6.7,y:s.y,yaw:Math.PI}:s;
    b.onclick = () => jump(target);
    const terms = [tag, label, s.kind === 'flush' ? '厕所' : '', s.kind === 'drink' ? '饮水机' : '', ...(s.store?.dishes || [])];
    shops.push({ b, match: normalize(terms.join(' ')), title: normalize(label) });
  }
  for (const { n, point } of world.coverage) {
    if (point?.kind !== 'stamp') continue;
    const b = document.createElement('button');
    b.className = 'shopResult';
    b.textContent = n + ' · 外部记录';
    b.onclick = () => jump(point);
    shops.push({ b, match: normalize(b.textContent), title: normalize(n) });
  }
  for(const q of [...(world.jiaCourts??[]),...(world.fields??[]).filter(f=>f.jiaVolley)]){
    if(spots.some(s=>s.name===q.n)) continue;
    const b=document.createElement('button');
    b.className='shopResult';
    b.textContent=q.n;b.onclick=()=>jump(q);
    shops.push({b,match:normalize(q.n),title:normalize(q.n)});
  }
  const classIndex=(world.classDestinations??[]).map(s=>({s,key:normalize(s.name+' 教室 课程')}));
  field.oninput = () => {
    const key = normalize(field.value);
    const list = defaults.filter((b) => normalize(b.textContent).includes(key));
    if (key) {
      const found = shops
        .filter((s) => s.match.includes(key))
        .sort((a, b) => Number(b.title.includes(key)) - Number(a.title.includes(key)));
      list.push(...found.map((s) => s.b));
      if(key.length>=2) {
        const numbered=classIndex.filter(c=>c.key.includes(key)).slice(0,40);
        for(const {s} of numbered) {
          const b=document.createElement('button');
          b.className='shopResult';
          b.textContent=s.name+' · 教室门口';
          b.onclick=()=>jump(s);
          list.push(b);
        }
      }
    }
    places.replaceChildren(...list);
    if (!list.length) places.textContent = '没有找到匹配的地点';
    places.scrollTop = 0;
    atlasSelection=null;
    redrawAtlas();
  };
}
function showMap() {
  if (!drawMap) return;
  openPanel('map', tasks.timed ? '开元校区 · 传送将退出限时任务' : '地图 · 滚轮缩放 · 拖动查看 · 点击前往 · Esc 返回');
  $('placeSearch').value = '';
  $('placeSearch').oninput();
}
function mount() {
  if (!traffic.toggle()) return;
  self.root.visible = true;

  latest = 0;
}
let socialWheel=null;
function companionMenu(event) {
  const invited=companion?.active;
  const actor=invited?.actor??near?.actor, owner=actor?.owner;
  if(!owner||owner.guard||owner.reaction||socialWheel)return false;
  const choices=invited?[
    {id:'keep',title:'继续约定'}, {id:'end',title:'取消约定'}
  ]:[
    {id:'basketball',title:'篮球单挑'}, {id:'badminton',title:'羽毛球'},
    {id:'tennis',title:'网球单打'}, {id:'dance',title:'一起跳舞'},
    {id:'follow',title:'一起同行'}, {id:'talk',title:'聊两句'}
  ];
  socialWheel=stuntWheel(hud,{keyLabels,
    choices,person:owner.name||'同学',rotated:()=>turned,
    begin(){
      // Freeze the selected actor and camera while retaining pointer lock.
      resetInputs();sound.travel(false,false,0,0);
      mode='social';return true;
    },
    finish(){socialWheel=null;mode='play';latest=0;resetInputs();},
    choose({id}){
      if(actor.owner!==owner||owner.reaction||id==='keep')return;
      if(id==='end')companion.clear('已取消约定');
      else if(id==='talk')game.talk(actor,time);
      else if(!companion.invite(actor,id))notify('这次没约成，换个位置再试');
    }
  });
  if(event?.type==='pointerdown')socialWheel.touchStart(event);
  else socialWheel.open('key');
  return true;
}
let leaveLab;
function useComputer(){
  openPanel('computer','机房电脑');
  panel.hidden=true;
  leaveLab=labDesktop(P.seat,[...spots,...(world.classDestinations??[])],()=>{
    leaveLab=null;
    closePanel();
    if(P.seat?.computer)notify('已退出电脑 · E 重新使用 · F 起身');
  });
}
function interact(event) {
  if(P.seat?.computer)return useComputer();
  if(P.board||P.chargeUse||P.washUse||P.braking||P.escalator) return;
  if(P.seat) return facilities.nearby()?.enter();
  if(companion?.inMatch){companion.action();return;}

  const outlet=traffic.extra?.();
  if(outlet&&traffic.nearest()?.charging)return outlet.enter();
  if(pets?.feed(time))return;
  if(companion?.active && near?.actor===companion.active.actor&&!P.ride&&!P.flying)return companionMenu(event);
  const vehicleAction=outlet;
  if(vehicleAction) return vehicleAction.enter();
  const L=nearbyLift(world,P);
  if (L) {
    if (P.air || L.target!==L.y) return;
    const i=L.index(P.y);
    if (!L.inside(P)) {
      L.request(i);
      facilities.gesture('button',L);
      return notify(L.levels[i]===L.y ? '门已开，请走进轿厢再选层' : '已呼叫电梯 · '+(i+1)+' F');
    }
    if (L.open<.9) return;
    openPanel('lift',L.name+' · 选择楼层');
    for (const [j,y] of L.levels.entries()) {
      const label=L===world.lift ? libraryFloors[j].label : '';
      option((j+1)+' 楼'+(j===i?' · 本层':'')+(label?' · '+label:''),()=>{
        if (i!==j) {
          P.vx=P.vz=0;
          // Face the exit so forward walks out, not into the cab's back wall.
          view=P.yaw=Math.PI;
          pitch=-.08;
          L.request(j);
          facilities.gesture('button',L);
        }
        play();
      });
    }
    return;
  }
  const record=progress.near();
  if(record) {progress.collect(record);sound.bell();latest=0;return;}
  const service = facilities.nearby();
  if (service) { service.enter(); latest = 0; if(P.seat?.computer)useComputer(); return; }
  if (near?.facility || near?.actor?.owner?.reaction) return;
  if (!near) {
    notify('走近同学或店铺再互动');
    return;
  }
  if (near.role) {
    const owner = near.actor.owner;
    if (!owner || owner.site !== near.site || distance(near) > 4.6) return;
    if (near.role === 'president' && !P.ride && owner.photoUntil > time) {
      owner.photoUntil = 0;
      snap(false, near.actor);
      return;
    }
    staff.talk(near.actor, time);
    facilities.gesture('greet',near);
    if (near.role === 'president') owner.photoUntil = time + 8;
    latest = 0;
    return;
  }
  if (near.dialog) {
    if (!near.actor.owner) return;
    if((!companion?.active||near.actor===companion.active.actor)&&companionMenu(event)) return;
    game.talk(near.actor, time);
    facilities.gesture('greet',near);
    return;
  }
  if (near.enter) {
    near.enter();
    return;
  }
  if (near.shop) {
    if (facilities.drinkShop(near,true)) return;
    if (cash < near.price) return notify('余额不足');
    sound.bell();
    saveBalance(-near.price);
    facilities.gesture(near.price?'swipe':'receive',near);
    notify(near.price ? '已购买' + near.shop + '　−¥' + near.price : '快递已取出，记得带回宿舍！');
  }
  $('cash').textContent = '¥ ' + cash;
  near = null;
}
// The real-time clock never changes when previewing either lighting preset.
let lightOverride = false, night = false, nightSeen = false;
function lighting() {
  night = lightOverride && weather?.mode!=='sunset';
  const label = night ? '夜景' : '白昼';
  $('wallClock').title = label + '，点按进入环境设置';
  $('wallClock').dataset.light = night ? 'night' : 'day';
  $('wallClock').setAttribute('aria-label', label + '，环境设置');
}
function openEnvironment(){
  if(mode==='play'){pause();environmentMenu();}
}
$('wallClock').style.cssText = 'pointer-events:auto;cursor:pointer;touch-action:manipulation';
$('wallClock').onclick = openEnvironment;
let photoURL, shotNumber = 0;
function snap(portrait = true, guest = null) {
  const oldSize = renderer.getSize(new T.Vector2()),
    old = camera.aspect;
  const c = document.createElement('canvas'),
    p = c.getContext('2d'),
    w = (c.width = portrait ? 1080 : 1920),
    h = (c.height = portrait ? 1920 : 1080);
  const playerPos = self.root.position.clone(), playerRot = self.root.quaternion.clone();
  const camPos = camera.position.clone(), camRot = camera.quaternion.clone();
  const guestRot = guest?.root.quaternion.clone();
  const handsVisible=viewHands.root.visible, actorVisible=self.root.visible;
  try {
    if (guest) {
      viewHands.hide();self.root.visible=true;
      const q = guest.root.position;
      guest.root.rotation.set(0, Math.PI, 0);
      self.root.position.set(q.x + 0.86, q.y, q.z);
      self.root.rotation.set(0, Math.PI + 0.12, 0);
      self.pose(0, false, false, { talk: time + 1, line: 1 }, time);
      camera.position.set(q.x + 0.43, q.y + 1.42, q.z - (portrait ? 3.75 : 2.25));
      camera.lookAt(q.x + 0.43, q.y + 0.96, q.z);
    }
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const focus=(guest||self).root.position.clone().add(new T.Vector3(0,1.45,0));
    opticsKY.photo(w,h,!guest&&(firstPerson||P.ride)?0:-focus.applyMatrix4(camera.matrixWorldInverse).z);
    p.drawImage(canvas, 0, 0);
    const now = new Date(), stamp = now.getFullYear() + '.' +
      String(now.getMonth()+1).padStart(2,'0') + '.' + String(now.getDate()).padStart(2,'0') +
      '   ' + now.toTimeString().slice(0,5);
    const place = ($('location').textContent || '开元校区').trim();
    const fade = p.createLinearGradient(0, h-300, 0, h);
    fade.addColorStop(0, 'rgba(4,18,32,0)');
    fade.addColorStop(1, 'rgba(4,18,32,.9)');
    p.fillStyle = fade;
    p.fillRect(0, h-300, w, 300);
    p.fillStyle = '#ffd47a';
    p.fillRect(55, h-165, 6, 109);
    p.font = '700 46px "Microsoft YaHei",sans-serif';
    p.fillStyle = 'white';
    p.fillText(place, 86, h-120, w-453);
    p.font = '600 26px "Microsoft YaHei",sans-serif';
    p.fillText('中国·洛阳·开元大道263号', 86, h-61, w-435);
    p.fillStyle = '#ffdf9e';
    p.textAlign = 'right';
    p.font = '700 34px "Microsoft YaHei",sans-serif';
    p.fillText('开元风云  /  ' + (night ? '夜游' : '日游'), w-54, h-120);
    p.fillStyle = '#fff';
    p.font = '25px system-ui,sans-serif';
    p.fillText(stamp, w-54, h-61);
    const id = ++shotNumber;
    openPanel('photo', portrait ? '校园留影 · 9:16' : '校园留影 · 16:9');
    option(portrait ? '切换横图 16:9' : '切换竖图 9:16', () => snap(!portrait, guest));
    $('save').hidden = true;
    c.toBlob((b) => {
      if (id !== shotNumber || mode !== 'photo') return;
      if (!b) { $('heading').textContent = '照片生成失败，请重新拍摄'; return; }
      if (photoURL) URL.revokeObjectURL(photoURL);
      photoURL = URL.createObjectURL(b);
      $('save').href = $('photo').src = photoURL;
      $('save').download = '开元风云-' + stamp.replace(/[ .:]+/g, '-') + (portrait ? '-9x16.png' : '-16x9.png');
      $('save').hidden = false;
      if (typeof progress !== 'undefined') progress?.note('photo');
    }, 'image/png');
  } finally {
    if (guest) {
      camera.position.copy(camPos);
      camera.quaternion.copy(camRot);
      guest.root.quaternion.copy(guestRot);
      self.root.position.copy(playerPos);
      self.root.quaternion.copy(playerRot);
      viewHands.root.visible=handsVisible;self.root.visible=actorVisible;
    }
    renderer.setPixelRatio(ratio);
    renderer.setSize(oldSize.x, oldSize.y, false);
    camera.aspect = old;
    camera.updateProjectionMatrix();
  }
}
function environmentMenu(){
  sound.prepareRain();
  openPanel('environment','天气、昼夜与光影');
  function row(title,values,current,select){
    const h=document.createElement('h3');h.textContent=title;
    const list=document.createElement('nav');
    list.setAttribute('aria-label',title);$('options').append(h,list);
    for(const [key,label] of values){
      const btn=option(label,()=>{
        select(key);
        $('weatherToggle').textContent=weather.label;
        lighting();sun(camera.position,night);
        renderer.shadowMap.needsUpdate=true;
        play();
      },list);
      btn.setAttribute('aria-pressed',String(key===current));
    }
  }
  row('天气',weather.choices,weather.mode,v=>{
    weather.set(v);
    if(v==='sunset')lightOverride=false;
  });
  if(!mobile)row('画质',[[0,'流畅'],[1,'均衡'],[2,'精细']],opticsKY.preset,n=>{
    opticsKY.select(n);sun.setQuality(n);ratio=opticsKY.cap();resize();
  });
  row('时间',[[false,'白天'],[true,'夜晚']],lightOverride,v=>{
    lightOverride=v;
    if(weather.mode==='sunset')weather.set('clear');
  });
  if(!isIOS)row('实时阴影',[[true,'开启'],[false,'关闭']],renderer.shadowMap.enabled,v=>{
    renderer.shadowMap.enabled=v;
  });
}
$('weatherToggle').onclick=openEnvironment;
function toggleHeli(){
  if(!flight||P.board||P.braking||P.seat||P.escalator)return;
  if(P.flying){if(P.heli)flight.toggle();return;}
  companion?.clear();
  flight.toggle(true);
  if(P.heli) { pitch=-.28;notify('阿帕奇 006 · WASD 平移，空格升，C 降，U 自动降落'); }
}
function fireTank(){
  const v=traffic.active;
  if(mode!=='play'||!P.ride||P.board||!v?.tank)return;
  if(gear.cannon(v,time))P.speed-=1.2*Math.cos(v.tank.t.rotation.y);
}
function commandPanel() {
  openPanel('command', '输入指令');
  const field = document.createElement('input');
  field.id = 'commandInput';
  field.placeholder='输入作弊码，按回车确认';
  field.setAttribute('aria-label', '指令');
  field.spellcheck = false;
  field.autocomplete = 'off';
  field.maxLength = 32;
  $('options').append(field);
  function submit() {
    const value = field.value.trim().toUpperCase();
    field.value = '';
    play();
    if(value==='PANZER')return traffic.summon(view);
    if(value==='HELI')return toggleHeli();
    if (value !== 'FLY') {
      if (value) notify('未识别的指令', 1.2);
      return;
    }
    const wasFlying = P.flying;
    flight.toggle();
    if (!wasFlying && P.flying) {
      pitch = -.52;
      $('toast').hidden = true;
      until = 0;
    }
  }
  option('确认', submit);
  field.onkeydown = e => {
    if (e.isComposing || e.key !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) submit();
  };
  field.focus();
}
function action(k,event) {
  if(mode==='play'&&P.ride&&!mobile&&(k==='KeyQ'||k==='KeyE'))return;
  if(socialWheel){if(k==='Escape')socialWheel.close(false);return;}
  if(actWheel.visible){
    if(k==='Escape')actWheel.close(false);
    return;
  }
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
  if(k==='AltLeft'||k==='AltRight'){
    if(!orbit&&!P.board&&!flight.landing){
      orbit={view,pitch,yaw:P.yaw};
      gear.release();aiming=false;
      if(!document.pointerLockElement)lock();
    }
    return;
  }
  if(classroom?.command(k))return;
  if(k==='Space'&&P.tether?.hook)return powers.release(true);
  if(companion?.inMatch){
    if(k==='KeyT')return companion.special();
    if(k==='KeyE'||k==='Punch')return companion.action();
    if(['KeyF','KeyG','KeyU','Enter','NumpadEnter'].includes(k))return;
  }
  if(k==='KeyT'&&!P.ride&&!P.board&&!P.seat&&!P.swim&&!P.escalator&&!P.climb&&!P.washUse&&!P.chargeUse&&!companion?.active&&!stunts.active){
    if(self.look.outfit===21&&!P.heli){
      equipment(0);P.jet=!P.flying;flight.toggle();
      if(P.jet)notify('飞甲启动 · 空格升高，C 下降，T 着陆');return;
    }
    if(self.look.outfit===20&&!P.flying){equipment(0);powers.start(view,pitch);return;}
  }
  if(k==='KeyO'&&P.ride&&!P.board&&traffic.active?.roof){
    const v=traffic.active;
    if(v.wrecked||P.passenger)return notify('请在可用跑车的驾驶位操作');
    if(!movingRoofs.has(v)&&Math.abs(P.speed)>1)return notify('停车后按 O 操作顶棚');
    v.roofOpen=!v.roofOpen;
    movingRoofs.add(v);
    notify(v.roofOpen?'正在收起硬顶':'正在关闭硬顶');
    return;
  }
  if(gear.slot){
    if(k==='KeyR')return gear.refill(time);
    if(k==='Punch'){if(gear.slot===7){if(powers.hook())powers.letGo();return;}return gear.press(world,time);}
    if(['KeyF','KeyE','KeyG','KeyP','KeyU'].includes(k))equipment(0);
  }
  if(companion?.active&&(companion.inMatch?k==='Backspace':k==='KeyE'&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))))
    return companion.clear('已取消约定');
  if(k==='KeyL')return tour?.state().active?tour.toggle():notify('按 Esc，在设置中选择开始开元环游');

  if(k==='KeyU')return toggleHeli();
  if(k==='KeyV'){
    aiming=false;
    firstPerson=!firstPerson;

    notify(firstPerson?'第一人称':'第三人称',1);
    return;
  }
  if(k==='KeyP')return snap();
  if((stunts.active||P.expression)&&k==='Space'){
    endExpression();stunts.stop();return;
  }
  if(stunts.active&&['Punch','KeyF','KeyE','KeyG'].includes(k))stunts.stop();
  if(P.chargeUse||P.washUse) return;

  if(P.escalator) return;
  if(k==='KeyG') return facilities.drink.use();
  if(P.seat) {
    if(k==='KeyF'||k==='Space') facilities.stand();
    else if(k==='KeyE') interact(event);
    else if(k==='KeyM') showMap();
    return;
  }
  if (k==='Enter'||k==='NumpadEnter') {event?.preventDefault();return commandPanel();}
  if (P.flying && (P.heli ? k!=='KeyM' : !['KeyM','Punch'].includes(k))) return;
  if(P.ride&&traffic.active?.kind==='skate'&&(k==='KeyT'||(mobile&&k==='KeyE'))){
    traffic.trick(keys.has('ShiftLeft')||keys.has('ShiftRight'));return;
  }
  if (k === 'Space') game.leap();
  if (k === 'Punch') game.punch(time);
  if (k === 'KeyF') mount();
  if (k === 'KeyE') interact(event);
  if (k === 'KeyM') showMap();
  if (k === 'KeyH') traffic.horn(time);
}
const bindings = [
  ['移动与视角','W前进','S后退','A向左','D向右','V切换视角','P拍照','!Shift|加速','!空格|跳跃 / 刹车 / 上升','!Alt|自由观察'],
  ['校园互动','E互动 / 拿放书 / 长按社交','F上下车 / 起身','G喝水','Q阅读时放回书','X按住打开动作轮盘','!左键|拿书 / 下一页','!右键|上一页','!滚轮 / ← →|翻页','!空格|起身 / 停止动作'],
  ['校园手机','!↑ / 鼠标中键|打开手机','!方向键 / Tab|选择应用或按钮','!Enter / 左键|确认','!Esc / 退格 / 右键|返回一级','!Home / End|手机主页 / 收起','!0–9 / Delete|分机输入 / 删除','!Enter|拨打已输入的分机','!滚轮|滚动长页或切换选项'],
  ['导航与环境','M地图','L暂停环游','!Alt + Enter|切换全屏','!Esc|暂停 / 返回','!Tab|按住查看更多操作','!Enter|打开作弊码 / 确认指令','!Ctrl + 1–5|车内换座（也可单按数字）'],
  ['格斗与装备','!鼠标左键|出拳 / 射击','!鼠标右键|空手踢腿 / 配镜武器单击开关镜','!滚轮|循环切换装备及空手','R换弹','!左键|棒球棍挥击 / 钩锁射程 72 米，收回后可重发，点按短拉，长按持续牵引','!空格|钩锁弹离'],
  ['驾驶与飞行','H鸣笛 / 按铃','O停车收放硬顶','U直升机起降','C飞行下降','!1–5|主驾、副驾、后左、后右、后中（货车仅 1–2）','!鼠标左 / 右|直升机导弹 / 机炮'],
  ['球赛与动作','!鼠标左键|投篮 / 抢断 / 挥拍，也可用互动键','!鼠标右键|篮球变向 / 封盖','!Shift + 左键|近筐扣篮 / 高球扣杀','T篮球变向或封盖 / 滑板 / 装扮技能','!Backspace|退出球赛','!Shift + 互动|取消同行'],
  ['大地图','!滚轮 / 拖动|缩放 / 移动地图','!方向键|移动地图（聚焦地图时）','!+ / − / 0|放大 / 缩小 / 复位']
];
const letters=bindings.flatMap(([, ...items])=>items.filter(x=>x[0]!=='!').map(x=>x[0]));
const storageKey='kaiyuan.controls.1';
let mapping=Object.fromEntries(letters.map(k=>[k,k])), waiting=null;
try{
  const prev=JSON.parse(localStorage.getItem(storageKey));
  if(prev&&letters.every(k=>/^[A-Z]$/.test(prev[k]))&&new Set(letters.map(k=>prev[k])).size===letters.length)
    mapping=Object.fromEntries(letters.map(k=>[k,prev[k]]));
}catch{}
function keyLabels(text){
  return text.replace(/\b(?:WASD|[A-Z])\b/g,key=>[...key].map(k=>mapping[k]??k).join(''));
}
function mappedKey(code){
  if(!/^Key[A-Z]$/.test(code))return code;
  const action=letters.find(k=>mapping[k]===code[3]);
  return action?'Key'+action:'Unbound';
}
function saveControls(){
  try{localStorage.setItem(storageKey,JSON.stringify(mapping));}catch{notify('键位仅在本次游戏生效');}
  const scroll=panel.querySelector('article').scrollTop;
  waiting=null;showControls();panel.querySelector('article').scrollTop=scroll;
}
function showControls(){
  waiting=null;openPanel('controls','键位设置');
  panel.querySelector('article').scrollTop=0;
  const base=$('options'), bar=document.createElement('div'),hint=document.createElement('p');
  bar.className='keyBar';base.append(bar,hint);
  option('恢复默认',()=>{for(const k of letters)mapping[k]=k;saveControls();},bar);
  option(panelFrom==='home'?'返回首页':'返回暂停菜单',leaveControls,bar);
  hint.textContent='点击字母，再按新键。已使用的字母会互换，Esc 取消。';
  for(const [name,...rows] of bindings){
    const h=document.createElement('h3'),list=document.createElement('div');
    h.textContent=name;list.className='keyList';base.append(h,list);
    for(const row of rows){
      const fixed=row[0]==='!', k=row[0];
      const [code,label]=fixed?row.slice(1).split('|'):[mapping[k],row.slice(1)];
      const el=document.createElement(fixed?'div':'button'),badge=document.createElement('kbd');
      badge.textContent=code;el.append(label,badge);list.append(el);
      if(!fixed){
        el.dataset.bind=k;
        el.onclick=()=>{
          base.querySelector('[aria-pressed=true]')?.removeAttribute('aria-pressed');
          el.setAttribute('aria-pressed','true');waiting=k;hint.textContent='请为「'+label+'」按下字母键';
        };
      }
    }
  }
}
function leaveControls(){
  waiting=null;
  if(panelFrom==='home')closePanel();
  else {mode='play';pause();}
}
$('keySettings').onclick=showControls;
const screenLabel=()=>document.fullscreenElement?'退出全屏':'全屏';
let screenBusy=false;
async function toggleScreen(){
  if(screenBusy)return;
  screenBusy=true;
  try {
    if(document.fullscreenElement)await document.exitFullscreen();
    else {
      await document.documentElement.requestFullscreen({navigationUI:'hide'});
      try{await navigator.keyboard?.lock?.(['Escape']);}catch{} // restricted by UA / permission
    }
  } catch {
    $('screenMode').textContent='请按 F11';
    notify('当前窗口不允许页面全屏，请按 F11');
  } finally {screenBusy=false;}
}
$('screenMode').onclick=toggleScreen;
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement)navigator.keyboard?.unlock?.();
  $('screenMode').textContent=screenLabel();
  const button=document.querySelector('#options [data-screen]');
  if(button)button.textContent=screenLabel()+' · Alt + Enter';
  requestAnimationFrame(resize);
});
const phone=campusPhone({mobile,spots,tone:sound.tone,position:()=>mobile?spots[0]:P,
  leave(to){
    if(mobile){mode='home';return;}
    if(to){mode='play';if(to==='map')showMap();else progress.show('awards');return;}
    if(fromPause){mode='pause';panel.hidden=false;return;}
    play();
  }
});
let fromPause=false;
function openPhone(){
  if(mode!=='play'&&mode!=='pause'&&!(mobile&&mode==='home'))return;
  if(actWheel.visible||socialWheel)return;
  fromPause=mode==='pause';
  mode='phone';panel.hidden=hud.hidden=true;
  resetInputs();classroom?.pause();
  sound.roadNoise();sound.travel(false,false,0,0);sound.rainfall('off');
  document.exitPointerLock?.();
  phone.open();
}
window.addEventListener('keydown', (e) => {
  if(!mobile&&e.altKey&&['Enter','NumpadEnter'].includes(e.code)){
    e.preventDefault();if(!e.repeat)toggleScreen();return;
  }
  if(mode==='phone'){phone.key(e);return;}
  if(mode==='play'&&e.code==='ArrowUp'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();if(!e.repeat)openPhone();return;
  }
  if(mode==='computer'){
    if(e.code==='Escape'&&!e.isComposing&&!e.repeat){e.preventDefault();leaveLab?.()}
    return;
  }
  if(mobile)return;
  if(mode==='play'&&P.ride&&!P.board&&traffic.active?.tank){
    if(['ControlLeft','ControlRight'].includes(e.code)){e.preventDefault();if(!e.repeat)fireTank();return}
    if(['Numpad4','Numpad6','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);return}
    if(/^(Digit|Numpad)[1-5]$/.test(e.code))return;
  }
  if(mode==='play'&&P.ride&&!P.board&&!traffic.active?.open&&!actWheel.visible&&!socialWheel&&!e.altKey&&!e.metaKey&&!e.shiftKey&&/^(Digit|Numpad)[1-5]$/.test(e.code)){
    e.preventDefault();if(!e.repeat)traffic.switchSeat(+e.code.at(-1),companion?.active?.seated===traffic.active);return;
  }
  if(mode==='controls'){
    if(e.repeat)return;
    if(e.code==='Escape'){e.preventDefault();waiting?showControls():leaveControls();}
    else if(waiting&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^Key[A-Z]$/.test(e.code)){
      e.preventDefault();
      const letter=e.code[3],other=letters.find(k=>mapping[k]===letter);
      if(other)mapping[other]=mapping[waiting];
      mapping[waiting]=letter;saveControls();
    }
    return;
  }
  if(e.ctrlKey||e.metaKey||e.isComposing)return;
  const code=mappedKey(e.code);
  if(code==='Tab'&&mode==='play'){e.preventDefault();hud.classList.add('details');return;}
  if (e.target.matches?.('input') && code !== 'Escape') return;
  if(code==='Backspace'&&mode==='play'&&companion?.inMatch)e.preventDefault();
  if(code==='KeyX'&&mode==='play'){
    if(companion?.inMatch||socialWheel)return;
    e.preventDefault();
    if(!e.repeat)actWheel.open('key');
    return;
  }
  if(actWheel.visible){e.preventDefault();if(code==='Escape')actWheel.close(false);return;}
  if(mode==='play'&&classroom?.intercept(code))e.preventDefault();
  if (mode === 'play' && ['Space','Enter','NumpadEnter','AltLeft','AltRight'].includes(code)) e.preventDefault();
  if (!e.repeat) {
    keys.add(code);
    action(code,e);
  }
});
window.addEventListener('keyup', e => {
  if(mode==='computer')return;
  const code=mappedKey(e.code);
  if(code==='Tab')hud.classList.remove('details');
  keys.delete(code);
  if(code==='KeyT'&&!P.tether?.hook)powers?.release();
  if(code==='KeyE'&&socialWheel){socialWheel.close(true,'key');return;}
  if(code==='KeyX'){actWheel.close(mode==='play','key');return;}
  if (code !== 'AltLeft' && code !== 'AltRight') return;
  if (orbit) e.preventDefault();
  if (!keys.has('AltLeft') && !keys.has('AltRight')) endOrbit();
});
window.addEventListener('blur', () => {
  socialWheel?.close(false);
  actWheel.close(false);
  stunts.stop();
  resetInputs();
  if (mode === 'play' && !mobile) pause();
});
document.addEventListener('visibilitychange', () => {
  if(document.hidden){socialWheel?.close(false);actWheel.close(false);stunts.stop();}
  if (document.hidden && mode === 'play') pause();
});
document.addEventListener('pointerlockchange', () => {
  if(!document.pointerLockElement && !mobile && socialWheel){socialWheel.close(false);return;}
  if (!document.pointerLockElement && mode === 'play' && !mobile) pause();
});
let originView;
const stillHome = matchMedia('(prefers-reduced-motion: reduce)');
function prepareHome() {
  const choices = [
    [spots[0], '北门', 0, 0, 44, 84],
    [spots[1], '图书馆', -161, 83, 86, 148],
    [spots[2], '太学桥', 0, 268, 58, 87],
    [spots.find(s=>s.name==='世纪广场 · 大鼎'), '世纪广场', 0, world.dingZ, 49, 78]
  ];
  const group = document.createElement('div');
  group.id = 'origins';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','选择出发地');
  home.querySelector('.intro h1').after(group);
  if(mobile){
    const views=choices.map(([spot,label,x,z,height,radius])=>({spot,label,x,z,height,radius}));
    let index=0,start=null;
    const next=dir=>{
      index=(index+dir+views.length)%views.length;
      originView={...views[index],since:time,cycle:next};
      caption.textContent='开元风云  ·  '+originView.label;
    };
    const caption=document.createElement('div');
    caption.className='preview-caption';app.append(caption);
    next(0);
    canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId);};
    canvas.onpointerup=e=>{if(start!=null&&Math.abs(e.clientX-start)>44)next(e.clientX<start?1:-1);start=null;};
    canvas.onpointercancel=()=>{start=null};

    return;
  }
  for (const [spot,label,x,z,height,radius] of choices) {
    const button = document.createElement('button');
    button.textContent = label;
    button.type = 'button';
    button.onclick = () => {
      originView = {spot,x,z,height,radius,since:time};
      for (const b of group.children) b.setAttribute('aria-pressed',String(b===button));
      $('start').setAttribute('aria-label','从'+label+'进入校园');
    };
    group.append(button);
  }
  group.firstElementChild.click();
  $('start').onclick = () => {
    jump(originView.spot);
    if(document.documentElement.hasAttribute('data-desktop')&&!document.fullscreenElement)toggleScreen();
  };
}
function aerial() {
  if(mobile&&!stillHome.matches&&time-originView.since>17)originView.cycle(1);
  const {x,z,height,radius,since} = originView;
  // Slow approach along the campus axis, with a gentle stop above street level.
  const t = stillHome.matches ? 0 : Math.min(1,(time-since)/12);
  const eased = t*t*(3-2*t);
  const angle = .36 - .23*eased;
  const dx = Math.sin(angle), dz = Math.cos(angle);
  const portrait = camera.aspect < .9;
  const distance = radius * (1.15 - .39*eased) * (portrait ? 1.25 : 1);
  const altitude = height * (1.4 - .99*eased);
  camera.position.set(x+dx*distance,altitude,z-dz*distance);
  const offset = !mobile&&camera.aspect>1.2 ? distance*.31 : 0;
  camera.lookAt(x+dz*offset, height*.18, z+dx*offset);
}


$('drinkControl').onclick = ()=>action('KeyG');
$('close').onclick = ()=>mode==='controls'?leaveControls():closePanel();
document.querySelectorAll('[data-map]').forEach((el) => (el.onclick = showMap));
function look(x, y, m) {
  if(sightActive())m/=gear.optic;
  view -= x * m;
  pitch = clamp(pitch - y * m, P.flying ? -1.56 : -0.91, P.flying ? .18 : gear.slot===7?1.18:.57);
  lastView = time;
}
document.addEventListener('mousemove', (e) => {
  if(socialWheel?.mouse(e.movementX||0,e.movementY||0))return;
  if(actWheel.mouse(e.movementX||0,e.movementY||0))return;
  if (
    !mobile &&
    mode === 'play' &&
    (document.pointerLockElement || e.buttons || orbit) &&
    (orbit||Math.max(Math.abs(e.movementX), Math.abs(e.movementY)) <= 180)
  )
    look(e.movementX, e.movementY, orbit?.0044:.0026);
});

canvas.oncontextmenu = e => { if (mode === 'play') e.preventDefault(); };
canvas.onpointerdown = (e) => {
  if(mode==='play'&&e.button===1){e.preventDefault();openPhone();return;}
  if(socialWheel){e.preventDefault();socialWheel.close(e.button===0,'key');return;}
  if(actWheel.visible){e.preventDefault();return;}
  if (mode !== 'play') return;
  if (!mobile) {
    if(P.seat?.kind==='classSeat'&&(e.button===0||e.button===2)){
      e.preventDefault();classroom?.pointer(e.button);return;
    }
    if(companion?.inMatch){
      if(e.button===0)companion.action();
      else if(e.button===2)companion.special();
      lock();return;
    }
    if(orbit)return;
    if(P.ride&&traffic.active?.tank&&e.button===0){fireTank();lock();return}
    if(P.heli&&!flight.landing&&(e.button===0||e.button===2)){
      gear.airPress(world,time,P,e.button===0);lock();return;
    }
    if(gear.slot){
      if(e.button===0&&canEquip()){
        if(gear.slot===7)powers.hook();
        else gear.press(world,time);
      }
      else if(e.button===2&&gear.optic&&canEquip()){e.preventDefault();aiming=!aiming;}
      lock();return;
    }
    if((e.button===0||e.button===2)&&document.pointerLockElement===canvas&&(P.expression||stunts.active)){
      endExpression();stunts.stop();return;
    }
    if ((e.button === 0 || e.button === 2) && document.pointerLockElement === canvas && !flight.landing && !P.seat && !P.escalator && !P.chargeUse && !P.washUse)
      game.punch(time, e.button === 2);
    lock();
    return;
  }
};
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
const good = { x:P.x, y:P.y, z:P.z, yaw:P.yaw, view, pitch };
function finiteView() {
  for (const key of ['x','y','z','yaw']) {
    if (!Number.isFinite(P[key])) P[key] = good[key];
    else good[key] = P[key];
  }
  if (!Number.isFinite(view)) view = good.view;
  if (!Number.isFinite(pitch)) pitch = good.pitch;
  good.view = view;
  good.pitch = pitch;
}
const chase={speed:0,push:0};
function roadChase(v){
  return P.ride && v && !v.flying && !P.heli && !P.board && !P.passenger &&
    !firstPerson && !orbit && !stillHome.matches && !sightActive() &&
    (!v.open || v.kind==='moto' || v.kind==='parcel');
}
function trackDrive(v,before,dt){
  if(!roadChase(v)){chase.speed=chase.push=0;return;}
  // Relative speed keeps heavy vehicles responsive without maxing out a sports car early.
  const speed=Math.max(0,P.speed), limit=Math.max(12,v.driveLimit||v.max);
  const ratio=clamp((speed-.7)/(limit-.7),0,1);
  const pace=ratio*(1.38-.38*ratio);
  const acceleration=(speed-before)/Math.max(dt,.001);
  const surge=clamp(acceleration/Math.max(3,v.accel*.48),-.48,1)*T.MathUtils.smoothstep(speed,0,3);
  chase.speed=T.MathUtils.damp(chase.speed,pace,pace>chase.speed?6:3.8,dt);
  chase.push=T.MathUtils.damp(chase.push,surge,surge>chase.push?8:4.6,dt);
}
function updateLens(dt){
  const dynamic=mode==='play'&&!firstPerson&&!stillHome.matches&&!sightActive()&&!P.seat&&!P.flying&&!P.heli;
  let burst=3*T.MathUtils.smoothstep(P.gait||0,4,8);
  if(P.ride)burst=roadChase(traffic.active)?clamp(15*chase.speed+4*chase.push,0,17):
    8*T.MathUtils.smoothstep(Math.abs(P.speed),5,42);
  const target=59+burst;
  const fov=dynamic?T.MathUtils.damp(camera.fov,target,target>camera.fov?7:4,dt):59;
  const next=dynamic&&Math.abs(fov-target)<.01?target:fov;
  if(next!==camera.fov){camera.fov=next;camera.updateProjectionMatrix();}
}
function move(dt, draw = true) {
  if(P.washUse){
    facilities.wash.tick(dt,time);
    // Only the avatar faces the faucet. The camera keeps the player's look input.
    step+=P.gait*dt*4.35;
    if(draw){
      self.root.visible=true;
      self.root.position.set(P.x,P.y+.057,P.z);
      self.root.rotation.set(0,P.yaw,0,'YXZ');
      self.pose(step,false,P.gait>.01,P,time);
      follow(P.y,0,null);
      sound.travel(false,false,0,0);
    }
    return;
  }
  if (!Number.isFinite(P.yaw + P.x + P.z + P.y + view + pitch)) finiteView();
  if(stunts.active&&(!safeStuntState(P,time)||keys.has('KeyW')||keys.has('KeyA')||
     keys.has('KeyS')||keys.has('KeyD')))stunts.stop();
  stunts.tick(dt);
  if(P.chargeUse){
    const b=P.chargeUse;
    traffic.chargeTransition(dt);
    if(!orbit&&b.phase>0){
      const side=P.yaw-.57-view;
      view+=Math.atan2(Math.sin(side),Math.cos(side))*(1-Math.exp(-dt*6.5));
      pitch=T.MathUtils.damp(pitch,-.145,7,dt);
    }
    step+=P.gait*dt*4.3;
    if(draw){
      self.root.visible=true;
      self.root.position.set(P.x,P.y+.057,P.z);
      self.root.rotation.set(0,P.yaw,0,'YXZ');
      self.pose(step,false,P.gait>.01,P,time);
      follow(P.y,0,null);
      sound.travel(false,false,0,0);
    }
    return;
  }
  if (P.board) {
    const b = P.board;
    traffic.transition(dt);
    const delta = b.yaw - view;
    view += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 8));
    pitch = T.MathUtils.damp(pitch, b.exit ? -0.071 : -0.15, 9, dt);
    if (draw) {
      self.root.visible=true;
      boardingPose(self, P, b, time);
      follow(P.y, b.seat, b.v);
    }
    return;
  }
  const forward = clamp(axis('KeyW', 'KeyS'), -1, 1),
    turn = clamp(axis('KeyD', 'KeyA'), -1, 1),
    fast = keys.has('ShiftLeft') || keys.has('ShiftRight');
  if (P.flying) {
    if (flight.landing) pitch = T.MathUtils.damp(pitch, -.14, 8, dt);
    flight.step(dt, orbit?.view ?? view, forward, turn, axis('Space','KeyC'), fast);
    game.updateSwing(time);
    if (draw) {
      P.weaponPose=gear.pose(time,orbit?.pitch??pitch,self.look);
      if(flight.exit){
        const {u,side,y}=flight.exit,a=P.yaw,s=Math.sin(a),c=Math.cos(a);
        const move=T.MathUtils.smoothstep(u,0,1),drop=T.MathUtils.smoothstep(u,.22,.74);
        const x=side*(.54+1.81*move),z=.78;
        self.root.visible=true;
        self.root.position.set(P.x+c*x+s*z,T.MathUtils.lerp(P.y+.54,y+.057,drop),P.z-s*x+c*z);
        self.root.rotation.set(0,a+side*Math.PI/2*T.MathUtils.smoothstep(u,0,.43),0);
        const seat=1-T.MathUtils.smoothstep(u,0,.56);
        self.pose(u*9,false,true,{crouch:.32*Math.sin(u*Math.PI),
          boarding:{v:{open:false},passenger:side<0,seat,door:1-T.MathUtils.smoothstep(u,.39,.74)}},time);
        flight.follow(view,pitch);
        return;
      }
      self.root.visible = !P.heli;
      self.root.position.set(P.x, P.y+.057, P.z);
      self.root.rotation.set(0,P.yaw,0,'YXZ');
      self.pose(step, false, false, P, time);
      follow(P.y,0,null);
    }
    return;
  }
  if(P.seat || takeEscalator(world,P,dt,Math.cos(view)*forward+Math.sin(view)*turn,Math.sin(view)*forward-Math.cos(view)*turn)) {
    if(draw) {
      self.root.visible=true;
      self.root.position.set(P.x,P.y+.057,P.z);
      self.root.rotation.set(0,P.yaw,0,'YXZ');
      self.pose(step,false,false,P,time);
      follow(P.y,0,null);
      sound.travel(false,false,0,0);
    }
    return;
  }
  const fromYaw = P.yaw;
  let dx = 0,
    dz = 0;
  if (P.ride) {
    const before=Math.max(0,P.speed);
    const angle = traffic.drive(dt, forward, turn, fast, keys.has('Space'));
    if (P.board) return; // Braking may have started the exit animation in drive().
    const a = Number.isFinite(angle) ? angle : 0;
    trackDrive(traffic.active,before,dt);
    P.yaw += a;
    view += a;
    if (orbit) orbit.view += a;
    const turret=traffic.active.tank;
    if(turret){
      const turnGun=axis('Numpad4','Numpad6')||axis('ArrowLeft','ArrowRight');
      if(!orbit)view+=turnGun*dt*1.9;
      const angle=view-P.yaw-turret.t.rotation.y;
      turret.t.rotation.y+=clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-dt*2.4,dt*2.4);
      turret.gun.rotation.x=clamp(-pitch-.1,-.36,.19);
      turret.kick*=Math.exp(-dt*8);turret.gun.position.z=.77-turret.kick;
    }
    if (!turret&&!orbit && time - lastView > 1.35 && Math.abs(P.speed) > 0.2)
      view += Math.atan2(Math.sin(P.yaw - view), Math.cos(P.yaw - view)) * Math.min(1, dt * 3.3);
    [dx,dz]=traffic.rideMotion(dt);
  } else {
    chase.speed=chase.push=0;
    if(!P.air&&!P.swim&&!P.climb&&!P.carTop&&!P.propTop){
      const clear=world.separateFoot?.(P.x,P.z,P.y,.3,(x,z)=>game.allowed(x,z,.3));
      if(clear){P.x=clear[0];P.z=clear[1];}
    }
    // No stamina timer or cap: Shift works for the full duration of a run.
    const heading = orbit?.view ?? view;
    const speed = (P.swim ? (fast ? 3.9 : 2.2) : fast ? 8 : 3.12) / Math.max(1, Math.hypot(forward, turn));
    P.coast=P.air&&!P.swim&&!P.climb?Math.max(0,(P.coast||0)-dt):0;
    const rate = P.tether?0:P.coast>0?(forward||turn?1.65:.52):P.swim ? 6 : P.air ? 6 : forward || turn ? 13 : 17;
    P.vx = T.MathUtils.damp(P.vx || 0, (Math.sin(heading) * forward - Math.cos(heading) * turn) * speed, rate, dt);
    P.vz = T.MathUtils.damp(P.vz || 0, (Math.cos(heading) * forward + Math.sin(heading) * turn) * speed, rate, dt);
    if(P.tether)powers.pull(dt,forward,turn,heading,pitch);
    dx = Math.abs(P.vx) < 0.012 ? 0 : P.vx * dt;
    dz = Math.abs(P.vz) < 0.012 ? 0 : P.vz * dt;
    if (P.shove?.until > time) {
      dx += P.shove.x * dt;
      dz += P.shove.z * dt;
    }
    if ((dx || dz) && !orbit && !P.climb && !(P.aimUntil > time)) {
      let a = Math.atan2(dx, dz) - P.yaw;
      P.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 17));
    }
  }

  const len = Math.hypot(dx, dz),
    n = Math.max(1, Math.ceil(len / 0.18)),
    r = P.ride ? (traffic.active.narrow ? 0.38 : 0.93) : 0.3;
  let startX = P.x,
    startZ = P.z;
  for (let i = 0; i < n; i++) {
    if (P.ride) {
      const x = P.x + dx / n, z = P.z + dz / n;
      if ((len || P.yaw!==fromYaw) && traffic.blockPostMove(traffic.active,x,z,P.yaw,P.speed,i?P.yaw:fromYaw)){
        if(!i){view+=fromYaw-P.yaw;P.yaw=fromYaw;}
        break;
      }
      if ((len || P.yaw!==fromYaw) && traffic.blockPlanterMove(traffic.active, x, z, P.yaw, P.speed, i ? P.yaw : fromYaw)) {
        if (!i) { view += fromYaw - P.yaw; P.yaw = fromYaw; }
        break;
      }
      if (!game.allowed(x, z, r, traffic.active)) {
        traffic.clearRecoil();
        traffic.hitBarrier(traffic.active,dx,dz,P.speed);
        sound.wallBump(P.speed);
        const blockX=!!dx&&!game.allowed(x,P.z,r,traffic.active),blockZ=!!dz&&!game.allowed(P.x,z,r,traffic.active);
        const vx=dx/dt*(blockX||!blockZ?-.34:.84),vz=dz/dt*(blockZ||!blockX?-.34:.84);
        const sx=Math.sin(P.yaw),sz=Math.cos(P.yaw);
        P.speed=vx*sx+vz*sz;
        traffic.active.recoil={x:vx-P.speed*sx,z:vz-P.speed*sz,time:.52};
        break;
      }
      if (traffic.blockVehicleMove(traffic.active, x, z, P.yaw, P.speed, i ? P.yaw : fromYaw)) {
        if (!i) {
          view += fromYaw - P.yaw;
          P.yaw = fromYaw;
        }
        break;
      }
      // Resolve pedestrian contact at each <=18 cm step, including reverse.
      if (len && !P.passenger && game.contact(traffic.active,x,z,P.yaw,P.speed,time,companion)) {
        P.speed *= traffic.active.narrow ? .88 : .98;
        traffic.clearRecoil();
      } else if (traffic.blockRecoilFoot(x,z,P.yaw)) {
        traffic.clearRecoil(); P.speed=0; break;
      }
      P.x = x;
      P.z = z;
      continue;
    }
    if (dx && game.allowed(P.x + dx / n, P.z, r)) P.x += dx / n;
    if (dz && game.allowed(P.x, P.z + dz / n, r)) P.z += dz / n;
  }
  const walked = Math.hypot(P.x - startX, P.z - startZ);
  const footing=!P.air&&!P.swim;
  if (!P.air && !P.swim) sound.travel(true,P.ride,walked,traffic.active?.kind === 'cycle' ? 0 : P.speed,P.ride?traffic.active?.kind:fast?'run':'walk',traffic.active);
  else if (draw) sound.travel(false, false, 0, 0);
  if (P.swim && walked>.006) sound.cue('swim',fast ? .49 : .34,fast ? 1.16 : .96,fast ? .33 : .46);
  if(P.windup>0&&!P.air)P.jumpLead=Math.cos(step)>=0?1:-1;
  P.diveAxis=axis('KeyC','Space');
  game.integrate(dt, time, traffic);
  const ground = P.y;
  if (P.ride) {
    if (!traffic.active.recoil && walked < len * 0.4) P.speed *= Math.exp(-dt * 30);
    traffic.sync(walked * Math.sign(P.speed), draw);
  }
  const walking=footing&&!P.air&&!P.ride&&!P.swim&&!P.climb&&!P.flying;
  P.gait = T.MathUtils.damp(P.gait || 0, walking ? walked / dt : 0, 20, dt);
  const previousStep=step;
  step = P.swim ? step+dt*1.65+walked*2.45 : walking ? travelPhase(step,walked,P.gait) : step;
  if(walking&&walked>1e-5&&P.gait>.25){
    const side=contactSide(previousStep,step);
    if(side){
      const {x,y,z}=P;
      const inside=P.carTop||world.zones.some(q=>q.courts?.some(c=>Math.abs(x-c.x)<c.a&&Math.abs(z-c.z)<c.depth)?false:q.contains?q.contains(x,z):
        Math.abs(x-q.x)<q.a&&Math.abs(z-q.z)<q.b);
      const surface=(P.carTop||P.propTop?.key?.car)?'metal':(P.propTop||inside)?'tile':world.surfaceAt(x,z,y);
      const gait=gaitStyle(P.gait);
      const foot=inside||P.propTop?surface:weather.footfall(P,side,surface,.5*gait.cycle*gait.support*gait.stride);
      sound.footstep(foot,P.gait,side);
    }
  }

  if (!draw) return;
  if (P.ride) seated(self, traffic.active, time);
  else {
    self.root.visible = true;
    P.weaponPose=gear.pose(time,orbit?.pitch??pitch,self.look);
    P.stepForward=1;P.stepSide=0;
    if(P.weaponPose){
      P.yaw=orbit?.yaw??view;
      if(walking&&walked>1e-5){
        const dx=(P.x-startX)/walked,dz=(P.z-startZ)/walked;
        P.stepForward=dx*Math.sin(P.yaw)+dz*Math.cos(P.yaw);
        P.stepSide=dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw);
      }
    }
    self.root.rotation.set(0, P.expression&&!firstPerson?(orbit?.view??view)+Math.PI:P.yaw, 0, 'YXZ');
    P.groundLift=(P.carTop||P.propTop)?.008:.057;
    self.root.position.set(P.x,ground+P.groundLift+(P.sportLift||0),P.z);
    self.pose(step, P.ride, walked > 0.00001, P, time);
    stunts.paint(self,ground,P.yaw);
  }
  follow(ground, P.ride ? 1 : 0, traffic.active);
}
function follow(ground, blend, v) {
  finiteView();
  if (!Number.isFinite(ground)) ground = P.y;
  if(v?.tank){
    const a=v.tank,inside=firstPerson&&P.ride&&!P.board&&!orbit;
    a.hull.visible=a.gun.visible=a.lid.visible=!inside;
    a.t.children[1].visible=!inside;
    a.cab.visible=inside;
    if(inside){
      self.root.visible=false;viewHands.hide();
      a.cab.getWorldPosition(camera.position);
      a.cab.getWorldQuaternion(camera.quaternion);
      camera.rotateY(Math.PI);camera.rotateX(-a.gun.rotation.x);
      return;
    }
  }
  const seatedView=!!P.seat&&P.seat.kind!=='monitor';
  if(P.heli){viewHands.hide();return flight.follow(view,pitch,firstPerson);}
  const duet=companion?.active?.kind==='dance'&&stunts.active;
  const side=sideView(),camYaw=side?P.yaw+side*Math.PI/2:view;
  const sight=sightActive()&&side!==2;
  if(side!==2&&!duet&&(firstPerson||sight)&&!orbit&&!P.board&&P.seat?.kind!=='monitor'){
    self.root.visible=false;
    if(P.ride&&v){
      const q=v.root,truck=v.kind==='truck',suv=v.kind==='suv';
      const skate=v.kind==='skate';
      if(v.open)camera.position.set(0,skate?1.59:1.485,skate?.03:-.215);
      else camera.position.set([0,.385,-.385,.434,-.434,0][v.seatIndex||(P.passenger?2:1)],truck?1.98:suv?1.395:1.285,truck?1.62:v.seatIndex>=3?-.9:-.04);
      camera.position.applyQuaternion(q.quaternion).add(q.position);
      camera.rotation.set(pitch-(skate?0:v.open?.17:.127)-clamp(q.rotation.x,-.27,.27),Math.PI+camYaw,0,'YXZ');
    }else{
      camera.position.set(P.x,ground+(seatedView?1.18:1.62),P.z);
      camera.rotation.set(pitch,Math.PI+view,0,'YXZ');
    }
    if(sight||P.flying||stunts.active||(P.ride&&gear.slot))viewHands.hide();
    else viewHands.paint(P,self,v,step,time,gear.slot);
    return;
  }
  viewHands.hide();
  if (P.flying) return flight.follow(view,pitch,firstPerson);
  blend = Number.isFinite(blend) ? clamp(blend,0,1) : 0;
  const chaseOn=roadChase(v), heading=camYaw;
  // Drop toward the road under power, keeping the car centered through turns.
  const lift=chaseOn?-(v.narrow ? .08 : .19)*chase.speed-.105*chase.push:0;
  const pull=chaseOn?(v.narrow ? .68 : 1)*(1.15*chase.speed+.89*chase.push):0;
  const lenCam = nearbyLift(world,P)?.inside(P)
    ? 1.15
    : duet?5.8:T.MathUtils.lerp(3.92, v?.narrow ? 5.05 : v?.kind === 'truck' ? 9 : 7.4, blend)+pull;
  const inGarage = world.ramp(P.x, P.z, P.y) < -3.7;
  // In seated third-person, test behind the player at lens height,
  // not avatar feet, so chair backs and desks cannot force a close-up.
  const eye=seatedView?1.19:1.87;
  const cameraProbeY=distance=>seatedView||P.washUse?ground+Math.max(1.12,eye-distance*Math.sin(pitch)):P.y;
  let back = 0.42;
  while (
    back < lenCam &&
    // Garage entrances are open only along the ramp. Stop before the solid wall behind parked cars.
    (!inGarage || world.ramp(P.x - Math.sin(heading) * (back + 0.4), P.z - Math.cos(heading) * (back + 0.4), P.y) < -3.4) &&
    (!world.below(P) ||
      world.entry(P.x - Math.sin(heading) * back, P.z - Math.cos(heading) * back) ||
      world.arcade(P.x - Math.sin(heading) * back, P.z - Math.cos(heading) * back, 0.12)) &&
    !world.solid(P.x - Math.sin(heading) * back, P.z - Math.cos(heading) * back, 0.12, true, cameraProbeY(back))
  )
    back += 0.18;
  back=Math.min(back,lenCam);
  camera.position.set(
    P.x - Math.sin(heading) * back,
    Math.max(
      0.45,
      T.MathUtils.lerp(eye, v?.narrow ? 1.34 : v?.kind === 'truck' ? 2.8 : 1.92, blend) + lift -
        back * Math.sin(pitch),
    ) + ground,
    P.z - Math.cos(heading) * back,
  );
  // Avoid looking through the next slab when aiming down in tight interiors.
  const room = world.zones.find((q) => q.contains ? q.contains(P.x, P.z) : Math.abs(P.x - q.x) < q.a && Math.abs(P.z - q.z) < q.b);
  if (room) {
    const height=room.heightAt?.(P) ?? (room.n.includes('会议')?8:room.n==='图书馆'?world.lift.step:4);
    const base=room.floorAt || room.lifts || room.n==='图书馆' ? ground : room.y;
    camera.position.y = Math.min(camera.position.y, base + height - 0.45);
  } else if(world.below(P)&&!world.entry(P.x,P.z)) camera.position.y=Math.min(camera.position.y,world.marketY-.48);
  else if (inGarage) camera.position.y = Math.min(camera.position.y, ground + 2.76);
  camera.rotation.set(pitch, Math.PI + heading, 0, 'YXZ');
  if(orbit&&!duet){
    const focusY=ground+(seatedView?1.02:P.ride?1.14:1.28);
    camera.lookAt(P.x,focusY,P.z);
  }
  if(duet){const p=companion.active.actor.root.position;camera.lookAt((P.x+p.x)/2,ground+.96,(P.z+p.z)/2)}
}
let district;
function nearbyDistrict(){
  // Keep map shortcuts out of the location HUD. A small margin prevents
  // two adjacent place names swapping every time the player crosses a seam.
  let best=district,limit=best?distance(best)-6:Infinity;
  for(const spot of spots){
    if(/^(试驾|跑车)\s*·/.test(spot.name))continue;
    const d=distance(spot);
    if(d<limit){limit=d;best=spot;}
  }
  district=best;
  return best?.name??'开元校区';
}
function teachingLocation(){
  if(P.flying||P.ride)return;
  const level=(base,max)=>Math.min(max,Math.max(1,1+Math.floor((P.y-base+.85)/4)));
  for(const q of world.zones){
    if(Math.abs(P.x-q.x)>q.a||Math.abs(P.z-q.z)>q.b||!/^公教[1-5]号楼$/.test(q.n))continue;
    if(P.y<q.y-.5||P.y>q.y+4*q.levels)continue;
    return q.n+' · '+level(q.y,q.levels)+'F';
  }
  for(const l of world.academicLinks??[]){
    const dx=l.alongX?0:l.half,dz=l.alongX?l.half:0;
    if(P.x<l.a[0]-dx||P.x>l.b[0]+dx||P.z<l.a[1]-dz||P.z>l.b[1]+dz)continue;
    const f=level(l.base,6);
    if(l.levels.includes(4*(f-1)))return l.name+' · '+f+'F';
  }
  for(const j of world.academicJunctions??[]){
    const f=level(j.base,6);
    if(Math.abs(P.x-j.x)<=2.85&&Math.abs(P.z-j.z)<=2.85&&j.levels.includes(4*(f-1)))return 'T字连廊 · '+f+'F';
  }
}
let previousControls;
function paintControls(text){
  if(mobile||text===previousControls)return;
  previousControls=text;
  const items=[];
  for(const raw of text.replace(/(WASD|Shift|空格|F)　(?=骑行|驾驶|加速|刹车|下车)/g,'$1 ').split(/　+/)){
    const value=raw.trim();
    if(!value)continue;
    const cell=document.createElement('span');
    const pair=value.match(/^(?:按住 )?(Ctrl\+1–[25]|[A-Za-z0-9–]+(?: [+/] [A-Za-z左右键]+)?|↑|空格|鼠标|(?:左键|右键)(?: \/ [A-Z])?|滚轮(?: \/ [A-Z])?) *(.*)$/);
    if(pair&&pair[2]){
      const cap=document.createElement('kbd');
      cap.textContent=pair[1];
      cell.append(cap,(value.startsWith('按住 ')?'按住 · ':'')+pair[2]);
    }else cell.textContent=value;
    items.push(cell);
  }
  $('tips').replaceChildren(...items);
}
function ui(castNow) {
  const clock = new Date().toTimeString().slice(0,5);
  if ($('wallClock').textContent !== clock) $('wallClock').textContent = clock;
  let candidate = null,
    limit = 4.6;
  for (let q of [
    ...world.stops,
    ...castNow
      .filter((a) => a.root.visible && !a.owner?.reaction)
      .map((a) => ({ ...a.owner, actor: a, x: a.root.position.x, z: a.root.position.z })),
  ]) {
    if (
      q.service || q.directory || q.done ||
      (q.actor && Math.abs(q.actor.root.position.y - P.y) > 2) ||
      (!q.actor && Math.abs((q.y ?? world.bridgeHeight(q.x, q.z)) - P.y) > 2)
    )
      continue;
    const d = distance(q);
    if (d < limit) {
      limit = d;
      candidate = q;
    }
  }
  near = traffic.extra?.() || facilities.nearby();
  if (near) near.facility = true;
  else near = candidate;
  $('prompt').textContent = near
    ? (mobile ? '' : '[E] ') +
      (near.shop
        ? facilities.drinkShop(near) ? near.name+' · 饮品菜单' : near.shop + (near.price ? '　¥' + near.price : '')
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
  if(progress.near()) {
    const q=progress.near();
    $('prompt').textContent=(mobile?'':'[E] ')+'看看 · '+q.name;
  }
  else if (near?.role === 'president' && !P.ride && near.actor.owner.photoUntil > time)
    $('prompt').textContent = (mobile ? '' : '[E] ') + '与校长合影';
  const placeName = (companion?.inMatch ? companion.active.court.n : null) ?? classroom?.location ?? teachingLocation() ?? (world.below(P) ? '乾园地下商业街 B1' : nearbyDistrict());
  const label=$('location');
  if(label.textContent!==placeName){
    label.textContent=placeName;
    if(!stillHome.matches)label.animate([{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:420});
  }
  const L=nearbyLift(world,P);
  if (L) {
    const floor=L.index(L.y)+1;
    const moving=L.y!==L.target;
    const hint=moving ? L.open>0 ? '关门中' : (L.target>L.y?'上行 ↑ ':'下行 ↓ ')+(L.index(L.target)+1)+' F'
      : L.open<.9 ? '开门中' : L.inside(P) ? (mobile?'互动':'[E]')+' 选层 · 向门外走出梯'
      : L.index(P.y)===floor-1 ? '门已开 · 走进轿厢选层' : (mobile?'互动':'[E]')+' 呼叫电梯';
    $('prompt').textContent='电梯 '+floor+' F  ·  '+hint;
  }
  const drinkLabel=facilities.drink.hint(), drinkControl=$('drinkControl');
  drinkControl.hidden=!drinkLabel;
  drinkControl.disabled=!facilities.drink.available();
  const drinkText=drinkLabel ? (mobile?'':keyLabels('[G] '))+drinkLabel : '';
  if(drinkControl.textContent!==drinkText) drinkControl.textContent=drinkText;
  $('toast').hidden = time >= until;
  const car=traffic.active;
  const driveKeys='WASD 驾驶　Shift 加速　空格 刹车　F 下车　H 鸣笛　V 视角　M 地图';
  let controlText=P.ride?driveKeys:'WASD 移动　Shift 跑　空格 跳跃　E 互动　F 上车　X 动作　M 地图　V 视角　Esc 设置　Enter 作弊码　滚轮 切换装备　Tab 详情';
  if(!P.ride){
    if(self.look?.outfit===20)controlText+='　按住 T 攀爬或摆荡';
    if(self.look?.outfit===21)controlText+='　T 装甲飞行';
    controlText+='　左键 出拳　右键 踢腿　Alt 环视　P 拍照';
  }else if(car?.kind==='skate')controlText='WASD 滑行　T 小跳　Shift + T 翻板　空格 刹车　F 下板　V 视角';
  else if(car?.kind==='cycle')controlText='WASD 骑行　H 按铃　空格 刹车　F 下车　V 视角　M 地图';
  else if(car?.kind==='ev'||car?.kind==='moto')controlText=driveKeys.replace('驾驶','骑行');
  if(gear.slot&&!mobile)controlText='滚轮 切换装备　V 切视角　左键 射击　R 换弹'+opticHint()+
    (gear.slot===9?'　按住左键预转':'');
  if(gear.slot===3)controlText='左键 挥棍　滚轮 切换装备　V 视角';
  if(gear.slot===7)controlText=powers.returning?'钩锁回收中 · 收回后可再次发射':'准星瞄准 · 72 米　左键 短拉　按住左键 持续牵引　松开 脱钩　WASD 调向　空格 弹离　滚轮 切换';
  if(stunts.active) $('prompt').textContent = stunts.active.title+(mobile?' · 移动取消':' · WASD 移动取消');
  if(P.ride&&traffic.active?.roof&&!P.passenger)controlText+=movingRoofs.has(car)?'　O 反向 · '+Math.round(100*(car.roofOpen?car.roofPhase:1-car.roofPhase))+'%':'　O 停车收放硬顶';
  if(P.passenger)controlText=(['','','副驾驶','后排左窗','后排右窗','后排中间'][traffic.active?.seatIndex]||'副驾驶')+'　鼠标环顾　F 下车';
  if(P.ride&&car&&!car.open)controlText=(car.kind==='truck'?'Ctrl+1–2 换座':'Ctrl+1–5 换座')+'　'+controlText;
  if(P.ride&&car&&!car.open)controlText+=car.kind==='truck'?'　1 驾驶　2 副驾':'　1 驾驶　2 副驾　3 后左　4 后右　5 后中';
  if(P.seat) controlText=P.seat.computer?'E 使用电脑　F 起身':P.seat.kind==='monitor'?'游戏内画面　E 切换镜头　F 起身':
    P.seat.kind==='grandstand'?'看台观赛　E / F 起身':'E 互动　F 起身';
  if(P.escalator) $('prompt').textContent=P.escalator.s.title+' · 自动上行';
  if(near?.dialog&&!near.role&&!near.actor.owner?.guard&&!near.facility) $('prompt').textContent=near.name+(mobile?' · 按住互动并拖动':' · 按住 E 移动鼠标选择');
  if(P.seat?.kind==='classSeat'&&!mobile){
    controlText=classroom.controls()+'　空格 起身　V 视角';
    $('prompt').textContent='';
  }
  if (P.flying) {
    flight.display();
    controlText = 'WASD 巡航　空格 上升　C 下降　Shift 加速　鼠标 转向　Alt 环视　左键 空中连拳　M 地图';
    if(gear.slot)controlText='飞行中　左键 射击　滚轮 切换装备　空格 上升　C 下降'+opticHint();
    if(gear.slot===7)controlText='飞行中 · 落地后可用钩锁　空格 上升　C 下降　滚轮 切换装备';
    if(gear.slot===3)controlText='左键 挥棍　空格 上升　C 下降　滚轮 切换装备';
    if(P.heli) controlText='WASD 平移　空格 上升　C 下降　U 自动降落　V 视角　左键 导弹　右键 机炮　Shift 加速';
    $('prompt').textContent = '';
    $('nameplate').hidden = true;
    near = null;
  }
  if(P.swim)controlText='WASD 游泳　C 下潜　空格 上浮 / 上岸　Shift 加速　鼠标 环视　V 视角　M 地图　Esc 设置';
  if(P.climb)controlText='正在攀爬　鼠标 环视';
  if(stunts.active||P.expression)controlText='空格 停止动作　WASD 移动取消　鼠标 环视　V 视角　Esc 设置';
  if(P.board)controlText=P.board.reclaim?"车主正在把你拉下车":P.board.exit?'正在下车':'正在上车';
  if(P.escalator)controlText='自动上行　鼠标 环视';
  if(P.washUse)controlText='正在洗手　请等待动作完成';
  if(P.ride&&traffic.active?.afloat)controlText=P.passenger?'水上停泊　Ctrl + 1 返回驾驶位':'水上行驶　W/S 加减速　A/D 转向　靠岸后可下车';
  if(P.flying&&flight.landing)controlText='自动降落中　鼠标 环视';
  if (orbit) controlText = 'Alt 自由视角　鼠标环视　P 拍照　松开 Alt 回正';
  if(companion?.inMatch){
    controlText='WASD 移动　'+(companion.active.kind==='basketball'?
      '左键 / E 投篮或抢断　右键 / T 变向或封盖　Shift + 左键 扣篮':
      '左键 / E 挥拍或发球'+(companion.active.kind==='badminton'?'　Shift + 左键 扣杀':''))+'　空格 跳跃　Backspace 退出比赛';
    $('prompt').textContent='';$('nameplate').hidden=true;near=null;
  }
  const petHint=!companion?.inMatch&&pets?.hint(time);
  if(petHint)$('prompt').textContent=petHint;
  const prompt=$('prompt');
  if(!mobile&&!P.ride&&!P.flying&&!P.seat&&!P.board&&!P.swim&&!P.washUse&&!P.escalator&&!stunts.active&&!P.expression&&!companion?.inMatch&&!orbit){
    const v=traffic.nearest();
    if(near?.station?.computer)controlText='E 坐下使用电脑　Esc 退出电脑　F 起身';
    if(P.chargeUse){prompt.textContent=P.chargeUse.unplug?'正在拔下充电器…':'正在接入充电器…';controlText='请等待操作完成';}
    else if(v?.kind==='ev'&&!v.wrecked&&v.charging){
      prompt.textContent=traffic.extra()?'正在充电 · 先按 [E] 拔下充电器，再按 [F] 骑车':'正在充电 · 请靠近车头，按 [E] 拔下充电器';
      controlText='E 先拔充电器　F 拔线后骑车　WASD 移动　V 视角　M 地图';
    }else if(v?.kind==='ev'&&!v.wrecked&&traffic.extra()){
      prompt.textContent='[F] 骑电动车　[E] 接上充电器';
    }
  }
  const rebound=prompt.textContent.replace(/\[([A-Z])\]|按住 E/g,(raw,key)=>key?'['+(mapping[key]??key)+']':keyLabels(raw));
  if(rebound!==prompt.textContent)prompt.textContent=rebound;
  if(!mobile&&!P.seat&&!P.board&&!P.chargeUse&&!P.washUse&&!P.escalator&&!companion?.inMatch){
    if(!controlText.includes('Esc'))controlText+='　Esc 设置';
    if(!controlText.includes('Enter'))controlText+='　Enter 作弊码';
    if(P.ride){
      controlText+='　E 左看　Q 右看　E+Q 车头';
      if(ridingArmed())controlText+='　滚轮 切枪　左键 射击　R 换弹'+(gear.slot===2?'　按住 E/Q 侧射':'');
    }
    if(gear.slot&&!P.flying&&!P.ride)controlText+='　Shift 跑　F 上车　E 互动　M 地图';
  }
  if(!near&&!P.ride&&!P.air&&!P.flying&&!P.seat&&!$('prompt').textContent){
    const route=world.routes.find(q=>Math.abs(q.x-P.x)<10&&Math.abs(q.z-P.z)<10&&
      Math.hypot(q.x-P.x,q.z-P.z)<10&&Math.abs((q.y??world.bridgeHeight(q.x,q.z))-P.y)<2);
    if(route)$('prompt').textContent=route.name+' · '+Math.ceil(distance(route))+' 米';
  }
  if(P.ride&&!P.board&&traffic.active?.tank)controlText='WASD 驾驶　鼠标 / 小键盘4、6 转炮塔　左键 / Ctrl 开炮　V 视角　空格 制动　F 下车';
  paintControls('↑ / 中键 手机　'+keyLabels(controlText));
  drawMap($('mini'), P);
  updateConsole(P.ride?traffic.active:null,$('mini'),traffic.instrumentSpeed(),night);
}
let lastShadow=-100,prev = 0,
  acc = 0;
// Fixed substeps consume real elapsed time. Rendering remains on every native RAF.
function advance(dt) {
  const h = P.ride||P.heli||P.air||P.flying||Math.abs(P.vy)>.1 ? 1/240 : 1/120;
  acc += dt;
  while (acc + 1e-10 >= h) {
    acc -= h;
    if (P.hitStop > 0) {
      P.hitStop = Math.max(0, P.hitStop - h);
      continue;
    }
    time += h;
    move(h, acc + 1e-10 < h);
  }
}
function frame(now) {
  const dt = Math.min(0.25, Math.max(0, (now - prev) / 1000));
  prev = now;
  tour?.tick(dt,mode==='play');
  classroom?.tick(dt,mode==='play');
  if(mode!=='play')companion?.tick(0,time,false);
  if (mode === 'play' || mode === 'home') {
    if (mode === 'home') time += dt;
    if (mode === 'home') {
      viewHands.hide();
      aerial();
    } else {
      if(P.expression&&(!canEquip()||gear.slot||P.flying||P.windup>0||P.air||P.punch||P.climb||keys.has('KeyW')||keys.has('KeyA')||keys.has('KeyS')||keys.has('KeyD')||!P.expression.update()))endExpression();
      advance(dt);
    }
    const focus = mode === 'home' ? originView : P;
    world.eye = mode === 'home' ? camera.position.y : P.y;
    world.detailScale=mode==='play'&&!P.heli&&!P.flying&&!sightActive()&&camera.position.y<30?[.72,.84,1][opticsKY.preset]:1;
    world.update(focus.x, focus.z, time);
    if(!$('wallClock').dataset.light)lighting();
    sun(camera.position, night);
    weather?.tick(dt,P,night,camera.position);
    sound.rainfall(mode==='play' ? weather?.exposure??'off' : 'off');
    heli?.tick(dt,P,mode==='play'&&P.heli&&(!firstPerson||!!flight.exit));
    if(mode==='play')for(const v of movingRoofs){
      animateRoof(v,dt);
      if(v.roofPhase===Number(v.roofOpen)){
        movingRoofs.delete(v);
        if(v===traffic.active)notify(v.roofOpen?'硬顶已完全收起':'硬顶已锁定',1);
      }
    }
    let castNow = crowd(mode === 'home' ? originView.spot : P, time, dt);
    if (mode === 'play') {
      castNow = castNow.concat(staff.update(dt, time));
      classroomPeople(P,time);
    } else classroomPeople(null,time);
    world.passers=castNow;
    const carry=traffic.update(dt, time, castNow, game.contact, camera, mode === 'play');
    if(mode==='play')roadFx(dt,time,P,traffic,world,camera,night);
    if(carry){
      self.root.position.x+=carry.x;self.root.position.y+=carry.y;self.root.position.z+=carry.z;
      camera.position.x+=carry.x;camera.position.y+=carry.y;camera.position.z+=carry.z;
      if(viewHands.root.visible)viewHands.paint(P,self,traffic.active,step,time);
    }
    updateLens(dt);
    const shake = game.tick(castNow, dt, time, traffic);
    if (!P.flying && Number.isFinite(shake)) camera.position.y += shake;
    if (P.swim && mode === 'play') camera.position.y = Math.max(camera.position.y, P.y + 1.04);
    if(mode==='play' && P.seat?.kind==='monitor') watchCampus(world,renderer,P,camera,time);
    camera.updateMatrixWorld();
    if (mode === 'play') {
      tasks.tick(dt, time);
      facilities.tick(dt,time,companion?.inMatch);
      companion?.tick(dt,time,true);
      facilities.drink.tick(dt);
      progress.tick(dt,time,traffic);
    }
    if (mode === 'play' && time > latest) {
      ui(castNow);
      latest = time + 0.078;
    }
    if(gear.slot&&(!canEquip()||P.ride&&!mobileGuns.includes(gear.slot)))equipment(0);
    const side=sideView();
    if(lastSide!==side){lastSide=side;sideSince=time;}
    P.sideBurst=mode==='play'&&ridingArmed()&&gear.slot===2&&Math.abs(side)===1&&time-sideSince>.14;
    P.gunYaw=side?P.yaw+side*Math.PI/2:view;
    world.shooterVehicle=P.ride?traffic.active:null;
    world.greenImpacts?.tick(time);
    gear.tick(world,dt,time,mode==='play',side!==2&&sightActive(),side!==2&&(firstPerson||sightActive())&&!orbit,self,P,orbit?.pitch??pitch,flight.landing);
    if(mode==='play')powers.paint(self,dt);
    relight(camera,night,weather.mode,mode==='play'&&P.ride?traffic.active:null);
    opticsKY.refresh(time,dt,mode==='play');
    renderer.shadowMap.autoUpdate=opticsKY.preset===2;
    if(!renderer.shadowMap.autoUpdate&&now-lastShadow>=(opticsKY.preset?65:100)){
      renderer.shadowMap.needsUpdate=true;lastShadow=now;
    }
    renderer.render(scene, camera);
    if (mode === 'play' && night && !nightSeen && typeof progress !== 'undefined' && progress) {
      nightSeen = true;
      progress.note('night');
    }
    if(mode==='play'&&!document.hidden&&dt<.16&&time>qualityCooldown){
      quality=clamp(quality+(dt>(opticsKY.preset===2?.023:.016)?1:-.55),0,60);
      steadyFrames=dt<(opticsKY.preset===2?.019:.012)?steadyFrames+1:0;
      const cap=opticsKY.cap(),floor=Math.min(cap,Math.max(.45,cap*.72));
      if(quality>=34&&ratio>floor||steadyFrames>240&&ratio+.09<cap){
        ratio=quality>=34?Math.max(floor,ratio-.09):Math.min(cap,ratio+.1);
        resize();quality=steadyFrames=0;qualityCooldown=time+6;
      }
    }
  }
  requestAnimationFrame(frame);
}
async function init() {
  if(!mobile)sound.prepareStunts(STUNTS);
  function loadBar(n,msg) {
    $('phase').textContent = msg;
    $('percent').textContent = n + '%';
    $('bar').style.transform = 'scaleX(' + n / 100 + ')';
  }
  async function stage(n, msg) {
    loadBar(n,msg);
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done,0)));
  }
  let done = 0;
  const loaded=()=>loadBar(++done*5, '正在读取地形与人物资源…');
  const resource = async (file, format) => {
    let r = await (window.takeStartup||fetch)(asset('./assets/data/' + file));
    if (!r.ok) throw Error(file);
    let result = await r[format]();
    loaded();
    return result;
  };
  loadBar(0, '正在读取开元校区地图…');
  const [data, models, dem, locations, , initialGround] = await Promise.all([
    resource('haust_real_map.json', 'json'),
    cast(loaded),
    resource('relief.bin', 'arrayBuffer').then((b) => new Int16Array(b)),
    resource('amap_pois.json', 'json'),
    treesReady,
    Promise.race([readTerrain(),new Promise(resolve=>setTimeout(resolve,1500,null))]),
  ]);
  if (dem.length !== 93 * 91) throw Error('高程数据不完整');
  await stage(35, initialGround?'正在恢复本机地形与河岸…':'正在生成开元校区地势…');
  world = new Campus(scene, data, locations.pois);
  world.initialGround=initialGround;
  world.noteDoor=(x,y,z,opening)=>sound.doorSound(Math.hypot(P.x-x,P.z-z,2*(P.y-y)),opening);
  world.message = notify;
  await world.assemble(data, dem, stage);
  opticsKY.register(world);
  (world.masonry??=masonry(world)).prepare();
  await stage(85, '正在就位多车种车队与 NPC…');
  traffic = fleet(world, P, models, notify, keyLabels);
  roadFx=roadFeedback(scene,mobile);
  flight = inspection(world, traffic, P, camera, notify);
  game = activity(world, P, models, notify);
  powers=traversal(world,P,notify,camera,gear);

  spots.push(
    { name: '国旗广场', x: world.flag.x - 4.65, z: world.flag.z - 27, yaw: .17 },
    { name: '世纪广场 · 大鼎', x: 0, z: world.dingZ - 27, yaw: 0 },
    { name: '乾园 · 私人电动车停车区', x: 488, z: 937, yaw: 0 },

    {name:'美子的茶 · 美子の茶',x:world.teaFront.x,y:world.teaFront.y,z:world.teaFront.z-1.8,yaw:0},
    { name: '小北门', x: -526.2, z: 132, yaw: Math.PI },
    { name: '龙翔街 · 龙翔商业街', x: -524, z: 70, yaw: Math.PI + 0.383 },
    { name: '西门', x: -1001, z: 935, yaw: 1.57 },
    { name: '南门（封闭，不通行）', x: -140, z: 1484, yaw: 0 },
    { name: '亲水木桥', x: 148, z: 520, yaw: 1.57 },
    { name: '图书馆电梯', x: -161, z: 71 },
    { name: '河南科技大学第一附属医院（开元院区）', x: 630, z: 1027 },
    ...world.routes.filter((q) => !spots.some((s) => s.name === q.name)),
  );
  staff = campusLife(world, P, models, notify);
  facilities = services(world, P, staff, {
    readBook:()=>classroom?.command('KeyE'),
    play, notify, jump, openPanel, option, view: () => view, balance: () => cash,
    dress:pause,visitInvite:()=>tasks?.active===4,
    note:(k,v)=>progress?.note(k,v),
    face(yaw, keepView=false) {if(!keepView){view=yaw; pitch=-.16;}},
    pay(cost) {
      if (cost > cash) { notify('余额不足'); return false; }
      saveBalance(-cost);
      return true;
    },
  });
  for(const hall of world.zones.filter(q=>q.counters||q.office)) {
    const spot=spots.find(s=>s.name===hall.n);
    const entry=world.routes.find(s=>s.name===hall.n);
    if(spot && entry) Object.assign(spot,entry);
  }
  spots.push(...staff.places, ...facilities.places);
  try{
    const saved=localStorage.getItem('kaiyuan.balance.v1');
    if(saved!==null&&Number.isFinite(Number(saved)))cash=Number(saved);
  }catch{}
  saveBalance();
  progress=campusProgress(world,P,{notify,openPanel,option,jump,play,
    options:$('options')});
  tasks=missions(world,P,models,traffic,hud,notify,saveBalance,progress);
  wardrobe = dressingRoom(scene, models, renderer);
  self = wardrobe.initial;
  if(!mobile)stunts.prepare(self,renderer,camera)?.catch(console.warn);

  self.root.position.set(P.x, 0.06, P.z);
  self.pose();

  crowd = walkers(world, models, mobile, traffic.list, staff.stations);
  classroomPeople=classroomLife(world,models,mobile,staff.stations);
  classroom=classroomSession(world,P,hud);
  await stage(93, '正在绘制校园导览图…');
  for(const v of traffic.list.filter(v=>v.roof&&v.showCar&&!v.traffic)){
    const q=v.root.position,a=v.root.rotation.y;
    spots.push({name:'跑车 · '+v.name,x:q.x+1.34*Math.cos(a),z:q.z-1.34*Math.sin(a),yaw:a-Math.PI/2});
  }
  pets=campusPets(world,P,spots,notify);
  drawMap=guide(world,spots.slice());
  for (const q of spots) {
    const b = document.createElement('button');
    b.textContent = q.name;
    b.onclick = () => jump(q);
    $('places').append(b);
  }
  shopDirectory();
  weather=campusWeather(scene,world,{mobile});
  relight=campusLight(scene,world,mobile);
  heli=sightseeingHeli(scene);
  tour=campusTour(world,P,{notify,spots});
  companion=campusCompanion(world,P,traffic,{
    notify,keyLabels,view:()=>view,hud,
    turnTo:yaw=>{view=yaw;},
    relocate:spot=>{jump(spot);pitch=-.17;},
    aim:()=>({fast:keys.has('ShiftLeft')||keys.has('ShiftRight'),side:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),depth:Number(keys.has('KeyW'))-Number(keys.has('KeyS'))}),
    dancing:()=>!!stunts.active,
    dance:def=>{
      if(!safeStuntState(P,time)||!stuntRoom(world,P,def.room))return false;
      equipment(0);P.vx=P.vz=0;view=P.yaw+Math.PI;pitch=-.115;stunts.start(def);return true;
    },
  });
  world.releaseCompanion=a=>{if(companion.active?.actor===a)companion.clear();};
  hud.querySelector('.stunt-trigger')?.remove();
  if(!mobile)saves=mapSaves(world,{gear,openPanel,option,notify,play});
  // Skip hidden subtrees only during the renderer's scene traversal.
  // Explicit world updates for collision, attachment and posing still work.
  const updateScene=scene.updateMatrixWorld;
  let drawing=false;
  scene.updateMatrixWorld=function(force){
    drawing=true;
    try{return updateScene.call(this,force)}finally{drawing=false}
  };
  function visibleUpdate(force){
    if(!drawing||this.visible)T.Object3D.prototype.updateMatrixWorld.call(this,force);
  }
  scene.traverse(o=>{
    if(o.children.length&&o.updateMatrixWorld===T.Object3D.prototype.updateMatrixWorld)o.updateMatrixWorld=visibleUpdate;
  });
  prepareHome();
  await stage(97, '正在渲染校园全景…');
  frame(performance.now());
  loadBar(100, '准备就绪');
  home.classList.remove('loading');
  if(mobile){
    home.hidden=true;
    home.querySelectorAll('button').forEach(b=>b.remove());
    hud.inert=panel.inert=true;
    document.body.classList.add('preview-ready');
    option('校园手机',openPhone,document.body).id='phoneTouch';
    return;
  }
  $('start').disabled = false;
  $('start').textContent = '进入校园　→';
}
await init();
