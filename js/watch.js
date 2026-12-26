import {dispatch} from './dispatch.js';
import { T } from './kit.js';
import { person } from './people.js';
import { sightseeingHeli } from './sightseeing-heli.js';
import { travelPhase } from './character-gait.js';

export function campusWatch(w,P,models,hud,notify,book){
  const badge=document.createElement('div');
  badge.style.cssText='position:absolute;top:12%;right:2.3%;padding:7px 13px;border-radius:6px;background:#101822d9;color:#ffce6c;font:bold 17px system-ui;letter-spacing:2px;pointer-events:none';
  badge.hidden=true;hud.append(badge);
  let heat=0,quiet=0,contact=0,stars=0,air,age=0,delay=0;
  const patrol=dispatch(w,P);
  const pool=[],limits=[0,1,3,5,7,9];
  const office=w.booths?.find(b=>b.site?.includes('北门'));
  const desk=office?{x:office.gx,z:office.gz+2.4,yaw:Math.PI,name:'保卫处报到点'}:{x:-8.5,z:-49,name:'保卫处报到点'};
  w.routes.push(desk);
  const rank=()=>[1,16,38,68,100].filter(x=>heat>=x).length;
  w.reportDamage=points=>{
    if(delay>0)return;
    heat=Math.min(120,heat+points);quiet=0;
    const n=rank();
    if(n>stars)notify(n>=5?'五级警戒 · 第二辆增援车出动':n>=4?'武警增援 · 空中巡查出动':n>=3?'巡警增援 · 双车出动':n>=2?'校园警戒 · 警车出动':'校园警戒 · 拉开距离并停止破坏可消星',2);
    stars=n;
  };
  function clear(){
    heat=quiet=contact=stars=age=0;badge.hidden=true;
    for(const g of pool)g.root.visible=false;
    air?.hide();patrol.clear();
  }
  function valid(x,z,h){
    return (w.lake(x,z)==null||w.deck(x,z)!=null)&&!w.solid(x,z,.32,false,h)&&Math.abs(w.bridgeHeight(x,z,h)-h)<.55;
  }
  function spawn(g,i){
    for(let j=0;j<22;j++){
      const a=i*2.4+j*.76+age*.1,r=14+(j%5)*2;
      const x=P.x+r*Math.cos(a),z=P.z+r*Math.sin(a),y=w.bridgeHeight(x,z);
      if(!valid(x,z,y)||pool.some(o=>o!==g&&o.root.visible&&Math.hypot(o.root.position.x-x,o.root.position.z-z)<1.5))continue;
      g.root.position.set(x,y+.057,z);g.root.visible=true;g.phase=0;g.stuck=0;return;
    }
  }
  function tick(dt,t){
    delay=Math.max(0,delay-dt);
    if(!stars)return;
    age+=dt;quiet+=dt;patrol.tick(dt,t,stars,age);
    let nearest=Infinity;
    const count=limits[stars];
    if(pool.length<count){
      const actor=person(w.scene,models[0],1.76+(pool.length%3)*.026,{role:pool.length>=5?'response':pool.length>=3?'police':'guard',female:false});
      actor.root.visible=false;pool.push(actor);
    }
    for(const [i,g] of pool.entries()){
      if(i>=count){g.root.visible=false;continue}
      const p=g.root.position;
      const unit=patrol.units[i-3];
      if(!g.root.visible&&unit?.v.root.visible&&!unit.deployed&&unit.travel<52&&age<5)continue;
      if(!g.root.visible||Math.hypot(P.x-p.x,P.z-p.z)>85||g.stuck>6)spawn(g,i);
      if(!g.root.visible)continue;
      const dx=P.x-p.x,dz=P.z-p.z,d=Math.hypot(dx,dz),h=p.y-.057;
      const want=Math.atan2(dx,dz),speed=4.4+stars*.85+(i>=5?1.9:i>=3?.9:0),move=Math.min(Math.max(0,d-1),dt*speed);
      let moved=0;
      if(move>.001){
        const side=i%2?1:-1;
        for(const offset of [0,.52,-.52,1.04,-1.04,1.54,-1.54]){
          const angle=want+offset*side,ux=Math.sin(angle),uz=Math.cos(angle);
          let ok=true;
          for(let j=1,n=Math.ceil(move/.24);j<=n;j++){
            if(!valid(p.x+move*j/n*ux,p.z+move*j/n*uz,h)){ok=false;break}
          }
          const x=p.x+move*ux,z=p.z+move*uz;
          if(!ok||pool.some(o=>o!==g&&o.root.visible&&Math.hypot(o.root.position.x-x,o.root.position.z-z)<.64))continue;
          p.set(x,w.bridgeHeight(x,z,h)+.057,z);g.root.rotation.y=angle;moved=move;break;
        }
      }
      g.stuck=moved||d<2?0:g.stuck+dt;
      if(!moved)g.root.rotation.y=want;
      g.phase=travelPhase(g.phase,moved,speed);
      g.pose(g.phase,false,moved>.001,{groundLift:.057,gait:moved?speed:0},t);
      if(Math.abs(p.y-P.y)<1.2){
        let visible=true;
        if(d<4)for(let j=1;j<8;j++)if(w.solid(p.x+(P.x-p.x)*j/8,p.z+(P.z-p.z)*j/8,.08,false,h+.7)){visible=false;break;}
        if(visible)nearest=Math.min(nearest,d);
      }
    }
    // A stopped vehicle can send its detail out from the passenger side.
    for(const [i,u] of patrol.units.entries()){
      if(!u.v.root.visible||u.stop<.15||u.deployed===u.route||u.travel<.1)continue;
      const g=pool[3+i],p=u.v.root.position;
      if(!g||3+i>=count||Math.hypot(p.x-P.x,p.z-P.z)>25)continue;
      u.deployed=u.route;
      if(g.root.visible)continue;
      const a=u.v.root.rotation.y,x=p.x-1.68*Math.cos(a),z=p.z+1.68*Math.sin(a);
      if(valid(x,z,p.y-.055)&&Math.hypot(x-P.x,z-P.z)>4){
        g.root.position.set(x,w.bridgeHeight(x,z)+.057,z);g.root.visible=true;g.stuck=g.phase=0;
      }
    }
    if(stars>=4){
      air??=sightseeingHeli(w.scene);
      const a=age*.55;
      air.tick(dt,{x:P.x+17*Math.sin(a),z:P.z+17*Math.cos(a),y:Math.max(P.y+19,w.land(P.x,P.z)+38),yaw:a+Math.PI},true);
    }else air?.hide();
    const touching=nearest<(P.ride?3.1:1.65)&&!P.flying&&!P.board&&(!P.ride||Math.abs(P.speed)<2);
    contact=touching?contact+dt:Math.max(0,contact-dt*2);
    if(contact>=1.65){const n=stars;clear();delay=3;book(desk,n);return}
    if(quiet>7&&nearest>12)heat=Math.max(0,heat-dt*(stars>=4?2.5:4));
    stars=rank();if(!stars){clear();return}
    badge.hidden=false;
    badge.textContent='★'.repeat(stars)+'☆'.repeat(5-stars)+(contact>0?'  拦截 '+Math.floor(contact/1.65*100)+'%':quiet>7&&nearest>12?'  脱离中':'');
  }
  return {tick,patrol,get level(){return stars},pool,get air(){return air}};
}
