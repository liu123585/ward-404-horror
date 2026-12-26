import { T, group, sign, orb } from './kit.js';

const key='kaiyuan.album.v1';
const safe=(values)=>Array.isArray(values)?values.filter(x=>typeof x==='string').slice(0,250):[];
const clock=s=>Number.isFinite(s)?(s/60|0)+':'+(s%60).toFixed(2).padStart(5,'0'):'—';
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);

// Use only visible, named features already built on campus; these are game
// check-in points, not assertions of surveyed entrances.
function locationBook(w) {
  const pick=n=>w.routes.find(p=>p.name===n);
  const zone=n=>w.zones.find(q=>q.n===n);
  const entry=(n,dir=null)=>{
    const q=zone(n);
    const d=q?.entries?.find(d=>d.name===dir)||q?.entries?.[0];
    return d ? [d.x+d.dx*5.4,d.z+d.dz*5.4] : q?[q.x,q.z-q.b-6]:null;
  };
  const bridge=w.taixue;
  const tea=w.teaFront;
  const g=w.garden;
  const len=typeof bridge?.end==='number'?bridge.end:300;
  const routes=[
    ['north','开元北门',[-7.5,11]],['library','开元图书馆',[-173.1,47.0]],
    ['flag','国旗广场',[w.flag.x-4.1,w.flag.z-16]],['taixue','太学桥',[-13,len+4]],
    ['ding','世纪广场 · 大鼎',[1.45,w.dingZ-29]],['meeting','会议中心下沉广场',zone('会议中心')?.outside(-2.1,14.5)],
    ['gym','体育馆',entry('体育馆')],['track','主体育场',pick('开元主体育场 · 西看台外广场')],
    ['court','嘉园二区东侧篮球场',w.jiaCourts?.[0]],['clinic','校医院 · 开元门诊',pick('校医院 · 开元门诊（布局示意）')],
    ['gong1','公教1号楼',((p)=>[p[0]+9.2,p[1]])(entry('公教1号楼'))],['gong5','公教5号楼',entry('公教5号楼')],
    ['engineer','工科3号楼',entry('工科3号楼')],['med','农医教学楼',entry('农医教学楼')],
    ['arts1','文科一号楼',entry('文科一号楼','东门')],['arts2','文科二号楼',entry('文科二号楼','南门西')],
    ['boyuan','博园',zone('博园')?.gate],['zhiyuan','致远楼',entry('致远楼')],
    ['jia','嘉园餐厅',((p)=>[p[0]+2.8,p[1]-8.8])(entry('嘉园餐厅','东门'))],['jing','菁园餐厅',entry('菁园餐厅','南门')],
    ['qian','乾园餐厅',entry('乾园餐厅','南门')],['tea','美子的茶',[tea?.x-1.7,tea?.z-1.8]],
    ['underground','乾园地下街北门',w.market.flights.find(f=>f.id==='北门')?.outside],
    ['post','乾园地下街南排快递',w.parcelPoints.find(s=>s.z>932)],
    ['peony','牡丹广场（牡丹园）',[g.x,g.z-10]],['bridge','亲水木桥',[148,520]],
    ['longxiang','龙翔商业街',[-524,68]],['small','小北门',[-525,137]],
    ['west','西门',[-969,935]],['south','南门',[-140,1482]],
  ];
  return routes.map(([id,name,point],i)=>{
    let x,z,y;
    if(Array.isArray(point)) [x,z]=point;
    else if(point) ({x,z,y}=point);
    if(!Number.isFinite(x+z)) return null;
    const lower=y!=null && w.below({x,y,z});
    for(let r=0;r<=9;r+=1) for(let k=0;k<(r?12:1);k++){
      const X=x+r*Math.cos(k*Math.PI/6), Z=z+r*Math.sin(k*Math.PI/6);
      const Y=lower?y:w.bridgeHeight(X,Z,y);
      if((!lower||w.below({x:X,y:Y,z:Z})) && !w.solid(X,Z,.62,false,Y)&&
        (w.lake(X,Z)==null||w.deck(X,Z)!=null)&&!w.entry(X,Z))
        return {id,name,x:X,y:Y,z:Z,number:i+1,checkpoint:true};
    }
    return null;
  }).filter(Boolean);
}

