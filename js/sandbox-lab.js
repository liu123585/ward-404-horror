import * as T from '../vendor/three.module.min.js';

const $=s=>document.querySelector(s);
const arena=$('#arena'), message=$('#message'), tools=$('#toolset');
const pickButtons=[...tools.querySelectorAll('button[data-tool]')];
const modes=['pulse','wave','build','car'];
const hints={
  pulse:'单点拆除，可挖低一格。', wave:'扩散冲击，能同时拆散多块积木。',
  build:'在空地生成一座积木塔。', car:'在空地生成一辆积木测试车。',
};
const gridSize=17,limit=Math.floor(gridSize/2),step=1.55;
const angleHome=.66, tiltHome=.83, distanceHome=31;
const limitVal=(n,a,b)=>Math.min(b,Math.max(a,n));
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start(){
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
  renderer.outputColorSpace=T.SRGBColorSpace;
  arena.append(renderer.domElement);
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','点击目标或空地，拖动旋转镜头');
  const scene=new T.Scene();
  scene.background=new T.Color('#101d34');
  scene.fog=new T.Fog('#101d34',64,135);
  const camera=new T.PerspectiveCamera(42,1,.1,165);
  let azimuth=angleHome, elevation=tiltHome, distance=distanceHome;
  const focus=new T.Vector3(0,.32,0);
  const bodyGeo=new T.BoxGeometry(1,1,1);
  const sphere=new T.SphereGeometry(1,12,8);
  const torus=new T.TorusGeometry(1,.027,6,40);
  const lineGeo=new T.CylinderGeometry(1,1,1,8);
  const world=new T.Group(), effects=new T.Group();
  scene.add(world,effects,new T.HemisphereLight(0xc8e3ff,0x52687d,2.15));
  const lamp=new T.DirectionalLight(0xffe7c3,2.45);
  lamp.position.set(7,13,9);scene.add(lamp);
  const palette=new Map(),tiles=new Map(), objects=new Map(), pickables=[], bursts=[];
  const drops=[];
  const tileBase=.27, damageStep=.48, maxCuts=3;
  const key=(x,z)=>x+','+z;
  let mode='pulse',brickCount=0,carCount=0,cutCount=0,serial=0;
  let soundOn=true,audio, drag=null, mouse=null, hover=null,lastWheel=-1;
  let lastTime=performance.now(),hintUntil=0;

  function material(color,glow=0){
    const k=color+'/'+glow;
    if(!palette.has(k))palette.set(k,new T.MeshStandardMaterial({
      color,roughness:.79,metalness:.04,emissive:color,emissiveIntensity:glow,
    }));
    return palette.get(k);
  }
  const flat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1});
  function mesh(parent,geo,mat,x,y,z,sx,sy,sz){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
  }
  const box=(p,c,x,y,z,w,h,d)=>mesh(p,bodyGeo,material(c),x,y,z,w,h,d);
  const deck=box(world,0x293958,0,-1.88,0,step*gridSize+.64,1.03,step*gridSize+.64);
  deck.name='floating-test-deck';
  const under=box(world,0x192743,0,-2.49,0,step*gridSize-.10,.21,step*gridSize-.10);
  under.name='isolation-base';
  const shellEdge=(limit+.515)*step;
  for(const sign of [-1,1]){
    mesh(world,bodyGeo,material(0x58cfcb,.52),sign*shellEdge,-1.44,0,.047,.067,shellEdge*2);
    mesh(world,bodyGeo,material(0x58cfcb,.52),0,-1.44,sign*shellEdge,shellEdge*2,.067,.047);
  }
  // Unrecognizable checkerboard terrain. Each tile owns its own visible top
  // and collision pick surface, so a crater alters terrain rather than painting on it.
  for(let z=-limit;z<=limit;z++)for(let x=-limit;x<=limit;x++){
    const border=Math.max(Math.abs(x),Math.abs(z))===limit;
    const track=(x===-1||x===0||x===1)&&Math.abs(z)<7;
    const c=border?0x455a72:track?((x+z)%2?0x4f6683:0x546d87):((x+z)%2?0x4a8d87:0x579b91);
    const t=box(world,c,x*step,tileBase-1.1,z*step,step-.023,2.2,step-.023);
    t.name='tile:'+key(x,z);
    const info={x,z,t,cuts:0,color:c};t.userData.tile=info;
    tiles.set(key(x,z),info);pickables.push(t);
  }
  const cursor=mesh(scene,torus,flat(0x9affdf,.88),0,0,0,.48,.48,1);
  cursor.name='tool-pointer';cursor.rotation.x=-Math.PI/2;cursor.visible=false;

  function surface(tile){return tileBase-tile.cuts*damageStep;}
  function centerTile(x,z){return tiles.get(key(Math.round(x/step),Math.round(z/step)));}
  const defaultProps=[
    ['build',-4,-2,4],['build',4,-3,5],['build',-3,3,3],
    ['car',0,1,0],['car',1,-2,0],['car',4,3,0],
  ];
  const colors=[0xefa45a,0x71aaff,0xd695e8,0x6ce6bf,0xf5cb70,0xc7d1ed];
  function place(type,tile,floors=4){
    const k=key(tile.x,tile.z), x=tile.x*step, z=tile.z*step;
    if(objects.has(k))return '这格已经有东西了。';
    if(Math.max(Math.abs(tile.x),Math.abs(tile.z))===limit)return '边框只用于标示边界。';
    if(objects.size>=36)return '测试区满了。先拆掉一些，或一键复原。';
    const g=new T.Group();
    g.name=(type==='car'?'toy-car:':'block-tower:')+k;
    g.position.set(x,surface(tile),z);world.add(g);
    const prop={type,tile,group:g,parts:[],color:colors[serial++%colors.length]};
    objects.set(k,prop);
    if(type==='car'){
      const core=new T.Group();g.add(core);core.userData.car=prop;
      prop.core=core;
      box(core,0x232941,0,.25,0,1.20,.32,.98);
      box(core,prop.color,0,.49,0,1.22,.32,.86);
      box(core,0x55759d,-.05,.73,0,.61,.26,.69);
      box(core,0xe2f4ff,-.05,.89,0,.56,.079,.63);
      for(const y of [-1,1]){
        box(core,0xc8fff2,.628,.48,y*.235,.035,.109,.16);
        box(core,0xfcc46c,-.628,.48,y*.235,.035,.109,.13);
        for(const dx of [-.43,.43]){
          mesh(core,sphere,material(0x18273d),dx,.22,y*.43,.22,.22,.121);
          mesh(core,sphere,material(0x779cbc),dx,.22,y*.527,.085,.085,.031);
        }
      }
      core.rotation.y=tile.x===1?Math.PI/2:.07*(tile.z%3);
      pickables.push(g);
    } else {
      box(g,0x3b576a,0,.077,0,1.33,.15,1.32);
      for(let level=0;level<floors;level++)for(let col=0;col<2;col++){
        const offset=(col-.5)*.657;
        const c=colors[(serial+level+(col===0?0:1))%colors.length];
        const block=box(g,c,offset,.337+level*.44,0,.635,.426,1.09);
        block.name='brick:' + level+':'+col;
        const p={block,prop,col,level,color:c};block.userData.brick=p;prop.parts.push(p);
        const panel=box(block,level%2?0xf4fbff:0x40546b,.04,.045,.509,.59,.35,.045);
        panel.material.transparent=false;
      }
      pickables.push(g);
    }
    return null;
  }
  function dropMesh(x,y,z,color,w,h,d,count,force){
    for(let i=0;i<count;i++){
      if(drops.length>=260)break;
      const a=(i/count)*Math.PI*2+Math.random()*.3;
      const v=.8+Math.random()*force;
      const size=.042+Math.random()*.12+(count>12?.06:0);
      const part=box(effects,color,x+(Math.random()-.5)*w,y+Math.random()*h,z+(Math.random()-.5)*d,size,size*(.8+Math.random()),size);
      drops.push({part,vx:Math.cos(a)*v,vy:.75+Math.random()*force,vz:Math.sin(a)*v,
        spin:(Math.random()-.5)*14, age:0, life:.52+Math.random()*.79});
    }
  }
  function forget(prop){
    const i=pickables.indexOf(prop.group);
    if(i>=0)pickables.splice(i,1);
    prop.group.removeFromParent();objects.delete(key(prop.tile.x,prop.tile.z));
  }
  function popCar(prop){
    if(!prop.group.parent)return false;
    const {x,y,z}=prop.group.position;
    dropMesh(x,y+.21,z,prop.color,1.1,.55,.65,14,3.1);
    dropMesh(x,y+.37,z,0xffe3a4,.92,.38,.59,10,2.85);
    blastRing(x,y+.10,z,0xffd78e,1.8);
    forget(prop);carCount++;
    return true;
  }
  function popBrick(part){
    const p=part.prop;if(!part.block.parent)return false;
    const {x,z}=p.group.position, b=part.block.position;
    dropMesh(x+b.x,p.group.position.y+b.y,z,part.color,.6,.32,.83,8,1.8);
    part.block.removeFromParent();brickCount++;
    p.parts=p.parts.filter(q=>q!==part);
    if(!p.parts.length)forget(p);
    else for(const col of [0,1]){
      const stack=p.parts.filter(q=>q.col===col).sort((a,b)=>a.level-b.level);
      stack.forEach((q,i)=>{q.level=i;});
    }
    return true;
  }
  function dig(tile){
    if(!tile||tile.cuts>=maxCuts)return false;
    const {x,z}=tile.t.position;
    dropMesh(x,surface(tile)+.08,z,0x90ccb5,.84,.12,.84,7,1.4);
    tile.cuts++;cutCount+=(tile.cuts===1?1:0);
    tile.t.material=material([tile.color,0x527a76,0x365776,0x2b3c5b][tile.cuts]);
    return true;
  }
  function tally(){
    $('#brick-count').textContent=brickCount;
    $('#car-count').textContent=carCount;
    $('#tile-count').textContent=cutCount;
  }
  const ringPool=[];
  function blastRing(x,y,z,color,spread){
    const glow=ringPool.pop()??new T.Mesh(torus,flat(color,.85));
    glow.material.color.setHex(color);glow.material.opacity=.85;glow.rotation.x=-Math.PI/2;
    glow.position.set(x,y+.08,z);glow.scale.setScalar(.2);effects.add(glow);
    bursts.push({glow,kind:'ring',age:0,span:spread});
  }
  const sparkGeo=new T.IcosahedronGeometry(1,0);
  const sparkMat=flat(0xe6ffed,.73);
  const up=new T.Vector3(0,1,0), beamAxis=new T.Vector3();
  const rayFrom=new T.Vector3(), hitAt=new T.Vector3();
  function tracer(target,kind){
    if(reduceMotion)return;
    // Intentionally fantastical: a short luminous link, not a firearm model
    // or an imitation of real ballistics.
    rayFrom.copy(target).lerp(camera.position,.34);rayFrom.y+=.64;
    const color=kind==='wave'?0xf4aafa:0x8fffe2;
    const beam=mesh(effects,lineGeo,flat(color,.50),0,0,0,.027,1,.027);
    beam.position.copy(target).lerp(rayFrom,.5);
    beam.quaternion.setFromUnitVectors(up,beamAxis.subVectors(rayFrom,target).normalize());
    beam.scale.y=rayFrom.distanceTo(target);
    const spark=mesh(effects,sparkGeo,sparkMat,target.x,target.y,target.z,.19,.19,.19);
    bursts.push({kind:'beam',glow:beam,spark,age:0});
  }
  function ping(kind){
    if(!soundOn)return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      audio??=new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});
      const t=audio.currentTime,length=kind==='wave'?.28:.16;
      const osc=audio.createOscillator(),gain=audio.createGain();
      osc.type=kind==='wave'?'triangle':'sine';
      const pitch=kind==='car'?242:kind==='build'?650:kind==='wave'?154:430;
      osc.frequency.setValueAtTime(pitch,t);
      osc.frequency.exponentialRampToValueAtTime(kind==='build'?900:Math.max(43,pitch*.33),t+length);
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.17,t+.017);
      gain.gain.exponentialRampToValueAtTime(.0001,t+length);
      osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+length+.018);
      osc.onended=()=>{osc.disconnect();gain.disconnect();};
    }catch{/* Audio is optional. */}
  }
  function status(s){
    message.textContent=s;hintUntil=performance.now()+3900;
  }
  function select(k){
    if(!modes.includes(k))return;
    mode=k;
    pickButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.tool===mode)));
    $('#tool-hint').textContent=hints[mode];
    if(mouse)pointerPreview(mouse.x,mouse.y);
  }
  const ray=new T.Raycaster(), ndc=new T.Vector2();
  function at(px,py){
    const b=canvas.getBoundingClientRect();
    ndc.set((px-b.left)/b.width*2-1,-(py-b.top)/b.height*2+1);
    ray.setFromCamera(ndc,camera);
    for(const hit of ray.intersectObjects(pickables,true)){
      for(let o=hit.object;o&&o!==world;o=o.parent){
        const {tile,car,brick}=o.userData;
        if(tile||car||brick)return {tile:tile??car?.tile??brick?.prop.tile,car,brick,point:hit.point};
      }
    }
    return null;
  }
  function pointerPreview(x,y){
    if(drag?.moved)return;
    hover=at(x,y);cursor.visible=!!hover;
    if(!hover)return;
    const tile=hover.tile, building=mode==='build'||mode==='car';
    cursor.material.color.setHex(building?(objects.has(key(tile.x,tile.z))?0xffa6a0:0xffdd8e):mode==='wave'?0xf6b2ff:0x9affdf);
    cursor.position.set(building?tile.x*step:hover.point.x,building?surface(tile)+.08:hover.point.y+.12,building?tile.z*step:hover.point.z);
    cursor.scale.setScalar(building?.57:mode==='wave'?.72:.35);
  }
  function act(hit){
    if(!hit)return;
    const {tile,car,brick,point}=hit;
    if(mode==='build'||mode==='car'){
      const err=place(mode,tile);
      if(err){status(err);return;}
      ping('build');
      blastRing(tile.x*step,surface(tile),tile.z*step,0x9cebd5,.8);
      status(mode==='build'?'已生成积木塔，按 1 或 2 切回拆除。':'已生成测试车，按 1 或 2 切回拆除。');
      return;
    }
    ping(mode);tracer(hitAt.copy(point),mode);
    if(mode==='pulse'){
      const changed=car?popCar(car):brick?popBrick(brick):dig(tile);
      blastRing(point.x,point.y-.025,point.z,0xa1fff1,.65);
      status(!changed?'这格已经挖到底了。':car?'测试车已打散。':brick?'拆下了一块积木。':'挖低了一层。');
    }else{
      let changed=0;
      for(const prop of [...objects.values()]){
        const x=prop.tile.x*step,z=prop.tile.z*step,range=Math.hypot(x-point.x,z-point.z);
        if(range>2.75)continue;
        if(prop.type==='car'){if(popCar(prop))changed++;continue;}
        const sorted=[...prop.parts].sort((a,b)=>a.level-b.level);
        for(const part of sorted.slice(0,range<1.9?5:2))if(popBrick(part))changed++;
      }
      for(const t of tiles.values()){
        if(Math.hypot(t.t.position.x-point.x,t.t.position.z-point.z)<=2.18&&dig(t))changed++;
      }
      blastRing(point.x,surface(tile)+.18,point.z,0xf6adfa,2.7);
      status(changed?'震荡扩散：附近的测试物和地块都受到了冲击。':'这片已经挖到底了。换个地方试试。');
    }
    tally();
  }
  function clearFx(){
    for(const b of bursts){
      b.glow.removeFromParent();
      if(b.kind==='ring')ringPool.push(b.glow);
      else{b.spark.removeFromParent();b.glow.material.dispose();}
    }
    drops.forEach(d=>d.part.removeFromParent());
    bursts.length=0;drops.length=0;
  }
  function reset(){
    clearFx();[...objects.values()].forEach(forget);
    for(const tile of tiles.values()){
      tile.cuts=0;tile.t.position.y=tileBase-1.1;tile.t.material=material(tile.color);
    }
    brickCount=carCount=cutCount=serial=0;
    defaultProps.forEach(([type,x,z,floors])=>place(type,tiles.get(key(x,z)),floors));
    select('pulse');tally();status('测试区已复原。你生成的测试物已清除。');
  }
  let fit=1;
  function view(){
    const rad=distance*fit;
    camera.position.set(Math.sin(azimuth)*Math.cos(elevation)*rad,Math.sin(elevation)*rad,
      Math.cos(azimuth)*Math.cos(elevation)*rad).add(focus);
    camera.lookAt(focus);camera.updateMatrixWorld();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=arena;
    if(!w||!h)return;
    camera.aspect=w/h;fit=Math.max(1,.87/camera.aspect);
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);view();
  }
  function zoom(sign){
    distance=limitVal(distance+sign*3.5,13,48);view();
    if(mouse)pointerPreview(mouse.x,mouse.y);
  }
  function render(now){
    const dt=limitVal((now-lastTime)/1000,0,.045);lastTime=now;
    const groundBlend=1-Math.exp(-dt*15);
    for(const t of tiles.values())if(t.cuts)t.t.position.y+=(surface(t)-1.1-t.t.position.y)*groundBlend;
    for(const o of objects.values()){
      o.group.position.y+=(surface(o.tile)-o.group.position.y)*groundBlend;
      for(const p of o.parts)p.block.position.y+=(.337+p.level*.44-p.block.position.y)*groundBlend;
    }
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i], m=d.part, p=m.position;
      d.age+=dt;d.vy-=6.6*dt;
      p.x+=d.vx*dt;p.y+=d.vy*dt;p.z+=d.vz*dt;
      m.rotation.x+=d.spin*dt;m.rotation.z+=d.spin*.75*dt;
      const land=surface(centerTile(p.x,p.z)??{cuts:3})+.07;
      if(p.y<land&&d.vy<0){p.y=land;d.vy*=-.31;d.vx*=.71;d.vz*=.71;}
      if(d.age>d.life){m.removeFromParent();drops.splice(i,1);}
      else if(d.age>d.life*.75)m.scale.multiplyScalar(Math.pow(.88,dt*60));
    }
    for(let i=bursts.length-1;i>=0;i--){
      const o=bursts[i];o.age+=dt;
      const progress=o.age/(o.kind==='ring'?.40:.145);
      if(progress>=1){
        o.glow.removeFromParent();
        if(o.kind==='ring')ringPool.push(o.glow);
        else{o.glow.material.dispose();o.spark.removeFromParent();}
        bursts.splice(i,1);continue;
      }
      o.glow.material.opacity=.80*(1-progress);
      if(o.kind==='ring')o.glow.scale.setScalar(.17+o.span*(1-(1-progress)**2));
      else o.spark.scale.setScalar(.16+.07*(1-progress));
    }
    if(hintUntil&&now>hintUntil){
      hintUntil=0;message.textContent='点按工具，或用滚轮切换';
    }
    renderer.render(scene,camera);
    requestAnimationFrame(render);
  }
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(drag||e.button>2)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,moved:false,button:e.button};
  });
  canvas.addEventListener('pointermove',e=>{
    mouse={x:e.clientX,y:e.clientY};
    if(!drag){pointerPreview(e.clientX,e.clientY);return;}
    if(drag.id!==e.pointerId)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5){
      drag.moved=true;canvas.classList.add('dragging');cursor.visible=false;
    }
    if(drag.moved){
      azimuth-=(e.clientX-drag.x)*.008;
      elevation=limitVal(elevation+(e.clientY-drag.y)*.006,.28,1.39);
      view();
    }
    drag.x=e.clientX;drag.y=e.clientY;
  });
  function release(e,commit){
    if(!drag||drag.id!==e.pointerId)return;
    const {moved,button}=drag;drag=null;canvas.classList.remove('dragging');
    if(commit&&!moved&&button===0)act(at(e.clientX,e.clientY));
    if(e.pointerType==='touch'){cursor.visible=false;mouse=null;}
    else if(commit)pointerPreview(e.clientX,e.clientY);
  }
  canvas.addEventListener('pointerup',e=>release(e,true));
  canvas.addEventListener('pointercancel',e=>release(e,false));
  canvas.addEventListener('lostpointercapture',e=>release(e,false));
  canvas.addEventListener('pointerleave',()=>{if(!drag){cursor.visible=false;mouse=null;}});
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    if(e.ctrlKey||e.shiftKey){zoom(Math.sign(e.deltaY));return;}
    if(!e.deltaY||performance.now()-lastWheel<145)return;
    lastWheel=performance.now();select(modes[(modes.indexOf(mode)+Math.sign(e.deltaY)+4)%4]);
  },{passive:false});
  pickButtons.forEach(b=>b.onclick=()=>select(b.dataset.tool));
  $('#zoom-in').onclick=()=>zoom(-1);$('#zoom-out').onclick=()=>zoom(1);
  $('#home-view').onclick=()=>{azimuth=angleHome;elevation=tiltHome;distance=distanceHome;view();};
  $('#reset').onclick=reset;
  $('#sound').onclick=()=>{
    soundOn=!soundOn;$('#sound').setAttribute('aria-pressed',String(soundOn));$('#sound-label').textContent=soundOn?'音效':'静音';
    if(soundOn)ping('build');
  };
  $('#back').addEventListener('click',e=>{
    if(history.length===1){
      e.preventDefault();window.close();setTimeout(()=>{if(!window.closed)location.href='./';},120);
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(/^[1-4]$/.test(e.key))select(modes[Number(e.key)-1]);
    if(e.key.toLowerCase()==='r')reset();
    if(e.key==='+'||e.key==='=')zoom(-1);
    if(e.key==='-')zoom(1);
  });
  new ResizeObserver(resize).observe(arena);
  reset();message.textContent='点场内的积木、测试车或地块试试';
  resize();render(performance.now());
}
try{start();}
catch(error){$('#failure').hidden=false;console.error('Sandbox 3D could not start',error);}
