import {arcade} from './lab-arcade.js';
import {T,canvas,put} from './kit.js';

// A single shared desktop texture keeps all 36 screens in one material batch.
let monitor;
export function labMonitor(g,x,z){
  if(!monitor){
    const map=canvas(512,280,(p,w,h)=>{
      const a=p.createLinearGradient(0,0,w,h);
      a.addColorStop(0,'#0d1b42');a.addColorStop(1,'#118eae');p.fillStyle=a;p.fillRect(0,0,w,h);
      for(let i=0;i<14;i++){
        p.strokeStyle='rgba(122,237,252,.24)';p.lineWidth=6;
        p.beginPath();p.ellipse(370,157,175-i*5,73-i*3,-.75+i*.07,0,Math.PI*2);p.stroke();
      }
      for(let j=0;j<3;j++){p.fillStyle=['#47d5ee','#ffce59','#ac9bff'][j];p.fillRect(18,16+45*j,19,19)}
      p.fillStyle='#091728';p.fillRect(0,h-20,w,20);
      for(let i=0;i<4;i++){p.fillStyle=['#c0d3f5','#47d5ee','#ffce59','#ac9bff'][i];p.fillRect(211+24*i,h-16,12,12)}
      p.fillStyle='#edfaff';p.font='bold 24px sans-serif';p.fillText('开元风云',77,142);
    });
    monitor=new T.MeshBasicMaterial({map});
  }
  put(g,new T.PlaneGeometry(),monitor,x,1.202,z,.73,.4).rotation.y=Math.PI;
}

