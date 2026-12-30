import { travelPhase } from './character-gait.js';
import { reactionPose } from './reactions.js';
import { T } from './kit.js';
import { person } from './people.js';
import { playerOutfits, playerLook, playerLookKey, readPlayerLook } from './wardrobe.js';
import { speak } from './sound.js';

// Keep the gameplay transform (including the current vehicle) when changing a rig.
export function dressingRoom(scene, models, renderer) {
  const cache = new Map();
  let current, chosen, preferredDye;
  function select(look) {
    const { female, outfit } = look;
    const n = (female?'f:':'m:')+outfit+':'+look.dye;
    if (!cache.has(n))
      cache.set(n, person(scene, models[+female], female ? 1.68 : 1.8, look));
    const a = cache.get(n);
    if (current && current !== a) {
      a.root.position.copy(current.root.position);
      a.root.quaternion.copy(current.root.quaternion);
      a.root.visible = current.root.visible;
      current.root.removeFromParent();
      scene.add(a.root);
    }
    chosen = n;
    return (current = a);
  }
  // Render a front and back contact sheet only on menu changes, not a second RAF.
  const studio = new T.Scene(), lens = new T.PerspectiveCamera(32, 0.74, 0.05, 10);
  studio.background = new T.Color(0xdeeaf4);
  const keyLight = new T.DirectionalLight(0xfff3dc, 1.85);
  keyLight.position.set(3, 6, 5);
  studio.add(keyLight, new T.HemisphereLight(0xffffff, 0xe4edff, 1.96));
  lens.position.set(0, 1.13, 3.58);
  lens.lookAt(0, 0.91, 0);
  // Draw the thumbnails off-screen. Resizing the game canvas would erase its paused frame.
  let target;
  const portraits = new Map();
  function preview(canvas,close=false) {
    const cacheKey=chosen+(close?':head':'');
    if (portraits.has(cacheKey)) {
      canvas.getContext('2d').putImageData(portraits.get(cacheKey), 0, 0);
      return;
    }
    const width = canvas.width / 2, height = canvas.height, stride = width * 4;
    target ??= new T.WebGLRenderTarget(width, height, { colorSpace: T.SRGBColorSpace, samples:Math.min(4,renderer.capabilities.maxSamples) });
    const previous = renderer.getRenderTarget(), pixels = new Uint8Array(stride * height);
    const image = new ImageData(canvas.width, height);
    const a = current.root, pos = a.position.clone(), rot = a.quaternion.clone(), visible = a.visible;
    try {
      studio.add(a);
      a.visible = true;
      a.position.set(0, 0, 0);
      a.rotation.set(0, 0, 0);
      current.pose();
      lens.position.z=close?.70:3.58;
      const focus=close?(current.look.female?1.55:1.66):.91;
      lens.position.y=close?focus:1.13;
      lens.lookAt(0,focus,0);
      for (let i = 0; i < 2; i++) {
        a.rotation.y = close?(i?-.88:0):i ? Math.PI - 0.46 : 0.23;
        a.updateMatrixWorld(true);
        renderer.setRenderTarget(target);
        renderer.render(studio, lens);
        // Resolve multisampling before reading the colour attachment.
        renderer.setRenderTarget(previous);
        renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
        for (let y = 0; y < height; y++) {
          const from = (height - 1 - y) * stride;
          image.data.set(pixels.subarray(from, from + stride), (2 * y + i) * stride);
        }
      }
      portraits.set(cacheKey, image);
      canvas.getContext('2d').putImageData(image, 0, 0);
    } finally {
      renderer.setRenderTarget(previous);
      scene.add(a);
      a.visible = visible;
      a.position.copy(pos);
      a.quaternion.copy(rot);
    }
  }
  function menu(parent, onChange) {
    const figure = document.createElement('figure');
    figure.className = 'wardrobe-preview';
    const photo = document.createElement('canvas');
    photo.width = 568;
    photo.height = 384;
    photo.setAttribute('role','img');
    let close=false;
    photo.tabIndex=0;photo.setAttribute('role','button');
    photo.onclick=()=>{close=!close;update();};
    photo.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();photo.click();}};
    const caption = document.createElement('figcaption');
    caption.setAttribute('role','status');
    figure.append(photo,caption);

    const row = document.createElement('section');
    row.className = 'wardrobe';
    row.setAttribute('aria-label', '主角衣柜');
    parent.append(figure,row);
    const group = (className,label) => {
      const el=document.createElement('div');
      el.className=className;
      el.setAttribute('role','group');
      el.setAttribute('aria-label',label);
      row.append(el);
      return el;
    };
    const bodyPicker=group('player-body-picker','选择主角');
    const hairPicker=group('player-body-picker','选择发色');
    hairPicker.style.gridTemplateColumns='repeat(5,minmax(0,1fr))';
    const outfitPicker=group('player-outfit-picker','选择套装');
    const choice = (parent,label,change) => {
      const b=document.createElement('button');
      b.type='button';
      b.textContent=label;
      b.onclick=()=>{
        select(change());
        try {
          const {female,outfit,dye}=current.look;
          localStorage.setItem(playerLookKey,JSON.stringify({female,outfit,dye:outfit<23?dye:preferredDye}));
        }catch{}
        update();
      };
      parent.append(b);
      return b;
    };
    const colors=['原色','栗棕','浅金','银白','烟灰'];
    preferredDye??=current.look.dye;
    const dyes=colors.map((label,i)=>{
      const btn=choice(hairPicker,label,()=>{
        preferredDye=i;close=true;
        return playerLook(current.look.female,current.look.outfit,i);
      });
      const dot=document.createElement('span');
      dot.className='outfit-swatch';
      dot.style.backgroundColor=['#221d21','#633e31','#c59359','#eceae3','#746d72'][i];
      btn.prepend(dot);
      return btn;
    });
    const bodies=['男主','女主'].map((label,i)=>
      choice(bodyPicker,label,()=>playerLook(Boolean(i),current.look.outfit,preferredDye)));
    const buttons=playerOutfits.map(({id,label,swatch})=>{
      const button=choice(outfitPicker,label,()=>playerLook(current.look.female,id,preferredDye));
      const color=document.createElement('span');
      color.className='outfit-swatch';
      color.setAttribute('aria-hidden','true');
      color.style.backgroundColor=swatch;
      button.prepend(color);
      return button;
    });
    function update() {
      const { female,outfit }=current.look,selected=playerOutfits.find(o=>o.id===outfit);
      hairPicker.style.display=outfit<23?'grid':'none';
      dyes.forEach((b,i)=>b.setAttribute('aria-pressed',String(current.look.dye===i)));
      bodies.forEach((b,i)=>b.setAttribute('aria-pressed',String(Number(female)===i)));
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(playerOutfits[i]===selected)));
      const label=(female?'女主':'男主')+' · '+selected.label+(outfit<23?' · '+colors[current.look.dye]:'');
      if(outfit>=23)close=false;
      photo.style.cursor=outfit>=23?'default':close?'zoom-out':'zoom-in';
      caption.textContent=label+(outfit>=23?'':close?' · 点图看全身':' · 点图看脸');
      photo.setAttribute('aria-label',caption.textContent);
      preview(photo,close);
      onChange(current);
    }
    update();
  }
  let initial;
  try { initial=readPlayerLook(localStorage); } catch { initial=playerLook(false,0); }
  return { initial: select(initial), menu };
}

