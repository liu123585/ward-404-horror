const overview=3390, minWidth=390, maxWidth=3600;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

export function atlasViewport(draw) {
  let width=overview,cx=1800,cz=1680;
  const constrain=()=>{cx=clamp(cx,width/2,3600-width/2);cz=clamp(cz,width/2,3600-width/2);};
  function zoom(factor,x=.5,y=.5,u=x,v=y){
    const next=clamp(width*factor,minWidth,maxWidth);
    cx+=(x-.5)*width-(u-.5)*next;
    cz+=(y-.5)*width-(v-.5)*next;
    width=next;constrain();draw?.();
  }
  function pan(dx,dy){cx-=dx*width;cz-=dy*width;constrain();draw?.();}
  function reset(){width=overview;cx=1800;cz=1680;draw?.();}
  return {zoom,pan,reset,get state(){return {width,cx,cz};}};
}

export function attachAtlas(canvas,buttons,draw,travel){
  let press=null;
  const view=atlasViewport(draw), pointers=new Map();
  const coords=e=>{
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
    // Undo the app's clockwise CSS turn when native landscape is unavailable.
    return canvas.closest('#app.rotate') ? [y,1-x] : [x,y];
  };
  canvas.addEventListener('wheel',e=>{
    press=null;e.preventDefault();
    const [x,y]=coords(e), unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
    view.zoom(Math.exp(clamp(e.deltaY*unit,-180,180)*.0028),x,y);
  },{passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(pointers.size>=2)return;
    press=pointers.size?null:{id:e.pointerId,x:e.clientX,y:e.clientY};
    pointers.set(e.pointerId,coords(e));canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<5)return;
    press=null;
    const old=pointers.get(e.pointerId),now=coords(e);
    const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];
    pointers.set(e.pointerId,now);
    if(other){
      const distance=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
      if(distance(now)<.008||distance(old)<.008)return;
      view.zoom(distance(old)/distance(now),(old[0]+other[0])*.5,(old[1]+other[1])*.5,
        (now[0]+other[0])*.5,(now[1]+other[1])*.5);
    }else view.pan(now[0]-old[0],now[1]-old[1]);
  });
  function end(e){
    const click=e.type==='pointerup'&&press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<5;
    press=null;pointers.delete(e.pointerId);
    if(!pointers.size)canvas.classList.remove('dragging');
    if(click){
      const [u,v]=coords(e),{cx,cz,width}=view.state;
      travel?.(cx+(u-.5)*width,cz+(v-.5)*width);
    }
  }
  canvas.title='单击传送 · 拖动平移 · 滚轮缩放';
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
  buttons.in.onclick=()=>view.zoom(.73);
  buttons.out.onclick=()=>view.zoom(1/.73);
  buttons.reset.onclick=view.reset;
  canvas.addEventListener('keydown',e=>{
    const dy={ArrowUp:.15,ArrowDown:-.15},dx={ArrowLeft:.15,ArrowRight:-.15};
    if(e.key==='+'||e.key==='=')view.zoom(.73);
    else if(e.key==='-')view.zoom(1/.73);
    else if(e.key==='0')view.reset();
    else if(dx[e.key]||dy[e.key])view.pan(dx[e.key]??0,dy[e.key]??0);
    else return;
    e.preventDefault();e.stopPropagation();
  });
  return view;
}
