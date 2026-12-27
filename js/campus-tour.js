// Optional main story waypoint loop; independent of timed side missions.
const storageKey = 'kaiyuan.story.campus-tour.v1';
const points = [
  ['图书馆', /^开元图书馆$/, -42, 14, 27],
  ['嘉园餐厅', /^嘉园餐厅$/, -668, 444, 30],
  ['菁园餐厅', /^菁园餐厅$/, -680, 717, 30],
  ['主体育场', /主体育场 · 西看台外广场$/, -124, 1287, 31],
  ['乾园餐厅', /^乾园餐厅$/, 539, 823, 30],
  ['工科楼群', /^工科楼群$/, 367, 613, 33],
  ['北门内广场', null, -12, 39, 28],
];

export function tourCheckpoints(spots=[]) {
  return points.map(([name, match, x, z, radius]) => {
    const pin=match&&spots.find(q=>match.test(q.name) && Number.isFinite(q.x) && Number.isFinite(q.z));
    return {name,x:pin?.x??x,z:pin?.z??z,radius};
  });
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function tourProgress(checkpoints, saved, onChange=()=>{}) {
  let index=Number.isInteger(saved?.index)?Math.max(0,Math.min(checkpoints.length,saved.index)):0;
  let active=saved?.active===true && index<checkpoints.length;
  let last=null, settle=0, armed=false;
  const snapshot=()=>({index,active,complete:index>=checkpoints.length,next:checkpoints[index]??null});
  const relocate=()=>{last=null;settle=0;armed=false;};
  return {
    snapshot,relocate,
    toggle(){
      if(index>=checkpoints.length)return false;
      active=!active;relocate();onChange(snapshot());
      return true;
    },
    tick(dt,p,valid=true){
      const goal=checkpoints[index];
      if(!goal || !active || !valid || !Number.isFinite(p.x) || !Number.isFinite(p.z)){
        relocate();return false;
      }
      if(!(dt>0&&dt<=.3))return false;
      const gap=distance(p,goal);
      const delta=last?distance(p,last):null;
      last={x:p.x,z:p.z};
      if(delta==null || delta>Math.max(5,dt*82)){
        armed=gap>goal.radius;settle=0;return false;
      }
      if(gap>goal.radius){
        armed=true;settle=0;return false;
      }
      if(!armed)return false;
      if((settle+=dt)<.32)return false;
      index++;active=index<checkpoints.length;
      relocate();onChange(snapshot());
      return true;
    },
  };
}

const dirs=['北','东北','东','东南','南','西南','西','西北'];
function compass(player, goal){
  const dx=goal.x-player.x, dz=goal.z-player.z;
  return dirs[(Math.round(Math.atan2(dx,-dz)/(Math.PI/4))+8)%8];
}
const position = 'position:absolute;left:clamp(8px,1.35vw,20px);top:clamp(76px,11vh,116px);z-index:6;';
const look = 'max-width:min(228px,43vw);padding:8px 10px;border-radius:12px;border:1px solid #c3e3ea62;background:#102d3ae6;color:#f1f8fc;font-size:clamp(10px,1.6vw,13px);line-height:1.35;box-shadow:0 4px 14px #0c202850;pointer-events:none;';
export function campusTour(world,player,{notify=()=>{},spots=[],mount=document.getElementById('hud'),storage}={}) {
  const list=tourCheckpoints(spots);
  let saved=null;
  try { storage??=globalThis.localStorage; saved=JSON.parse(storage?.getItem(storageKey)??'null'); } catch {}
  let lastText='', redraw=0, held=false;
  const make=(tag,text,css='')=>{
    const element=document.createElement(tag);
    element.textContent=text;element.style.cssText=css;return element;
  };
  const panel=make('section','',position+look);
  panel.hidden=true;
  panel.setAttribute('aria-label','主线任务');
  const title=make('strong','主线 01 · 开元环游','display:block;color:#ffdd83;');
  const status=make('div','', 'margin-top:4px;');
  const track=make('progress','','display:block;width:100%;height:6px;margin-top:4px;accent-color:#ffd97a;');
  track.max=list.length;track.setAttribute('aria-label','已到达地标数');
  const button=make('button','','margin-top:5px;padding:4px 10px;border-radius:8px;background:#f7dd91;color:#17363d;pointer-events:auto;font-size:inherit;');
  panel.append(title,status,track,button);mount?.append(panel);
  const draw=()=>{
    const {active,index,complete,next}=flow.snapshot();
    panel.hidden=!held||!active;
    const metres=next?Math.round(distance(player,next)/5)*5:0;
    const hint=complete?'已完成，可继续自由探索。':active
      ? `${index}/${list.length} · ${next.name} · ${compass(player,next)} ${metres} 米`
      : index ? `已暂停 · ${index}/${list.length} · 可继续自由探索` : '可选 · 沿校园走一圈，也可自由探索';
    if(lastText!==hint){ lastText=hint;status.textContent=hint; }
    track.value=index;track.hidden=!active&&!complete;
    button.hidden=complete;
    button.textContent=active?'暂停 · L':index?'继续 · L':'接受 · L';
  };
  const flow=tourProgress(list,{...saved,active:false},state=>{
    try {storage?.setItem(storageKey,JSON.stringify({index:state.index,active:state.active}));} catch {}
    draw();
  });
  const toggle=()=>{
    if(!flow.toggle())return;
    const state=flow.snapshot();
    notify(state.active?`开元环游 · 前往${state.next.name}`:'主线已暂停，可自由探索',2);
  };
  button.addEventListener('click',toggle);
  button.addEventListener('pointerdown',e=>{e.stopPropagation();});
  draw();
  return {
    toggle,
    relocated:()=>flow.relocate(),
    state:()=>flow.snapshot(),
    tick(dt,playing){
      if(held!==playing){held=playing;panel.hidden=!playing||!flow.snapshot().active;flow.relocate();}
      if(!playing)return;
      const ground=world.land?.(player.x,player.z);
      const onGround=!Number.isFinite(ground)||!Number.isFinite(player.y)||Math.abs(player.y-ground)<8.5;
      const valid=onGround&&!player.flying&&!player.swim&&!world.below?.(player);
      if(flow.tick(dt,player,valid)){
        const state=flow.snapshot();
        const reached=list[state.index-1].name;
        notify(state.complete?'主线完成 · 开元环游':`已到达${reached} · 下一站 ${state.next.name}`,2.5);
      }
      redraw+=dt;
      if(redraw>.24){redraw=0;draw();}
    },
  };
}