const paths={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
 notes:'M5 3h14v18H5z M8 8h8M8 12h8M8 16h5',
 game:'M5 6h14l3 12h-4l-3-3H9l-3 3H2z M6 11h4M8 9v4M16 11h.1M18 9h.1',
 power:'M12 2v10 M6 5a9 9 0 1 0 12 0',
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
};
const icon=k=>'<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
const apps={search:'浏览器',notes:'记事本',game:'游戏厅'};
const css=`
:host{position:fixed;inset:0;display:grid;place-items:center;background:radial-gradient(ellipse,#263139,#090d13);z-index:2147483646;color:white;font:14px/1.5 "Microsoft YaHei",sans-serif;user-select:none;cursor:default}
*{box-sizing:border-box}button,input,textarea,select{font:inherit;color:inherit}button,select{cursor:pointer}button{border:none;background:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:7px 11px;border-radius:7px}button:hover{background:#6b99d438}button:focus-visible,a:focus-visible{outline:2px solid #15b8d9}button:active{transform:translateY(1px)}[hidden]{display:none!important}
main{position:relative;width:min(96vw,169vh);height:min(94vh,61vw);min-height:min(94vh,400px);overflow:hidden;border:10px solid #16191e;border-bottom:19px solid #171a1e;border-radius:13px;box-shadow:0 20px 60px #0009,0 0 0 1px #50545a;background:linear-gradient(125deg,#101d45,#128da9)}
.wall{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
aside{position:absolute;top:14px;left:9px;display:grid;gap:6px}
aside button{width:84px;flex-direction:column;font-size:12px;text-shadow:0 1px 3px #00192c}
i{display:grid;place-items:center;width:35px;height:35px;color:#12314b;border-radius:10px;background:linear-gradient(150deg,#adffff,#2fbedc);box-shadow:0 3px 7px #00335338}
.notes{background:linear-gradient(#ffefb5,#ffbf49)}.game{background:linear-gradient(#e5d7ff,#a598ff)}
.brand{position:absolute;left:17%;top:41%;letter-spacing:3px;font-size:clamp(22px,4vw,58px);font-weight:650}.brand small{display:block;letter-spacing:2px;font-size:12px;color:#c4f9ff;font-weight:400}
footer{height:51px;position:absolute;inset:auto 0 0;background:#09172ddd;backdrop-filter:blur(15px);display:flex;align-items:center;justify-content:space-between;padding:0 10px;font-size:12px}
nav{display:flex;gap:4px;position:absolute;left:50%;transform:translateX(-50%)}nav button{padding:6px}nav i{width:28px;height:28px;border-radius:7px}nav svg{width:18px}
time{text-align:right;white-space:pre;line-height:1.25}.end{display:flex;align-items:center;gap:10px}
article{position:absolute;inset:5% 5% 14% max(100px,9%);background:#f6f8fc;color:#1d314a;border:1px solid #ffffff8c;border-radius:12px;box-shadow:0 16px 55px #00102b70;display:flex;flex-direction:column;overflow:hidden}
article.full{inset:0 0 51px;border-radius:0}header{display:flex;align-items:center;background:#e5ecf6;padding-left:14px;gap:9px;min-height:39px;font-size:13px}header b{flex:1}header button{width:40px;border-radius:0;font:19px Arial;height:39px}header button:last-child:hover{background:#d94a51;color:white}
section{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;padding:clamp(12px,3vh,34px) clamp(12px,4vw,68px);gap:15px}
h2,p{margin:0}h2{font-size:22px}small,.sub{font-size:12px;color:#5a718a}form{display:flex;align-items:center;gap:6px;background:white;padding:4px;border:1px solid #c7d5e7;border-radius:11px;box-shadow:0 3px 11px #162c4d09}
input,select,textarea{outline:none;border:none;background:none;padding:7px}input{flex:1;min-width:30px;user-select:text}form:focus-within{border-color:#1685c7}
.primary{background:#1269bd;color:white;white-space:nowrap}.primary:hover{background:#145698}a{color:#1262ab;text-decoration:none}a:hover{text-decoration:underline}
.row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.row b{margin-right:auto}
.links a,.links button{border:1px solid #dce5f1;padding:6px 11px;background:#fff;border-radius:8px;font-size:13px}
.result{display:flex;justify-content:space-between;gap:10px;text-align:left;border-bottom:1px solid #dce3ef;padding:10px 3px;align-items:center}
.result span{color:#506783;font-size:12px;white-space:nowrap}
textarea{flex:1;resize:none;min-height:100px;line-height:1.85;background:white;border:1px solid #d6e1ee;padding:14px;user-select:text;border-radius:6px}
#board{display:grid;grid-template-columns:repeat(5,1fr);margin:auto;width:min(37vh,51vw,100%);aspect-ratio:1;flex:none;gap:3px;min-height:155px}
#board button{padding:0;position:relative;background:#293d5b;border-radius:5px}
#board button.on{background:#00766f;color:#93ffe6}#board button:hover{outline:2px solid #31a7f1}
#board svg{position:absolute;width:100%;height:100%;color:#ccd7ee}
#board .on svg{color:#95ffe6}
@media(max-width:820px){article{inset:2% 2% 57px 96px}.end span{display:none}section{gap:9px}footer{font-size:11px}}
`;
export function labDesktop(seat,places,exit){
  const host=document.createElement('div');
  host.id='lab-computer';
  const root=host.attachShadow({mode:'open'});
  const $=sel=>root.querySelector(sel);
  const shortcuts=Object.entries(apps).map(([id,label])=>'<button data-app="'+id+'"><i class="'+id+'">'+icon(id)+'</i>'+label+'</button>').join('');
  root.innerHTML='<style>'+css+'</style><main><svg class="wall" viewBox="0 0 1000 540" preserveAspectRatio="xMidYMid slice">'+
    Array.from({length:21},(_,i)=>'<ellipse cx="730" cy="273" rx="'+(362-i*9)+'" ry="'+(159-i*5)+'" transform="rotate('+(-52+i*3.9)+' 730 273)" stroke="#8bf9fb" stroke-width="9" fill="none" opacity=".22"/>').join('')+
    '</svg><div class="brand">开元风云<small>信息工程学院　 /　计算机实验室</small></div><aside>'+shortcuts+'</aside>'+
    '<article hidden><header><b></b><button title="最小化">−</button><button title="最大化">□</button><button title="关闭窗口">×</button></header><section></section></article>'+
    '<footer><button id="desktop" title="显示桌面">'+icon('home')+'<span></span></button><nav></nav><div class="end"><time></time><button id="leave" title="返回座位">'+icon('power')+'退出电脑</button></div></footer></main>';
  document.body.append(host);
  $('#desktop span').textContent=seat.computer;
  for(const b of root.querySelectorAll('aside button')){
    const btn=b.cloneNode(true);btn.title=apps[b.dataset.app];btn.lastChild.remove();$('nav').append(btn);
  }
  const win=$('article'),body=$('section');
  let current='',closed=false;
  const clock=()=>{const d=new Date();$('time').textContent=d.toTimeString().slice(0,5)+'\n'+d.toLocaleDateString('zh-CN')};
  clock();const timer=setInterval(clock,10000);
  function leave(){
    if(closed)return;
    closed=true;games.dispose();clearInterval(timer);host.remove();exit();
  }
  const games=arcade(root,body,circuit,()=>!closed&&current==='game'&&!win.hidden);
  $('#leave').onclick=leave;
  $('#desktop').onclick=()=>{if(current)win.hidden=!win.hidden};
  $('header button').onclick=()=>win.hidden=true;
  $('header button:nth-of-type(2)').onclick=()=>win.classList.toggle('full');
  $('header button:last-child').onclick=()=>{if(current==='game')games.stop();win.hidden=true;current='';body.replaceChildren()};
  const windows=new Map();
  function launch(id){
    win.hidden=false;
    if(current===id){$('input')?.focus();return}
    if(current)windows.set(current,[...body.childNodes]);
    current=id;$('header b').textContent=apps[id];body.replaceChildren();
    if(windows.has(id)){body.append(...windows.get(id));windows.delete(id);$('input')?.focus();return}
    if(id==='search')browser();
    if(id==='notes')notes();
    if(id==='game')games.menu();
  }
  for(const b of root.querySelectorAll('[data-app]'))b.onclick=()=>launch(b.dataset.app);
  function browser(){
    body.innerHTML='<h2>开元搜索</h2><form><select aria-label="搜索范围"><option value="local">校园</option><option value="web">网页</option></select><input type="search" maxlength="180" autocomplete="off" aria-label="搜索内容"><button class="primary">搜索</button></form><div class="sub"></div><div class="row links"></div><div id="results" aria-live="polite"></div>';
    const input=$('input'),scope=$('select'),results=$('#results'),links=$('.links');
    const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·号楼区-]/g,'').replace(/公共教学|公共教/g,'公教').replace('农医教','农医');
    const seen=new Set();
    const list=places.filter(p=>{
      if(!p.name||!Number.isFinite(p.x+p.z)||seen.has(p.name))return false;
      seen.add(p.name);return true;
    });
    function show(){
      const q=input.value.trim();
      results.replaceChildren();
      if(scope.value!=='local')return;
      const terms=q.split(/\s+/).map(clean);
      const found=list.filter(p=>terms.every(t=>clean(p.name).includes(t)));
      const status=document.createElement('small');
      status.textContent=q?'找到 '+found.length+' 处'+(found.length>50?'，显示前 50 处':''):'附近地点';
      results.append(status);
      const dist=p=>Math.hypot(p.x-seat.x,p.z-seat.z);
      const rank=p=>!q?0:clean(p.name)===clean(q)?0:clean(p.name).startsWith(clean(q))?1:2;
      for(const p of found.sort((a,b)=>rank(a)-rank(b)||dist(a)-dist(b)).slice(0,q?50:8)){
        const row=document.createElement('div'),meta=document.createElement('span');
        row.className='result';row.textContent=p.name;
        const angle=Math.atan2(p.x-seat.x,seat.z-p.z);
        meta.textContent=['北','东北','东','东南','南','西南','西','西北'][(8+Math.round(angle*4/Math.PI))%8]+' · '+Math.round(dist(p))+' 米';
        row.append(meta);results.append(row);
      }
    }
    function refresh(){
      links.replaceChildren();
      const local=scope.value==='local';
      input.placeholder=local?'搜索楼栋、教室、球场…':'输入关键词，回车搜索网页';
      $('.sub').textContent=local?'校园索引 · 方位和直线距离以当前机位为准':'使用浏览器新标签页访问必应。只有提交时才会发送关键词。';
      if(local)for(const label of ['图书馆','S301','公教','篮球场','604']){
        const b=document.createElement('button');b.textContent=label;
        b.onclick=()=>{input.value=label;show()};links.append(b);
      }else for(const [label,url] of [['河南科技大学','https://www.haust.edu.cn/'],['信息工程学院','https://dx.haust.edu.cn/']]){
        const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;links.append(a);
      }
      input.focus();show();
    }
    $('form').onsubmit=e=>{
      e.preventDefault();
      if(scope.value==='local')return show();
      if(!input.value.trim())return input.focus();
      const a=document.createElement('a');a.rel='noopener noreferrer';a.target='_blank';
      a.href='https://cn.bing.com/search?q='+encodeURIComponent(input.value.trim());
      a.textContent='在新标签页查看搜索结果 ↗';results.replaceChildren(a);a.click();
    };
    scope.onchange=refresh;input.oninput=show;refresh();
  }
  function notes(){
    body.innerHTML='<div class="row"><b>实验记录.txt</b><small></small></div><textarea maxlength="12000" aria-label="实验记录" placeholder="写下实验步骤或校园路线…"></textarea>';
    const area=$('textarea'),key='kaiyuan.lab.notes.v1.'+seat.computer;
    try{area.value=localStorage.getItem(key)||''}catch{}
    $('small').textContent='仅保存到本浏览器的当前机位';
    area.oninput=()=>{try{localStorage.setItem(key,area.value);$('small').textContent='已存到本机 · '+area.value.length+' 字'}catch{$('small').textContent='浏览器存储不可用，未保存'}};
    area.focus();
  }
  function circuit(){
    body.innerHTML='<div class="row"><b>接通电路</b><span role="status"></span><button class="primary">新电路</button></div><small>点击模块顺时针旋转，从左上角电源出发，让全部线路亮起。</small><div id="board"></div>';
    const masks=Array(25).fill(0),dirs=[-5,1,5,-1],turn=m=>((m<<1)&15)|(m>>3);
    let moves=0;
    const valid=(n,k)=>n+dirs[k]>=0&&n+dirs[k]<25&&!(k===1&&n%5===4||k===3&&n%5===0);
    function render(){
      const live=new Set([0]);
      for(const n of live)for(let k=0;k<4;k++)if(valid(n,k)&&(masks[n]&(1<<k))&&(masks[n+dirs[k]]&(1<<((k+2)%4))))live.add(n+dirs[k]);
      $('section span').textContent=(live.size===25?'全部接通！':live.size+' / 25')+'　'+moves+' 步';
      const board=$('#board');board.replaceChildren();
      masks.forEach((m,n)=>{
        const b=document.createElement('button');b.className=live.has(n)?'on':'';
        b.setAttribute('aria-label','旋转模块 '+(n+1));
        b.innerHTML='<svg viewBox="0 0 40 40"><path stroke="currentColor" stroke-width="4" d="'+['V0','H40','V40','H0'].map((p,k)=>m&(1<<k)?'M20 20'+p:'').join('')+'"/><circle fill="'+(n?'currentColor':'#ffcc53')+'" cx="20" cy="20" r="'+(n?5:8)+'"/></svg>';
        b.onclick=()=>{if(live.size===25)return;masks[n]=turn(m);moves++;render();board.children[n].focus({preventScroll:true})};board.append(b);
      });
    }
    function fresh(){
      moves=0;masks.fill(0);
      const todo=[0],seen=new Set(todo);
      while(todo.length){
        const n=todo.at(-1),choices=[0,1,2,3].filter(k=>valid(n,k)&&!seen.has(n+dirs[k]));
        if(!choices.length){todo.pop();continue}
        const k=choices[Math.floor(Math.random()*choices.length)],next=n+dirs[k];
        masks[n]|=1<<k;masks[next]|=1<<((k+2)%4);seen.add(next);todo.push(next);
      }
      for(let n=0;n<25;n++)for(let i=Math.floor(Math.random()*4);i>0;i--)masks[n]=turn(masks[n]);
      render();
    }
    $('section button').onclick=fresh;fresh();
  }
  launch('search');
  return leave;
}
