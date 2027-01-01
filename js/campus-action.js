import { T, canvas, group, box, cyl, bake, orb, put } from './kit.js';
import { tone,shotSound,cue } from './sound.js';

// Keep the frontage in its original chunk for culling. Only its detachable
// pieces stay independent. Structural walls and navigation remain intact.
export function bakeFrontage(w,root){
  const parts=[];
  root.traverse(m=>{if(m.userData.breakable)parts.push(m);});
  const layer=group(root);
  for(const m of parts)layer.attach(m);
  root.remove(layer);
  bake(root);
  root.add(layer);
  if(parts.length)(w.frontages??=[]).push({root,parts});
  return root;
}
export function panel(mesh,type){
  mesh.userData.breakable=type;
  return mesh;
}

import { masonry } from './breach.js';
import { react, damageActor, shotPower } from './reactions.js';
const slots=[
  {name:'空手'},
  {name:'手枪',size:10,rate:.28,power:2,tint:0xe8953c,len:.21},
  {name:'冲锋枪',size:24,rate:.115,power:1,tint:0x47c6bb,len:.39,auto:true},
  {name:'棒球棍',rate:.54,power:3},
  {name:'霰弹枪',size:6,rate:.79,power:2,tint:0xbd7544,len:.58},
  {name:'突击步枪',size:30,rate:.14,power:2,tint:0x93a36b,len:.55,auto:true},
  {name:'狙击步枪',size:4,rate:1.15,power:5,tint:0x79b5db,len:.74},
  {name:'钩锁',rate:0},
  {name:'火箭筒',size:1,rate:1.35,power:6,tint:0x9eae61,len:.68,speed:52,gravity:0,radius:5.6},
  {name:'加特林',size:96,rate:.067,power:1,tint:0xe75239,len:.59,auto:true},

];

