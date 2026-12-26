import {T} from './kit.js';
export function traversal(w,p,notify){
 const points=new T.BufferAttribute(new Float32Array(6),3),geo=new T.BufferGeometry();
 geo.setAttribute('position',points);
 const wire=new T.Line(geo,new T.LineBasicMaterial({color:0xdaeeff}));
 wire.frustumCulled=wire.visible=false;w.scene.add(wire);
 const release=()=>{p.tether=null;wire.visible=false};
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
 function pull(dt,f,s,a){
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
 function paint(actor){
   if(!p.tether)return;
   if(!p.air||p.swim||p.flying||p.ride)return release();
   const {x,y,z,close}=p.tether;
   wire.visible=!close;
   const hand=actor.body.getObjectByName('RightHand')?.getWorldPosition(new T.Vector3());
   points.setXYZ(0,hand?.x??p.x,hand?.y??p.y+1.6,hand?.z??p.z);
   points.setXYZ(1,x,y,z);points.needsUpdate=true;
 }
 return {start,pull,release,paint};
}