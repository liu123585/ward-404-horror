import {T,clamp,group,orb} from './kit.js';
import {washWater} from './sound.js';

const mix=T.MathUtils.lerp, tau=Math.PI*2;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

// One actor and one temporary stream. No snap through a counter or wall.
export function washing(w,P,notify){
  let visual,stopWater;
  const clear=(x,z,y)=>!w.solid(x,z,.30,false,y)&&
    (w.lake(x,z)==null||w.deck(x,z,y)!=null)&&!w.footTraffic?.(x,z,y,.30,null,x,z,false);
  function show(a,t,on){
    if(!on){
      if(visual)visual.root.visible=false;
      if(stopWater){stopWater();stopWater=null;}
      return;
    }
    if(!stopWater)stopWater=washWater();
    if(!visual){
      const root=group(w.scene);
      root.name='洗手 · 盆内水流';
      const water=[0xa3dbe6,0xd6f3f8].map(color=>new T.MeshBasicMaterial({color,opacity:.76,transparent:true,depthWrite:false}));
      const beads=Array.from({length:9},(_,i)=>{
        const m=orb(root,water[i%2],0,0,0,.028,.06,.028);
        m.castShadow=m.receiveShadow=false;return m;
      });
      visual={root,beads};
    }
    visual.root.position.set(a.x,a.y+a.spoutH,a.z);
    visual.root.visible=true;
    const drop=Math.max(.04,a.spoutH-a.basinH);
    for(const [j,m] of visual.beads.entries()){
      const f=(t*(j<5?5.8:3.6)+j*.283)%1;
      if(j<5){
        m.position.set(Math.sin(j*2.6+t*15)*.011,-drop*f,Math.cos(j*3.2+t*11)*.009);
        m.scale.set(.014+(j===0?.009:0),.038,.014);
      }else{
        const theta=j*2.173,p=.02+.073*f;
        m.position.set(Math.cos(theta)*p,-drop+Math.sin(Math.PI*f)*.048,Math.sin(theta)*p);
        m.scale.setScalar(.012+.008*(1-f));
      }
    }
  }
  function cancel(){
    if(!P.washUse)return;
    P.washUse=null;P.vx=P.vz=0;P.gait=0;show(null,0,false);
  }
  function start(s){
    const o=s.wash;
    if(!o||P.washUse||P.serviceUse||P.chargeUse||P.ride||P.board||P.flying||P.swim||P.air||P.seat||P.climb)return false;
    const {standX,standZ}=o,y=s.y,dist=Math.hypot(P.x-standX,P.z-standZ),N=Math.max(1,Math.ceil(dist/.085));
    if(Math.abs(P.y-y)>.42||dist>2.1||
       !Array.from({length:N},(_,i)=>(i+1)/N).every(t=>clear(mix(P.x,standX,t),mix(P.z,standZ,t),y))){
      notify('请站到洗手台正前方，再按 E。',1.35);return false;
    }
    P.washUse={...o,y,fromX:P.x,fromZ:P.z,age:0,walk:dist>.045?Math.max(.18,dist/2.8):0,pose:null,phase:'approach'};
    P.vx=P.vz=P.speed=0;return true;
  }
  function tick(dt,now){
    const a=P.washUse;
    if(!a)return;
    if(P.down>now||P.flying||P.ride||P.board||P.swim||P.air||Math.abs(P.y-a.y)>.55)return cancel();
    a.age+=dt;
    const f=a.walk?ease(a.age/a.walk):1;
    const x=mix(a.fromX,a.standX,f),z=mix(a.fromZ,a.standZ,f);
    if(!clear(x,z,a.y))return cancel();
    Object.assign(P,{x,z,y:a.y,gait:f<1?2.1:0,vx:0,vz:0});
    P.yaw+=Math.atan2(Math.sin(a.yaw-P.yaw),Math.cos(a.yaw-P.yaw))*(1-Math.exp(-dt*17));
    const t=a.age-a.walk;
    if(t<0)return;
    show(a,t,t>=.52&&t<2.53);
    if(t>=3.04){cancel();notify('双手已洗净');return;}
    const body=ease(t/.47)*(1-ease((t-2.55)/.49));
    const c=Math.cos(P.yaw),s=Math.sin(P.yaw),dx=a.x-x,dz=a.z-z;
    const u=dx*c-dz*s,v=dx*s+dz*c+.005;
    const faucet=a.spoutH-.069,palm=Math.max(a.basinH+.034,a.spoutH-.124);
    const rub=ease((t-.48)/.24)*(1-ease((t-2.31)/.22));
    const back=1-ease((t-2.55)/.47);
    const wave=Math.sin(t*tau*3.05),twist=Math.cos(t*tau*3.05);
    const right=[u+.095*(1-rub)+.041*wave*rub,mix(faucet,palm+.037,rub)+.017*twist*rub,v-.027+.04*wave*rub];
    const left=[u-.049-.035*wave*rub,palm+.015-.012*twist*rub,v-.039-.038*wave*rub];
    a.phase=t<.52?'reach':t<2.32?'rub':t<2.55?'close':'withdraw';
    a.pose={body,wrist:[left,right],weights:[ease((t-.30)/.45)*back,ease(t/.43)*back]};
  }
  return {start,tick,cancel};
}
