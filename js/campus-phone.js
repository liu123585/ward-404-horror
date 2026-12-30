// Only fixed HTTPS destinations. No game-side account storage.
const apps=[
  ['我i科大','河','#2377c6','i.haust.edu.cn/main.html#/Tourist','学校智慧校园门户',1119046005],
  ['学习通','学','#ef6233','passport2.chaoxing.com/login','超星账号登录'],
  ['U校园','U','#00a693','u.unipus.cn/index','外语学习平台'],
  ['运动世界','↗','#5573ea','www.iydsj.com/index.html','万航官网 · 校园跑请使用官方应用',1099174257],
  ['抖音','♪','#10121f','www.douyin.com/','视频与直播'],
  ['快手','▶','#f85b1a','www.kuaishou.com/','短视频与直播',440948110],
  ['哔哩哔哩','TV','#ed729e','www.bilibili.com/','视频与番剧'],
  ['小红书','红','#ec3657','www.xiaohongshu.com/explore','社区与笔记',741292507],
  ['豆包','◕','#4876e0','www.doubao.com/chat/','豆包对话'],
  ['DeepSeek','D','#365df6','chat.deepseek.com/','智能对话','www.deepseek.com/'],
  ['校园地图','⌖','#149888'],
  ['成就','★','#e79724'],
  ['电话','☎','#13ae72'],
  ['通讯录','人','#68799b'],
  ['微信','•••','#0aad60','wx.qq.com/','微信网页版 · 账号需支持网页登录',414478124],
  ['QQ','QQ','#138ad6','im.qq.com/','QQ 官网 · 聊天请使用官方客户端',444934666]
];
// Simple, local pictograms. No third-party scripts or requests on the home screen.
const glyphs={
  '我i科大':'M2 9L12 3L22 9ZM4 20H20M6 11V17M10 11V17M14 11V17M18 11V17',
  '学习通':'M12 7Q7 4 2 6V19Q7 17 12 20Q17 17 22 19V6Q17 4 12 7V20M6 10L9 11M15 11L18 10',
  '运动世界':'M3 13H7L10 5L14 19L17 10L19 13H22M3 18H6M18 5H21',
  '抖音':'M10 17V5L20 3V15M10 17A3.5 2.8 0 1 1 3 17A3.5 2.8 0 1 1 10 17M20 15A3.5 2.8 0 1 1 13 15A3.5 2.8 0 1 1 20 15',
  '快手':'M5 6H14Q16 6 16 8V16Q16 18 14 18H5Q3 18 3 16V8Q3 6 5 6ZM16 10L22 7V17L16 14',
  '哔哩哔哩':'M6 3L10 7M18 3L14 7M5 7H19Q22 7 22 10V17Q22 20 19 20H5Q2 20 2 17V10Q2 7 5 7ZM8 12V15M16 12V15',
  '小红书':'M5 4H20V20H5Q3 20 3 18V6Q3 4 5 4ZM8 4V20M12 8H17M12 12H15',
  '豆包':'M3 12Q3 4 12 4Q21 4 21 12Q21 20 12 20H4L5 17Q3 15 3 12ZM8 11V12M16 11V12M10 15Q12 17 14 15',
  '校园地图':'M2 6L9 3L15 6L22 3V18L15 21L9 18L2 21ZM9 3V18M15 6V21',
  '成就':'M6 4H18V9Q18 15 12 15Q6 15 6 9ZM6 6H2Q2 12 7 12M18 6H22Q22 12 17 12M12 15V20M8 21H16',
  '电话':'M3 6L6 3Q7 2 8 4L10 8L8 11Q9 14 13 16L16 14L21 17Q22 18 20 20Q17 23 10 18Q2 12 3 6Z',
  '通讯录':'M5 3H20V21H5ZM3 7H6M3 12H6M3 17H6M16 9A3 3 0 1 1 10 9A3 3 0 1 1 16 9M9 17Q13 11 17 17',
  '微信':'M4 15Q2 13 2 10Q2 3 11 3Q20 3 20 10Q20 17 11 17H9L4 20ZM7 10H7.2M11 10H11.2M15 10H15.2'
};
const contacts=[
  ['北门值班室',0,'从这里出发，沿主路向南就能到图书馆。'],
  ['图书馆服务台',1,'到馆后可以找电梯，也可以走外侧台阶。'],
  ['公教楼教务台',3,'想体验上课？去公教二号楼 110 试试。'],
  ['嘉园餐厅',5,'到窗口选餐，记得去取餐口拿餐。'],
  ['菁园餐厅',6,'来一楼看看今天想吃什么吧。'],
  ['乾园餐厅',7,'地下街就在餐厅南边。']
];
export function campusPhone({mobile,leave,position,spots,tone}){
  const list=apps.slice();
  if(mobile)list.splice(10,2,['校网','校','#149888','www.haust.edu.cn/','河南科技大学官网'],
    ['信息服务','i','#e79724','metic.haust.edu.cn/','学校信息化服务']);
  const shell=document.createElement('dialog');
  shell.id='kyPhone';shell.setAttribute('aria-label','开元手机');
  shell.innerHTML='<header><time></time><i></i><span>▂▄▆ ▰</span></header><section></section><footer><div class="phoneHints"></div><button><kbd></kbd>返回</button><button aria-label="手机主页"><kbd></kbd>主页</button><button><kbd></kbd>收起</button></footer>';
  document.body.append(shell);
  const screen=shell.querySelector('section'),clock=shell.querySelector('time');
  let homeIndex=0,history=[],timer,items=[],columns=4;
  const recent=[];
  let refreshDay;
  function node(tag,text,parent=screen){
    const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
  }
  function button(label,click,url){
    const el=node(url?'a':'button',label);
    if(url){el.href='https://'+url;el.target='_blank';el.rel='noopener noreferrer';el.referrerPolicy='no-referrer';}
    else el.onclick=click;
    items.push(el);return el;
  }
  function page(title){
    refreshDay=null;
    shell.classList.remove('reading','expanded','school');
    screen.replaceChildren();items=[];columns=title?1:4;
    screen.className=title?'detail':'icons';
    if(title)node('h2',title);
  }
  function enter(render){
    const focus=items.indexOf(document.activeElement);
    history.push({render:current,focus});current=render;render();
    (items.find(el=>el.getClientRects().length)||items[0])?.focus({preventScroll:true});screen.scrollTop=0;guide();
  }
  function icon(parent,[name,mark,color]){
    const tile=node('b',mark,parent);tile.style.setProperty('--tile',color);
    tile.setAttribute('aria-hidden','true');tile.dataset.name=name;
    if(glyphs[name])tile.innerHTML='<svg width="62%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyphs[name]+'"/></svg>';
  }
  // Published school calendar and both timetables. All dates are Beijing time.
  // https://jwc.haust.edu.cn/rddh/xlap.htm and /rddh/zxsj.htm
  const terms=[
    ['2026-08-31','2027-01-18','秋季学期'],
    ['2027-02-22','2027-07-05','春季学期']
  ];
  function schoolDay(now=Date.now()){
    const local=new Date(now+8*3600000);
    const date=local.toISOString().slice(0,10);
    const term=terms.find(([a,b])=>date>=a&&date<b);
    const summer=local.getUTCMonth()>=4&&local.getUTCMonth()<9;
    const minute=local.getUTCHours()*60+local.getUTCMinutes();
    const starts=[480,535,600,655,840,890,955,1010,1060,1140,1190,1240]
      .map((m,i)=>summer&&i>=4?m+30:m);
    const period=starts.findIndex(m=>minute>=m&&minute<m+45);
    const next=starts.findIndex(m=>m>minute);
    const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
    const week=term?1+Math.floor((Date.parse(date)-Date.parse(term[0]))/604800000):0;
    const season=term?term[2]+' · 第 '+week+' 周':
      date>='2027-01-18'&&date<='2027-02-19'?'寒假':
      date>='2027-07-05'&&date<='2027-08-27'?'暑假':'校历安排';
    return {date,season,summer,period,starts,time,weekday:'日一二三四五六'[local.getUTCDay()],
      label:period>=0?'第 '+(period+1)+' 节 · '+time(starts[period]+45)+' 下课':
        next>=0?'第 '+(next+1)+' 节 · '+time(starts[next])+' 开始':'今日作息已结束'};
  }
  function academicPage(title){
    page(title);shell.classList.add('school');screen.className='academics';screen.scrollTop=0;
  }
  function dailyBanner(){
    const banner=node('div','');banner.className='academicToday';
    const update=()=>{
      const d=schoolDay();
      banner.replaceChildren();
      node('small',d.date+'　周'+d.weekday+'　北京时间',banner);
      node('strong',d.season,banner);
      node('span',d.season.endsWith('假')?'假期期间 · 以学校通知为准':'校内作息　'+d.label,banner);
    };
    update();refreshDay=update;
  }
  function periods(){
    academicPage('作息时间');
    const render=()=>{
      const d=schoolDay();
      table.replaceChildren();
      node('small',d.summer?'5 月 1 日起 · 夏季作息':'10 月 1 日起 · 秋冬作息',table);
      d.starts.forEach((m,i)=>{
        const row=node('div','',table);
        node('span','第 '+(i+1)+' 节',row);
        node('strong',d.time(m)+' – '+d.time(m+45),row);
        if(d.period===i)row.className='current';
        if(i===1)node('small','课间操　09:40 – 10:00',table);
      });
    };
    button('教务处原表 ↗',null,'jwc.haust.edu.cn/rddh/zxsj.htm');
    const table=node('div','');table.className='academicRows';
    render();refreshDay=render;
  }
  function calendar(){
    academicPage('2026–2027 学年');
    button('教务处校历原图 ↗',null,'jwc.haust.edu.cn/rddh/xlap.htm');
    dailyBanner();
    const rows=node('div','');rows.className='academicRows';
    for(const [title,dates] of [['秋季开课','2026 年 8 月 31 日'],['寒假','1 月 18 日 – 2 月 19 日'],
      ['春季开课','2027 年 2 月 22 日'],['运动会','4 月 16 – 18 日'],['暑假','7 月 5 日 – 8 月 27 日']]){
      const row=node('div','',rows);node('span',title,row);node('strong',dates,row);
    }
  }
  const portal='i.haust.edu.cn/main.html#/Tourist';
  const study='jwgl.haust.edu.cn/';
  // Local date selection uses Beijing dates. Never infer lessons or vacancies.
  function weekStrip(){
    let day=Date.parse(schoolDay().date);
    const unit=86400000;
    const strip=node('div','');strip.className='schoolWeek';
    const controls=node('div','',strip);
    function control(label,change,parent=controls){
      const el=button(label,change);parent.append(el);return el;
    }
    control('上周',()=>select(day-7*unit));
    const today=control('今天',()=>select(Date.parse(schoolDay().date)));
    control('下周',()=>select(day+7*unit));
    const days=node('div','',strip);
    const dates=Array.from('一二三四五六日',(weekday,i)=>{
      const el=control('',()=>select(+el.dataset.date),days);
      node('span',weekday,el);node('strong','',el);
      return el;
    });
    const heading=node('strong','',strip);
    const times=node('div','',strip);
    function select(next){
      day=next;
      const start=day-((new Date(day).getUTCDay()+6)%7)*unit;
      dates.forEach((el,i)=>{
        const t=start+i*unit;
        el.dataset.date=t;
        el.setAttribute('aria-label',new Date(t).toISOString().slice(0,10));
        el.setAttribute('aria-pressed',String(t===day));
        el.lastChild.textContent=new Date(t).getUTCDate();
      });
      const d=schoolDay(day);
      today.textContent=d.date===schoolDay().date?'今天':'回到今天';
      heading.textContent=d.date+'　'+d.season;
      times.replaceChildren();
      for(const [label,start,end] of [['上午',0,4],['下午',4,9],['晚上',9,12]]){
        const block=node('div','',times);
        node('strong',label,block);
        node('span',d.time(d.starts[start])+'–'+d.time(d.starts[end-1]+45),block);
      }
    }
    select(day);
  }
  function service(name,description,target){
    academicPage(name);
    const weekly=name==='我的课表'||name==='空闲教室';
    if(weekly)weekStrip();
    else dailyBanner();
    const card=node('div','');card.className='schoolAction';
    node('strong',target===portal?'我i科大 · 信息服务':'教学管理系统',card);
    node('p',description,card);
    if(weekly)node('small','上方为学校作息，所选日期仅供对照。',card);
    const query=button(target===study?'前往教务系统 ↗':'前往我i科大 ↗',null,target);
    query.className='schoolPrimary';
    if(target===study)button('从我i科大进入教务 ↗',null,portal);
    button('我i科大 · 手机客户端下载 ↗',null,'download.haust.edu.cn/haust/getApp/');
    button(weekly?'全部节次':'学年校历',()=>enter(weekly?periods:calendar));
    node('small','个人数据只在学校页面查看。');
  }
  function university(){
    academicPage('我i科大');
    dailyBanner();
    const grid=node('div','');grid.className='academicGrid';columns=2;
    function tile(name,hint,render){
      const item=button('',()=>enter(render));
      node('strong',name,item);node('small',hint,item);grid.append(item);
    }
    tile('我的课表','个人查询',()=>service('我的课表','登录后搜索「课表查询」，选择学期和周次。',portal));
    tile('成绩查询','个人查询',()=>service('成绩查询','登录后搜索「学生成绩查询」，选择学期。',portal));
    tile('考试安排','教务系统',()=>service('考试安排','进入教务系统查看个人考试时间和考场。若无法直达，可通过我i科大进入教务。',study));
    tile('空闲教室','校内查询',()=>service('空闲教室','登录后搜索「空闲教室」，按日期和节次查询开元校区。',portal));
    tile('作息时间','全日 12 节',periods);
    tile('学年校历','开学与假期',calendar);
    button('我i科大官网 ↗',null,portal);
    button('我i科大 · 手机客户端下载 ↗',null,'download.haust.edu.cn/haust/getApp/');
    button('校内网络课程 ↗',null,'haust.fanya.chaoxing.com/');
    button('教务处通知 ↗',null,'jwc.haust.edu.cn/');
    button('App Store ↗',null,'apps.apple.com/cn/app/id1119046005');
  }
  function external(app){
    const [name,,,url,description,alt]=app;
    page(name);icon(screen,app);node('p',description);
    const client=name==='QQ'||name==='运动世界';
    node('small',client?'此入口提供产品信息，实际使用请打开官方客户端。':'使用官方独立页面登录，完成验证后在该页面继续。');
    if(name==='学习通'){
      button('超星账号登录 ↗',null,'passport2.chaoxing.com/mlogin');
      button('我的课程 ↗',null,'i.mooc.chaoxing.com/');
      button('河科大网络教学平台 ↗',null,'haust.fanya.chaoxing.com/');
      button('手机内预览',()=>enter(()=>web(app,'passport2.chaoxing.com/mlogin')));
      return;
    }
    button(name==='QQ'||name==='运动世界'?'产品官网 ↗':'在浏览器打开 ↗',null,url);
    node('small',new URL('https://'+url).hostname);
    if(alt)button(typeof alt==='number'?'App Store ↗':'产品官网 ↗',null,
      typeof alt==='number'?'apps.apple.com/cn/app/id'+alt:alt);
    if(name==='DeepSeek')button('在手机内试开对话',()=>enter(()=>web(app,url)));
    if(name==='微信')button('在手机内试开网页版',()=>enter(()=>web(app,url)));
  }
  // Only the selected site loads. Its document owns all inputs and its own session.
  // Never inspect the child, relay credentials or assume that a load event means login.
  function web(app,start){
    const [name]=app;
    page(name);
    screen.className='webApp';
    shell.classList.add('reading');
    const top=node('div','');top.className='appBar';
    top.append(screen.querySelector('h2'));
    const tool=(label,fn)=>{const b=button(label,fn);top.append(b);return b;};
    const host=node('div','');host.className='webView';
    const frame=node('iframe','',host);
    frame.title=name+' · 官方网页';
    frame.referrerPolicy='no-referrer';
    frame.sandbox='allow-scripts allow-forms allow-same-origin';
    frame.allow='camera \'none\'; microphone \'none\'; geolocation \'none\'; payment \'none\'';
    const status=node('div','');status.className='webStatus';
    const note=node('small','',status);
    const wide=tool('居中',()=>{
      const on=shell.classList.toggle('expanded');
      wide.textContent=on?'还原':'居中';
      wide.setAttribute('aria-pressed',String(on));
    });
    wide.setAttribute('aria-pressed','false');
    const load=path=>{
      fallback.href='https://'+path;
      note.textContent='入口 · '+new URL('https://'+path).hostname;
      frame.src='https://'+path;
    };
    if(name==='学习通'){
      tool('登录',()=>load('passport2.chaoxing.com/mlogin'));
      tool('我的课程',()=>load('i.mooc.chaoxing.com/'));
    }else tool('重开',()=>load(start));
    const fallback=button('官网 ↗',null,start);
    fallback.title='登录受限或页面空白时在浏览器打开';
    status.append(fallback);

    load(start);
  }
  function openApp(app){
    const [name,,,url]=app;
    if(name==='我i科大')return university();
    if(['校网','信息服务','微信','运动世界','DeepSeek','QQ','学习通'].includes(name))return external(app);
    if(document.documentElement.hasAttribute('data-desktop')){
      external(app);
      button('手机内预览',()=>enter(()=>web(app,name==='哔哩哔哩'?'m.bilibili.com/':url)));
      return;
    }
    const entry={'学习通':'passport2.chaoxing.com/mlogin','哔哩哔哩':'m.bilibili.com/'}[name];
    web(app,entry||url);
  }
  function dialer(){
    page('校园拨号');columns=3;
    const display=node('output','请输入 601–606');display.setAttribute('aria-live','polite');
    let digits='';
    const pad=node('div','');pad.className='dialpad';
    for(const k of '123456789←0☎'){
      const b=button(k,()=>{
        if(k==='☎'){
          const i=Number(digits)-601;
          if(contacts[i])return call(i);
          display.textContent='仅限 601–606';digits='';return;
        }
        if(k==='←')digits=digits.slice(0,-1);
        else if(digits.length<3){digits+=k;tone(370+Number(k)*35,370+Number(k)*35,0,.08,.03);}
        display.textContent=digits||'请输入 601–606';
      });
      pad.append(b);
    }
  }
  function call(i){
    const [name,spot,reply]=contacts[i];
    const target=spots[spot],p=position();
    const dx=target.x-p.x,dz=target.z-p.z,d=Math.round(Math.hypot(dx,dz));
    const dir=['北','东北','东','东南','南','西南','西','西北'][(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
    const n=recent.indexOf(i);if(n>=0)recent.splice(n,1);recent.unshift(i);
    enter(()=>{
      page(name);node('small','校园模拟通话 · 分机 '+(601+i));
      node('p',reply);node('strong',target.name+' · '+(mobile?'北门起点': '当前位置')+' '+(d<8?'附近':dir+' '+d+' 米'));
      button('挂断',back).className='endCall';
      if(!mobile)button('查看校园地图',()=>close('map'));
    });
    tone(490,540,0,.11,.055);tone(660,650,.12,.12,.04);
  }
  function book(){
    page('通讯录');node('small','游戏内校园分机 · 点击呼叫');
    contacts.forEach(([name],i)=>button((601+i)+'　'+name,()=>call(i)));
  }
  function calls(){
    page('电话');node('small','最近通话 · 仅本次游戏');
    if(!recent.length)node('p','还没有通话记录');
    button('拨号键盘',()=>enter(dialer));
    button('打开通讯录',()=>enter(book));
    recent.forEach(i=>button('☎　'+contacts[i][0],()=>call(i)));
  }
  function home(){
    page();const banner=node('div','开元风云');node('small','KAIYUAN   /   CAMPUS',banner);
    for(const [i,app] of list.entries()){
      const el=button('',()=>{
        homeIndex=i;
        if(app[3])enter(()=>openApp(app));
        else if(i<12)close(i===10?'map':'progress');
        else enter(i===12?calls:book);
      });
      icon(el,app);node('span',app[0],el);el.onfocus=()=>homeIndex=i;
    }
  }
  let current=home;
  const hints=shell.querySelector('.phoneHints');
  const touch=matchMedia('(pointer:coarse)');
  function guide(){
    const focus=document.activeElement;
    const link=focus?.matches('a');
    const action=link?'打开官网':focus?.classList.contains('endCall')?'挂断':
      current===book?'呼叫':focus?.dataset?.date?'选日期':current===home?'打开':'确认';
    const webPage=shell.classList.contains('reading');
    const general=current===home?'方向键 选择 · Enter 打开 · 滚轮切换':
      focus?.dataset?.date?'← → 选日期 · Enter 确认 · Tab 切换':
      '方向键 选择 · Enter '+action+' · Tab 切换';
    const keys=current===dialer?'0–9 输入 · Delete 删除 · Enter 拨号':
      webPage?'Tab 切换 · Enter 确认 · 网页内按页面提示':general;
    const taps=current===dialer?'点数字输入 · ← 删除 · ☎ 拨打分机':
      webPage?'轻点网页操作 · 白屏或登录受限时点「官网」':
      current===home?'轻点打开应用 · 上下滑动查看更多':
      current===book?'点联系人拨打校园分机':screen.querySelector('.schoolWeek')?'轻点日期 · 上下滑动查看详情':'轻点选择 · 上下滑动查看更多';
    hints.textContent=touch.matches?taps:keys;
    for(const [i,k] of ['Esc','Home','End'].entries()){
      const keycap=shell.querySelectorAll('footer kbd')[i];
      keycap.hidden=touch.matches;
      keycap.textContent=touch.matches?'':k;
    }
  }
  shell.addEventListener('focusin',guide);

  function desktop(){history=[];current=home;home();items[homeIndex].focus();}
  function back(){
    const prev=history.pop();if(!prev)return close();
    current=prev.render;current();(items[prev.focus]||items[0])?.focus();guide();
  }
  function close(to){
    if(!shell.open)return;
    clearInterval(timer);refreshDay=null;
    shell.close();screen.replaceChildren();history=[];items=[];
    shell.classList.remove('reading','expanded','school');leave(to);
  }
  const [prev,main,exit]=shell.querySelectorAll('footer button');
  prev.onclick=back;main.onclick=desktop;exit.onclick=()=>close();
  shell.oncancel=e=>{e.preventDefault();back();};
  shell.oncontextmenu=e=>{e.preventDefault();back();};
  shell.onclick=e=>{if(e.target===shell){
    const r=shell.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  }};
  function select(step){
    const visible=items.filter(el=>el.getClientRects().length);
    const i=visible.indexOf(document.activeElement);
    visible[((i<0?0:i)+step+visible.length)%visible.length]?.focus();
  }
  let lastWheel=-Infinity;
  shell.onwheel=e=>{
    if(!e.deltaY||e.ctrlKey||shell.classList.contains('reading')||screen.scrollHeight>screen.clientHeight+1)return;
    e.preventDefault();
    if(performance.now()-lastWheel>95){select(Math.sign(e.deltaY));lastWheel=performance.now();}
  };
  function key(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.isComposing)return;
    if(e.code==='Home'||e.code==='End'){
      e.preventDefault();
      if(!e.repeat){if(e.code==='Home')desktop();else close();}
      return;
    }
    if(current===dialer){
      if(e.code==='Delete'){e.preventDefault();items[9].click();return;}
      if(['Enter','NumpadEnter'].includes(e.code)&&screen.contains(document.activeElement)){
        e.preventDefault();if(!e.repeat)items[11].click();return;
      }
      const digit=e.code.match(/^(?:Digit|Numpad)([0-9])$/);
      if(digit){e.preventDefault();items[digit[1]==='0'?10:Number(digit[1])-1].click();return;}
    }
    const dateButton=document.activeElement?.dataset?.date;
    if(dateButton&&['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();
      const step=e.code==='ArrowLeft'?-1:1;
      const cell=items[items.indexOf(document.activeElement)+step];
      if(cell?.dataset.date)cell.focus();
      return;
    }
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.code];
    if(step){e.preventDefault();select(step);}
    if(e.code==='Backspace'||e.code==='Escape'){e.preventDefault();if(!e.repeat)back();}
    if(['Enter','NumpadEnter','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)document.activeElement?.click();}
  }
  function open(){
    const tick=()=>{clock.textContent=new Date().toTimeString().slice(0,5);refreshDay?.();};
    if(shell.open)return;
    tick();timer=setInterval(tick,10000);
    shell.showModal();desktop();
  }
  return {key,open};
}
