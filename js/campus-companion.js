import { T, group, orb, clamp } from './kit.js';
import { floor } from './halls.js';
import { startBoarding, advanceBoarding, boardingPose } from './boarding.js';
import { playerStunts, STUNTS } from './stunts.js';
import { createBasketballMatch, createBadmintonMatch } from './campus-match-rules.js';

export function campusCompanion(w, P, traffic, {notify, dance, dancing, view, hud}) {
  let active=null, time=0;
  const basketball=[w.courts.court,...(w.jiaCourts||[]),...(w.stadiumBasketCourts||[]),...(w.jingWestBasketCourts||[])];
  const badminton=(w.fields||[]).filter(q=>q.kind==='badminton');
  const hall=w.courts.hall;
  if(hall) badminton.push({...hall,y:hall.y+4.6,a:3.05,b:6.7,n:'风雨球场 2F'});
  const ball=group(w.scene), bird=group(w.scene);
  orb(ball,0xdf662d,0,0,0,.123,.123,.123);
  orb(bird,0xfbf3dc,0,0,0,.066,.12,.066);
  ball.visible=bird.visible=false;
  const silent=playerStunts({start:()=>null,finish:()=>null});
  const status=hud.ownerDocument.createElement('aside');
  status.className='companion-status';status.hidden=true;
  const label=hud.ownerDocument.createElement('span'), cancel=hud.ownerDocument.createElement('button');
  cancel.type='button';cancel.textContent='取消';
  cancel.onclick=()=>clear('已取消约定');
  status.append(label,cancel);hud.append(status);
  const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const css=(q,a,b)=>{const t=q.yaw||0,s=Math.sin(t),c=Math.cos(t);return {x:q.x+a*c+b*s,z:q.z-a*s+b*c,y:q.y};};
  const safe=(x,z,y)=>Number.isFinite(y)&&!w.solid(x,z,.35,false,y)&&
    (w.lake(x,z)==null||w.deck(x,z,y)!=null)&&!w.footTraffic?.(x,z,y,.25,null,x,z,false);
  function clear(msg) {
    if(!active)return;
    const {owner,boarding}=active;
    if(boarding?.hinge)boarding.hinge.rotation.y=0;
    owner.companion=false; active.match?.cancel(); silent.stop(); active=null;
    ball.visible=bird.visible=false;status.hidden=true;
    if(msg)notify(msg);
  }
  function walking(q,g,dt,t){
    const p=q.actor.root.position, dist=d(p,g);
    if(dist<.20)return false;
    const len=Math.min(dist,dt*(dist>4?5.2:2.5));
    const angle=Math.atan2(g.x-p.x,g.z-p.z);
    for(const da of [0,.52,-.52,1.03,-1.03]){
      const x=p.x+len*Math.sin(angle+da),z=p.z+len*Math.cos(angle+da), y=floor(w,p,x,z);
      if(!safe(x,z,y)||Math.abs(y-p.y)>.43)continue;
      p.set(x,y+.04,z);q.actor.root.rotation.set(0,angle+da,0,'YXZ');
      q.actor.pose(t*9,false,true,{gait:dist>4?4.4:2.5},t);return true;
    }
    return false;
  }
  function facing(q,t,pose={}){
    const p=q.actor.root.position;
    q.actor.root.rotation.set(0,Math.atan2(P.x-p.x,P.z-p.z),0,'YXZ');
    q.actor.pose(t*8,false,false,pose,t);
  }
  function invite(actor,kind) {
    if(!actor?.owner||actor.owner.guard||actor.owner.reaction)return false;
    if(active)clear();
    let name=actor.owner.name;
    const sorts=(kind==='basketball'?basketball:badminton).filter(q=>Number.isFinite(q?.y)).sort((a,b)=>d(a,P)-d(b,P));
    const court=kind==='dance'?null:sorts[0];
    if(!court&&kind!=='dance')return false;
    const p=actor.root.position;
    active={actor,owner:actor.owner,kind,court,name,trail:[{x:P.x,z:P.z,y:P.y}],pending:0,seated:null,boarding:null,step:0};
    actor.owner.companion=true;
    if(kind==='dance') {
      const def=STUNTS[1];
      if(!safe(p.x,p.z,p.y)||!dance(def)){clear();return false;}
      silent.start(def);
      active.last=Number.isFinite(p.y)?p.y:P.y;
    } else notify(name+' 跟你去 '+(court.n||'球场')+' · E 可取消');
    status.hidden=false;
    return true;
  }
  function placeSeat(q,v,t){
    const r=v.root, p=q.actor.root;
    const local=new T.Vector3(-.385,v.kind==='truck'?.48:v.kind==='suv'?-.025:-.205,v.kind==='truck'?1.96:.04);
    p.position.copy(local.applyQuaternion(r.quaternion).add(r.position)); p.quaternion.copy(r.quaternion);
    q.actor.pose(0,true,false,{vehicle:v,passenger:true},t);
  }
  function board(q,dt,t) {
    const v=traffic.active, p=q.actor.root.position;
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
      if(done){q.seated=v;q.boarding=null;notify(q.name+' 已坐上副驾驶');}
      return true;
    }
    return false;
  }
  function matchStart(q){
    q.match=q.kind==='basketball'?createBasketballMatch({random:Math.random}):createBadmintonMatch();
    q.since=0;q.next=1;q.rallies=0;
    notify(q.kind==='basketball'?'单挑开始 · 弧内 1 分，弧外 2 分，先到 11 分且领先 2 分':'羽毛球友谊赛 · 按 E 发球或回球');
  }
  function shot(q,who){
    const npc=q.actor.root.position, player=who==='player', from=player?P:npc;
    const rim=css(q.court,0,12.425);
    const dist=d(from,rim);
    const heading=player?view():Math.atan2(rim.x-from.x,rim.z-from.z);
    const align=dist>0?((rim.x-from.x)*Math.sin(heading)+(rim.z-from.z)*Math.cos(heading))/dist:0;
    const contest=clamp(1-d(P,npc)/2.35,0,1);
    const meter=1-Math.abs(.7-q.since%1.4)/.7;
    const accuracy=player?clamp((align-.70)/.30,0,1)*(.3+.7*meter)*clamp(1-(dist-7)*.054,.18,1):
      clamp(.78-.048*Math.max(0,dist-4),.36,.78);
    const e=q.match.shoot(who,{outsideArc:dist>=6.75,accuracy,contest});
    if(!e)return false;
    q.since=0;
    q.arc={age:0,length:.83+Math.min(dist,12)*.045,start:{x:from.x,z:from.z,y:from.y+1.66},
      end:{x:rim.x+(e.made?0:.62),z:rim.z,y:q.court.y+3.05},e};
    q.next=q.arc.length+.75;
    return true;
  }
  function shuttle(q,who) {
    const c=q.court,p=q.actor.root.position,from=who==='player'?P:p;
    const ready=q.match.state.phase==='serve';
    if(who==='player'&&Math.abs(P.z-c.z)<.36)return false;
    if(ready&&!q.match.serve(who))return false;
    if(!ready&&(who!=='player'||q.arc?.to!=='player'||q.arc.age<q.arc.length*.65||d(P,q.arc.end)>2.45))return false;
    const playerSide=q.playerSide*(q.match.state.endsSwapped?-1:1);
    const to=who==='player'?'npc':'player';
    const end=css(c,Math.sin(++q.rallies*1.87)*2.2,(to==='player'?playerSide:-playerSide)*(3+q.rallies%3*.57));
    q.arc={age:0,length:ready?1.16:1.00,start:{x:from.x,z:from.z,y:from.y+1.34},end:{...end,y:c.y+.18},to};
    q.since=0;return true;
  }
  function moveArc(q,dt) {
    const a=q.arc;if(!a)return;
    a.age+=dt;
    const t=clamp(a.age/a.length,0,1),obj=q.kind==='basketball'?ball:bird;
    obj.visible=true;
    const lerp=T.MathUtils.lerp;
    obj.position.set(lerp(a.start.x,a.end.x,t),lerp(a.start.y,a.end.y,t)+(q.kind==='basketball'?6.6:9.4)*t*(1-t),lerp(a.start.z,a.end.z,t));
    if(t<1)return;
    if(q.kind==='basketball'){
      notify(a.e.made?'进球！+'+a.e.points:a.e.defense==='tight'?'贴身干扰 · 未进':'未进，交换球权');
      q.arc=null; ball.visible=false;
    } else if(a.to==='player') {
      q.match.rally('npc');q.arc=null;q.since=0;bird.visible=false;
    } else {
      const at=q.actor.root.position;
      q.arc=null;
      if(d(at,a.end)>2.6 || q.rallies%7===0) {
        q.match.rally('player');q.since=0;bird.visible=false;
      } else {
        const playerSide=q.playerSide*(q.match.state.endsSwapped?-1:1);
        const end=css(q.court,Math.sin(++q.rallies*1.87)*2.2,playerSide*(3+q.rallies%3*.57));
        q.arc={age:0,length:1.04,start:{x:at.x,z:at.z,y:at.y+1.34},end:{...end,y:q.court.y+.18},to:'player'};
      }
    }
  }
  function action() {
    const q=active;if(!q?.match)return false;
    const s=q.match.state;
    if(s.phase==='complete')return false;
    if(q.kind==='basketball'){
      if(q.arc)return true;
      if(s.phase==='check'&&s.possession==='player'){
        const rim=css(q.court,0,12.425);
        if(d(P,rim)<6.75)return notify('到弧线外交换球'),true;
        q.match.check('player');q.since=0;return true;
      }
      if(s.phase==='live'&&s.possession==='player')return shot(q,'player');
    } else if(s.phase!=='serve'||s.server==='player') {
      if(!shuttle(q,'player'))notify('等球靠近，再按 E 回球');
      return true;
    }
    return false;
  }
  function tick(dt,t,playing){
    const q=active;
    status.hidden=!playing||!q;
    if(!playing||!q)return;
    time=t;
    if(q.owner.reaction){clear('约定已结束');return;}
    q.actor.root.visible=true;
    if(q.kind==='dance'){
      if(!dancing()||d(P,q.actor.root.position)>4.6){clear();return;}
      silent.tick(dt);silent.paint(q.actor,q.last,q.actor.root.rotation.y);
      label.textContent='和 '+q.name+' 一起跳舞';return;
    }
    if(P.flying){clear('起飞，已取消球赛约定');return;}
    const pos=q.actor.root.position;
    if(P.ride&&q.seated&&q.seated===traffic.active){placeSeat(q,q.seated,t);label.textContent=q.name+' · 副驾驶';return;}
    if(q.seated){
      const v=q.seated,a=v.root.rotation.y,vp=v.root.position;
      q.seated=null;
      const x=vp.x-1.48*Math.cos(a),z=vp.z+1.48*Math.sin(a),y=floor(w,pos,x,z);
      if(safe(x,z,y))pos.set(x,y+.04,z);
    }
    if(P.ride&&board(q,dt,t)){label.textContent=q.name+' · 正在上车';return;}
    const c=q.court, courtDistance=d(P,c);
    const inside=courtDistance<=Math.hypot(c.a||8,c.b||13)+1 && Math.abs(P.y-c.y)<1.4;
    if(!q.match&&!P.ride&&inside&&d(pos,c)<15) {
      q.playerSide=P.z>=c.z?1:-1;matchStart(q);
    }
    if(!q.match) {
      const tail=q.trail.at(-1);
      if(!P.ride&&d(P,tail)>.9&&d(P,tail)<8)q.trail.push({x:P.x,z:P.z,y:P.y});
      if(q.trail.length>190)q.trail.shift();
      while(q.trail.length>1&&d(pos,q.trail[0])<1.18)q.trail.shift();
      const goal=q.trail[0];
      if((q.trail.length>1||d(pos,goal)>1.8)&&!walking(q,goal,dt,t))facing(q,t);
      label.textContent=q.name+' · 前往 '+(c.n||'球场')+(P.ride?' · 停稳四轮车可接上':' · '+Math.round(courtDistance)+' 米');
      if(d(P,pos)>230)clear('同学跟丢了，这次约定已取消');
      return;
    }
    if(P.ride||courtDistance>34||Math.abs(P.y-c.y)>5){clear('已离开球场，本局结束');return;}
    const s=q.match.state;
    if(q.arc)moveArc(q,dt);
    q.since+=dt;q.next-=dt;
    if(s.phase==='complete'&&!q.arc){clear((s.winner==='player'?'你赢了':'同学赢了')+' · '+s.score.player+' : '+s.score.npc);return;}
    let hint;
    if(q.kind==='basketball'){
      let pose={};
      const rim=css(c,0,12.425),v={x:rim.x-P.x,z:rim.z-P.z},l=Math.max(1,Math.hypot(v.x,v.z));
      if(s.possession==='player'){
        const goal={x:P.x+1.44*v.x/l,z:P.z+1.44*v.z/l};
        walking(q,goal,dt,t);
        pose={crouch:.55,defensePose:clamp(1-d(P,pos)/3,0,1)};
        hint=s.phase==='check'?'弧线外 E 交换球':q.arc?'投篮中':'E 投篮 · '+Math.ceil(s.seconds)+' 秒 · 力度 '+Math.round((1-Math.abs(.7-q.since%1.4)/.7)*100)+'%';
      } else {
        const goal=s.phase==='check'?css(c,0,4.85):css(c,2.68*Math.sin(t),8.7);
        walking(q,goal,dt,t);
        if(q.next<0&&!q.arc&&s.phase==='check'&&d(pos,rim)>6.75) {q.match.check('npc');q.since=0;}
        if(s.phase==='live'&&!q.arc&&q.since>2.4)shot(q,'npc');
        pose={hoopPose:q.arc?{release:Math.max(0,1-q.arc.age*3)}:{bounce:Math.abs(Math.sin(t*7))}};
        hint='防守 · 靠近干扰投篮';
      }
      if(s.possession==='player') P.hoopPose=q.arc?{release:Math.max(0,1-q.arc.age*3)}:s.phase==='live'?{bounce:Math.abs(Math.sin(t*7))}:null;
      facing(q,t,pose);
      if(!q.arc)q.match.tick(dt);
    } else {
      const side=q.playerSide*(s.endsSwapped?-1:1);
      const goal=q.arc?.to==='npc'?q.arc.end:css(c,0,-side*3.9);
      P.racketPose=true;walking(q,goal,dt,t);facing(q,t,{racketPose:true});
      if(s.phase==='serve'&&s.server==='npc'&&q.since>.94)shuttle(q,'npc');
      hint=s.phase==='serve'?(s.server==='npc'?'等同学发球':'E 发球（'+(s.serviceSide==='left'?'左':'右')+'区）'):'靠近落点，E 回球';
    }
    label.textContent=(q.kind==='basketball'?'篮球单挑':'羽毛球')+'　'+s.score.player+' : '+s.score.npc+'　'+hint;
  }
  return { invite,tick,action,clear,get active(){return active;}, get inMatch(){return !!active?.match;} };
}
