import {plume} from './vehicle-wear.js';
import { T,orb,group } from './kit.js';
import {shotSound} from './sound.js';
import {react,reactionPose,shotPower,mountedImpact} from './reactions.js';

// Only operate on a vehicle instance. The fleet shares geometry and materials.
const o=new T.Vector3(),d=new T.Vector3(),p=new T.Vector3(),inv=new T.Quaternion();
const ray=new T.Ray(o,d),box=new T.Box3(),sphere=new T.Sphere();
// Follow the posed joints, including feet at the bottom of the pedal stroke.
// Cache bone references only. World transforms change every frame.
const mountedBones=new WeakMap(),start=new T.Vector3(),end=new T.Vector3();
function riderLimbs(actor,origin,accept){
  if(!actor.body)return;
  let limbs=mountedBones.get(actor.body);
  if(!limbs){
    limbs=[];
    for(const side of ['Left','Right']){
      for(const [a,b,r] of [['Arm','ForeArm',.092],['ForeArm','Hand',.078],
        ['UpLeg','Leg',.113],['Leg','Foot',.091],['Foot','ToeBase',.084]]){
        const from=actor.body.getObjectByName(side+a),to=actor.body.getObjectByName(side+b);
        if(from&&to)limbs.push({from,to,r});
      }
    }
    for(const [a,b,r] of [['Hips','Spine2',.205],['Spine2','Neck',.184],['Neck','Head',.155]]){
      const from=actor.body.getObjectByName(a),to=actor.body.getObjectByName(b);
      if(from&&to)limbs.push({from,to,r});
    }
    mountedBones.set(actor.body,limbs);
  }
  for(const {from,to,r} of limbs){
    from.getWorldPosition(start).sub(origin).applyQuaternion(inv);
    to.getWorldPosition(end).sub(origin).applyQuaternion(inv);
    const steps=Math.max(1,Math.ceil(start.distanceTo(end)/r));
    sphere.radius=r;
    for(let j=0;j<=steps;j++){
      sphere.center.lerpVectors(start,end,j/steps);
      if(ray.intersectSphere(sphere,p))accept('rider');
    }
  }
}
// Keep mesh references per instance, never on a shared template or material.
const paneRay=new T.Raycaster();
function panes(v){
  if(!v.glassParts){
    v.glassParts=[];
    v.root.traverse(m=>{if(m.isMesh&&m.material?.userData?.carPane)v.glassParts.push(m)});
  }
  return v.glassParts;
}
export function traceVehicle(list,source,limit,skip){
  let hit;
  for(const v of list){
    if(v===skip||!v.root.visible||source.distanceSqToPoint(v.root.position)>19)continue;
    inv.copy(v.root.quaternion).invert();
    o.copy(source.origin).sub(v.root.position).applyQuaternion(inv);
    d.copy(source.direction).applyQuaternion(inv);
    const truck=v.kind==='truck',h=truck?2.52:v.kind==='suv'?1.8:v.roof?1.37:1.55;
    const accept=(part,index=-1,head=false)=>{
      const distance=p.distanceTo(o);
      if(distance>=limit||distance<.003)return;
      limit=distance;hit={car:v,part,index,head,distance,point:source.at(distance,new T.Vector3())};
    };
    function slab(x,y,z,a,b,c){
      box.min.set(x,y,z);box.max.set(a,b,c);return ray.intersectBox(box,p);
    }
    if(v.open){
      if(v.kind==='skate'){
        if(slab(-.17,.01,-.44,.17,.19,.44))accept('body');
        continue;
      }
      // Wheel pivots live in vehicle space, including both rear wheels on a trike.
      const trike=v.kind==='parcel',bike=v.kind==='cycle';
      if(!v.wrecked){
        for(let i=0;i<v.wheels.length;i++){
          const q=v.wheels[i].parent.position,r=v.r+.044,half=bike?.09:.136;
          // Clip ray against axle thickness and the circular tread independently.
          const y=o.y-q.y,z=o.z-q.z,A=d.y*d.y+d.z*d.z,B=y*d.y+z*d.z,C=y*y+z*z-r*r;
          let enter=0,exit=limit;
          if(Math.abs(d.x)<1e-7){if(Math.abs(o.x-q.x)>half)continue;}
          else{
            const mid=(q.x-o.x)/d.x,span=half/Math.abs(d.x);
            enter=Math.max(enter,mid-span);exit=Math.min(exit,mid+span);
          }
          if(A<1e-12){if(C>0)continue;}
          else{
            const disc=B*B-A*C;if(disc<0)continue;
            const root=Math.sqrt(disc);
            enter=Math.max(enter,(-B-root)/A);exit=Math.min(exit,(-B+root)/A);
          }
          if(enter<=exit){
            ray.at(enter,p);
            accept(v.flat?.has(i)?'body':q.z>0?'front':'rear',i);
          }
        }
        if(v.traffic&&v.owner){
          const z=trike?.01:-.215;
          if(slab(-.25,.68,z-.22,.25,1.38,z+.36))accept('rider');
          if(slab(-.166,1.38,z-.12,.166,1.76,z+.38))accept('rider',-1,true);
          riderLimbs(v.owner,v.root.position,accept);
        }
      }
      const width=bike?.075:.16;
      if(slab(-width,.23,-.37,width,.79,.36))accept('body');
      if(slab(-.31,.76,.39,.31,1.14,.65))accept('body');
      if(trike&&slab(-.57,.47,-1.21,.57,1.34,-.33))accept('body');
      continue;
    }
    const len=truck?2.85:v.kind==='suv'?2.31:2.24;
    if(slab(-.909,.383,-len,.909,truck?1.6:.945,len))accept(p.z>len*.51?'hood':'body');
    if(!v.wrecked){
      const lo=truck?1.61:.945;
      paneRay.ray.copy(source);
      paneRay.far=limit;
      const windows=panes(v);
      for(let i=0;i<windows.length;i++){
        const mesh=windows[i];
        if(!mesh.visible)continue;
        mesh.updateWorldMatrix(true,false);
        const h=paneRay.intersectObject(mesh,false)[0];
        if(h&&h.distance<limit){
          limit=h.distance;
          hit={car:v,part:'glass',index:i,distance:limit,point:h.point};
        }
      }
      for(const guest of [false,true]){
        const a=guest?v.guest:v.owner;
        if(!a?.root.visible||(!guest&&!v.traffic))continue;
        const x=guest?-.385:.385,z=truck?1.96:.04,part=guest?'guest':'driver';
        const neck=h-(truck?.57:.335);
        if(slab(x-.252,lo,z-.29,x+.252,neck,z+.22))accept(part);
        if(slab(x-.16,neck,z-.17,x+.16,neck+.312,z+.17))accept(part,-1,true);
      }
      if(!v.roofOpen&&slab(-.73,h-.02,truck?1.27:-.97,.73,h+.084,truck?2.65:.53))accept('body');
      for(let i=0;i<v.wheels.length;i++){
        const wheel=v.wheels[i],q=wheel.parent.position;
        if(v.flat?.has(i))continue;
        sphere.center.copy(q);sphere.radius=v.r+.033;
        if(ray.intersectSphere(sphere,p))accept(q.z>0?'front':'rear',i);
      }
    }
  }
  return hit;
}
export function hitSystem(w,scene,list,notify,stopDriver,destroy){
  const fallen=new Set(),burning=new Set();
  const parked=new Map();
  for(const v of list){
    if(v.traffic||!v.spawn)continue;
    parked.set([v.kind,v.spawn.x.toFixed(2),v.spawn.z.toFixed(2)].join('|'),v);
  }
  function shatter(v,index=-1){
    const glass=panes(v);
    for(let i=0;i<glass.length;i++)if(index===-1||index===i){
      glass[i].visible=false;
      (v.brokenPanes??=new Set()).add(i);
    }
  }
  function detonate(v){
    if(v.tank||v.wrecked)return;
    shatter(v);burning.delete(v);
    if(v.fire)v.fire.visible=false;
    v.burnTime=0;destroy(v);shotSound(0);w.mapChanged?.();
  }
  function strike(hit,spec,t){
    if(hit.car?.tank||hit.v?.tank)return;
    const {car:v,part,index}=hit;
    if(v.wrecked)return;
    w.mapChanged?.();
    if(spec.radius&& !v.open){detonate(v);return;}
    if(v.open&&part!=='rider'&&(spec.radius||part==='body')){
      v.heat=(v.heat||0)+spec.power;
      if(spec.radius||v.heat>=5){destroy(v);if(spec.radius)shotSound(0);}
      else notify('车身受损',.7);
      return;
    }
    if(part==='front'||part==='rear'){
      (v.flat??=new Set()).add(index);
      const wheel=v.wheels[index];wheel.scale.set(1,.66,.66);wheel.position.y=-v.r*.31;
      if(part==='front')v.flatFront=(v.flatFront||0)+1;
      else v.flatRear=(v.flatRear||0)+1;
      shotSound(-1);notify(part==='front'?'前轮失压 · 转向不稳':'后轮失压 · 动力下降',1);
      return;
    }
    if(part==='glass'){shatter(v,index);shotSound(-2);return}
    const guest=part==='guest';
    if(guest?v.guest:(part==='driver'||part==='rider')&&v.owner&&v.traffic){
      const a=guest?v.guest:v.owner,angle=v.root.rotation.y;
      const health=guest?'guestHealth':'driverHealth',offset=guest?-1.43:1.43;
      const pos=v.root.position;
      v[health]=hit.head?0:(v[health]??5)-shotPower(spec);
      if(v[health]>0){
        mountedImpact(w,hit.point??a.root.position,t,Math.cos(angle),-Math.sin(angle));
        return;
      }
      if(guest){v.guest=null;v.hasGuest=false;}
      else stopDriver(v);
      a.riding=null;a.owner={name:a.owner?.name||(guest?'乘客':v.open?'骑手':'司机'),k:1};a.root.visible=true;
      const x=pos.x+offset*Math.cos(angle),z=pos.z-offset*Math.sin(angle);
      a.root.position.set(x,w.bridgeHeight(x,z)+.055,z);
      react(w,a,t,Math.cos(angle),-Math.sin(angle),2,true,notify);
      Object.assign(a.owner,{dead:true,headHit:!!hit.head,diedAt:t,down:Infinity,recover:Infinity});
      fallen.add(a);
      if(v.open)notify('骑手已倒地 · '+v.name,1.3);
      if(spec.radius){destroy(v);shotSound(0);}
      return;
    }
    v.heat=(v.heat||0)+spec.power*(part==='hood'?3:1);
    if(v.heat>=14&&!burning.has(v)){
      v.burnTime=5.5;burning.add(v);
      if(!v.fire){
        v.fire=group(v.root,0,.94,1.57);
        for(let j=0;j<12;j++)plume(v.fire,j>=9?0x242323:j%3?0xff6917:0xffdc74,j<9);
        v.fire.add(new T.PointLight(0xff8536,4,5));
      }
      v.fire.visible=true;
    }
  }
  function tick(dt,t){
    for(const a of fallen){
      if(a.owner.reaction)reactionPose(w,a,{},t,dt);
      if(!a.owner.reaction){a.root.removeFromParent();fallen.delete(a)}
    }
    for(const v of burning){
      if(v.wrecked){v.fire.visible=false;burning.delete(v);continue}
      v.burnTime-=dt;
      if(v.burnTime<=0){detonate(v);continue}
      v.fire.children.forEach((m,i)=>{
        if(m.isLight){m.intensity=5+1.4*Math.sin(23*t);return;}
        const smoke=i>=9,u=(t*(smoke?.51:1.57)+i*.373)%1;
        m.position.set(.36*Math.sin(i*5+u)+u*.17,u*(smoke?3:1.24),.29*Math.cos(i*7+2*u));
        m.material.rotation=.25*Math.sin(i+t*7);
        m.scale.set(smoke?1+u*2:.88-.48*u,smoke?1+u*2:1.04+u*.74,1);
        m.material.opacity=(smoke?.65:.94)*Math.sin(Math.PI*u);
      });
    }
  }
  function reset(v){
    burning.delete(v);if(v.fire)v.fire.visible=false;
    for(const m of v.glassParts||[])m.visible=true;
    for(const m of v.wheels){m.scale.setScalar(1);m.position.y=0}
    v.guestHealth=v.driverHealth=5;v.brokenPanes?.clear();v.flat?.clear();v.flatFront=v.flatRear=v.heat=v.burnTime=0;
  }
  function snapshot(){
    const rows=[];
    for(const [key,v] of parked)if(v.wrecked||v.brokenPanes?.size||v.flat?.size||v.heat)
      rows.push([key,!!v.wrecked,[...(v.brokenPanes||[])],[...(v.flat||[])],v.heat||0]);
    return rows;
  }
  function restore(rows){
    if(!Array.isArray(rows))return;
    for(const row of rows){
      if(!Array.isArray(row))continue;
      const [key,wreck,glass,flat,heat]=row,v=parked.get(key);
      if(!v)continue;
      if(glass===true)shatter(v); // legacy all-glass saves
      if(Array.isArray(glass))for(const i of glass)if(Number.isInteger(i)&&i>=0)shatter(v,i);
      if(wreck){destroy(v,true);continue;}
      if(Number.isFinite(heat))v.heat=Math.min(13,Math.max(0,heat));
      if(!Array.isArray(flat))continue;
      for(const i of new Set(flat)){
        if(!Number.isInteger(i)||!v.wheels?.[i])continue;
        const wheel=v.wheels[i];(v.flat??=new Set()).add(i);
        wheel.scale.set(1,.66,.66);wheel.position.y=-v.r*.31;
        if(wheel.parent.position.z>0)v.flatFront=(v.flatFront||0)+1;
        else v.flatRear=(v.flatRear||0)+1;
      }
    }
  }
  function forget(v){
    for(const [key,parkedCar] of parked)if(parkedCar===v){parked.delete(key);break;}
  }
  function blast(point,radius,primary){
    for(const v of list){
      if(v.tank||(v.wrecked&&v!==primary)||v.flying)continue;
      const p=v.root.position,dx=p.x-point.x,dz=p.z-point.z;
      const range=Math.hypot(dx,dz,Math.max(0,Math.abs(p.y+.65-point.y)-.65));
      if(range>radius+(v.open?.42:1))continue;
      if(!v.wrecked){if(v.open)destroy(v);else detonate(v);}
      if(!v.passenger){
        const scale=Math.max(.1,1-range/(radius+1));
        v.blastHop={age:0,height:scale*(v.open?2.2:.64),y:p.y,tilt:v.root.rotation.z};
      }
    }
  }
  return {crush(v){if(!v.wrecked&&!v.tank){if(v.open)destroy(v);else detonate(v)}},blast,snapshot,restore,tick,reset,forget,strike,trace:(source,limit,skip)=>traceVehicle(list,source,limit,skip)};
}