// One baked-in wear mask for the metalwork. Use a local seed so changing
// finishes never changes the campus layout or match simulations.
const wear=canvas(256,256,(c,w,h)=>{
  let seed=543;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  c.fillStyle='#000';c.fillRect(0,0,w,h);
  for(let j=0;j<340;j++){
    const x=rand()*w,y=j<230?(j%2?1:255)+(rand()-.5)*7:rand()*h;
    c.strokeStyle='rgba(255,255,255,'+(.18+.74*rand())+')';
    c.lineWidth=.55+rand()*1.7;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*(j<230?21:9),y+(rand()-.5)*6);c.stroke();
  }
});
const optics={2:1.25,5:1.25,6:8};
const finish=new T.MeshPhongMaterial({vertexColors:true,map:wear,specular:0x515961,shininess:29});
finish.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <map_fragment>','')
    .replace('#include <color_fragment>',`#include <color_fragment>
      float chips=texture2D(map,vMapUv).r;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.55,.52),chips*.84);`);
};
function polish(g){
  bake(g);
  for(const child of g.children)if(child.material.vertexColors){
    const geo=child.geometry,{position:p,normal:n}=geo.attributes;
    const uv=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){
      const top=Math.abs(n.getY(i))>.75;
      uv[i*2]=(Math.abs(n.getZ(i))>.75?p.getX(i):p.getZ(i))*6.5;
      uv[i*2+1]=.5+(top?p.getX(i):p.getY(i))*12;
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));child.material=finish;
  }
}
function model(parent,id){
  const i=slots[id].base??id;
  const g=group(parent), ink=0x17242d, metal=0x465260, {tint,len}=slots[id];
  const tube=(p,c,x,y,z,r,l)=>{cyl(p,c,x,y,z,r,l).rotation.x=Math.PI/2;};
  if(id===3){
    const bat=group(g,0,-.106,0);
    const section=(y,h,r1,r2,color)=>put(bat,new T.CylinderGeometry(r1,r2,h,20),color,0,y,0);
    section(.015,.026,.029,.03,0x342219);
    section(.146,.24,.017,.018,ink);
    for(let j=0;j<16;j++)section(.04+.014*j,.003,.0185,.0185,metal);
    section(.415,.30,.036,.017,0xb37a45);
    section(.698,.27,.041,.036,0xe4b877);
    section(.836,.012,.034,.041,0xd19c61);
    for(const y of [.276,.535,.549,.794])section(y,.009,y<.3?.019:y<.6?.037:.0415,y<.3?.019:y<.6?.037:.0415,0x872e26);
    bake(bat);g.userData.bat=bat;g.visible=false;return g;
  }
  if(id===7){
    box(g,ink,0,-.058,0,.046,.141,.057).rotation.x=-.19;
    box(g,metal,0,0,-.083,.087,.078,.21);
    for(const side of [-1,1]){
      cyl(g,ink,.054*side,0,-.088,.063,.024,20).rotation.z=Math.PI/2;
      cyl(g,0x25d9c5,.068*side,0,-.088,.044,.006,20).rotation.z=Math.PI/2;
      cyl(g,metal,.073*side,0,-.088,.032,.008,20).rotation.z=Math.PI/2;
      box(g,0xeeb449,.035*side,.017,-.267,.012,.024,.093).rotation.y=.46*side;
    }
    tube(g,ink,0,0,-.217,.032,.109);
    tube(g,0x34d7ca,0,0,-.253,.035,.018);
    tube(g,metal,0,0,-.29,.015,.074);
    bake(g);g.visible=false;return g;
  }
  box(g,ink,0,-.076,.005,.046,.124,.06).rotation.x=-.22;
  if(i<=6){
    const body=i===6 ? .36:len*.78;
    box(g,ink,0,0,-body*.37,.063,.064,body);
    box(g,metal,0,.031,-body*.39,.058,.029,body*.99);
    box(g,tint,0,.011,-body*.49,.065,.009,body*.7);
    for(const x of [-.019,.019])box(g,ink,x,.054,.015,.012,.02,.018);
    tube(g,ink,0,.012,-len*.57,i===4 ? .024:.019,len*.86);
    if(i===6){
      const r=i===6 ? .042:.031;
      tube(g,ink,0,.078,-.095,r,.17);
      tube(g,0x31738b,0,.078,-.008,r*.81,.008);
      tube(g,metal,0,.078,-.18,r+.005,.033);
      cyl(g,ink,0,.078+r,-.095,.015,.032);
    }else box(g,tint,0,.055,-body*.76,.008,.016,.012);
    if(i===4){
      tube(g,metal,0,-.032,-.31,.019,.46);
      for(let n=0;n<9;n++)box(g,tint,0,-.026,-.225-.016*n,.079,.061,.014);
    }else if(i>1){
      for(let n=0;n<5;n++)box(g,ink,0,.041,-.125-.027*n,.065,.019,.012);
    }
    if(i===5||i===6)tube(g,metal,0,.012,-len+.043,.027,.09);
  }else if(i===7){
    tube(g,metal,0,.014,-.19,.058,.46);
    tube(g,ink,0,-.026,-.16,.092,.15);
    for(let j=0;j<6;j++){
      const a=Math.PI*j/3;
      tube(g,tint,.065*Math.cos(a),-.026+.065*Math.sin(a),-.078,.019,.018);
    }
    box(g,ink,0,.084,-.18,.016,.04,.055);
  }else if(i===8){
    tube(g,0x546139,0,0,-.27,.075,.82);
    for(const z of [.12,-.08,-.49,-.65])tube(g,ink,0,0,z,.082,.044);
    for(const z of [-.15,-.19])tube(g,0xe5be64,0,0,z,.076,.015);
    box(g,metal,-.067,.06,-.16,.022,.1,.07);
    tube(g,ink,-.066,.113,-.15,.025,.148);
    tube(g,0x48767a,-.066,.113,-.073,.021,.008);
  }else{
    tube(g,ink,0,0,-.046,.093,.25);
    box(g,metal,-.08,-.042,-.05,.112,.137,.18);
    for(let j=0;j<5;j++)box(g,tint,-.14,-.042,-.11+j*.027,.009,.09,.012);
    box(g,ink,0,.091,-.052,.15,.024,.062);
  }
  // Chamfered housings, layered side plates and contrasting exposed edges.
  const housing=(color,y,z,w,h,d)=>{
    const shape=new T.Shape(),a=w/2,b=h/2,r=Math.min(a,b)*.36;
    shape.moveTo(-a+r,b);
    for(const pt of [[a-r,b],[a,b-r],[a,-b+r],[a-r,-b],[-a+r,-b],[-a,-b+r],[-a,b-r]])shape.lineTo(...pt);
    shape.closePath();
    put(g,new T.ExtrudeGeometry(shape,{depth:d,bevelSize:.0015,bevelThickness:.0018,bevelSegments:2}),color,0,y,z-d/2);
  };
  const bright=0x89939d,rubber=0x10171c;
  for(let j=0;j<5;j++)box(g,rubber,0,-.06-j*.015,.002+j*.003,.05,.007,.064).rotation.x=-.22;
  if(i<=6){
    const d=i===1?.163:i===6?.36:len*.72;
    housing(0x303d48,.004,-d*.38,.072,.079,d);
    for(const side of [-1,1]){
      box(g,tint,side*.037,.012,-d*.31,.003,.009,d*.65);
      box(g,bright,side*.026,.043,-d*.33,.003,.003,d*.72);
      for(let k=0;k<6;k++)box(g,rubber,side*.037,-.001,.012-k*.009,.005,.039,.004).rotation.x=.24;
      for(const z of [-d*.41,-d*.69]){
        cyl(g,bright,side*.038,-.009,z,.006,.004).rotation.z=Math.PI/2;
        cyl(g,rubber,side*.041,-.009,z,.003,.002).rotation.z=Math.PI/2;
      }
      box(g,0x91ffb2,side*.019,.06,.025,.006,.005,.002);
    }
    if(i!==1){
      housing(ink,-.009,.098,.053,.055,.161);
      housing(0x394755,-.019,.193,.055,.079,.106);
      housing(rubber,-.021,.253,.063,.098,.018);
      for(let k=0;k<6;k++)box(g,metal,0,.022,.063+k*.016,.052,.009,.008);
      for(let j=0;j<8;j++)box(g,rubber,0,.048,-d*.32-d*.06*j,.056,.009,.011);
      if(i===2||i===5){
        for(const side of [-1,1])box(g,ink,side*.026,.076,-.105,.007,.048,.024);
        box(g,metal,0,.101,-.105,.053,.008,.024);
        box(g,new T.MeshPhongMaterial({color:0x78b8c2,transparent:true,opacity:.28,depthWrite:false}),0,.077,-.105,.045,.038,.002);
        orb(g,new T.MeshBasicMaterial({color:0xff311a}),0,.077,-.102,.002,.002,.001);
      }
      if(i===6){
        const r=i===6?.042:.031;
        for(let j=0;j<4;j++)tube(g,j===2?tint:ink,0,.078,-.018-j*.011,r+.004,.007);
        tube(g,0x102937,0,.078,-.002,r*.73,.007);
        orb(g,0x91dfec,-.011,.091,.002,.008,.004,.002);
        cyl(g,metal,0,.078+r+.016,-.095,.017,.009);
      }
    }
    tube(g,ink,0,.012,-len+.011,i===4?.03:.024,.025);
    tube(g,rubber,0,.012,-len-.002,.015,.003);
    tube(g,tint,0,.012,-len+.027,.025,.006);
  }else{
    const r=i===7?.058:i===8?.075:.093;
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      const strip=box(g,j===0?tint:metal,r*Math.sin(a),r*Math.cos(a),i===8?-.337:-.035,.011,.006,i===8?.22:.136);
      strip.rotation.z=-a;
    }
    for(const z of [0,.04])tube(g,metal,0,0,z,r+.003,.012);
    tube(g,rubber,0,i===7?.014:0,i===8?.142:i===7?.045:.081,r*.89,.01);
    if(i===8){
      tube(g,metal,0,0,.134,.087,.018);
      tube(g,0x222a21,0,0,.15,.069,.009);
      tube(g,rubber,0,0,.159,.056,.01);
    }
  }
  for(const side of [-1,1])for(let j=0;j<4;j++)
    box(g,side===1?bright:metal,side*.025,-.078-j*.011,.018,.004,.003,.031);
  polish(g);
  if(i<=6&&i!==4){
    const mag=group(g), height=i===1?.035:i===5?.16:.108;
    box(mag,metal,0,0,0,.046,height,.054);
    box(mag,rubber,0,-height/2,0,.052,.012,.06);
    if(i!==1)for(const side of [-1,1])for(const z of [-.013,0,.013])
      box(mag,ink,side*.023,0,z,.003,height*.71,.006);
    polish(mag);
    mag.rotation.x=i===5?.32:.14;
    mag.position.set(0,i===1?-.135:-.069,i===1?.016:-.106);
    g.userData.mag=mag;
    g.userData.home=mag.position.clone();
  }
  if(i===9){
    // Raised carry handle and rear grip move with the housing, not the rotor.
    for(const z of [-.08,-.24])box(g,metal,0,.109,z,.034,.105,.032);
    box(g,ink,0,.158,-.16,.045,.04,.205);
    box(g,ink,0,-.074,.095,.044,.123,.051);
    const rotor=group(g);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      tube(rotor,metal,.052*Math.cos(a),.052*Math.sin(a),-.36,.019,.46);
    }
    for(const z of [-.22,-.48,-.55])tube(rotor,z===-.48?tint:ink,0,0,z,.076,.027);
    polish(rotor);
    g.userData.rotor=rotor;
  }
  g.visible=false;
  return g;
}
// One shared, procedural texture per effect. None of the shot loop allocates
// materials or changes the number of lights in the scene.
function muzzleEffect(scene,rack,modelsAngle){
  const socket=group(rack),flare=group(socket);
  socket.name='枪口焰';
  const light=new T.PointLight(0xffac54,0,2.8,2);
  scene.add(light);
  function texture(kind){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d');
    if(kind==='jet'){
      // A ragged plume, hottest at the breech-facing edge of the plane.
      for(let i=0;i<17;i++){
        const y=64+(i?Math.sin(i*9.13)*36:0);
        const x=i?45+Math.cos(i*3.49)*33:126;
        const gradient=ctx.createLinearGradient(0,64,x,y);
        gradient.addColorStop(0,'#fffde1');gradient.addColorStop(.19,'#ffdfa4');
        gradient.addColorStop(.5,'#f87b23');gradient.addColorStop(1,'rgba(230,61,4,0)');
        ctx.globalAlpha=i?.36:1;ctx.fillStyle=gradient;
        ctx.beginPath();ctx.moveTo(0,61);
        ctx.quadraticCurveTo(14,40-i%4,x,y);
        ctx.quadraticCurveTo(20,88+i%6,0,67);ctx.fill();
      }
    }else{
      const g=ctx.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'white');g.addColorStop(.14,'rgba(255,255,245,.91)');
      g.addColorStop(.36,'rgba(255,238,202,.37)');g.addColorStop(1,'rgba(255,240,220,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
  }
  const hot=texture('jet'),soft=texture('halo');
  const opts={transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending};
  const fire=new T.MeshBasicMaterial({...opts,map:hot,side:T.DoubleSide});
  const plane=new T.PlaneGeometry(1,.76);
  plane.translate(.5,0,0);plane.rotateY(Math.PI/2);
  for(let i=0;i<3;i++){
    const jet=new T.Mesh(plane,fire);jet.rotation.z=i*Math.PI/3;flare.add(jet);
  }
  const halo=new T.Sprite(new T.SpriteMaterial({...opts,map:soft}));
  halo.position.z=-.043;flare.add(halo);
  const smoke=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,color:0x9a9790}));
  scene.add(smoke);smoke.visible=flare.visible=false;
  const centre=new T.Vector3();
  let age=1,duration=0,size=0,pending=false;
  function stop(){age=1;pending=false;light.intensity=0;flare.visible=smoke.visible=false;}
  function fireAt(id,spec,remaining){
    const a=id===9?modelsAngle()+Math.PI/3*remaining:0;
    const x=id===9?.052*Math.cos(a):0;
    const y=id===9?.052*Math.sin(a):id===8?0:.013;
    socket.position.set(x,y,-spec.len-.011);
    socket.getWorldPosition(centre);light.position.copy(centre);
    const wide=id===4||spec.speed;
    const color=0xffae52;
    light.distance=2.8;light.color.setHex(color);halo.material.color.setHex(color);
    fire.color.setHex(0xffffff);
    size=(wide?.41:id===1?.19:.29)*(.83+.34*Math.random());
    flare.rotation.z=Math.random()*Math.PI;
    duration=wide?.084:.055;age=0;pending=true;
    draw(0);
    return centre;
  }
  function draw(dt){
    if(age>.31)return;
    if(!pending)age+=dt;
    const strength=Math.max(0,1-age/duration);
    flare.visible=strength>0;
    light.intensity=3.8*size*strength*strength;
    if(flare.visible){
      flare.scale.setScalar(size*(1.18-.18*strength));
      fire.opacity=strength*.91;halo.scale.setScalar(.95);halo.material.opacity=.85*strength;
    }
    const u=age/.30;
    smoke.visible=u>.09&&u<1;
    if(smoke.visible){
      smoke.position.copy(centre);smoke.position.y+=.19*u;
      smoke.scale.setScalar(.09+.32*u);smoke.material.opacity=.16*(1-u);
    }
  }
  // Reuse the muzzle light to avoid re-compiling every material on detonation.
  function spill(b,t){
    if(!b)return;
    const a=Math.min(1,(t-b.start)/.34);
    light.position.copy(b.mesh.position);light.position.y+=.64+a*.86;
    light.distance=b.radius*2.8;light.color.setRGB(1,.54-.31*a,.13-.10*a);
    light.intensity=178*(1-a)**2;
  }
  return {fireAt,stop,spill,tick(dt){draw(dt);pending=false;}};
}

