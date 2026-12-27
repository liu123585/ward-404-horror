import { masonry } from './breach.js';

// Map-only snapshots. Rebuild from clean scene geometry on every slot change.
export function mapSaves(w,{gear,openPanel,option,notify,play}){
  const key='kaiyuan.maps.v1',parts=new Map(),ids=new WeakMap(),damaged=new Map();
  let bank={active:1,slots:[null]},raw=null,blocked='',timer,dirty=false;
  const tag=()=> '地图存档 · '+bank.active+' 号';
  for(const front of w.frontages||[]){
    front.root.updateWorldMatrix(true,true);
    for(const m of front.parts){
      const pos=m.matrixWorld.elements.slice(12,15).map(x=>x.toFixed(2));
      const base=m.userData.breakable+'|'+pos.join(',');
      let id=base,i=0;
      while(parts.has(id))id=base+'|'+(++i);
      parts.set(id,m);ids.set(m,id);
    }
  }
  try{
    raw=localStorage.getItem(key);
    if(raw){
      const data=JSON.parse(raw);
      if(!Array.isArray(data.slots)||!Number.isInteger(data.active)||data.active<1||data.active>data.slots.length)throw Error();
      for(const s of data.slots){
        if(s===null)continue;
        if(![s.holes,s.losses,s.marks,s.fronts].every(Array.isArray)||s.holes.length>128||s.marks.length>80||
          ![...s.holes,...s.marks].every(a=>a.length===4&&a.every(Number.isFinite))||
          ![...s.losses,...s.fronts].every(a=>typeof a[0]==='string'&&Number.isFinite(a[1])))throw Error();
      }
      bank=data;
      const s=bank.slots[bank.active-1];
      if(s){
        for(const [id,hp,hits] of s.fronts){
          const m=parts.get(id);if(!m)continue;
          damaged.set(id,[id,hp,hits]);
          m.userData.strength=hp;m.userData.hits=hits;
          if(hp<=0)m.visible=false;
          else{
            m.material=m.material.clone();m.userData.tinted=true;
            m.material.color.multiplyScalar(.66**hits);
          }
        }
        if(Array.isArray(s.trees))for(const entry of s.trees){
          if(!Array.isArray(entry))continue;
          const [id,hp]=entry,tree=w.streetTrees?.get(id);
          if(tree&&Number.isFinite(hp)&&hp<4){tree.hp=hp;if(hp<=0)tree.remove();}
        }
        if(Array.isArray(s.dents))w.soil?.apply(s.dents.slice(0,48));
        if(Array.isArray(s.ground))gear?.restoreMarks(s.ground.slice(-64).filter(a=>Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[3]>0&&a[3]<=3));
        if(s.holes.length||s.marks.length||s.losses.length){
          w.masonry??=masonry(w);
          w.masonry.restore(s);
        }
      }
    }
  }catch{blocked='存档读取失败，已保留原数据。请检查浏览器本地存储。';}
  function write(next){
    try{
      if(blocked)throw Error();
      if(localStorage.getItem(key)!==raw){
        blocked='另一窗口已更改存档，请刷新后再操作。';throw Error();
      }
      const json=JSON.stringify(next);
      localStorage.setItem(key,json);raw=json;bank=next;
      dirty=false;clearTimeout(timer);return true;
    }catch{notify(blocked||'存档写入失败，请检查浏览器存储空间',5);return false;}
  }
  function flush(){
    if(!dirty)return !blocked;
    const slots=bank.slots.slice();
    slots[bank.active-1]={...(w.masonry?.snapshot()??{holes:[],marks:[],losses:[]}),fronts:[...damaged.values()],
      trees:Array.from(w.streetTrees?.values()||[]).filter(t=>t.hp<4).map(t=>[t.id,t.hp]),ground:gear?.groundMarks()||[],dents:w.soil?.dents.slice()||[]};
    return write({...bank,slots});
  }
  w.mapChanged=m=>{
    if(m&&ids.has(m)){
      const id=ids.get(m);
      damaged.set(id,[id,m.userData.strength,m.userData.hits]);
    }
    if(!dirty){dirty=true;timer=setTimeout(flush,180);}
  };
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
  function select(index,reset=false){
    if(!flush())return;
    const slots=bank.slots.slice();
    if(reset||index===slots.length)slots[index]=null;
    if(write({active:index+1,slots}))location.reload();
  }
  function menu(){
    openPanel('maps',tag());
    const note=document.createElement('p');note.className='campus-keys';
    document.getElementById('options').append(note);
    if(!flush()){
      note.textContent=blocked||'保存未成功，暂时无法切换地图。';
      option('重试',menu);option('返回游戏',play);return;
    }
    note.textContent='本浏览器自动保存建筑、店面、树木和地面损伤。换档后重新进入校园，衣柜和任务进度共用。';
    option('新建完整地图 · '+(bank.slots.length+1)+' 号',()=>select(bank.slots.length));
    option('修复当前地图',()=>{
      openPanel('maps','修复 '+bank.active+' 号地图？');
      option('取消',menu);
      option('确认清除此档全部场景损伤',()=>select(bank.active-1,true));
    });
    bank.slots.forEach((s,i)=>{
      const active=i===bank.active-1;
      const summary=s?s.holes.length+' 处破口 · '+s.losses.filter(a=>a[1]>=10).length+' 栋坍塌 · '+s.fronts.length+' 件店面损伤'+(s.trees?.length?' · '+s.trees.length+' 株树受损':'')+(s.dents?.length?' · '+s.dents.length+' 处地坑':'')+(s.ground?.length?' · '+s.ground.length+' 处地痕':'')+(s.marks.length?' · 局部受损':''):'完整校园';
      option((active?'继续':'载入')+' '+(i+1)+' 号 · '+summary,active?play:()=>select(i));
    });
    option('返回游戏',play);
  }
  return {tag,menu,flush};
}
