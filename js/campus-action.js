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
  {name:'短枪',size:10,rate:.28,power:2,tint:0xe8953c},
  {name:'连发枪',size:24,rate:.115,power:1,tint:0x47c6bb},
  {name:'重型单发',size:5,rate:.66,power:4,tint:0xb69bff},
];
function model(parent,i){
  const g=group(parent), ink=0x17242d, metal=0x465260, tint=slots[i].tint;
  const len=[0,.21,.39,.49][i];
  box(g,ink,0,0,-len*.37,.063,.064,len);
  box(g,metal,0,.031,-len*.39,.058,.029,len*.99);
  box(g,ink,0,-.076,.005,.046,.124,.06).rotation.x=-.22;
  box(g,tint,0,.011,-len*.49,.065,.009,len*.7);
  for(const x of [-.019,.019])box(g,ink,x,.054,.015,.012,.02,.018);
  box(g,tint,0,.055,-len*.76,.008,.016,.012);
  if(i>1){
    box(g,metal,0,-.069,-.106,.046,.108,.054).rotation.x=.14;
    for(let n=0;n<5;n++)box(g,ink,0,.041,-.125-.027*n,.065,.019,.012);
  }
  if(i===3){
    cyl(g,ink,0,.078,-.095,.033,.13).rotation.x=Math.PI/2;
    cyl(g,0x31738b,0,.078,-.027,.024,.008).rotation.x=Math.PI/2;
  }
  cyl(g,ink,0,.012,-len*.89,.019,.084).rotation.x=Math.PI/2;
  bake(g);g.visible=false;return g;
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
  let slot=0, last=-10, reload=0, wheelAt=-Infinity, held=false, revert=false, hitUntil=0;
  const label=()=>{tag.textContent=slots[slot].name+'   '+(reload?'换弹中':charges[slot]+' / '+slots[slot].size);};
  function select(n,first){
    if(!slot&&n)revert=!first;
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
  function impact(w,t){
    camera.updateMatrixWorld();
    ray.setFromCamera(center,camera);ray.far=46;
    const points=[];
    for(const batch of w.frontages||[]){
      if(!batch.root.visible)continue;
      for(const m of batch.parts)if(m.visible)points.push(m);
    }
    const hit=ray.intersectObjects(points,false)[0];
    if(!hit)return;
    const {object:m,point:q,distance:d}=hit;
    // Reject a line through a different building or an opaque shop fixture.
    const test=new T.Vector3();
    for(let k=.24;k<d-.26;k+=.18){
      ray.ray.at(k,test);
      if(w.solid(test.x,test.z,.015,false,test.y))return;
    }
    const front=m.parent.parent;
    if(ray.intersectObjects(front.children.filter(child=>child.isMesh),false)
      .some(other=>other.distance<d-.07))return;
    const part=m.userData,glass=part.breakable==='窗玻璃';
    part.strength=(part.strength??(glass?1:part.breakable==='店招'?3:4))-slots[slot].power;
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
  function trigger(w,t){
    if(!slot||reload||t-last<slots[slot].rate)return;
    if(!charges[slot])return refill(t);
    last=t;charges[slot]--;label();
    tone(slot===3?130:212,42,0,.112,.16);
    tone(900,110,0,.037,.05);impact(w,t);
    if(!charges[slot])refill(t);
  }
  function tick(w,dt,t,enabled){
    for(const chip of debris)if(chip.mesh.visible){
      chip.mesh.visible=t<chip.end;chip.v.y-=9.81*dt;
      chip.mesh.position.addScaledVector(chip.v,dt);
      chip.mesh.rotation.x+=12*dt;chip.mesh.rotation.z+=7*dt;
    }
    pivot.visible=!!slot&&enabled;
    tag.hidden=aim.hidden=!pivot.visible;
    if(!pivot.visible){held=false;return;}
    if(reload&&t>=reload){charges[slot]=slots[slot].size;reload=0;label();}
    if(held&&slot===2)trigger(w,t);
    pivot.position.copy(camera.position);pivot.quaternion.copy(camera.quaternion);
    const kick=Math.max(0,1-(t-last)/.17), dip=reload?Math.sin(Math.PI*(reload-t)/1.12):0;
    rack.position.set(.115,-.117-.085*dip,-.375+.035*kick);
    rack.rotation.set(.11*kick-.29*dip,.137,-.34*dip);
    flash.visible=t-last<.055;flash.position.z=-[0,.26,.42,.51][slot];
    aim.classList.toggle('hit',hitUntil>t);
  }
  return {get slot(){return slot;},select,wheel,refill,tick,swap,
    press(w,t){held=true;trigger(w,t);},release(){held=false;}};
}