const jobs = {
  secretary:['秘书',true,'你好，接待台可以查办事指引。','今天的会议材料已经送到了。'],
  leader:['校级领导',false,'同学，对校园还有什么建议吗？','你的意见我们记下了。'],
  diner:['拼桌同学',true,'这边空着，坐吧！','你也喜欢这家？下次一起去试试别的窗口。'],
  guard: ['校园保安', false, '同学，步行走窄闸，骑车走旁边的宽闸。', '机动车请走抬杆通道，注意让行。'],
  teacher: ['大学老师', true, '后排那位，别低头了，点到你啦！', '没听懂的先别走，咱再过一遍。'],
  professor: ['教授', false, '这题不难。别急，我还没说完，难的是下一题。', '坐前排吧，黑板上这一步最关键。'],
  president: ['校长', false, '同学，一起拍张照？记得把学校也拍进去。', '开元逛熟了吗？去会议中心门前看看露天舞台吧。'],
  cook: ['食堂打饭阿姨', true, '同学要哪个菜？今天阿姨不手抖！', '米饭够不够？不够再来加啊。'],
  doctor: ['医生', false, '状态恢复了，别再拿咖啡当水喝啦。', '今晚早点睡，早八可不等人。'],
  nurse: ['温柔护士', true, '歇好了吧？这回可别又空腹去跑步。', '水给你满上了，路上慢点儿。'],
  warden: ['宿管阿姨', true, '又忘带钥匙啦？先来这儿登记一下。', '快递拿了就上楼，别堆门口啊。'],
  tea: ['奶茶店员', true, '还是少冰三分糖？吸管在右手边。', '这杯刚做好，拿稳哦！'],
  owner: ['商铺老板', false, '刚下课吧？进来坐会儿，慢慢挑。', '老样子？给你留了一份呢。'],
};

