const key='kaiyuan.album.v1';
const safe=(values)=>Array.isArray(values)?values.filter(x=>typeof x==='string').slice(0,250):[];
const clock=s=>Number.isFinite(s)?(s/60|0)+':'+(s%60).toFixed(2).padStart(5,'0'):'—';
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);

export function campusProgress(w,P,api) {
  let stored;
  try {stored=JSON.parse(localStorage.getItem(key)||'{}');} catch {}
  const state={marks:new Set(safe(stored?.marks)),finished:new Set(safe(stored?.finished)),
    eggs:new Set(safe(stored?.eggs)),events:new Set(safe(stored?.events)),races:{}};
  const raceKeys=['relay-jia','relay-jing','relay-qian'];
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
  function near(){
    if(P.air||P.swim||P.ride||P.board||P.flying||P.seat)return null;
    return eggs.filter(e=>!state.eggs.has(e.id))
      .filter(s=>Math.abs(s.y-P.y)<1.36&&dist(P,s)<2.58).sort((a,b)=>dist(P,a)-dist(P,b))[0];
  }
  function collect(m){
    if(add(state.eggs,m.id)){
      const lines={pavilion:'愿你把赶路的时间，也留一点给花。',reading:'你翻到的这本书，曾经陪另一位同学等雨停。','tea-cup':'把空杯投进回收桶，下次再来挑喜欢的茶。'};
      api.notify('彩蛋 · '+m.name+'：'+lines[m.id],5);
    }
  }
  function tick(dt,time,fleet){
    if(P.ride&&fleet.active?.kind==='ev') note('ev');
    if(Math.abs(w.lift.levels.at(-1)-P.y)<.14&&dist(P,w.lift)<8.7&&!P.air) note('library5');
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
    for(const [name,fn] of [[earned.length+' 成就',()=>show('awards')],
      ['三园成绩',()=>show('times')],['返回漫游',api.play]]) api.option(name,fn,nav);
    return root;
  };
  function show(page='awards'){
    const counters={'awards':earned.filter(x=>x[1]()).length+'/'+earned.length,'times':'离线'};
    const titles={awards:'校园成就',times:'三园竞速 · 本机成绩'};
    const root=controls(titles[page]+' · '+counters[page]);
    const area=element(root,'section');area.className='progress-entries';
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
  return {eggs,state,near,collect,tick,show,note,record,clock,get gardenPhoto(){return gardenPhoto;}};
}