export function campusAction(scene,camera,hud,notify){
  const pivot=group(scene), rack=group(pivot);
  const models=slots.map((s,i)=>i?model(rack,i):null);
  const flash=muzzleEffect(scene,rack,()=>models[9].userData.rotor.rotation.z);
  pivot.visible=false;
  const aim=document.createElement('i'), tag=document.createElement('div');
  aim.className='action-aim';tag.className='action-load';
  hud.append(aim,tag);tag.hidden=aim.hidden=true;
  const ray=new T.Raycaster(),center=new T.Vector2(), debris=[];
  const charges=slots.map(q=>q.size);
  let slot=0, spin=0, last=-10, reload=0, wheelAt=-Infinity, held=false, shoulder=null, hitUntil=0;
  let swingPending=false;
  const label=()=>{if(slot===7){tag.textContent='钩锁 · 72 米';return;}if(slot===3){tag.textContent=slots[slot].name+'  ∞';return;}tag.textContent=slots[slot].name+'   '+(reload?'换弹中':charges[slot]+' / ∞');};
  function select(n,first){
    if(!slots[n]||n===slot)return first;
    swingPending=false;
    if(slot!==n){last=-10;spin=0;flash.stop();}
    slot=n;held=false;reload=0;
    models.forEach((m,j)=>{if(m)m.visible=j===slot;});
    tag.hidden=aim.hidden=!slot;
    pivot.visible=false;
    if(slot)label();
    return first;
  }
  let scroll=0;
  function wheel(d,first){
    if(!d)return first;
    const now=performance.now();
    if(now-wheelAt>170||scroll*d<0)scroll=0;
    wheelAt=now;
    // Preserve rapid wheel notches, coalesce tiny high-resolution trackpad deltas.
    scroll+=d;
    if(Math.abs(scroll)<24)return first;
    scroll=0;
    return select((slot+(d>0?1:-1)+slots.length)%slots.length,first);
  }
  function refill(t){
    if(slot!==3&&slot!==7&&slot&&!reload&&charges[slot]<slots[slot].size){reload=t+1.12;label();}
  }
  // Short, depth-tested streaks. Store both endpoints while the shot is
  // resolved so switching cameras or cutting a hole cannot move its impact.
  const streaks=[], muzzle=new T.Vector3(), endPoint=new T.Vector3();
  const streakGeometry=new T.CylinderGeometry(.5,.055,1,6);
  streakGeometry.rotateX(Math.PI/2);
  const smokeGeometry=new T.CylinderGeometry(.42,.6,1,6);
  smokeGeometry.rotateX(Math.PI/2);
  function streak(from,to,t,color,width,alpha,smoke=false){
    const length=from.distanceTo(to);
    if(length<.06)return;
    let e=streaks.find(v=>!v.mesh.visible);
    if(!e){
      if(streaks.length>=48)e=streaks.reduce((a,b)=>a.start<b.start?a:b);
      else{
        const mesh=new T.Mesh(streakGeometry,new T.MeshBasicMaterial({
          transparent:true,depthWrite:false,toneMapped:false
        }));
        mesh.name='开元 · 弹迹';
        scene.add(mesh);
        e={mesh,a:new T.Vector3(),b:new T.Vector3()};
        streaks.push(e);
      }
    }
    e.a.copy(from);e.b.copy(to);e.start=t;e.firstFrame=true;e.width=width;e.alpha=alpha;
    e.length=length;e.smoke=smoke;e.life=smoke?.23:.068+Math.min(.068,length*.001);
    e.mesh.geometry=smoke?smokeGeometry:streakGeometry;
    e.mesh.material.blending=smoke?T.NormalBlending:T.AdditiveBlending;
    e.mesh.visible=true;e.mesh.material.color.setHex(color);
    e.mesh.position.copy(from);e.mesh.lookAt(e.b);
    paintStreak(e,0);
  }
  function paintStreak(e,u){
    const m=e.mesh;
    if(u>=1){m.visible=false;return;}
    const head=e.smoke?1:Math.min(1,.21+u*1.38);
    const tail=e.smoke?0:Math.min(.999,Math.max(0,(u-.1)/.9));
    const width=e.width*(e.smoke?1+u*2.6:1-.48*u);
    m.position.lerpVectors(e.a,e.b,(head+tail)*.5);
    if(e.smoke)m.position.y+=u*.11;
    m.scale.set(width,width,e.length*(head-tail));
    m.material.opacity=e.alpha*(1-u*u);
  }
  // Sweep each moving effect
  // over its entire frame segment, including the ground and solid scenery.
  const probe=new T.Vector3(), normal=new T.Vector3(), scratch=new T.Vector3();
  const flights=[],bursts=[],points=[];
  function gather(w){
    points.length=0;
    for(const batch of w.frontages||[]){
      if(!batch.root.visible)continue;
      for(const m of batch.parts)if(m.visible)points.push(m);
    }
  }
  // Intersect each swept segment with the actual lake datum before the bed.
  function waterHit(w,from,dir,limit){
    if(w.frozen||dir.y>=-1e-6)return;
    const endX=from.x+dir.x*limit,endZ=from.z+dir.z*limit;
    if(Math.min(from.x,endX)<-465&&Math.min(from.z,endZ)<941&&Math.max(from.z,endZ)>924){
      const q=from.clone();let above=null;
      for(let d=0;;d=Math.min(limit,d+.18)){
        q.copy(from).addScaledVector(dir,d);
        const level=w.lake(q.x,q.z);
        if(level!=null&&q.y<=level&&above!=null){
          let lo=above,hi=d;
          for(let i=0;i<10;i++){
            const mid=(lo+hi)/2;q.copy(from).addScaledVector(dir,mid);
            if(q.y>(w.lake(q.x,q.z)??-Infinity))lo=mid;else hi=mid;
          }
          return {water:true,point:q.copy(from).addScaledVector(dir,hi),distance:hi};
        }
        above=level!=null&&q.y>level?d:null;
        if(d>=limit)break;
      }
    }
    for(const level of [1.6,-1.65]){
      let d=(level-from.y)/dir.y;
      if(d<0||d>limit)continue;
      const q=from.clone().addScaledVector(dir,d),y=w.lake(q.x,q.z);
      if(y==null)continue;
      d=(y-from.y)/dir.y;
      q.copy(from).addScaledVector(dir,d);
      if(d>=0&&d<=limit&&Math.abs((w.lake(q.x,q.z)??Infinity)-y)<.02)return {water:true,point:q,distance:d};
    }
  }
  const splashes=[];
  function splash(point,spec,t){
    softMap();
    const big=!!spec.radius,scale=big?5.5:.42+.098*spec.power+(spec===slots[4]?.06:0);
    let e=splashes.find(a=>!a.g.visible&&a.big===big);
    if(!e&&splashes.filter(a=>a.big===big).length>=(big?4:16))e=splashes.filter(a=>a.big===big).sort((a,b)=>a.start-b.start)[0];
    if(!e){
      const g=group(scene),n=big?156:19,foam=[],rings=[];
      g.name=big?'水爆':'击水';
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3));
      const drops=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xe4faff,transparent:true,depthWrite:false}));
      drops.frustumCulled=false;g.add(drops);
      for(let i=0;i<(big?15:4);i++){
        const m=new T.Sprite(new T.SpriteMaterial({map:haze,color:0xf1fcff,depthWrite:false,transparent:true}));
        foam.push(m);g.add(m);
      }
      for(let i=0;i<(big?5:2);i++){
        const m=new T.Mesh(new T.RingGeometry(.973,1,64),new T.MeshBasicMaterial({color:0xe5ffff,side:T.DoubleSide,transparent:true,depthWrite:false}));
        m.rotation.x=-Math.PI/2;m.position.y=.032+i*.004;rings.push(m);g.add(m);
      }
      splashes.push(e={g,n,foam,drops,rings,big});
    }
    e.g.position.copy(point);e.g.rotation.y=Math.random()*6.28;e.g.visible=true;
    e.start=t;e.scale=scale;
    const level=Math.min(1,35/(10+point.distanceTo(camera.position)));
    cue('splash',level*(big?1:.52),big?.61:1.5-spec.power*.06,.04);
    if(big){tone(104,27,0,.76,.31*level);cue('swim',level,.45,.14)}
  }
  function waterTick(t){
    for(const e of splashes){
      if(!e.g.visible)continue;
      const age=t-e.start,u=age/(e.big?2.8:.93),k=e.scale;
      if(u>=1){e.g.visible=false;continue}
      const a=Math.min(1,u*1.58),pos=e.drops.geometry.attributes.position;
      e.drops.material.opacity=.97*(1-a*a);
      for(let i=0;i<e.n;i++)for(let j=0;j<2;j++){
        const p=Math.max(0,a-j*.014),theta=i*2.4,d=k*p*(.35+i%19*.09);
        pos.setXYZ(2*i+j,d*Math.cos(theta),k*Math.max(0,p*(2.2+i%13*.42-7.6*p)),d*Math.sin(theta));
      }
      pos.needsUpdate=true;
      e.foam.forEach((m,i)=>{
        const mist=i%4===3,theta=i*2.4,r=k*a*(mist?1.05:.08+i%5*.076);
        const h=k*Math.max(0,a*(4.5-i%4*.53-5.5*a));
        m.position.set(r*Math.cos(theta),mist?k*.25*a:h,r*Math.sin(theta));
        m.scale.set(k*(mist?.56+a:.26+a*.55),mist?k*(.3+.7*a):h*1.96+.18*k,1);
        m.material.opacity=(mist?.53:.94)*(1-a);
      });
      e.rings.forEach((m,i)=>{const f=u-i*.073;m.visible=f>=0;m.scale.setScalar(k*(.11+2.7*Math.sqrt(Math.max(0,f))));m.material.opacity=.76*(1-u)**1.5});
    }
  }
  function trace(w,from,dir,range,moving){
    ray.set(from,dir);
    ray.far=range;
    let hit=ray.intersectObjects(points,false).find(h=>h.object.visible);
    const structure=w.masonry??=masonry(w);
    const wall=structure.trace(ray,hit?.distance??range);
    if(wall&&(!hit||wall.distance<hit.distance-.035))hit={...wall,wall:true};
    hit=w.vehicleHits?.trace(ray.ray,hit?.distance??range,w.shooterVehicle)??hit;
    hit=w.streetDamage?.trace(ray.ray,hit?.distance??range)??hit;
    const body=new T.Sphere(new T.Vector3(),.315);
    for(const actor of (w.passers||[]).concat(w.classActors||[])){
      const p=actor.owner,q=actor.root.position;
      if(!actor.root.visible||!p||p.dead||actor.riding)continue;
      const prone=!!p.reaction?.crash;
      for(let j=0;j<3;j++){
        body.radius=j===2?.18:.315;
        body.center.set(q.x,prone?q.y+.18:q.y+(j===2?(p.classSeat?1.18:1.58):.4+j*(p.classSeat?.39:.55)),q.z);
        if(prone){body.center.x+=Math.sin(actor.root.rotation.y)*j*.43;body.center.z+=Math.cos(actor.root.rotation.y)*j*.43;}
        const pos=ray.ray.intersectSphere(body,new T.Vector3());
        if(!pos)continue;
        const distance=pos.distanceTo(from);
        if(distance<(hit?.distance??range))hit={ped:actor,distance,head:j===2,point:pos};
      }
    }
    const wet=waterHit(w,from,dir,hit?.distance??range);
    if(wet)hit=wet;
    // Instanced trees are outside the building triangle cache.
    for(let k=.1;k<(hit?.distance??range);k+=.28){
      ray.ray.at(k,probe);
      const tree=w.treeAt?.(probe.x,probe.y,probe.z);
      if(tree)return {point:probe.clone(),tree,distance:k};
    }
    if(!hit&&!moving)return;
    const d=hit?.distance??range;
    const limit=hit?.wall||hit?.prop?0:hit?d-.26:d;
    for(let k=Math.min(.14,limit);k>0;k=Math.min(k+.16,limit)){
      ray.ray.at(k,probe);
      if(w.solid(probe.x,probe.z,.015,false,probe.y)||
        (moving&&probe.y<=w.bridgeHeight(probe.x,probe.z,probe.y)))
        return {point:probe,tree:w.treeAt?.(probe.x,probe.y,probe.z)};
      if(k>=limit)break;
    }
    if(!hit)return;
    if(hit.water||hit.wall||hit.ped||hit.car||hit.prop)return hit;
    const front=hit.object.parent.parent;
    const stop=ray.intersectObjects(front.children.filter(child=>child.isMesh),false)[0];
    return stop&&stop.distance<d-.07?{point:stop.point}:hit;
  }
  function impact(w,hit,spec,t,localBlast=false){
    if(hit?.water){splash(hit.point,spec,t);return;}
    if(hit?.prop){
      w.streetDamage.hit(hit.prop,spec.radius?100:spec.power);
      chips(hit.point,false,t,hit.prop.hp<=0?23:6);hitUntil=t+.17;return;
    }
    if(hit?.tree){
      const tree=hit.tree;
      tree.hp-=spec.radius?4:spec.power;
      if(tree.hp<=0)tree.remove();
      chips(hit.point,false,t,tree.visible?5:18);hitUntil=t+.16;
      w.mapChanged?.();return;
    }
    if(hit?.car){
      w.vehicleHits.strike(hit,spec,t);
      chips(hit.point,hit.part==='glass',t,hit.part==='glass'?18:5);
      hitUntil=t+.17;return;
    }
    if(hit?.ped){
      const a=hit.ped,p=a.owner;
      if(p.dead)return;
      if(p.companion)w.releaseCompanion?.(a);
      const dir=ray.ray.direction;
      if(!p.reaction?.crash)react(w,a,t,dir.x,dir.z,2,true,notify);
      if(!p.reaction)return;
      if(p.health!=null)w.greenImpacts?.splash(a.root.position,t,dir.x,dir.z,true);
      damageActor(p,t,shotPower(spec),hit.head);
      hitUntil=t+.16;
      return;
    }
    if(hit?.wall){
      const broken=w.masonry.damage(hit.point,spec);
      w.mapChanged?.();
      hitUntil=t+.16;
      chips(hit.point,false,t,broken?16:3);
      tone(broken?143:246,62,0,.12,.074);
      return;
    }
    if(hit?.object)damage(w,hit.object,hit.point,spec.power,t);
    else if(hit?.point){
      const q=hit.point,h=w.bridgeHeight(q.x,q.z,q.y);
      const deck=w.deck(q.x,q.z,q.y);
      if(deck!=null&&Math.abs(q.y-deck)<.38&&w.masonry){
        w.masonry.damage(q,spec);w.mapChanged?.();chips(q,false,t,10);
      }else if(Math.abs(q.y-h)<.24){
        if(!localBlast&&spec.radius&&w.soil?.apply([[q.x,q.z]])){
          for(const m of scars)if(Math.hypot(m.position.x-q.x,m.position.z-q.z)<3)
            m.position.y=w.bridgeHeight(m.position.x,m.position.z,m.position.y)+.028;
          chips(q,false,t,16);
        }else if(!spec.radius||!w.soil?.dents.some(([x,z])=>Math.hypot(q.x-x,q.z-z)<1))scar(q,h,spec);
        w.mapChanged?.();
      }
      else if(q.y>h+.15){
        w.masonry.damage(q,spec);w.mapChanged?.();
        chips(q,false,t,9);
      }
    }
  }
  const scars=[];
  function scar(q,h,spec){
    const size=spec.sizeOnGround??(spec.radius?1.97:.14+.035*spec.power);
    let m=scars.length<64?null:scars.shift();
    if(!m){
      m=group(scene);
      const disc=new T.CircleGeometry(1,17);
      for(let i=1;i<18;i++){
        const a=i*2*Math.PI/17,r=.88+.12*Math.sin(i*43);
        disc.attributes.position.setXYZ(i,r*Math.cos(a),r*Math.sin(a),0);
      }
      disc.attributes.position.setXYZ(18,disc.attributes.position.getX(1),disc.attributes.position.getY(1),0);
      for(const [r,c,y] of [[1,0x534438,0],[.77,0x292524,.003],[.49,0x19191a,.006]]){
        put(m,disc,c,0,y,0,r,r,1).rotation.x=-Math.PI/2;
      }
    }
    m.position.set(q.x,h+.028,q.z);m.rotation.y=Math.random()*6.28;
    m.scale.setScalar(size);scars.push(m);
  }
  function damage(w,m,q,power,t){
    if(!m?.visible)return;
    const part=m.userData,glass=part.breakable==='窗玻璃';
    part.strength=(part.strength??(glass?1:part.breakable==='店招'?3:4))-power;
    hitUntil=t+.16;
    part.hits=(part.hits||0)+1;
    w.mapChanged?.(m);
    if(part.strength>0){
      if(!part.tinted){m.material=m.material.clone();part.tinted=true;}
      m.material.color.multiplyScalar(.66);tone(290,96,0,.07,.08);return;
    }
    m.visible=false;
    if(part.tinted)m.material.dispose();
    notify(part.breakable+'破损',.95);
    tone(glass?2140:238,glass?640:62,0,.15,.09);
    chips(q,glass,t,10);
  }
  const plumes=[];
  let haze;
  function softMap(){
    if(!haze){
      const c=document.createElement('canvas');c.width=c.height=96;
      const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,47);
      grad.addColorStop(0,'#fff');grad.addColorStop(.43,'rgba(255,255,255,.52)');grad.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);haze=new T.CanvasTexture(c);
    }
  }
  function dust(q,t,size){
    softMap();
    for(let i=0;i<7;i++){
      let p=plumes.find(p=>!p.m.visible);
      if(!p&&plumes.length<42){
        const m=new T.Sprite(new T.SpriteMaterial({map:haze,transparent:true,depthWrite:false}));
        scene.add(m);p={m,dir:new T.Vector3(),at:new T.Vector3()};plumes.push(p);
      }
      if(!p)break;
      const a=Math.random()*6.283;
      p.at.copy(q);p.start=t;p.life=.9+Math.random()*.98;p.size=size*(.65+Math.random()*.38);
      p.dir.set(Math.cos(a),Math.random()*.64+.31,Math.sin(a)).addScaledVector(ray.ray.direction,-.54);
      p.m.visible=true;p.m.position.copy(q);p.m.material.color.setHex(i%2?0x827b71:0xb9ad98);
      p.m.material.opacity=.6;p.m.scale.setScalar(.24);
    }
  }
  function chips(q,glass,t,n){
    if(!glass&&n>=10)dust(q,t,1.52);
    for(let i=0;i<n;i++){
      let chip=debris.find(a=>!a.mesh.visible&&a.glass===glass);
      if(!chip&&debris.length<50){
        chip={glass,mesh:box(scene,glass?0xb8e3ed:0xa79578,0,0,0,.068,.04,.019),v:new T.Vector3()};
        debris.push(chip);
      }
      if(!chip)break;
      chip.mesh.visible=true;chip.mesh.position.copy(q);
      // box() stores metres in mesh.scale. Keep fragments centimetre-sized on reuse.
      chip.mesh.scale.set(.04+Math.random()*.095,.018+Math.random()*.063,glass?.006:.027);
      chip.mesh.rotation.set(Math.random()*3.14,i*2.4,Math.random()*3.14);
      chip.mesh.castShadow=false;
      chip.bounces=0;
      chip.v.set(Math.sin(i*5)*1.3,.65+(i%4)*.46,Math.cos(i*5)*1.3).addScaledVector(ray.ray.direction,-.85);
      chip.end=t+.84+(i%4)*.14;
    }
  }
  function launch(spec){
    let f=flights.find(f=>!f.mesh.visible);
    if(!f){
      const mesh=group(scene);
      cyl(mesh,0x53594b,0,0,0,.061,.43).rotation.x=Math.PI/2;
      orb(mesh,0x959778,0,0,.21,.062,.062,.126);
      box(mesh,0x4c5048,0,0,-.149,.235,.014,.11);
      box(mesh,0x4c5048,0,0,-.149,.014,.235,.11);
      const jet=group(mesh);
      orb(jet,new T.MeshBasicMaterial({color:0xff7725}),0,0,-.34,.052,.052,.19);
      orb(jet,new T.MeshBasicMaterial({color:0xffef9d}),0,0,-.27,.057,.057,.083);
      mesh.userData.jet=jet;
      f={mesh,v:new T.Vector3()};
      flights.push(f);
    }
    f.mesh.userData.jet.visible=!spec.gravity;
    f.mesh.scale.setScalar(spec.gravity?.48:1);
    f.spec=spec;f.life=spec.gravity?2.4:4;f.mesh.visible=true;
    f.mesh.position.copy(ray.ray.origin);
    f.v.copy(ray.ray.direction).multiplyScalar(spec.speed);
    f.mesh.lookAt(scratch.copy(f.mesh.position).add(f.v));
  }
  function fireCloud(){
    const g=group(scene);
    // Offset billows with an incandescent core. Soft edges stay behind walls.
    for(let j=0;j<13;j++){
      const sprite=new T.Sprite(new T.SpriteMaterial({
        map:haze,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
      }));
      const a=j*2.4,r=j===0?0:.2+.38*(j%4)/3;
      sprite.position.set(Math.sin(a)*r,j===0?.15:.05+(j%5)*.135,Math.cos(a)*r);
      sprite.scale.setScalar(j===0?1.76:1.15-.13*(j%4));
      sprite.material.rotation=a;g.add(sprite);
    }
    // A single reusable set of glowing trails per burst, with no physics bodies.
    const lines=new T.BufferGeometry();
    lines.setAttribute('position',new T.BufferAttribute(new Float32Array(48*6),3));
    const sparks=new T.LineSegments(lines,new T.LineBasicMaterial({
      color:0xffb34d,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
    }));
    sparks.frustumCulled=false;
    const ring=new T.Mesh(new T.RingGeometry(.94,1,56),new T.MeshBasicMaterial({
      color:0xffc282,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
    }));
    ring.rotation.x=-Math.PI/2;
    const trail=group(scene);trail.add(ring,sparks);
    g.userData.trail=trail;
    g.name='爆燃';return g;
  }
  let latestBurst;
  function burst(w,hit,spec,t,player){
    const {point,object}=hit;
    if(hit.water){splash(point,spec,t);return}
    dust(point,t,spec.radius);
    let b=bursts.find(b=>!b.mesh.visible);
    if(!b){b={mesh:fireCloud()};bursts.push(b);}
    b.mesh.visible=true;b.mesh.position.copy(point);b.start=t;b.radius=spec.radius;
    b.baseY=point.y;latestBurst=b;
    const trail=b.mesh.userData.trail;
    trail.position.copy(point);trail.position.y+=.12;
    trail.rotation.y=Math.random()*Math.PI;trail.visible=true;
    if(!hit.car)shotSound(0);
    impact(w,hit,spec,t);
    w.vehicleHits?.blast(point,spec.radius,hit.car);
    for(const a of new Set([...(w.passers||[]),...(w.classActors||[])])){
      const p=a.owner,q=a.root.position;
      if(a===hit.ped||!p||p.dead||a.riding||!a.root.visible)continue;
      const dx=q.x-point.x,dz=q.z-point.z,d=Math.hypot(dx,dz,q.y+.6-point.y);
      if(d>=spec.radius)continue;
      const f=1-d/spec.radius,len=Math.max(.01,Math.hypot(dx,dz));
      if(p.companion)w.releaseCompanion?.(a);
      if(!p.reaction?.crash)react(w,a,t,dx/len,dz/len,10,true,notify);
      if(p.reaction){
        const r=p.reaction;
        for(let j=.18;j<2.7*f;j+=.18){
          const x=q.x+j*dx/len,z=q.z+j*dz/len;
          if(w.solid(x,z,.3,false,q.y)||Math.abs(w.bridgeHeight(x,z,q.y)-q.y)>.4||w.footTraffic?.(x,z,q.y,.26))break;
          r.x=x;r.z=z;
        }
        r.blastLift=f*.92;damageActor(p,t,Math.ceil(9*f));
      }
    }
    w.streetDamage?.blast(point,spec.radius,hit.prop);
    for(const tree of w.streetTrees?.values()||[]){
      const dx=tree.x-point.x,dz=tree.z-point.z;
      if(!tree.visible||Math.abs(dx)>spec.radius||Math.abs(dz)>spec.radius)continue;
      const dy=Math.max(0,Math.abs(point.y-tree.y-3)-3);
      if(dx*dx+dz*dz+dy*dy>spec.radius*spec.radius)continue;
      tree.hp=0;tree.remove();w.mapChanged?.();
    }
    if(!object||hit.wall)return;
    // Keep splash on adjacent panels of this frontage, never the next shop.
    for(const other of object.parent.children){
      if(other===object||!other.visible||!other.userData.breakable)continue;
      other.getWorldPosition(scratch);
      if(scratch.distanceTo(point)>spec.radius)continue;
      const dist=scratch.distanceTo(ray.ray.origin);
      normal.subVectors(scratch,ray.ray.origin).normalize();
      const test=new T.Raycaster(ray.ray.origin,normal,0,dist+.05);
      const blocker=test.intersectObjects(object.parent.parent.children.filter(c=>c.isMesh),false)[0];
      if(!blocker||blocker.distance>=dist-.08)damage(w,other,scratch,spec.power-1,t);
    }
  }
  function simulate(w,dt,t,player){
    if(flights.some(f=>f.mesh.visible))gather(w);
    for(const f of flights){
      if(!f.mesh.visible)continue;
      const p=f.mesh.position;
      f.life-=dt;
      f.v.y-=dt*f.spec.gravity;
      normal.copy(f.v).normalize();
      const hit=trace(w,p,normal,dt*f.v.length(),true);
      const next=hit?.point??endPoint.copy(p).addScaledVector(f.v,dt);
      streak(p,next,t,0xbfb8aa,.043,.31,true);
      if(hit||f.life<=0){
        if(hit)burst(w,hit,f.spec,t,player);
        f.mesh.visible=false;
      }else{
        p.addScaledVector(f.v,dt);
        f.mesh.lookAt(scratch.copy(p).add(f.v));
      }
    }
    for(const b of bursts)if(b.mesh.visible){
      const elapsed=t-b.start,age=Math.min(1,elapsed/.56);
      const trail=b.mesh.userData.trail,[ring,sparks]=trail.children;
      b.mesh.visible=trail.visible=elapsed<1.08;
      const u=Math.min(1,elapsed/.38);
      ring.scale.setScalar(b.radius*(.14+1.04*Math.sqrt(u)));
      ring.material.opacity=.72*(1-u)**2;
      sparks.material.opacity=Math.max(0,1-elapsed/1.08)**1.4;
      const points=sparks.geometry.attributes.position;
      for(let j=0;j<48;j++){
        const a=j*2.4,speed=b.radius*(.42+(j%11)*.12),vy=1.7+(j%7)*1.19;
        for(let k=0;k<2;k++){
          const t=Math.max(0,elapsed-k*.042),r=speed*(1-Math.exp(-2.3*t));
          points.setXYZ(j*2+k,r*Math.cos(a),Math.max(0,vy*t-6*t*t),r*Math.sin(a));
        }
      }
      points.needsUpdate=true;
      b.mesh.scale.setScalar(b.radius*(.33+.46*Math.sqrt(age)));
      b.mesh.position.y=b.baseY+age*.79;
      for(const [i,m] of b.mesh.children.entries()){
        const u=Math.min(1,age*(1+.16*(i%4)));
        m.visible=age<1;
        m.material.opacity=(i?.84:1)*(1-u);
        m.material.color.setRGB(1,(i?.63:.91)*(1-u)+.058,(i?.12:.44)*(1-u));
      }
    }
    if(latestBurst&&!latestBurst.mesh.visible){
      flash.stop();latestBurst=null;
    }
  }
  function aimRay(){
    ray.setFromCamera(center,camera);
    if(shoulder){
      normal.subVectors(shoulder,ray.ray.origin);
      ray.ray.origin.addScaledVector(ray.ray.direction,Math.max(0,normal.dot(ray.ray.direction)));
    }
  }
  function pose(t,pitch,look){
    if(!slot)return null;
    if(slot===3){
      const u=T.MathUtils.clamp((t-last)/.52,0,1),smooth=T.MathUtils.smoothstep;
      const wind=smooth(u,0,.22),cut=smooth(u,.22,.62),back=smooth(u,.62,1);
      const swing=cut-back, lift=wind-cut;
      return {kick:0,dip:0,draw:0,angle:0,x:-.24-.105*lift+.46*swing,
        y:1.3+.135*lift-.16*swing,z:.325+.115*Math.sin(Math.PI*u),reach:.082,swing,lift,
        sweep:-.43-.57*lift+1.65*swing,tilt:.58+.9*(wind-back)};
    }
    const kick=Math.max(0,1-(t-last)/.17);
    const dip=reload?Math.sin(Math.PI*T.MathUtils.clamp((reload-t)/1.12,0,1)):0;
    const wide=[23,25,26,28,29].includes(look?.outfit);
    const progress=reload?T.MathUtils.clamp(1-(reload-t)/1.12,0,1):0;
    const draw=T.MathUtils.smoothstep(progress,.14,.44)-T.MathUtils.smoothstep(progress,.54,.83);
    if(slot===9)return {heavy:true,kick,dip,draw,angle:pitch*.66-.065+.031*kick-.14*dip,
      x:wide?-.454:-.294,y:(wide?1.01:.91)-.065*dip+.009*Math.sin(t*2.7),z:.407-.018*kick,reach:.16};
    return {kick,dip,draw,angle:pitch+.107*kick-.37*dip,x:wide?-.423:slot>=8&&slot<=9?-.279:-.227,
      y:(wide?1.39:slot>=8&&slot<=9?1.24:1.34)-.14*dip,z:.346-.047*kick,reach:slot===1?.065:.202};
  }
  function trigger(w,t){
    const spec=slots[slot];
    if(!slot||reload||t-last<spec.rate||(slot===9&&spin<.78))return;
    if(slot===7)return;
    if(slot===3){last=t;swingPending=true;tone(176,52,0,.18,.065);return;}
    last=t;charges[slot]--;label();
    muzzle.copy(flash.fireAt(slot,spec,charges[slot]));
    shotSound(slot);
    camera.updateMatrixWorld();
    if(spec.speed){
      aimRay();
      converge(w,muzzle,90);
      launch(spec);
      streak(muzzle,ray.ray.at(.85,endPoint),t,0xe6bc8d,.058,.46,true);
    }else{
      const struck=slot===4?new Set():null;
      for(let i=0;i<((slot===4)?9:1);i++){
        const a=i*Math.PI/4;
        center.set(i ? .069*Math.cos(a)/camera.aspect:0,i ? .069*Math.sin(a):0);
        aimRay();
        const scatter=slot===4;
        const range=(slot===6)?320:scatter?42:110;
        converge(w,muzzle,range);
        const hit=trace(w,ray.ray.origin,ray.ray.direction,range,true);
        const end=hit?.point??ray.ray.at(range,endPoint);
        if(normal.subVectors(end,muzzle).dot(ray.ray.direction)>0)
          streak(muzzle,end,t,0xffda91,scatter?.012:.022,scatter?.47:.9);
        // A shotgun blast counts once per person, even when several pellets land.
        if(struck){
          const actor=hit?.ped||(hit?.part==='guest'&&hit.car.guest)||(['driver','rider'].includes(hit?.part)&&hit.car.owner);
          if(actor&&struck.has(actor))continue;
          if(actor)struck.add(actor);
        }
        impact(w,hit,slots[slot],t);
      }
      center.set(0,0);
    }
    if(!charges[slot]){charges[slot]=spec.size;label();}
  }
  const sight=new T.Vector3();
  function converge(w,origin,range){
    gather(w);
    const h=trace(w,ray.ray.origin,ray.ray.direction,range,true);
    if(h)sight.copy(h.point);else ray.ray.at(range,sight);
    sight.sub(origin);
    if(sight.dot(ray.ray.direction)>.05)ray.ray.direction.copy(sight).normalize();
    ray.ray.origin.copy(origin);
  }
  let airHeld=false,nextRound=0,nextRocket=0,wing=1;
  function airPress(w,t,p,rocket){
    if(!p.heli)return;
    if(!rocket)airHeld=true;
    if(t<(rocket?nextRocket:nextRound))return;
    if(rocket){nextRocket=t+.48;wing*=-1;}else nextRound=t+.092;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw),offset=rocket?wing*2.05:0,nose=rocket?.85:2.22;
    muzzle.set(p.x+s*nose+c*offset,p.y+(rocket?.39:.27),p.z+c*nose-s*offset);
    center.set(0,0);camera.updateMatrixWorld();
    ray.setFromCamera(center,camera);
    ray.ray.origin.addScaledVector(ray.ray.direction,Math.max(0,camera.position.distanceTo(muzzle)-2.5));
    converge(w,muzzle,126);
    if(rocket){
      launch(slots[8]);shotSound('missile');
    }else{
      const hit=trace(w,muzzle,ray.ray.direction,126,true);
      streak(muzzle,hit?.point??ray.ray.at(126,endPoint),t,0xffdb91,.029,.91);
      impact(w,hit,slots[5],t);shotSound('airGun');
    }
  }
  function tick(w,dt,t,enabled,zoom,first,actor,P,pitch,landing){
    const focus=!!(enabled&&zoom&&optics[slot]&&!P.heli);
    const dot=focus&&optics[slot]<2;
    aim.classList.toggle('reflex',dot);
    if(focus)aim.dataset.lens=dot?'红点':optics[slot]+'×';
    aim.classList.toggle('scoped',focus&&!dot);
    const target=focus?optics[slot]:1;
    if(camera.zoom!==target){camera.zoom=target;camera.updateProjectionMatrix();}
    for(const e of streaks)if(e.mesh.visible){
      // Input between slow frames must still reach at least one render.
      const age=(t-e.start)/e.life;
      paintStreak(e,enabled?(e.firstFrame?Math.min(.44,age):age):1);
      e.firstFrame=false;
    }
    if(enabled){simulate(w,dt,t,P);waterTick(t)}
    for(const p of plumes)if(p.m.visible){
      const a=(t-p.start)/p.life;
      if(a>=1){p.m.visible=false;continue}
      p.m.position.copy(p.at).addScaledVector(p.dir,p.size*(.08+.55*Math.sqrt(a)));
      p.m.position.y+=a*a*.82;
      p.m.scale.setScalar(p.size*(.3+1.34*Math.sqrt(a)));
      p.m.material.opacity=.56*(1-a)**2;
    }
    for(const chip of debris)if(chip.mesh.visible){
      chip.mesh.visible=t<chip.end;chip.v.y-=9.81*dt;
      chip.mesh.position.addScaledVector(chip.v,dt);
      const p=chip.mesh.position,y=w.bridgeHeight(p.x,p.z,p.y)+.025;
      if(p.y<y&&chip.v.y<0){
        if(++chip.bounces>2){chip.mesh.visible=false;continue}
        p.y=y;chip.v.multiplyScalar(.48);chip.v.y*=-.74;
      }

    }
    pivot.visible=!!slot&&enabled;
    rack.visible=!focus;
    tag.hidden=aim.hidden=!pivot.visible;
    if(enabled&&P.heli&&!landing){
      aim.hidden=false;
      aim.classList.toggle('hit',hitUntil>t);
      if(airHeld)airPress(w,t,P,false);
    }else airHeld=false;
    if(!pivot.visible){held=false;flash.stop();if(enabled)flash.spill(latestBurst,t);return;}
    if(reload&&t>=reload){charges[slot]=slots[slot].size;reload=0;label();}
    if(slot===9){
      spin=T.MathUtils.clamp(spin+dt*(held&&!reload?3.4:-2.1),0,1);
      models[9].userData.rotor.rotation.z+=spin*dt*24;
    }
    shoulder=first?null:actor.root.position;
    const grip=pose(t,pitch,actor.look),{kick,dip}=grip;
    const {mag,home}=models[slot].userData;
    if(mag){
      mag.position.copy(home);
      mag.position.y-=.185*grip.draw;
      mag.position.z+=.096*grip.draw;
      mag.rotation.z=.31*grip.draw;
      mag.visible=grip.draw<.998;
    }
    if(first){
      pivot.position.copy(camera.position);pivot.quaternion.copy(camera.quaternion);
      const sway=.002+.004*Math.min(1,(P.gait||0)/5);
      rack.position.set((slot>=8&&slot<=9?.149:.123)+sway*Math.sin(t*5),(slot===9?-.252:slot===8?-.176:-.129)-.086*dip+sway*Math.cos(t*3),slot===9?-.503+.016*kick:-.387+.035*kick);
      rack.rotation.set((slot===9?.031:.107)*kick-.29*dip,.145,-.53*dip);
    }else{
      pivot.position.copy(actor.root.position);pivot.quaternion.copy(actor.root.quaternion);
      if(P.ride)pivot.rotation.set(0,P.gunYaw,0,'YXZ');
      rack.position.set(grip.x,grip.y-(P.ride?.22:0),grip.z);
      rack.rotation.set(grip.angle,Math.PI,-.29*dip,'YXZ');
    }
    if(slot===3){
      const bat=models[3].userData.bat;
      bat.rotation.set(-grip.tilt,grip.sweep,0,'YXZ');
      if(first){
        rack.position.set(.15+.054*grip.lift-.31*grip.swing,-.185+.056*grip.lift-.035*grip.swing,-.34);
        rack.rotation.set(0,0,0);
      }
      if(swingPending&&t-last>=.195){
        swingPending=false;
        gather(w);
        const origin=new T.Vector3(P.x,P.y+1.08,P.z);
        const dir=new T.Vector3();
        for(const offset of [0,-.26,.26,-.51,.51]){
          dir.set(Math.sin(P.yaw+offset),T.MathUtils.clamp(pitch,-.59,.3),Math.cos(P.yaw+offset)).normalize();
          const h=trace(w,origin,dir,2.12,false);
          if(!h)continue;
          impact(w,h,slots[3],t);hitUntil=t+.17;tone(116,39,0,.124,.19);break;
        }
      }
    }
    if((held||P.sideBurst)&&slots[slot].auto)trigger(w,t);
    flash.tick(dt);flash.spill(latestBurst,t);
    aim.classList.toggle('hit',hitUntil>t);
  }
  return {groundMarks:()=>scars.map(m=>[m.position.x,m.position.y-.028,m.position.z,m.scale.x]),
    restoreMarks(rows){for(const [x,h,z,sizeOnGround] of rows)scar({x,z},h,{sizeOnGround});},
    hookOrigin(out){return models[7].localToWorld(out.set(0,0,-.327));},get optic(){return optics[slot]||0;},count:slots.length,get slot(){return slot;},select,wheel,refill,tick,pose,
    cannon(v,t){
      const a=v.tank;
      if(a.next>t||v.wrecked)return;
      a.next=t+1.03;a.kick=.24;
      a.gun.updateWorldMatrix(true,false);
      ray.ray.origin.set(0,0,2.9).applyMatrix4(a.gun.matrixWorld);
      ray.ray.direction.set(0,0,1).transformDirection(a.gun.matrixWorld);
      launch({...slots[8],speed:92,radius:6.8});shotSound('missile');
      return true;
    },
    press(w,t){held=true;trigger(w,t);},airPress,release(){held=airHeld=false;}};
}