// Bind stations to the same surveyed building/entrance anchors as the interior builders.
export function campusLife(w, P, models, notify) {
  const stations = [], pool = [], places = [];

  function place(role, site, x, z, y = w.bridgeHeight(x, z), yaw = Math.PI) {
    const [name] = jobs[role];
    stations.push({ role, site, x, y, z, yaw, name, dialog: true, line: 0 });
  }
  for(const b of w.booths) place('guard',b.site,b.gx,b.gz,b.y,b.yaw+Math.PI);
  for (const q of w.zones) {
    const { x, y, z, n, b } = q, front = z - b;
    if(q.office) {
      if(w.boyuan===q) {
        const g=q.guardPost;
        place('guard','博园南门',g.x,g.z,g.y,g.yaw);
        stations.at(-1).name='博园南门保安';
        stations.at(-1).lines=['同学，博园从南门进，请按 E 登记。','离开记得走南门，再来需要重新登记。'];
        place('president',n,q.rooms[0].x+1.7,q.rooms[0].z+3.6,y);
        place('leader',n,q.rooms[1].x+1.7,q.rooms[1].z+3.6,y);
      }
      place('secretary',n,q.reception.x,q.reception.z+(w.boyuan===q?-2.6:2.6),y,w.boyuan===q?0:Math.PI);
    } else if (n.startsWith('公教')) {
      const u = w.buildings.find((a) => a.name === n)?.classroomOffset ?? 18;
      for (let i = 0; i < 3; i++)
        place(i === 1 ? 'professor' : 'teacher', n, x + u, z + 3.85, y + i * 4);
    } else if (/园\d/.test(n)) {
      place('warden', n, x - 5, front + 0.77, y);
    } else if (q.counters) {
      for (const c of q.counters) place('cook', n, c.x, c.z, c.y);
      for(const seat of q.shared||[]) {
        const {x,y,z}=seat.friend;
        place('diner',n,x,z,y);
        stations.at(-1).seat=seat;
      }
      const first = q.counters[0].point;
      places.push({ name: n + ' · 打饭窗口', x: first.x, y: first.y, z: first.z });
    } else if (n.endsWith('餐厅')) {
      place('cook', n, x, front + 18.85, y);
      places.push({ name: n + ' · 打饭窗口', x, z: front + 16.2 });
    } else if (n.includes('会议')) {
      place('president', n, ...q.outside(-3.4, 15), undefined, q.yaw + Math.PI);
    } else if (n === '图书馆') {
      place('president', '图书馆广场', -161, front - 10);
      places.push({ name: '图书馆广场 · 校长合影', x: -161, z: front - 12 });
    } else if (/教学楼|工科\d|文科|学院|工程试验/.test(n) && b >= 7) {
      place('professor', n, x + Math.min(q.a - 10, 13), z + Math.min(0, 10 - b) + 3.85, y);
    }
  }
  const c=w.clinic;
  const hospitals=[
    [c.n,c.x,c.z+5.26,c.y],
    ['河南科技大学第一附属医院（开元院区）',625,1059,undefined],
  ];
  for (const [site,x,z,y] of hospitals) {
    place('doctor',site,x-1.6,z,y);
    place('nurse',site,x+1.6,z,y);
    if(site!==c.n) places.push({name:site+' · 医护',x,z:z-2.4});
  }
  for (const s of w.stops) {
    if (s.service || s.directory) continue;
    const isTea = /蜜雪冰城|美子[的の]茶|奶茶|茶百道|1点点|古茗|茶饮/.test(s.name);
    if (!isTea && s.poi?.zone !== 'street') continue;
    const yaw = s.yaw ?? Math.PI;
    const jing = s.name.startsWith('菁园12号楼');
    const x = s.x + Math.cos(yaw) * 1.12, z = s.z - Math.sin(yaw) * 1.12 + (jing ? 2.55 : 0);
    place(isTea ? 'tea' : 'owner', s.name, x, z, s.y, yaw);
  }
  let next = -1, live = [], lastX = Infinity, lastZ = Infinity;
  function update(dt, time) {

    if (time >= next || Math.hypot(P.x - lastX, P.z - lastZ) > 5) {
      next = time + 0.22;
      lastX = P.x;
      lastZ = P.z;
      const distance = (p) => Math.hypot(P.x - p.x, P.z - p.z);
      const nearby = stations.filter((p) => Math.abs(P.y - p.y) < 3.4 && distance(p) < 32)
        .sort((a, b) => distance(a) - distance(b)).slice(0, 10);
      for (const a of pool) if (!nearby.includes(a.owner)) {
        a.owner = null;
        a.root.visible = false;
      }
      live = nearby.map((p) => {
        let a = pool.find((b) => b.owner === p);
        if (a) return a;
        a = pool.find((b) => !b.owner && b.look.role === p.role);
        if (!a) {
          const female = jobs[p.role][1];
          a = person(w.scene, models[+female], female ? 1.65 : 1.77, { role: p.role, female });
          pool.push(a);
        }
        a.owner = p;
        a.gaitPhase=0; p.gait=0;
        a.root.visible = true;
        a.root.position.set(p.x, p.y + 0.055, p.z);
        a.root.rotation.set(0,p.yaw,0);
        return a;
      });
    }
    for (const a of live) {
      if (reactionPose(w,a,P,time,dt)) continue;
      const p=a.owner, x=a.root.position.x, z=a.root.position.z;
      const pos=w.walkByTraffic?.(a,p,p.x,p.z,p.y,dt,{anchor:true});
      if(pos)a.root.position.set(pos.x,p.y+.055,pos.z);
      const dx=a.root.position.x-x,dz=a.root.position.z-z, travel=Math.hypot(dx,dz);
      const angle=(p.talk>time?Math.atan2(P.x-a.root.position.x,P.z-a.root.position.z):
        travel>.003?Math.atan2(dx,dz):p.yaw)-a.root.rotation.y;
      a.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 7));
      p.gait=T.MathUtils.damp(p.gait||0,Math.min(3,travel/Math.max(.001,dt)),14,dt);
      p.groundLift=.055;
      a.gaitPhase=travelPhase(a.gaitPhase||0,travel,p.gait);
      a.pose(a.gaitPhase,false,travel>.001,p,time);
    }
    return live;
  }
  // The scene's original words stay visible. A partial recording is explicitly
  // identified as a greeting, with the unrecorded answer kept as subtitles.
  const opening={
    secretary:['soft','card'], leader:['low','low'], diner:['dining','picnic'],
    guard:['gate','line'], teacher:['desk','desk'], professor:['low','low'],
    president:['low','low'], cook:['soft','soft'], doctor:['water','low'],
    nurse:['soft','water'], warden:['card','soft'], tea:['usual','soft'], owner:['low','low'],
  };
  function talk(actor, time) {
    const p = actor.owner;
    if (!p?.role || p.reaction) return;
    const i=(p.line++ + (p.role==='professor'?1:0))%2, line=p.lines?.[i]??jobs[p.role][2+i];
    p.talkStart=time;
    p.talk=time+Math.min(5,Math.max(2.3,line.length*.19+.4));
    const caption=p.name+'：'+line;
    notify(caption,4.5);
    const greeting=p.role==='warden' && i===1 && p.site.includes('菁园')?'delivery':opening[p.role]?.[i];
    speak(line,{greeting,onGreeting(words){
      if(p.talkStart!==time || p.reaction || document.getElementById('toast')?.textContent!==caption) return;
      notify(p.name+'：'+words.replace(/，$/,'')+'　· 字幕：'+line,4.5);
    }});
  }
  return { places, stations, update, talk };
}
