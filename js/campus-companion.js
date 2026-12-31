import { travelPhase } from './character-gait.js';
import { T, group, orb, clamp, isMobile } from './kit.js';
import { floor } from './halls.js';
import { startBoarding, advanceBoarding, boardingPose } from './boarding.js';
import { playerStunts, STUNTS } from './stunts.js';
import { tone } from './sound.js';
import { dribbleCycle, createBasketballMatch, createBadmintonMatch, createTennisTiebreak } from './campus-match-rules.js';

export function campusCompanion(w, P, traffic, {notify, keyLabels=x=>x, dance, dancing, view, hud, relocate, turnTo=()=>{}, aim=()=>({side:0,depth:0})}) {
  let active=null;
  const basketball=[w.courts?.court,...(w.jiaCourts||[]),...(w.stadiumBasketCourts||[]),...(w.jingWestBasketCourts||[])];
  const badminton=(w.fields||[]).filter(q=>q.kind==='badminton');
  const tennis=(w.fields||[]).filter(q=>q.kind==='tennis');
  const hall=w.courts?.hall;
  if(hall) badminton.push({...hall,y:hall.y+4.6,a:3.05,b:6.7,n:'风雨球场 2F'});
  const ball=group(w.scene), bird=group(w.scene), felt=group(w.scene);
  orb(ball,0xdf662d,0,0,0,.123,.123,.123);
  const seam=new T.TorusGeometry(.122,.0025,4,32),rubber=new T.MeshBasicMaterial({color:0x31261c});
  for(const tilt of [[0,0],[1.57,0],[0,1.57]]){
    const line=new T.Mesh(seam,rubber);line.rotation.set(...tilt,0);ball.add(line);
  }
  orb(bird,0xffedc7,0,-.034,0,.032,.036,.032);
  const skirt=new T.Mesh(new T.CylinderGeometry(.068,.024,.118,14,1,true),
    new T.MeshLambertMaterial({color:0xfffbed,side:T.DoubleSide}));
  skirt.position.y=.032;bird.add(skirt);
  orb(bird,0x275653,0,-.022,0,.034,.01,.034);
  const upAxis=new T.Vector3(0,1,0),flightAxis=new T.Vector3();
  orb(felt,0xe5ff36,0,0,0,.082,.082,.082);
  ball.visible=bird.visible=felt.visible=false;
  const silent=playerStunts({start:()=>null,finish:()=>null});
  const status=hud.ownerDocument.createElement('aside');
  status.className='companion-status';status.hidden=true;
  const label=hud.ownerDocument.createElement('span'), cancel=hud.ownerDocument.createElement('button');
  cancel.type='button';cancel.textContent='取消';cancel.setAttribute?.('aria-label','取消同学约定');
  cancel.onclick=()=>clear('已取消约定');
  status.append(label);if(isMobile)status.append(cancel);hud.append(status);
  const cancelHint=isMobile?'':keyLabels(' · Shift+E 取消');
  const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const local=(q,p)=>{const t=q.yaw||0,s=Math.sin(t),c=Math.cos(t),x=p.x-q.x,z=p.z-q.z;return {u:x*c-z*s,v:x*s+z*c};};
  const css=(q,a,b)=>{const t=q.yaw||0,s=Math.sin(t),c=Math.cos(t);return {x:q.x+a*c+b*s,z:q.z-a*s+b*c,y:q.y};};
  const safe=(x,z,y)=>Number.isFinite(y)&&!w.solid(x,z,.35,false,y)&&
    (w.lake(x,z)==null||w.deck(x,z,y)!=null)&&!w.footTraffic?.(x,z,y,.25,null,x,z,false);
  function clear(msg) {
    if(!active)return;
    const {owner,boarding,seated}=active;
    if(boarding?.hinge)boarding.hinge.rotation.y=0;
    if(seated) leaveSeat(active,seated);
    owner.companion=false;P.pickup=false; active.match?.cancel(); silent.stop(); active=null;
    P.reachPose=P.hoopPose=P.racketPose=P.defensePose=null;P.sportLift=0;
    ball.visible=bird.visible=felt.visible=false;status.hidden=true;hud.classList.remove("court-live");
    if(msg)notify(msg);
  }
  function walking(q,g,dt,t,pose={}){
    const p=q.actor.root.position, dist=d(p,g);
    if(dist<.20)return false;
    const len=Math.min(dist,dt*(q.match?(dist>4?3.85:2.08):(dist>4?5.2:2.5)));
    const angle=Math.atan2(g.x-p.x,g.z-p.z);
    for(const da of [0,.52,-.52,1.03,-1.03]){
      const x=p.x+len*Math.sin(angle+da),z=p.z+len*Math.cos(angle+da), y=floor(w,p,x,z);
      if(!safe(x,z,y)||Math.abs(y-p.y)>.43)continue;
      p.set(x,y+.04,z);q.actor.root.rotation.set(0,angle+da,0,'YXZ');
      const gait=len/Math.max(dt,.001);
      q.walkPhase=travelPhase(q.walkPhase??0,len,gait);
      q.actor.pose(q.walkPhase,false,true,{...pose,gait,groundLift:.04},t);return true;
    }
    return false;
  }
  function facing(q,t,pose={}){
    const p=q.actor.root.position;
    q.actor.root.rotation.set(0,Math.atan2(P.x-p.x,P.z-p.z),0,'YXZ');
    q.actor.pose(t*8,false,false,pose,t);
  }
  function invite(actor,kind) {
    if(!actor?.owner||actor.owner.guard||actor.owner.reaction||actor.owner.dead||actor.riding)return false;
    const available={basketball,badminton,tennis,dance:[],follow:[]}[kind];
    if(!Array.isArray(available))return false;
    const name=actor.owner.name;
    if(kind==='basketball'||kind==='badminton'||kind==='tennis'){
      if(P.ride||P.board||P.flying||actor.owner.dead)return false;
      const hoop=kind==='basketball';
      const candidates=[];
      for(const c of available){
        if(!Number.isFinite(c?.y)||w.masonry?.collapsed(c.x,c.z))continue;
        for(const u of [0,1,-1,1.65,-1.65]){
          const tennisGame=kind==='tennis';
          const start=css(c,u,hoop?4.45:tennisGame?-12.145:-3.85),other=css(c,-u,hoop?6.55:tennisGame?12.145:3.85);
          if(!safe(start.x,start.z,c.y)||!safe(other.x,other.z,c.y)||
              w.solid(start.x,start.z,.7,false,c.y))continue;
          candidates.push({c,start,other});break;
        }
      }
      if(!candidates.length)return false;
      // One ticket per usable court, sampled with replacement every invitation.
      candidates.sort((a,b)=>d(a.c,P)-d(b.c,P));
      const nearby=candidates.filter(q=>d(q.c,P)<=Math.max(320,d(candidates[Math.min(2,candidates.length-1)].c,P)));
      const {c,start,other}=nearby[Math.floor(Math.random()*nearby.length)];
      if(active)clear();
      const spot={...start,yaw:c.yaw||0};
      if(relocate)relocate(spot);else Object.assign(P,spot);
      actor.root.position.set(other.x,c.y+.04,other.z);
      actor.root.rotation.set(0,(c.yaw||0)+Math.PI,0,'YXZ');
      actor.root.visible=true;
      actor.owner.companion=true;
      active={actor,owner:actor.owner,name,kind,court:c,playerSide:-1,trail:[],steal:0};
      P.pickup=true;matchStart(active);
      if(hoop)active.match.check('player');
      status.hidden=false;
      notify(name+' · '+c.n+(hoop?' · 你先攻，E 投篮':' · 你先发球，E 挥拍'));
      return true;
    }
    const sorts=available.filter(q=>Number.isFinite(q?.y)).sort((a,b)=>
      d(a,P)+Math.abs(a.y-P.y)*1.6-d(b,P)-Math.abs(b.y-P.y)*1.6);
    const court=kind==='dance'?null:sorts[0];
    if(!court&&kind!=='dance'&&kind!=='follow')return false;
    if(active)clear();
    const p=actor.root.position;
    active={actor,owner:actor.owner,kind,court,name,trail:[{x:P.x,z:P.z,y:P.y}],seated:null,boarding:null};
    actor.owner.companion=true;
    if(kind==='dance') {
      const def=STUNTS[1];
      let found=false;
      for(let i=0;i<12;i++){
        const yaw=P.yaw+i*Math.PI/6,x=P.x+Math.cos(yaw)*2.15,z=P.z-Math.sin(yaw)*2.15;
        const y=floor(w,P,x,z);
        if(Math.abs(y-P.y)>.24||!safe(x,z,y))continue;
        p.set(x,y+.057,z);P.yaw=yaw;actor.root.rotation.set(0,yaw,0);
        actor.root.visible=true;found=true;break;
      }
      if(!found||!dance(def)){clear();return false;}
      silent.start(def);
      active.last=Number.isFinite(p.y)?p.y:P.y;
    } else if(kind==='follow')notify(name+' 跟你同行 · 停稳后等同学上车');
    else notify(name+' 跟你去 '+(court.n||'球场')+' · Shift+E 取消');
    status.hidden=false;
    return true;
  }
  function placeSeat(q,v,t){
    const r=v.root, p=q.actor.root;
    const local=v.rearSeat?new T.Vector3(0,v.kind==='cycle'?-.13:0,-.64):new T.Vector3(-.385,v.kind==='truck'?.48:v.kind==='suv'?-.025:-.205,v.kind==='truck'?1.96:.04);
    p.position.copy(local.applyQuaternion(r.quaternion).add(r.position)); p.quaternion.copy(r.quaternion);
    q.actor.pose(0,true,false,{vehicle:v,passenger:true},t);
  }
  function board(q,dt,t) {
    const v=traffic.active, p=q.actor.root.position;
    if(v?.rearSeat&&!v.wrecked&&Math.abs(P.speed)<.8&&d(p,v.root.position)<2.3){
      q.seated=v;q.trail.length=0;placeSeat(q,v,t);notify(q.name+' 已坐上后座');return true;
    }
    if (!q.boarding && v&&v.passengerDoor&&!v.open&&!P.passenger&&!v.wrecked&&d(p,v.root.position)<5 && Math.abs(P.speed)<.8) {
      const foot={x:p.x,y:p.y-.04,z:p.z,yaw:q.actor.root.rotation.y};
      const b=startBoarding(foot,v,false,w,true);
      if(b) q.boarding=b,q.boardFoot=foot;
    }
    if(q.boarding) {
      const b=q.boarding;
      if(b.v!==v||Math.abs(P.speed)>1) {
        if(b.hinge)b.hinge.rotation.y=0;
        q.boarding=null;return false;
      }
      const done=advanceBoarding(q.boardFoot,b,dt);
      boardingPose(q.actor,q.boardFoot,b,t);
      if(done){q.seated=v;q.boarding=null;q.trail.length=0;notify(q.name+' 已坐上副驾驶');}
      return true;
    }
    return false;
  }
  function leaveSeat(q,v){
    const origin=v.root.position,yaw=v.root.rotation.y,p=q.actor.root.position;
    for(const [u,dz] of [[-1.52,0],[-1.8,-.7],[-1.68,.7],[1.6,0],[-1.64,-2.7],[1.65,-2.7]]){
      const spot=css({...origin,yaw},u,dz);
      const h=floor(w,p,spot.x,spot.z);
      if(Math.abs(h-origin.y)>.78||!safe(spot.x,spot.z,h))continue;
      p.set(spot.x,h+.04,spot.z);return true;
    }
    return false;
  }
  function matchStart(q){
    q.remaining=q.kind==='basketball'?180:150;
    hud.classList.add('court-live');
    q.match=q.kind==='basketball'?createBasketballMatch({random:Math.random}):
      q.kind==='tennis'?createTennisTiebreak():createBadmintonMatch();
    q.since=0;q.next=1;q.rallies=0;q.swings={player:0,npc:0};
    notify(q.kind==='basketball'?'单挑开始 · 弧内 1 分，弧外 2 分，先到 11 分且领先 2 分':
      q.kind==='tennis'?'网球抢七 · 先到 7 分且领先 2 分 · 底线朝网按 E 发球':
      '羽毛球友谊赛 · 按 E 发球或回球');
  }
  function shot(q,who){
    const npc=q.actor.root.position, player=who==='player', from=player?P:npc;
    const rim=css(q.court,0,12.425);
    const dist=d(from,rim);
    const heading=player?view():Math.atan2(rim.x-from.x,rim.z-from.z);
    const align=dist>0?((rim.x-from.x)*Math.sin(heading)+(rim.z-from.z)*Math.cos(heading))/dist:0;
    const dunk=player&&aim().fast&&dist<1.95&&align>.2;
    const blocked=!player&&q.block>.08&&d(P,npc)<1.9;
    const contest=blocked?1:clamp(1-d(P,npc)/2.35,0,1)*(q.cut>0?.47:1);
    const meter=1-Math.abs(.7-q.since%1.4)/.7;
    const accuracy=player?clamp((align-.70)/.30,0,1)*(.3+.7*meter)*clamp(1-(dist-7)*.054,.18,1):
      clamp(.59-.045*Math.max(0,dist-4),.23,.59);
    const score=q.match.state.score;
    const e=q.match.shoot(who,{outsideArc:dist>=6.75,accuracy,contest,made:blocked?false:dunk?Math.random()<.98-.29*contest:undefined});
    if(!e)return false;
    q.since=0;
    q.arc={score,dunk,blocked,shooter:who,age:0,length:dunk?.78:.83+Math.min(dist,12)*.045,start:{x:from.x,z:from.z,y:from.y+1.66},
      end:{x:rim.x+(e.made?0:.62),z:rim.z,y:q.court.y+3.05},e};
    q.next=q.arc.length+.75;
    return true;
  }
  function shuttle(q,who) {
    const c=q.court,p=q.actor.root.position,from=who==='player'?P:p;
    const ready=q.match.state.phase==='serve';
    const player=who==='player',side=ends(q),to=player?'npc':'player';
    const here=local(c,from);
    if(here.v*(player?side:-side)<.32||Math.abs(here.u)>3.9||Math.abs(here.v)>7.6)return false;
    if(ready){
      if(!q.match.serve(who))return false;
    }else{
      const a=q.arc;
      if(a?.to!==who||a.age<a.length*.59||d(from,bird.position)>(player?1.83:1.41)||bird.position.y<from.y+.36||bird.position.y>from.y+2.85)return false;
    }
    const dir=player?aim():null;
    const target=local(c,player?p:P);
    const turn=Math.sin(view()-(c.yaw||0));
    const u=player?clamp(dir.side?dir.side*2.41*side:turn*5.4,-2.82,2.82):
      (Math.abs(target.u)>.56?-Math.sign(target.u):Math.random()<.5?-1:1)*(.85+Math.random()*1.87);
    const depth=player?(dir.depth<0?1.68:dir.depth>0?6.04:4.26):
      (Math.abs(target.v)>4.65?1.9:4.1+Math.random()*1.95);
    const end=css(c,u,(player?-side:side)*depth);
    const smash=!ready&&player&&dir.fast&&bird.position.y>c.y+1.48;
    q.smash=smash;
    q.swings[who]=.38;q.rallies++;
    q.arc={age:0,smash,length:smash?.62:ready?1.22:depth<2?.87:depth>5?1.31:1.06,
      start:{x:from.x,z:from.z,y:from.y+(smash?2.24:1.34)},end:{...end,y:c.y+.07},to};
    q.since=0;return true;
  }
  function finishBird(q,winner){
    const result=q.match.rally(winner);
    q.arc=null;q.since=0;bird.visible=false;
    if(!result||result.winner)return;
    const s=q.match.state,side=ends(q);
    const lane=(s.serviceSide==='right'?1:-1)*(s.server==='player'?1:-1);
    const a=css(q.court,lane,side*3.85),b=css(q.court,-lane,-side*3.85);
    // Swap ends and reset both players together, without leaving the match.
    if(result.swap){
      const tmp={...a,yaw:(q.court.yaw||0)+(side>0?Math.PI:0)};
      Object.assign(P,tmp,{vx:0,vz:0,speed:0});turnTo(tmp.yaw);
    }else if(local(q.court,P).v*side<.32)Object.assign(P,a);
    q.actor.root.position.set(b.x,b.y+.04,b.z);
    notify((winner==='player'?'你得分':'对手得分')+(result.swap?' · 交换场地':''));
  }
  const TENNIS_BASE=11.885;
  const ends=(q,s=q.match.state)=>q.playerSide*(s.endsSwapped?-1:1);
  const serviceLane=(side,state)=>side*(state.serviceSide==='left'?-1:1);
  function baseline(q,who,s=q.match.state){
    const side=ends(q,s)*(who==='player'?1:-1);
    return css(q.court,.90*serviceLane(side,s),side*(TENNIS_BASE+.26));
  }
  function bounceSample(a){
    const t=clamp(a.age/a.length,0,1),b=clamp((a.age-a.length)/a.bounce,0,1);
    if(a.age<=a.length)return {
      x:T.MathUtils.lerp(a.from.x,a.first.x,t), z:T.MathUtils.lerp(a.from.z,a.first.z,t),
      y:T.MathUtils.lerp(a.from.y,a.first.y,t)+a.lift*4*t*(1-t),
    };
    return {x:T.MathUtils.lerp(a.first.x,a.last.x,b),z:T.MathUtils.lerp(a.first.z,a.last.z,b),
      y:a.first.y+3.15*b*(1-b)};
  }
  const SWING_TIME=.34;
  function playTennisSwing(q,who,stroke='drive'){
    (q.stroke??={})[who]=stroke;
    q.swings[who]=SWING_TIME;
    tone(410,124,0,.061,.075);
  }
  function resultTennis(q,e,reason){
    if(!e)return;
    const name=e.actor==='player'?'你 +1':'同学 +1';
    notify(reason+' · '+name+(e.swap?' · 双方换边':''));
  }
  const aimKeys=aim;
  function hitTennis(q,who){
    const s=q.match.state,c=q.court,player=who==='player',from=player?P:q.actor.root.position;
    const side=ends(q,s)*(player?1:-1),p=local(c,from),serve=s.phase==='serve';
    if(p.v*side<1.35||Math.abs(from.y-c.y)>1.3)return notify('从己方场地挥拍'),false;
    let aim=0,forward=1;
    if(player){
      const angle=view()-(c.yaw||0);
      aim=Math.sin(angle);forward=-side*Math.cos(angle);
    }
    if(serve){
      if(s.server!==who)return false;
      const receiver=local(c,player?q.actor.root.position:P);
      if(receiver.v*side>-.9)
        return player?(notify('等同学绕到球网对面接发'),false):false;
      if(Math.abs(p.v)<10.7||Math.abs(p.v)>c.b-.32||Math.abs(p.u)>4.05)
        return player?(notify('到己方底线附近再发球'),false):false;
      if(p.u*serviceLane(side,s)<-.18)
        return player?(notify('在底线换到提示的左区或右区发球'),false):false;
      if(forward<.62||Math.abs(aim)>.68){
        const fault=q.match.fault(who);
        if(fault){
          playTennisSwing(q,who);
          if(fault.secondServe)notify('一发出界 · 还有二发');
          else resultTennis(q,fault,'双误');
        }
        q.since=0;
        return !!fault;
      }
      if(!q.match.serve(who))return false;
    }else{
      const a=q.arc;
      if(a?.to!==who||a.age<a.length*.79)return false;
      const ballNow=bounceSample(a);
      if(d(from,ballNow)>(player?1.74:1.56)||ballNow.y>from.y+2.1||(player&&P.air&&ballNow.y<P.y+.16))return false;
      if(forward<.54){
        const point=q.match.rally(player?'npc':'player');q.arc=null;felt.visible=false;q.since=0;
        playTennisSwing(q,who);resultTennis(q,point,'回球没过网');return true;
      }
    }
    ++q.rallies;
    playTennisSwing(q,who,serve?'serve':aimKeys().depth<0&&player?'slice':'drive');
    const lane=serviceLane(side,s);
    const crossAim=player?clamp(aim*4.25,-3.4,3.4):Math.sin(q.rallies*1.89)*2.76;
    const u=serve?-lane*(1.55+.52*Math.abs(crossAim)):crossAim;
    const slice=!serve&&player&&aimKeys().depth<0,drive=!serve&&player&&aimKeys().fast;
    const v=-side*(serve?4.95:slice?3.45:6.65+(q.rallies%3)*.63);
    q.arc={
      to:player?'npc':'player',age:0,length:serve?1.21:slice?1.18:drive?.79:1.04,bounce:serve?.98:slice?.61:.84,lift:serve?1.42:slice?1.72:drive?1.24:1.91,
      from:{x:from.x,z:from.z,y:from.y+(serve?1.92:.91)},
      first:{...css(c,u,v),y:c.y+.082},
      last:{...css(c,clamp(u+(u-p.u)*.18,-4.02,4.02),v-side*(serve?3.0:2.72)),y:c.y+.082},
    };
    q.since=0;return true;
  }
  function tennisWalk(q,goal,dt,t,pose){
    const pos=q.actor.root.position,c=q.court,a=local(c,pos),b=local(c,goal);
    if(a.v*b.v>=0||Math.abs(a.v)<.12&&Math.abs(b.v)<.12)return walking(q,goal,dt,t,pose);
    const edges=[-6.98,6.98].sort((u,v)=>Math.abs(u-a.u)-Math.abs(v-a.u));
    const edge=edges.find(u=>[0,1.65,-1.65].every(v=>{const g=css(c,u,v);return safe(g.x,g.z,c.y);}));
    if(edge==null)return false;
    if(Math.abs(a.u-edge)>.23) return walking(q,css(c,edge,Math.sign(a.v)*Math.max(1.65,Math.min(5.2,Math.abs(a.v)))),dt,t,pose);
    return walking(q,css(c,edge,Math.sign(b.v)*1.72),dt,t,pose);
  }
  function tickTennis(q,dt,t){
    const c=q.court;
    for(const who of ['player','npc'])q.swings[who]=Math.max(0,q.swings[who]-dt);
    const a=q.arc;
    if(a){
      const prev=a.age;a.age+=dt;
      if(prev<a.length&&a.age>=a.length)tone(190,70,0,.05,.046);
      if(a.age>=a.length+a.bounce){
        const point=q.match.rally(a.to==='npc'?'player':'npc');q.since=0;q.arc=null;felt.visible=false;
        resultTennis(q,point,a.to==='npc'?'对面漏接':'两次落地');
      } else {
        const at=bounceSample(a);felt.position.set(at.x,at.y,at.z);felt.visible=true;
        if(a.to==='npc'&&a.age>a.length*.88&&q.rallies%10!==0)hitTennis(q,'npc');
      }
    }
    const next=q.match.state,side=ends(q,next);
    let goal=next.phase==='serve'&&next.server==='npc'?baseline(q,'npc',next):css(c,0,-side*(q.arc?.to==='npc'?6.75:7.4));
    if(q.arc?.to==='npc')goal=q.arc.age<q.arc.length?q.arc.first:bounceSample(q.arc);
    const swing=who=>({tennis:true,stroke:q.stroke?.[who],phase:1-q.swings[who]/SWING_TIME,swing:Math.sin(Math.PI*clamp(q.swings[who]/SWING_TIME*.82,0,.82))});
    const pose={racketPose:swing('npc')};
    const moving=tennisWalk(q,goal,dt,t,pose);
    if(!moving)facing(q,t,pose);
    P.racketPose=swing('player');
    if(next.phase==='serve'&&next.server==='npc'&&q.since>.94)hitTennis(q,'npc');
    return next.phase==='serve'?(next.server==='npc'?'等同学发球':
      '己方'+(next.serviceSide==='left'?'左':'右')+'区底线 · E '+(next.faults?'二发':'发球')):
      q.arc?.to==='player'?'靠近来球 · 适时按 E 回球':'球在对面';
  }
  function moveArc(q,dt) {
    const a=q.arc;if(!a)return;
    a.age+=dt;
    const t=clamp(a.age/a.length,0,1),obj=q.kind==='basketball'?ball:bird;
    obj.visible=true;
    const lerp=T.MathUtils.lerp;
    obj.position.set(lerp(a.start.x,a.end.x,t),lerp(a.start.y,a.end.y,t)+(q.kind==='basketball'?6.6:8.1)*t*(1-t),lerp(a.start.z,a.end.z,t));
    if(a.dunk){
      const u=T.MathUtils.smoothstep(t,0,.78);
      obj.position.set(lerp(a.start.x,a.end.x,u),lerp(a.start.y,a.end.y,u)+.41*Math.sin(t*Math.PI),lerp(a.start.z,a.end.z,u));
    }
    if(q.kind==='badminton'){
      if(a.smash)obj.position.y=lerp(a.start.y,a.end.y,t)+3.1*t*(1-t);
      flightAxis.set(a.start.x-a.end.x,a.start.y-a.end.y-(a.smash?3.1:8.1)*(1-2*t),a.start.z-a.end.z);
      bird.quaternion.setFromUnitVectors(upAxis,flightAxis.normalize());
    }else ball.rotation.x+=dt*6;
    if(q.kind==='badminton'&&a.to==='npc'&&t>=.7&&t<1&&shuttle(q,'npc'))return;
    if(t<1)return;
    if(q.kind==='basketball'){
      notify(a.blocked?'封盖成功':a.e.made?(a.dunk?'扣篮！+':'进球！+')+a.e.points:a.e.defense==='tight'?'贴身干扰 · 未进':'未进，交换球权');
      q.arc=null; ball.visible=false;
    } else finishBird(q,a.to==='npc'?'player':'npc');
  }
  function special(){
    const q=active;
    if(!q?.match||q.kind!=='basketball'||q.match.state.phase==='complete')return;
    if(q.arc||q.match.state.phase!=='live'){
      q.contest=.48;return;
    }
    if(q.match.state.possession==='npc'){
      if(q.cool>0)return;
      q.block=.64;q.cool=1.18;return;
    }
    if(q.cool>0)return;
    q.previousHand=q.hand||1;q.hand=aim().side||-q.previousHand;q.cut=.54;q.cool=.89;
  }
  function action() {
    const q=active;if(!q?.match)return false;
    const s=q.match.state;
    if(s.phase==='complete')return false;
    if(q.kind==='basketball'){
      if(q.arc){q.reach=.4;return true;}
      if(s.possession==='npc'&&s.phase==='live'){
        q.reach=.4;
        if(q.steal>0)return true;
        q.steal=1.35;
        const p=q.actor.root.position,dist=d(P,p),a=view();
        const facingBall=((p.x-P.x)*Math.sin(a)+(p.z-P.z)*Math.cos(a))/Math.max(dist,.01);
        if(dist<1.42&&facingBall>.48&&Math.abs(Math.sin(q.since*7))<.62){
          q.match.turnover('npc','steal');q.since=0;notify('抢断成功 · 带球出弧线');
        }else notify('没抢到 · 贴近对手，等球落低');
        return true;
      }
      if(s.phase==='check'&&s.possession==='player'){
        const rim=css(q.court,0,12.425);
        if(d(P,rim)<6.75)return notify('到弧线外交换球'),true;
        q.match.check('player');q.since=0;return true;
      }
      if(s.phase==='live'&&s.possession==='player')return shot(q,'player');
    } else if(q.kind==='tennis'){
      // Animation is independent of the rule engine. A miss cannot change possession.
      if((s.phase==='serve'&&s.server==='npc')||!hitTennis(q,'player')){
        playTennisSwing(q,'player',aim().depth<0?'slice':'drive');
      }
      return true;
    } else {
      if((s.phase==='serve'&&s.server==='npc')||!shuttle(q,'player')){
        q.swings.player=.38;q.smash=!!aim().fast;
      }
      return true;
    }

  }
  function tick(dt,t,playing){
    const q=active;
    status.hidden=!playing||!q;
    if(!playing||!q)return;
    if(q.owner.reaction){clear('约定已结束');return;}
    q.actor.root.visible=true;
    if(q.kind==='dance'){
      if(!dancing()||d(P,q.actor.root.position)>4.6){clear();return;}
      q.actor.pose(0,false,false,{},t);silent.tick(dt);silent.paint(q.actor,q.last,q.actor.root.rotation.y);
      label.textContent='和 '+q.name+' 一起跳舞';return;
    }
    if(P.flying){clear('起飞，已取消球赛约定');return;}
    const pos=q.actor.root.position;
    if(P.ride&&q.seated&&q.seated===traffic.active){placeSeat(q,q.seated,t);label.textContent=q.name+(q.seated.rearSeat?' · 后座':' · 副驾驶')+cancelHint;return;}
    if(q.seated){
      const v=q.seated;
      if(!leaveSeat(q,v)){label.textContent=q.name+' · 等待安全下车'+cancelHint;return;}
      q.seated=null;q.trail=[{x:P.x,z:P.z,y:P.y}];
    }
    if(P.ride&&board(q,dt,t)){label.textContent=q.name+' · 正在上车'+cancelHint;return;}
    if(q.kind==='follow'){
      const target=P.ride?traffic.active?.root.position:P;
      if(!target||d(pos,target)>160)return clear('距离太远，同行结束');
      if(d(pos,target)<1.6||!walking(q,target,dt,t))facing(q,t);
      label.textContent=q.name+' · 同行'+(P.ride?' · 停稳等同学上车':'')+cancelHint;return;
    }
    const c=q.court, courtDistance=d(P,c);
    const p=local(c,P),a=local(c,pos);
    const inside=Math.abs(p.u)<(c.a||8)&&Math.abs(p.v)<(c.b||13)&&Math.abs(P.y-c.y)<1.4;
    const companionReady=q.kind==='tennis'?Math.abs(a.u)<c.a+.10&&Math.abs(a.v)<c.b+.10&&
      Math.abs(pos.y-c.y)<1.4:d(pos,c)<15;
    if(!q.match&&!P.ride&&inside&&companionReady) {
      q.playerSide=p.v>=0?1:-1;matchStart(q);
    }
    if(!q.match) {
      const tail=q.trail.at(-1);
      if(!P.ride&&(!tail||d(P,tail)>.9&&d(P,tail)<8))q.trail.push({x:P.x,z:P.z,y:P.y});
      // With a stopped compatible car, intentionally seek its accessible
      // passenger side rather than waiting at an obsolete walking breadcrumb.
      const v=traffic.active;
      if(P.ride&&(v?.rearSeat||v?.passengerDoor&&!v.open)&&!v.wrecked&&!P.passenger&&Math.abs(P.speed)<.8&&d(pos,v.root.position)<18){
        const r=v.root;
        const g=css({...r.position,yaw:r.rotation.y},v.kind==='truck'?-1.74:-1.56,v.kind==='truck'?1.72:-.16);
        if(!walking(q,g,dt,t))facing(q,t);
        label.textContent=q.name+' · 前往副驾驶'+cancelHint;
        return;
      }
      if(q.trail.length>190)q.trail.shift();
      while(q.trail.length>1&&d(pos,q.trail[0])<1.18)q.trail.shift();
      const goal=q.trail[0];
      if(goal&&(q.trail.length>1||d(pos,goal)>1.8)&&!walking(q,goal,dt,t))facing(q,t);
      label.textContent=q.name+' · 前往 '+(c.n||'球场')+(P.ride?' · 停稳双座车可接上':' · '+Math.round(courtDistance)+' 米')+cancelHint;
      if(d(P,pos)>230)clear('同学跟丢了，这次约定已取消');
      return;
    }
    if(P.ride||courtDistance>34||Math.abs(P.y-c.y)>5){clear('已离开球场，本局结束');return;}
    if(q.arc&&q.kind!=='tennis')moveArc(q,dt);
    const s=q.match.state;
    q.remaining=Math.max(0,q.remaining-dt);
    if(!q.remaining){
      const {player,npc}=s.score;
      clear('时间到 · '+(player===npc?'平局':player>npc?'你赢了':'同学赢了')+'　'+player+' : '+npc);return;
    }
    q.since+=dt;q.next-=dt;
    if(s.phase==='complete'&&!q.arc){clear((s.winner==='player'?'你赢了':'同学赢了')+' · '+s.score.player+' : '+s.score.npc);return;}
    let hint;
    if(q.kind==='basketball'){
      for(const timer of ['cool','cut','block','reach','contest'])q[timer]=Math.max(0,(q[timer]||0)-dt);
      P.reachPose=q.reach?Math.sin(Math.PI*q.reach/.4):0;
      P.sportLift=q.block?.46*Math.sin(Math.PI*q.block/.64):0;
      P.defensePose=s.possession==='npc'&&!q.arc?(q.block?1.6:.57):null;
      let pose={};
      q.steal=Math.max(0,(q.steal||0)-dt);
      const rim=css(c,0,12.425),v={x:rim.x-P.x,z:rim.z-P.z},l=Math.max(1,Math.hypot(v.x,v.z));
      if(q.arc){
        const release=Math.max(0,1-q.arc.age*2.25);
        if(q.arc.shooter==='player'&&!q.arc.dunk){
          const jump=Math.min(1,q.arc.age/.49);
          P.sportLift=.24*4*jump*(1-jump);
          if(jump===1&&!q.arc.landed){tone(105,46,0,.085,.052);q.arc.landed=true;}
        }
        P.hoopPose=q.arc.shooter==='player'?{release}:null;
        facing(q,t,q.arc.shooter==='npc'?{hoopPose:{release}}:{defensePose:.7});
        if(q.arc.dunk){
          const progress=q.arc.age/q.arc.length;
          P.sportLift=1.07*Math.sin(progress*Math.PI);
          P.hoopPose={release:Math.sin(progress*Math.PI),dunk:true};
        }
        hint=q.arc.dunk?'冲框扣篮':'投篮中';
      }else{
      const carrier=s.possession==='player'?P:pos;
      const cycle=dribbleCycle(q.since,2.25);
      const automatic=carrier!==P||!q.hand;
      const hand=automatic?cycle.hand:q.hand;
      const yaw=carrier===P?P.yaw:q.actor.root.rotation.y;
      const cut=carrier===P&&q.cut>0?Math.min(1,(.54-q.cut)/.36):1;
      const lateral=automatic?cycle.lateral:T.MathUtils.lerp(q.previousHand||hand,hand,cut*cut*(3-2*cut));
      const rebound=cycle.bounce;
      const bounce=s.phase==='check'||(carrier===P&&P.air)?1:cut<1?Math.abs(2*cut-1)*.85:rebound;
      if(q.lastBounce>.24&&bounce<=.24)tone(124,53,0,.078,.055);
      q.lastBounce=bounce;
      ball.rotation.x+=dt*3;ball.visible=true;
      const motion={bounce,hand:lateral<0?-1:1,lateral,cut:automatic?cycle.cut:Math.sin(Math.PI*cut)};
      const front=.18+.32*motion.cut;
      ball.position.set(carrier.x+lateral*.39*Math.cos(yaw)+front*Math.sin(yaw),carrier.y+.14+.83*bounce,
        carrier.z-lateral*.39*Math.sin(yaw)+front*Math.cos(yaw));
      let moving=false;
      if(s.possession==='player'){
        if(q.cut>0){
          const stride=Math.min(.13,dt*4.2),a=view();
          for(let j=0;j<Math.ceil(dt*4.2/.13);j++){
            const x=P.x-q.hand*stride*Math.cos(a),z=P.z+q.hand*stride*Math.sin(a);
            if(safe(x,z,P.y)&&d({x,z},pos)>.57&&Math.abs(local(c,{x,z}).u)<7.2){P.x=x;P.z=z;}
          }
        }
        const goal={x:P.x+1.44*v.x/l,z:P.z+1.44*v.z/l};
        pose={crouch:.55,defensePose:clamp(1-d(P,pos)/3,0,1)};
        moving=walking(q,goal,dt,t,pose);
        hint=s.phase==='check'?'弧线外 E 交换球':q.arc?'投篮中':'T 变向 · 近筐 Shift+E 扣篮 · E 投篮 · '+Math.ceil(s.seconds)+' 秒 · 力度 '+Math.round((1-Math.abs(.7-q.since%1.4)/.7)*100)+'%';
      } else {
        const goal=s.phase==='check'?css(c,0,4.85):css(c,2.68*Math.sin(t),8.7);
        moving=walking(q,goal,dt,t,{hoopPose:motion});
        if(q.next<0&&!q.arc&&s.phase==='check'&&d(pos,rim)>6.75) {q.match.check('npc');q.since=0;}
        if(s.phase==='live'&&!q.arc&&q.since>2.4)shot(q,'npc');
        pose={hoopPose:q.arc?{release:Math.max(0,1-q.arc.age*3)}:motion};
        hint=q.steal>0?'防守 · 贴身干扰':'防守 · T 封盖 · E 抢断';
      }
      P.hoopPose=s.possession==='player'?motion:null;
      if(!moving)facing(q,t,pose);
      if(!q.arc)q.match.tick(dt);
      }
      if(q.contest)P.defensePose=1.65*Math.sin(Math.PI*q.contest/.48);
      if(P.air)P.sportLift=0;
    } else if(q.kind==='tennis'){
      hint=tickTennis(q,dt,t);
    } else {
      const side=q.playerSide*(s.endsSwapped?-1:1);
      const goal=q.arc?.to==='npc'?q.arc.end:css(c,0,-side*3.9);
      for(const who of ['player','npc'])q.swings[who]=Math.max(0,q.swings[who]-dt);
      const racket=who=>({badminton:true,phase:1-q.swings[who]/.38,swing:Math.sin(Math.PI*q.swings[who]/.38)});
      P.racketPose={...racket('player'),smash:q.smash};
      const pose={racketPose:racket('npc')};
      if(!walking(q,goal,dt,t,pose))facing(q,t,pose);
      if(s.phase==='serve'&&s.server==='npc'&&q.since>.94)shuttle(q,'npc');
      hint=s.phase==='serve'?(s.server==='npc'?'等同学发球':'E 发球（'+(s.serviceSide==='left'?'左':'右')+'区）'):'E 回球 · A/D 变线 · W 长球 S 吊球 · 高球 Shift+E 扣杀';
    }
    const score=q.arc?.score??q.match.state.score;
    const sec=Math.ceil(q.remaining);
    label.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'　'+(q.kind==='basketball'?'篮球单挑':q.kind==='tennis'?'网球抢七':'羽毛球')+
      '　'+score.player+' : '+score.npc+'　'+keyLabels(hint)+(isMobile?'':' · 退格键退出比赛');
  }
  return { special,invite,tick,action,clear,get active(){return active;}, get inMatch(){return !!active?.match;} };
}