export function campusProgress(w,P,api) {
  let stored;
  try {stored=JSON.parse(localStorage.getItem(key)||'{}');} catch {}
  const state={marks:new Set(safe(stored?.marks)),finished:new Set(safe(stored?.finished)),
    eggs:new Set(safe(stored?.eggs)),events:new Set(safe(stored?.events)),races:{}};
  const marks=locationBook(w), raceKeys=['relay-jia','relay-jing','relay-qian'];
  for(const id of raceKeys) {
    const list=stored?.races?.[id];
    state.races[id]=Array.isArray(list)?list.filter(o=>Number.isFinite(o?.seconds)&&o.seconds>0&&o.seconds<3600)
      .slice(0,9).sort((a,b)=>a.seconds-b.seconds).slice(0,5).map(o=>({
        seconds:o.seconds, date:String(o.date||'').slice(0,10),
        radii:Array.isArray(o.radii)?o.radii.filter(n=>Number.isFinite(n)&&n>=0&&n<=o.seconds).slice(0,30):[],
      })):[];
  }
  const eggs=[
    ['pavilion','花开留声',[w.garden.x,w.garden.z+2]],
    ['reading','一张旧书签',[-180,71]],
    // Separate the easter egg from the ordering counter's interaction radius.
    ['tea-cup','空杯悄悄话',[w.teaFront.x+4.55,w.teaFront.z+2.31]],
  ].map(([id,name,[x,z]])=>({id,name,x,z,y:w.bridgeHeight(x,z)}));
  const names=['嘉园环道','菁园环道','乾园环道'];
  const earned=[
    ['踏入开元',()=>state.marks.size>=1],['五处留念',()=>state.marks.size>=5],
    ['校园半程',()=>state.marks.size>=15],['开元地图通',()=>state.marks.size>=30],
    ['首件委托',()=>state.finished.size>=1],['校园熟人',()=>state.finished.size>=4],
    ['开元解题王',()=>state.finished.size>=8],['十二关全通',()=>state.finished.size>=12],
    ['嘉园冲线',()=>state.races[raceKeys[0]].length],['菁园冲线',()=>state.races[raceKeys[1]].length],
    ['乾园冲线',()=>state.races[raceKeys[2]].length],['三园赛手',()=>raceKeys.every(k=>state.races[k].length)],
    ['课表达人',()=>['工科','文科','农医','公教'].every(k=>state.events.has('course:'+k))],
    ['拼桌搭子',()=>[...state.events].some(k=>k.startsWith('share:'))],['校园留影',()=>state.events.has('photo')],
    ['夜游开元',()=>state.events.has('night')],['到过阅览层',()=>state.events.has('library5')],
    ['试过校园小电驴',()=>state.events.has('ev')],['找到彩蛋',()=>state.eggs.size>=1],
    ['三处小秘密',()=>state.eggs.size>=3],
  ];
  function save(){
    try {localStorage.setItem(key,JSON.stringify({
      marks:[...state.marks],finished:[...state.finished],eggs:[...state.eggs],
      events:[...state.events],races:state.races,
    }));}catch{}
  }
  function add(set,id){
    if(set.has(id))return false;
    set.add(id);save();return true;
  }
  let gardenPhoto=false;
  function note(kind,value){
    if(kind==='photo'&&dist(P,w.garden)<19)gardenPhoto=true;
    if(kind==='mission')add(state.finished,String(value));
    else add(state.events,kind+(value==null?'':':'+String(value)));
  }
  function record(id,seconds,radii){
    if(!raceKeys.includes(id)||!Number.isFinite(seconds)||seconds<=0||seconds>=3600)return;
    const t={date:new Date().toISOString().slice(0,10),seconds:+seconds.toFixed(3),
      radii:radii.map(n=>Math.min(seconds,+n.toFixed(3)))};
    const rows=state.races[id], pb=!rows.length||seconds<rows[0].seconds;
    rows.push(t);rows.sort((a,b)=>a.seconds-b.seconds);rows.splice(5);
    save();return pb;
  }
  const icon=new T.MeshBasicMaterial({color:0x58dfce});
  for(const m of marks){
    const g=m.model=group(w.scene,m.x,m.y+.92,m.z);
    orb(g,icon,0,0,0,.34,.54,.22);
    for(const rot of [0,Math.PI]) sign(g,String(m.number).padStart(2,'0'),0,0,rot===0?.225:-.225,.39,.43,'#fff6d2','#23646b',rot);
    g.visible=false;m.done=state.marks.has(m.id);
  }
  function near(){
    if(P.air||P.swim||P.ride||P.board||P.flying||P.seat)return null;
    return [...marks.filter(m=>!state.marks.has(m.id)),...eggs.filter(e=>!state.eggs.has(e.id))]
      .filter(s=>Math.abs(s.y-P.y)<1.36&&dist(P,s)<2.58).sort((a,b)=>dist(P,a)-dist(P,b))[0];
  }
  function collect(m){
    if(m.checkpoint) {
      if(add(state.marks,m.id)){
        m.done=true;m.model.visible=false;
        api.notify('已打卡 · '+m.name+'　'+state.marks.size+'/30',2.55);
      }
    } else if(add(state.eggs,m.id)){
      const lines={pavilion:'愿你把赶路的时间，也留一点给花。',reading:'你翻到的这本书，曾经陪另一位同学等雨停。','tea-cup':'把空杯投进回收桶，下次再来挑喜欢的茶。'};
      api.notify('彩蛋 · '+m.name+'：'+lines[m.id],5);
    }
  }
  function tick(dt,time,fleet){
    for(const m of marks){
      m.model.visible=!state.marks.has(m.id)&&dist(P,m)<110&&Math.abs(P.y-m.y)<28;
      if(m.model.visible){m.model.rotation.y=time*.93;m.model.position.y=m.y+.93+Math.sin(time*2+m.number)*.1;}
    }
    if(P.ride&&fleet.active?.kind==='ev') note('ev');
    if(Math.abs(w.lift.levels.at(-1)-P.y)<.14&&dist(P,w.lift)<8.7&&!P.air) note('library5');
    const value=state.marks.size+'/30';
    if(api.counter.textContent!==value)api.counter.textContent=value;
  }
  function element(parent,tag,value){
    const a=document.createElement(tag);a.textContent=value??'';parent.append(a);return a;
  }
  function graph(parent, row){
    const c=document.createElement('canvas');c.width=620;c.height=218;c.className='race-chart';
    c.setAttribute('aria-label','横轴为打卡门顺序，纵轴为用时；图下也有成绩文字');parent.append(c);
    const ctx=c.getContext('2d'), pts=[0,...row.radii];
    ctx.fillStyle='#122b41';ctx.fillRect(0,0,620,218);
    ctx.font='14px Microsoft YaHei,sans-serif';ctx.fillStyle='#d9ebe0';ctx.fillText('最佳圈分段累计用时（秒）',22,23);
    const left=47,right=590,base=176,height=130,max=Math.max(row.seconds,1),n=Math.max(1,pts.length-1);
    ctx.strokeStyle='#4d6374';ctx.fillStyle='#e9eddd';
    for(let i=0;i<4;i++){
      const y=base-height*i/3;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(Math.round(max*i/3),12,y+3);
    }
    ctx.strokeStyle='#7ae5cb';ctx.lineWidth=3;ctx.beginPath();
    pts.forEach((t,i)=>ctx[i?'lineTo':'moveTo'](left+(right-left)*i/n,base-height*t/max));ctx.stroke();
    pts.forEach((t,i)=>{const x=left+(right-left)*i/n,y=base-height*t/max;
      ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);ctx.fill();});
    ctx.fillText('起点',left,201);ctx.fillText('终点 '+clock(row.seconds),right-98,201);
  }
  const controls=(title)=>{
    api.openPanel('progress',title);
    const root=api.options;
    const nav=element(root,'nav');
    nav.className='progress-nav';
    for(const [name,fn] of [['30 地标',()=>show('book')],['20 成就',()=>show('awards')],
      ['三园成绩',()=>show('times')],['返回漫游',api.play]]) api.option(name,fn,nav);
    return root;
  };
  function show(page='book'){
    const counters={'book':state.marks.size+'/30','awards':earned.filter(x=>x[1]()).length+'/20','times':'离线'};
    const titles={book:'地标打卡册',awards:'校园成就',times:'三园竞速 · 本机成绩'};
    const root=controls(titles[page]+' · '+counters[page]);
    const area=element(root,'section');area.className='progress-entries';
    if(page==='book') for(const m of marks){
      const done=state.marks.has(m.id), b=api.option((done?'✓　':'○　')+m.number+'　'+m.name,()=>api.jump(m),area);
      if(b)b.title=done?'已打卡':'前往后靠近，按 E 打卡';
    }
    if(page==='awards') {
      for(const [name,earnedNow] of earned) element(area,'p',(earnedNow()?'✓　':'○　')+name);
      element(area,'p','彩蛋：凉亭、书架和地面茶店各藏一张小提示。');
    }
    if(page==='times') {
      for(const [i,id] of raceKeys.entries()){
        const r=state.races[id],node=element(area,'article');
        element(node,'h3',names[i]);
        if(!r.length)element(node,'p','暂无成绩。在暂停菜单的「玩法比赛」中选择赛道。');
        else {graph(node,r[0]);r.forEach((o,j)=>element(node,'p',(j+1)+'　'+clock(o.seconds)+'　'+o.date));}
      }
      element(area,'p','仅保存本设备的前 5 圈，不发送网络数据。');
    }
  }
  return {marks,eggs,state,near,collect,tick,show,note,record,clock,get gardenPhoto(){return gardenPhoto;}};
}
