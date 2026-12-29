import {tone} from './sound.js';
import {T} from './kit.js';
export function traversal(w,p,notify){
 const points=new T.BufferAttribute(new Float32Array(6),3),geo=new T.BufferGeometry();
 geo.setAttribute('position',points);
 const wire=new T.Line(geo,new T.LineBasicMaterial({color:0xdaeeff}));
 wire.frustumCulled=wire.visible=false;w.scene.add(wire);
 const tip=new T.Mesh(new T.OctahedronGeometry(.21),new T.MeshBasicMaterial({color:0x50ffe4}));
 const halo=new T.Mesh(new T.TorusGeometry(.34,.029,7,24),tip.material);
 tip.add(halo);tip.visible=false;w.scene.add(tip);
 const startPoint=new T.Vector3(),endPoint=new T.Vector3();
 function release(boost=false){
   if(p.tether?.hook){
     p.coast=.94;
     if(boost){p.vy=Math.max(p.vy+3,9);tone(350,760,0,.11,.06)}
   }
   p.tether=null;wire.visible=tip.visible=false;
 }
 function letGo(){
   const q=p.tether;
   if(!q?.hook)return;
   if(q.age<.25)q.oneShot=true;
   else release();
 }
 function hook(a,pitch,chain=false){
   if(!chain&&p.tether?.hook){release();return;}
   if(p.flying||p.board||p.ride||p.seat||p.climb||p.swim||p.escalator)return;
   const dx=Math.sin(a),dz=Math.cos(a),slope=Math.tan(T.MathUtils.clamp(pitch,-.92,1.18));
   let distance=43,rise=Math.max(10,43*slope),fixed=false;
   // First surface along the sight line. Open sky gets a temporary aerial anchor.
   for(let d=.7;d<72;d+=.38){
     const x=p.x+d*dx,z=p.z+d*dz,y=p.y+1.5+slope*d;
     if((!chain||d>3)&&(w.solid(x,z,.085,false,y)||y<w.land(x,z)+.25)){
       distance=Math.max(.55,d-.34);rise=Math.max(1.5,y-p.y-1.25);fixed=true;break;
     }
   }
   // Clear a nearby parapet before reeling forward again.
   if(chain&&fixed&&distance<5){distance=.55;rise=9}
   const len=Math.hypot(distance,rise);
   p.tether={hook:true,x:p.x+distance*dx,y:p.y+1.25+rise,z:p.z+distance*dz,
     fixed,age:0,delay:Math.min(.19,.025+len/420),rest:len};
   p.coast=0;p.windup=0;p.jumpStart=null;p.carTop=p.propTop=null;
   if(!p.air)p.vy=5.6;
   p.air=true;tone(850,260,0,.09,.065);
 }
 function reel(dt,f,s,a,pitch){
   const q=p.tether;
   q.age+=dt;
   if(q.age<q.delay)return;
   if(q.age-dt<q.delay)tone(255,130,0,.08,.065);
   const dx=q.x-p.x,dy=q.y-p.y-1.25,dz=q.z-p.z;
   const len=Math.max(.01,Math.hypot(dx,dy,dz));
   if(q.oneShot&&(len<3||q.age>.91)){release();return;}
   if(len<2.25||q.age>2.15){
     if(q.fixed)p.vy=Math.max(p.vy,7);
     hook(a,pitch,true);return;
   }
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
 function paint(actor,gear){
   if(!p.tether)return;
   if(!p.air||p.swim||p.flying||p.ride)return release();
   const {x,y,z,close}=p.tether;
   wire.visible=!close;
   if(p.tether.hook){
     wire.material.color.setHex(0x62ffed);
     gear.hookOrigin(startPoint);
     endPoint.set(x,y,z);
     tip.visible=true;tip.position.lerpVectors(startPoint,endPoint,Math.min(1,p.tether.age/p.tether.delay));
     tip.rotation.y=p.tether.age*5;
     points.setXYZ(0,startPoint.x,startPoint.y,startPoint.z);
     points.setXYZ(1,tip.position.x,tip.position.y,tip.position.z);
     points.needsUpdate=true;return;
   }
   wire.material.color.setHex(0xdaeeff);
   const hand=actor.body.getObjectByName('RightHand')?.getWorldPosition(new T.Vector3());
   points.setXYZ(0,hand?.x??p.x,hand?.y??p.y+1.6,hand?.z??p.z);
   points.setXYZ(1,x,y,z);points.needsUpdate=true;
 }
 return {start,hook,pull,release,letGo,paint};
}
