import {tone} from './sound.js';
import {T} from './kit.js';
import {masonry} from './breach.js';
export function traversal(w,p,notify,camera,gear){
 const points=new T.BufferAttribute(new Float32Array(6),3),geo=new T.BufferGeometry();
 geo.setAttribute('position',points);
 const wire=new T.Line(geo,new T.LineBasicMaterial({color:0xdaeeff}));
 wire.frustumCulled=wire.visible=false;w.scene.add(wire);
 const tip=new T.Mesh(new T.OctahedronGeometry(.21),new T.MeshBasicMaterial({color:0x50ffe4}));
 const halo=new T.Mesh(new T.TorusGeometry(.34,.029,7,24),tip.material);
 tip.add(halo);tip.visible=false;w.scene.add(tip);
 const startPoint=new T.Vector3(),endPoint=new T.Vector3();
 const ray=new T.Raycaster(),probe=new T.Vector3(),home=new T.Vector3();
 const range=72;
 let shot=null;
 function release(boost=false){
   if(shot){
     if(shot.back)return;
     if(p.tether===shot){
       p.coast=.94;
       if(boost){p.vy=Math.max(p.vy+3,9);tone(350,760,0,.11,.06)}
     }
     p.tether=null;
     shot.back=tip.position.clone();
     shot.duration=.16+.36*Math.min(1,shot.back.distanceTo(startPoint)/range);
     shot.age=0;
     return;
   }
   p.tether=null;wire.visible=tip.visible=false;
 }
 function letGo(){
   if(!shot||shot.back)return;
   if(shot.age<.25)shot.oneShot=true;
   else release();
 }
 function launcher(out){
   gear.hookOrigin(out);
   // Input may arrive before the first pose after equipping or map travel.
   if(Math.hypot(out.x-p.x,out.y-p.y-1.35,out.z-p.z)>3)out.set(p.x,p.y+1.35,p.z);
 }
 function hook(){
   if(shot||p.tether||p.flying||p.board||p.ride||p.seat||p.climb||p.swim||p.escalator)return false;
   camera.updateMatrixWorld();
   ray.setFromCamera({x:0,y:0},camera);
   launcher(home);
   const r=ray.ray;
   // Ignore the third-person camera boom. Clip the view ray to the cable sphere.
   const offset=probe.subVectors(home,r.origin).dot(r.direction);
   r.origin.addScaledVector(r.direction,Math.max(0,offset));
   const stop=r.intersectSphere(new T.Sphere(home,range),endPoint);
   if(!stop)return false;
   ray.far=stop.distanceTo(r.origin);
   const wall=(w.masonry??=masonry(w)).trace(ray,ray.far);
   const prop=w.streetDamage?.trace(r,wall?.distance??ray.far);
   const surface=prop||wall;
   if(surface)endPoint.copy(surface.point);
   const limit=r.origin.distanceTo(endPoint);
   let fixed=!!surface;
   for(let d=.08;d<=limit+.16;d+=.16){
     r.at(Math.min(limit,d),probe);
     const {x,y,z}=probe;
     if(y<=w.bridgeHeight(x,z,y)||w.treeAt?.(x,y,z)){
       let lo=Math.max(0,d-.16),hi=Math.min(limit,d);
       for(let i=0;i<8;i++){
         const mid=(lo+hi)/2;
         r.at(mid,probe);
         if(probe.y<=w.bridgeHeight(probe.x,probe.z,probe.y)||w.treeAt?.(probe.x,probe.y,probe.z))hi=mid;
         else lo=mid;
       }
       r.at(hi,endPoint);fixed=true;break;
     }
   }
   const len=home.distanceTo(endPoint);
   shot={hook:true,x:endPoint.x,y:endPoint.y,z:endPoint.z,fixed:fixed&&len<=range+.001,
     age:0,delay:.08+len/185,rest:len};
   tip.position.copy(home);
   tone(850,260,0,.09,.065);
   return true;
 }
 function animateHook(dt){
   const q=shot;
   launcher(startPoint);
   if(gear.slot!==7||p.ride||p.swim||p.flying||p.board){
     release();wire.visible=tip.visible=false;
   }else wire.visible=tip.visible=true;
   q.age+=dt;
   if(q.back){
     const u=Math.min(1,q.age/q.duration);
     tip.position.lerpVectors(q.back,startPoint,u*u*(3-2*u));
     if(u>=1){shot=null;wire.visible=tip.visible=false;return;}
   }else{
     tip.position.lerpVectors(home,endPoint,Math.min(1,q.age/q.delay));
     if(startPoint.distanceTo(tip.position)>range+.05)release();
     else if(q.age>=q.delay&&!p.tether){
       if(!q.fixed||q.rest<1.35)release();
       else{
         p.tether=q;p.coast=0;p.windup=0;p.jumpStart=null;p.carTop=p.propTop=null;
         if(!p.air)p.vy=5.6;
         p.air=true;tone(255,130,0,.08,.065);
       }
     }else if(p.tether&&!p.air)release();
   }
   tip.rotation.y+=dt*(q.back?-14:6);
   wire.material.color.setHex(q.back?0xffbe69:0x62ffed);
   points.setXYZ(0,startPoint.x,startPoint.y,startPoint.z);
   points.setXYZ(1,tip.position.x,tip.position.y,tip.position.z);
   points.needsUpdate=true;
 }
 function reel(dt,f,s,a){
   const q=p.tether;
   const dx=q.x-p.x,dy=q.y-p.y-1.25,dz=q.z-p.z;
   const len=Math.max(.01,Math.hypot(dx,dy,dz));
   if(len<1.65||q.age-q.delay>(q.oneShot ? .91 : 3.4)){release();return;}
   const along=(dx*p.vx+dy*p.vy+dz*p.vz)/len;
   q.rest=Math.max(1.4,q.rest-dt*(29+f*8));
   const force=T.MathUtils.clamp(13*(len-q.rest)+4*(29+f*8-along),0,84)*dt/len;
   p.vx+=dx*force-dt*s*Math.cos(a)*27;
   p.vz+=dz*force+dt*s*Math.sin(a)*27;
   p.vy+=dy*force+dt*11.5;
   const k=Math.max(1,Math.hypot(p.vx,p.vy,p.vz)/39);
   p.vx/=k;p.vy/=k;p.vz/=k;
 }
 function start(yaw,pitch){
   if(shot)return;
   for(let d=.45;d<59;d+=.24){
     const x=p.x+d*Math.sin(yaw),z=p.z+d*Math.cos(yaw),close=d<1.6;
     const y=p.y+(close?1.55:Math.max(5,1.6+d*Math.tan(T.MathUtils.clamp(pitch,.12,.96))));
     if(w.masonry?.collapsed(x,z)||!w.solid(x,z,.1,false,y)||(!close&&!w.solid(x,z,.1,false,y+1.25)))continue;
     p.tether={x,y,z,close,rest:Math.max(2,.76*Math.hypot(d,y-p.y-1.2))};
     p.air=true;p.windup=0;p.jumpStart=null;p.carTop=p.propTop=null;p.vy=Math.max(6,p.vy);return;
   }
   notify('请面向楼体按住 T · 靠近墙壁可攀爬');
 }
 function pull(dt,f,s,a,pitch){
   if(p.tether.hook)return reel(dt,f,s,a,pitch);
   const {x,y,z,rest,close}=p.tether,dx=x-p.x,dy=y-p.y-1.2,dz=z-p.z;
   if(w.masonry?.collapsed(x,z))return release();
   if(close){
     if(!w.solid(x,z,.13,false,p.y+1.1)){release();p.vy=3;p.vx=3*Math.sin(a);p.vz=3*Math.cos(a);return}
     p.yaw=Math.atan2(dx,dz);p.vy=f<0?-3.2:4.85;p.vx=p.vz=0;return;
   }
   const len=Math.max(.1,Math.hypot(dx,dy,dz)),radial=(dx*p.vx+dy*p.vy+dz*p.vz)/len;
   const force=T.MathUtils.clamp((len-rest)*18-radial*4,0,65)*dt/len;
   p.vx+=force*dx+dt*6*(f*Math.sin(a)-s*Math.cos(a));
   p.vz+=force*dz+dt*6*(f*Math.cos(a)+s*Math.sin(a));
   p.vy+=force*dy;
   const k=Math.max(1,Math.hypot(p.vx,p.vy,p.vz)/24);
   p.vx/=k;p.vz/=k;p.vy/=k;
 }
 function paint(actor,dt){
   if(shot)return animateHook(dt);
   if(!p.tether)return;
   if(!p.air||p.swim||p.flying||p.ride)return release();
   const {x,y,z,close}=p.tether;
   wire.visible=!close;
   wire.material.color.setHex(0xdaeeff);
   const hand=actor.body.getObjectByName('RightHand')?.getWorldPosition(new T.Vector3());
   points.setXYZ(0,hand?.x??p.x,hand?.y??p.y+1.6,hand?.z??p.z);
   points.setXYZ(1,x,y,z);points.needsUpdate=true;
 }
 return {get busy(){return !!shot},get returning(){return !!shot?.back},start,hook,pull,release,letGo,paint};
}
