import { T, group, box, cyl, bake, orb } from './kit.js';
import { tone } from './sound.js';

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

const slots=[
  {name:'空手'},
  {name:'手枪',size:10,rate:.28,power:2,tint:0xe8953c,len:.21},
  {name:'冲锋枪',size:24,rate:.115,power:1,tint:0x47c6bb,len:.39,auto:true},
  {name:'重型单发',size:5,rate:.66,power:4,tint:0xb69bff,len:.49},
  {name:'霰弹枪',size:6,rate:.79,power:2,tint:0xbd7544,len:.58},
  {name:'突击步枪',size:30,rate:.14,power:2,tint:0x93a36b,len:.55,auto:true},
  {name:'狙击步枪',size:4,rate:1.15,power:5,tint:0x79b5db,len:.74},
  {name:'榴弹发射器',size:4,rate:.82,power:5,tint:0xf7ba47,len:.42,speed:19,gravity:13,radius:2.2},
  {name:'火箭筒',size:1,rate:1.35,power:6,tint:0x9eae61,len:.68,speed:34,gravity:0,radius:3.6},
  {name:'加特林',size:96,rate:.067,power:1,tint:0xe75239,len:.59,auto:true},
];

function model(parent,i){
  const g=group(parent), ink=0x17242d, metal=0x465260, {tint,len}=slots[i];
  const tube=(p,c,x,y,z,r,l)=>{cyl(p,c,x,y,z,r,l).rotation.x=Math.PI/2;};
  box(g,ink,0,-.076,.005,.046,.124,.06).rotation.x=-.22;
  if(i<=6){
    const body=i===6 ? .36:len*.78;
    box(g,ink,0,0,-body*.37,.063,.064,body);
    box(g,metal,0,.031,-body*.39,.058,.029,body*.99);
    box(g,tint,0,.011,-body*.49,.065,.009,body*.7);
    for(const x of [-.019,.019])box(g,ink,x,.054,.015,.012,.02,.018);
    tube(g,ink,0,.012,-len*.57,i===4 ? .024:.019,len*.86);
    if(i===3||i===6){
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
      box(g,metal,0,-.069,-.106,.046,i===5 ? .16:.108,.054).rotation.x=i===5 ? .32:.14;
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
  bake(g);
  if(i===9){
    const rotor=group(g);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      tube(rotor,metal,.052*Math.cos(a),.052*Math.sin(a),-.36,.019,.46);
    }
    for(const z of [-.22,-.48,-.55])tube(rotor,z===-.48?tint:ink,0,0,z,.076,.027);
    bake(rotor);
    g.userData.rotor=rotor;
  }
  g.visible=false;
  return g;
}
export function campusAction(scene,camera,hud,notify){
  const pivot=group(scene), rack=group(pivot);
  const models=slots.map((s,i)=>i?model(rack,i):null);
  const flash=orb(rack,new T.MeshBasicMaterial({color:0xffd069}),0,.01,0,.045,.045,.094);
  flash.visible=pivot.visible=false;
  const aim=document.createElement('i'), tag=document.createElement('div'),swap=document.createElement('button');
  aim.className='action-aim';tag.className='action-load';swap.className='action-swap';
  swap.textContent='切换';swap.type='button';swap.setAttribute('aria-label','切换装备');
  hud.append(aim,tag,swap);tag.hidden=aim.hidden=true;
  const ray=new T.Raycaster(),center=new T.Vector2(), debris=[];
  const charges=slots.map(q=>q.size);
  let slot=0, spin=0, last=-10, reload=0, wheelAt=-Infinity, held=false, revert=false, hitUntil=0;
  const label=()=>{tag.textContent=slot+'  '+slots[slot].name+'   '+(reload?'换弹中':charges[slot]+' / '+slots[slot].size);};
  function select(n,first){
    if(!slot&&n)revert=!first;
    if(slot!==n){last=-10;spin=0;}
    slot=n;held=false;reload=0;
    models.forEach((m,j)=>{if(m)m.visible=j===slot;});
    tag.hidden=aim.hidden=!slot;
    pivot.visible=false;
    if(slot)label();
    else if(first&&revert){revert=false;return false;}
    return slot?true:first;
  }
  function wheel(d,first,now){
    if(!d||now-wheelAt<100)return first;
    wheelAt=now;
    return select((slot+(d>0?1:-1)+slots.length)%slots.length,first);
  }
  function refill(t){
    if(slot&&!reload&&charges[slot]<slots[slot].size){reload=t+1.12;label();}
  }
  // Only detachable frontage pieces take damage. Sweep each moving effect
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
  function trace(w,from,dir,range,moving){
    ray.set(from,dir);
    ray.far=range;
    const hit=ray.intersectObjects(points,false).find(h=>h.object.visible);
    if(!hit&&!moving)return;
    const d=hit?.distance??range;
    const limit=hit?d-.26:d;
    for(let k=Math.min(.14,limit);k>0;k=Math.min(k+.16,limit)){
      ray.ray.at(k,probe);
      if(w.solid(probe.x,probe.z,.015,false,probe.y)||
        (moving&&probe.y<=w.bridgeHeight(probe.x,probe.z,probe.y)))
        return {point:probe};
      if(k>=limit)break;
    }
    if(!hit)return;
    const front=hit.object.parent.parent;
    const stop=ray.intersectObjects(front.children.filter(child=>child.isMesh),false)[0];
    return stop&&stop.distance<d-.07?{point:stop.point}:hit;
  }
  function damage(m,q,power,t){
    if(!m?.visible)return;
    const part=m.userData,glass=part.breakable==='窗玻璃';
    part.strength=(part.strength??(glass?1:part.breakable==='店招'?3:4))-power;
    hitUntil=t+.16;
    if(part.strength>0){
      if(!part.tinted){m.material=m.material.clone();part.tinted=true;}
      m.material.color.multiplyScalar(.66);tone(290,96,0,.07,.08);return;
    }
    m.visible=false;
    if(part.tinted)m.material.dispose();
    notify(part.breakable+'破损',.95);
    tone(glass?2140:238,glass?640:62,0,.15,.09);
    for(let i=0;i<10;i++){
      let chip=debris.find(a=>!a.mesh.visible);
      if(!chip&&debris.length<50){
        chip={mesh:box(scene,glass?0xb8e3ed:0xa79578,0,0,0,.068,.04,.019),v:new T.Vector3()};
        debris.push(chip);
      }
      if(!chip)break;
      chip.mesh.visible=true;chip.mesh.position.copy(q);
      chip.v.set(Math.sin(i*5)*1.3,.65+(i%4)*.46,Math.cos(i*5)*1.3).addScaledVector(ray.ray.direction,-.85);
      chip.end=t+.48+(i%4)*.055;
    }
  }
  function launch(spec){
    let f=flights.find(f=>!f.mesh.visible);
    if(!f){
      const mesh=group(scene);
      orb(mesh,0xfebd4a,0,0,0,.081,.081,.146);
      orb(mesh,0xff7027,0,0,-.16,.05,.05,.128);
      f={mesh,v:new T.Vector3()};
      flights.push(f);
    }
    f.spec=spec;f.life=2.4;f.mesh.visible=true;
    f.mesh.position.copy(ray.ray.origin);
    f.v.copy(ray.ray.direction).multiplyScalar(spec.speed);
    f.mesh.lookAt(scratch.copy(f.mesh.position).add(f.v));
  }
  function burst(hit,spec,t){
    const {point,object}=hit;
    let b=bursts.find(b=>!b.mesh.visible);
    if(!b){
      const mat=new T.MeshBasicMaterial({color:0xffac43,transparent:true,depthWrite:false,side:T.DoubleSide});
      b={mesh:orb(scene,mat,0,0,0,1,1,1)};
      b.mesh.castShadow=false;bursts.push(b);
    }
    b.mesh.visible=true;b.mesh.position.copy(point);b.start=t;b.radius=spec.radius;
    tone(98,32,0,.32,.19);
    if(!object)return;
    damage(object,point,spec.power,t);
    // Keep splash on adjacent panels of this frontage, never the next shop.
    for(const other of object.parent.children){
      if(other===object||!other.visible||!other.userData.breakable)continue;
      other.getWorldPosition(scratch);
      if(scratch.distanceTo(point)>spec.radius)continue;
      const dist=scratch.distanceTo(ray.ray.origin);
      normal.subVectors(scratch,ray.ray.origin).normalize();
      const test=new T.Raycaster(ray.ray.origin,normal,0,dist+.05);
      const blocker=test.intersectObjects(object.parent.parent.children.filter(c=>c.isMesh),false)[0];
      if(!blocker||blocker.distance>=dist-.08)damage(other,scratch,spec.power-1,t);
    }
  }
  function simulate(w,dt,t){
    if(flights.some(f=>f.mesh.visible))gather(w);
    for(const f of flights){
      if(!f.mesh.visible)continue;
      const p=f.mesh.position;
      f.life-=dt;
      f.v.y-=dt*f.spec.gravity;
      normal.copy(f.v).normalize();
      const hit=trace(w,p,normal,dt*f.v.length(),true);
      if(hit||f.life<=0){
        if(hit)burst(hit,f.spec,t);
        f.mesh.visible=false;
      }else{
        p.addScaledVector(f.v,dt);
        f.mesh.lookAt(scratch.copy(p).add(f.v));
      }
    }
    for(const b of bursts)if(b.mesh.visible){
      const age=Math.min(1,(t-b.start)/.34);
      b.mesh.visible=age<1;
      b.mesh.scale.setScalar(b.radius*(.07+.6*Math.sqrt(age)));
      b.mesh.material.opacity=.75*(1-age);
      b.mesh.material.color.setRGB(1,.76-.57*age,.18-.12*age);
    }
  }
  function trigger(w,t){
    const spec=slots[slot];
    if(!slot||reload||t-last<spec.rate||(slot===9&&spin<.78))return;
    if(!charges[slot])return refill(t);
    last=t;charges[slot]--;label();
    tone(spec.speed?88:slot===9?180:slot===4?105:212,42,0,.112,.14);
    tone(900,110,0,.037,.05);
    camera.updateMatrixWorld();
    if(spec.speed){
      ray.setFromCamera(center,camera);
      launch(spec);
    }else{
      gather(w);
      for(let i=0;i<(slot===4?9:1);i++){
        const a=i*Math.PI/4;
        center.set(i ? .069*Math.cos(a)/camera.aspect:0,i ? .069*Math.sin(a):0);
        ray.setFromCamera(center,camera);
        const hit=trace(w,ray.ray.origin,ray.ray.direction,slot===6?105:slot===4?23:46,false);
        if(hit?.object)damage(hit.object,hit.point,spec.power,t);
      }
      center.set(0,0);
    }
    if(!charges[slot])refill(t);
  }
  function tick(w,dt,t,enabled,zoom=false){
    const focus=enabled&&slot===6&&zoom;
    const target=focus?2.35:1;
    if(camera.zoom!==target){camera.zoom=target;camera.updateProjectionMatrix();}
    if(enabled)simulate(w,dt,t);
    for(const chip of debris)if(chip.mesh.visible){
      chip.mesh.visible=t<chip.end;chip.v.y-=9.81*dt;
      chip.mesh.position.addScaledVector(chip.v,dt);
      chip.mesh.rotation.x+=12*dt;chip.mesh.rotation.z+=7*dt;
    }
    pivot.visible=!!slot&&enabled;
    tag.hidden=aim.hidden=!pivot.visible;
    if(!pivot.visible){held=false;return;}
    if(reload&&t>=reload){charges[slot]=slots[slot].size;reload=0;label();}
    if(slot===9){
      spin=T.MathUtils.clamp(spin+dt*(held&&!reload?3.4:-2.1),0,1);
      models[9].userData.rotor.rotation.z+=spin*dt*24;
    }
    if(held&&slots[slot].auto)trigger(w,t);
    pivot.position.copy(camera.position);pivot.quaternion.copy(camera.quaternion);
    const kick=Math.max(0,1-(t-last)/.17), dip=reload?Math.sin(Math.PI*(reload-t)/1.12):0;
    rack.position.set(slot>=7 ? .139:.115,(slot>=7?-.169:-.117)-.085*dip,-.375+.035*kick);
    rack.rotation.set(.11*kick-.29*dip,.137,-.34*dip);
    flash.visible=t-last<.055;flash.position.z=-slots[slot].len-.032;
    aim.classList.toggle('hit',hitUntil>t);
  }
  return {count:slots.length,get slot(){return slot;},select,wheel,refill,tick,swap,
    press(w,t){held=true;trigger(w,t);},release(){held=false;}};
}
