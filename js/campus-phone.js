// Only fixed HTTPS destinations. No embedded login pages or game-side account storage.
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
  ['QQ','QQ','#138ad6','im.qq.com/','QQ 官网 · 聊天请使用官方客户端']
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
  shell.innerHTML='<header><time></time><i></i><span>▂▄▆ ▰</span></header><section></section><footer><button>返回</button><button aria-label="手机主页">━</button><button>收起</button></footer>';
  document.body.append(shell);
  const screen=shell.querySelector('section'),clock=shell.querySelector('time');
  let homeIndex=0,history=[],timer,items=[],columns=4;
  const recent=[];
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
    screen.replaceChildren();items=[];columns=title?1:4;
    screen.className=title?'detail':'icons';
    if(title)node('h2',title);
  }
  function enter(render){
    const focus=items.indexOf(document.activeElement);
    history.push({render:current,focus});current=render;render();items[0]?.focus();
  }
  function icon(parent,[name,mark,color]){
    const tile=node('b',mark,parent);tile.style.setProperty('--tile',color);
    tile.setAttribute('aria-hidden','true');tile.dataset.name=name;
    if(glyphs[name])tile.innerHTML='<svg width="62%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyphs[name]+'"/></svg>';
  }
  function external(app){
    const [name,,,url,description,alt]=app;
    page(name);icon(screen,app);node('p',description);
    node('small','在新页面打开，请在官方页面登录。游戏不读取或保存密码。');
    button(['我i科大','学习通','U校园','微信','豆包','DeepSeek'].includes(name)?'前往官方登录 ↗':'打开官网 ↗',null,url);
    node('small',new URL('https://'+url).hostname);
    node('small','登录状态由平台管理，返回游戏后不会同步账号。');
    if(alt)button(typeof alt==='number'?'App Store ↗':'产品官网 ↗',null,
      typeof alt==='number'?'apps.apple.com/cn/app/id'+alt:alt);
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
    button('打开通讯录',()=>enter(book));
    recent.forEach(i=>button('☎　'+contacts[i][0],()=>call(i)));
  }
  function home(){
    page();const banner=node('div','开元风云');node('small','KAIYUAN   /   CAMPUS',banner);
    for(const [i,app] of list.entries()){
      const el=button('',()=>{
        homeIndex=i;
        if(app[3])enter(()=>external(app));
        else if(i<12)close(i===10?'map':'progress');
        else enter(i===12?calls:book);
      });
      icon(el,app);node('span',app[0],el);el.onfocus=()=>homeIndex=i;
    }
  }
  let current=home;
  function desktop(){history=[];current=home;home();items[homeIndex].focus();}
  function back(){
    const prev=history.pop();if(!prev)return close();
    current=prev.render;current();(items[prev.focus]||items[0]).focus();
  }
  function close(to){
    if(!shell.open)return;
    clearInterval(timer);shell.close();leave(to);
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
    const i=items.indexOf(document.activeElement);
    items[((i<0?0:i)+step+items.length)%items.length]?.focus();
  }
  let lastWheel=-Infinity;
  shell.onwheel=e=>{
    if(!e.deltaY||e.ctrlKey)return;
    e.preventDefault();
    if(performance.now()-lastWheel>95){select(Math.sign(e.deltaY));lastWheel=performance.now();}
  };
  function key(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.isComposing)return;
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.code];
    if(step){e.preventDefault();select(step);}
    if(e.code==='Backspace'||e.code==='Escape'){e.preventDefault();if(!e.repeat)back();}
    if(['Enter','NumpadEnter','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)document.activeElement?.click();}
  }
  function open(){
    const tick=()=>clock.textContent=new Date().toTimeString().slice(0,5);
    if(shell.open)return;
    tick();timer=setInterval(tick,10000);
    shell.showModal();desktop();
  }
  return {key,open};
}
