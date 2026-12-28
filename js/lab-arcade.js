// One active round per desktop. Detached windows retain their board but never advance time.
const titles=[
  ['接通电路','连接 25 个模块','⌘','#256b83'],
  ['琴湖寻路','方向键走出迷宫','◎','#286350'],
  ['翻牌找朋友','找齐八对搭档','♧','#735398'],
  ['滑块拼图','把数字排成顺序','▦','#ad572e'],
  ['五子棋','与电脑对弈','●','#8b6538'],
  ['花田排雷','数字推理 · 右键插旗','⚑','#3c6094'],
  ['熄灯挑战','让所有灯都熄灭','☼','#57429e'],
  ['四子连线','落子对抗电脑','◉','#a13c60'],
  ['果园小蛇','方向键转弯 · 空格暂停','↝','#217872']
];
const style=`
#arcade{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(148px,100%),1fr));gap:10px;overflow:auto;padding:2px}
#arcade button{display:grid;justify-items:start;text-align:left;gap:2px;min-height:90px;padding:10px 14px;color:#fff;border-radius:12px;background:radial-gradient(circle at 100% 0%,#ffffff25,transparent 56%),var(--hue)}
#arcade button:hover{filter:brightness(1.13)}#arcade strong{font-size:21px;line-height:1}#arcade small{color:#ffffffdc}
#playfield{width:min(100%,39vh,42vw);margin:auto;aspect-ratio:1;display:grid;gap:3px;flex:none;border-radius:10px;padding:6px;background:#172b42;touch-action:none}
#playfield button{padding:0;background:#284764;color:white;border-radius:4px;font-weight:600;font-size:clamp(12px,2.4vh,21px);min-width:0;line-height:1}
#playfield button:hover{box-shadow:inset 0 0 0 2px #aaeefc}
#playfield .gold{background:#ffd676;color:#402306}
#playfield .mint{background:#57dab5;color:#083a3e}
#playfield .void{background:#132c43}
#playfield .red{background:#dd5664}
#playfield .wall{background:#547795}
#playfield.dense{gap:1px}
#playfield.dense button{font-size:clamp(10px,1.73vh,17px)}
#playfield.wood{background:#8e6133}
#playfield.wood button{background:#dbac65;color:#192532;border-radius:1px}
#playfield.wood .white{color:white;text-shadow:0 1px 2px #422}
#playfield .disc{border-radius:50%}
section:has(#playfield),section:has(#arcade),section:has(#board){padding:10px 16px;gap:7px}
section:has(#playfield) .row{gap:5px}
#round{font-size:12px;color:#185880;font-weight:600}
@media(max-height:560px){#playfield{width:min(100%,34vh)}section:has(#playfield){padding:4px 10px;gap:3px}}
`;
const pick=n=>Math.floor(Math.random()*n);
function shuffled(a){
  for(let j=a.length-1;j>0;j--){const i=pick(j+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
export function arcade(root,body,circuit,active){
  const css=document.createElement('style');css.textContent=style;root.append(css);
  let handle=0,key=null;
  function stop(){clearInterval(handle);handle=0;key=null}
  function menu(){
    stop();body.innerHTML='<div class="row"><b>课间游戏厅</b><small>选择游戏开始 · 切换窗口保留本局</small></div><div id="arcade"></div>';
    titles.forEach(([title,help,symbol,color],id)=>{
      const b=document.createElement('button');b.style.setProperty('--hue',color);
      b.innerHTML='<strong>'+symbol+'</strong><b>'+title+'</b><small>'+help+'</small>';
      b.onclick=()=>round(id);body.lastChild.append(b);
    });
  }
  function round(id){
    stop();
    const back=document.createElement('button');back.textContent='‹ 游戏厅';back.onclick=menu;
    if(!id){circuit();body.firstChild.prepend(back);return}
    body.innerHTML='<div class="row"><b>'+titles[id][0]+'</b><span id="round" role="status"></span><button class="primary">重开</button></div><small></small><div id="playfield"></div>';
    const bar=body.firstChild,field=body.lastChild,status=bar.querySelector('span'),hint=body.querySelector('small');
    bar.lastChild.onclick=()=>round(id);bar.prepend(back);
    const say=t=>status.textContent=t;
    let done=false;
    function finish(t){done=true;stop();say(t)}
    const n=[0,13,4,3,11,8,5,7,13][id],rows=id===7?6:n,N=n*rows;
    field.style.gridTemplateColumns='repeat('+n+',1fr)';
    field.style.gridTemplateRows='repeat('+rows+',1fr)';
    if(n>=8)field.classList.add('dense');
    const cells=Array.from({length:N},(_,i)=>{
      const b=document.createElement('button');b.setAttribute('aria-label',(1+Math.floor(i/n))+' 行 '+(i%n+1)+' 列');
      b.onclick=()=>{if(!done)act(i)};field.append(b);return b;
    });
    let act=()=>{};
    const paint=(i,t='',c='')=>{cells[i].textContent=t;cells[i].className=c};
    const all=cells.map((_,i)=>i);
    const near=(i,diag=false)=>all.filter(j=>j!==i&&Math.abs(j%n-i%n)<=1&&Math.abs(Math.floor(j/n)-Math.floor(i/n))<=1&&(diag||j%n===i%n||Math.floor(j/n)===Math.floor(i/n)));
    const dirs={ArrowUp:-n,ArrowRight:1,ArrowDown:n,ArrowLeft:-1,KeyW:-n,KeyD:1,KeyS:n,KeyA:-1};
    let moves=0;
    if(id===1){
      hint.textContent='方向键或 WASD 移动，沿深色小路到达右下角。';
      const open=new Set([0]),stack=[0];let pos=0;
      while(stack.length){
        const i=stack.at(-1),next=near(i).map(j=>2*j-i).filter(k=>k>=0&&k<N&&Math.abs(k%n-i%n)<=2&&!open.has(k));
        if(!next.length){stack.pop();continue}
        const j=next[pick(next.length)];open.add(j);open.add((i+j)/2);stack.push(j);
      }
      all.forEach(i=>paint(i,'',open.has(i)?'void':'wall'));paint(N-1,'★','gold');paint(0,'●','mint');
      act=i=>{if(!near(pos).includes(i)||!open.has(i))return;paint(pos,'','void');pos=i;paint(pos,'●','mint');say(++moves+' 步');if(i===N-1)finish('抵达终点 · '+moves+' 步')};
      key=k=>{if(dirs[k])act(pos+dirs[k])};
    }
    if(id===2){
      hint.textContent='每次翻开两张牌，配对成功后保留。';
      const deck=shuffled(Array.from('琴湖开元牡丹书院'.repeat(2))),matched=new Set();
      let a=-1,b=-1;
      all.forEach(i=>paint(i,'?'));
      act=i=>{
        if(matched.has(i))return;
        if(b>=0){paint(a,'?');paint(b,'?');a=b=-1}
        if(i===a)return;
        paint(i,deck[i],'gold');
        if(a<0){a=i;return}
        b=i;moves++;
        if(deck[a]===deck[b]){for(const j of [a,b]){matched.add(j);paint(j,deck[j],'mint')}a=b=-1}
        say(matched.size/2+' / 8　'+moves+' 次');if(matched.size===N)finish('全部配对 · '+moves+' 次');
      };
    }
    if(id===3){
      hint.textContent='点击空格旁的数字，按 1 到 8 排列，右下角留空。';
      const tiles=all.map(i=>(i+1)%9);let hole=8,last=-1;
      const slide=i=>{tiles[hole]=tiles[i];tiles[i]=0;last=hole;hole=i};
      const solved=()=>tiles.every((t,i)=>t===(i+1)%9);
      do{for(let j=0;j<70;j++){const a=near(hole).filter(i=>i!==last);slide(a[pick(a.length)])}}while(solved());
      const draw=()=>tiles.forEach((t,i)=>paint(i,t||'',!t?'void':t===i+1?'mint':''));
      draw();act=i=>{if(!near(hole).includes(i))return;slide(i);draw();say(++moves+' 步');if(solved())finish('拼图完成 · '+moves+' 步')};
    }
    if(id===4||id===7){
      const gravity=id===7,goal=gravity?4:5,board=Array(N).fill(0);
      hint.textContent=gravity?'点击一列落下金色棋子，横竖斜先连四获胜。':'你执黑先行，横竖斜先连五获胜。';
      field.classList.toggle('wood',!gravity);
      const target=i=>{if(!gravity)return board[i]?-1:i;let j=N-n+i%n;while(j>=0&&board[j])j-=n;return j};
      function score(i,side){
        let best=0,total=0;
        for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
          let size=1,space=0;
          for(const sign of [-1,1]){
            let x=i%n,y=Math.floor(i/n);
            while(true){
              x+=sign*dx;y+=sign*dy;
              if(x<0||x>=n||y<0||y>=rows)break;
              if(board[y*n+x]!==side){if(!board[y*n+x])space++;break}
              size++;
            }
          }
          best=Math.max(best,size);total+=Math.pow(8,size)*space;
        }
        return best>=goal?1e7:total;
      }
      function play(i,p){
        board[i]=p;paint(i,'●',gravity?(p===1?'gold disc':'red disc'):p===2?'white':'');
        if(score(i,p)>=1e7)finish(p===1?'你赢了！':'电脑获胜');
        else if(!board.includes(0))finish('平局');
      }
      if(gravity)all.forEach(i=>paint(i,'','disc'));
      act=i=>{
        const t=target(i);if(t<0)return;
        say('第 '+(++moves)+' 手');play(t,1);if(done)return;
        let choice=-1,weight=-1;
        for(const j of new Set(all.map(target)))if(j>=0){
          const atk=score(j,2),def=score(j,1),v=Math.max(atk,def*.94)+Math.random();
          if(v>weight){weight=v;choice=j}
        }
        play(choice,2);
      };
    }
    if(id===5){
      hint.textContent='左键翻开，右键标记。数字表示相邻的雷数，找出全部安全格。';
      let mines;const flags=new Set(),seen=new Set();
      const count=()=>say('标记 '+flags.size+' / 10');
      count();
      cells.forEach((b,i)=>b.oncontextmenu=e=>{
        e.preventDefault();if(done||seen.has(i))return;
        if(flags.delete(i))paint(i);else if(flags.size<10){flags.add(i);paint(i,'⚑','gold')}count();
      });
      act=i=>{
        if(flags.has(i)||seen.has(i))return;
        mines??=new Set(shuffled(all.filter(j=>j!==i&&!near(i,true).includes(j))).slice(0,10));
        if(mines.has(i)){for(const j of mines)paint(j,'✹','red');return finish('踩到地雷')}
        const queue=new Set([i]);
        for(const j of queue){
          if(seen.has(j)||flags.has(j))continue;
          seen.add(j);const ns=near(j,true),k=ns.filter(v=>mines.has(v)).length;
          paint(j,k||'',k?'mint':'void');if(!k)ns.forEach(v=>queue.add(v));
        }
        if(seen.size===N-10)finish('安全格已全部翻开');
      };
    }
    if(id===6){
      hint.textContent='点击一个格子，同时切换它和上下左右的灯。';
      const lamps=Array(N).fill(false);
      const flip=i=>{for(const j of [i,...near(i)]){lamps[j]=!lamps[j];paint(j,lamps[j]?'☼':'',lamps[j]?'gold':'void')}};
      all.forEach(i=>paint(i,'','void'));shuffled(all).slice(0,7).forEach(flip);
      if(!lamps.some(Boolean))flip(0);
      act=i=>{flip(i);say(++moves+' 步');if(!lamps.some(Boolean))finish('全部熄灭 · '+moves+' 步')};
    }
    if(id===8){
      hint.textContent='按方向键或 WASD 开始，空格暂停。吃到金色果子会变长。';
      let snake=[84,83,82],dir=1,next=1,running=false;
      function spawn(){const free=all.filter(i=>!snake.includes(i));return free[pick(free.length)]}
      let fruit=spawn();
      const draw=()=>{all.forEach(i=>paint(i,'','void'));snake.forEach(i=>paint(i,'','mint'));paint(snake[0],'•','mint');paint(fruit,'●','gold')};
      draw();say('准备');
      key=k=>{
        if(k==='Space')running=!running;
        else if(dirs[k]){if(dirs[k]!==-dir)next=dirs[k];running=true}
        else return;
        say(running?'得分 '+(snake.length-3):'暂停');
      };
      handle=setInterval(()=>{
        if(!running||!active()||document.hidden)return;
        dir=next;const i=snake[0]+dir,eat=i===fruit;
        if(!near(snake[0]).includes(i)||snake.slice(0,eat?snake.length:-1).includes(i))return finish('本局得分 '+(snake.length-3));
        snake.unshift(i);if(!eat)snake.pop();
        if(snake.length===N){paint(i,'','mint');return finish('满分通关！')}
        if(eat)fruit=spawn();draw();say('得分 '+(snake.length-3));
      },185);
    }
  }
  function input(e){
    if(!key||!active()||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
    if(/^(Arrow(Left|Right|Up|Down)|Key[WASD]|Space)$/.test(e.code)){
      e.preventDefault();if(!e.repeat||e.code!=='Space')key(e.code);
    }
  }
  window.addEventListener('keydown',input);
  return {menu,stop,dispose(){stop();window.removeEventListener('keydown',input)}};
}
