import { T, clamp } from './kit.js';

// Match the playable rectangle in Campus.solid, with room for the player's radius.
const limits = [-1029, 899, -302, 1679];

function landingSpot(w, fleet, P) {
  // Look for an outdoor patch rather than a point inside a hollow building or a stairwell.
  function open(x, z) {
    if (x < limits[0] || x > limits[1] || z < limits[2] || z > limits[3]) return false;
    if (w.entry(x,z) || w.arcade(x,z,0) || w.ramp(x,z) || w.linkGap(x,z) ||
        w.solid(x,z,P.heli?2.2:.78,false,w.bridgeHeight(x,z)+.16) || (w.lake(x,z) != null && w.deck(x,z) == null)) return false;
    if (w.zones.some(q => Math.abs(x-q.x) < q.a+1 && Math.abs(z-q.z) < q.b+1)) return false;
    if (w.doors.some(d => Math.hypot(x-d.cx,z-d.cz) < 3.1)) return false;
    return !fleet.list.some(v => Math.hypot(v.root.position.x-x,v.root.position.z-z) <
      (v.narrow ? 1.4 : v.kind === 'truck' ? 3.4 : 2.7));
  }
  for (let r=0; r<=210; r+=r<12 ? 1 : 3) {
    const n = r ? Math.max(12,Math.ceil(r*1.6)) : 1;
    for (let i=0; i<n; i++) {
      const a=i*2*Math.PI/n, x=P.x+r*Math.cos(a), z=P.z+r*Math.sin(a);
      if (open(x,z)) return { x, z, y:w.bridgeHeight(x,z) };
    }
  }
  return { x:-8.5, z:-49, y:w.bridgeHeight(-8.5,-49) };
}

export function inspection(world, fleet, P, camera, notify) {
  const fog = world.scene.fog, normalFog = fog.density;
  const normalFar = camera.far, normalNear = camera.near;
  let landing = null;
  const info = document.getElementById('flightInfo');

  function stop() {
    if (!P.flying) return;
    landing = null;
    P.flying = P.air = P.heli = false;
    P.vx = P.vz = P.vy = P.speed = 0;
    world.surveyRange = 0;
    fog.density = normalFog;
    camera.far = normalFar;
    camera.near = normalNear;
    camera.updateProjectionMatrix();
    info.hidden = true;
  }
  function toggle(helicopter=false) {
    if (landing) return;
    if (P.flying) {
      const target = landingSpot(world, fleet, P);
      landing = { start:{x:P.x,y:P.y,z:P.z}, target, age:0,
        duration:clamp(.55+Math.abs(P.y-target.y)*.003, .55, 1.85) };
      return;
    }
    if (P.board || P.braking) return notify('请等上下车动作结束', 1.6);
    if(helicopter&&(world.solid(P.x,P.z,3.15,false,P.y+2)||
      world.zones.some(q=>Math.abs(q.x-P.x)<q.a+2&&Math.abs(q.z-P.z)<q.b+2)))
      return notify('到室外开阔地再起飞');
    fleet.leave();
    Object.assign(P, { flying:true, heli:helicopter, air:true, climb:null, swim:false, swimBlend:0,
      vx:0, vy:0, vz:0, gait:0, windup:0, crouch:0, punch:0, speed:0 });
    P.y = Math.max(P.y, world.land(P.x,P.z)+(helicopter?8:3));
    camera.far = 5000;
    camera.near = .18;
    camera.updateProjectionMatrix();
    info.hidden = false;
  }
  function step(dt, yaw, forward, strafe, rise, fast) {
    P.yaw = yaw;
    if (landing) {
      const {start, target, duration} = landing;
      const t = Math.min(1,(landing.age += dt)/duration);
      const move = T.MathUtils.smoothstep(t,0,.75);
      P.x = T.MathUtils.lerp(start.x,target.x,move);
      P.z = T.MathUtils.lerp(start.z,target.z,move);
      P.y = T.MathUtils.lerp(start.y,target.y,T.MathUtils.smoothstep(t,0,1));
      if (t === 1) stop();
      return;
    }
    const speed = (P.heli ? (fast?48:32) : fast ? 150 : 29)*dt / Math.max(1, Math.hypot(forward, strafe));
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const x=clamp(P.x+(s*forward-c*strafe)*speed,limits[0],limits[1]);
    const z=clamp(P.z+(c*forward+s*strafe)*speed,limits[2],limits[3]);
    const open=(a,b,y)=>{
      if(y>world.land(a,b)+4){
        return !world.buildings.some(q=>q.rect&&y<(q.level??world.land(a,b))+(q.h||12)+.6&&
          a>q.rect[0]-1.7&&a<q.rect[2]+1.7&&b>q.rect[1]-1.7&&b<q.rect[3]+1.7&&!world.masonry?.collapsed(a,b));
      }
      return !world.solid(a,b,1.85,false,y)&&!world.solid(a,b,1.85,false,y+2.3);
    };
    if(!P.heli||open(x,z,P.y)){P.x=x;P.z=z;}
    const base=Math.max(world.land(P.x,P.z),world.lake(P.x,P.z)??-Infinity);
    const y=clamp(P.y+rise*dt*(P.heli?8:fast?160:25),base+(P.heli?.9:.6),P.heli?450:2100);
    if(!P.heli||y>=P.y||open(P.x,P.z,y))P.y=y;
    if(P.heli&&rise<0&&P.y<=base+1.02)toggle();
  }
  function follow(yaw,pitch,first=false) {
    const h = Math.max(0,P.y-world.land(P.x,P.z));
    // Terrain and building shells have their own draw radii; don't inflate indoor detail.
    world.surveyRange = Math.min(3200, h*2.4);
    fog.density = normalFog / (1 + h/65);
    if(P.heli&&first){
      camera.position.set(P.x+Math.sin(yaw)*1.65,P.y+1.15,P.z+Math.cos(yaw)*1.65);
      camera.rotation.set(pitch,Math.PI+yaw,0,'YXZ');return;
    }
    const back = (P.heli?14:6.6) + Math.min(h*.052, 12);
    const dist = back*Math.cos(pitch);
    camera.position.set(P.x-Math.sin(yaw)*dist,
      Math.max(world.land(P.x,P.z)+.45, P.y+(P.heli?3.65:2.03)-back*Math.sin(pitch)),P.z-Math.cos(yaw)*dist);
    camera.rotation.set(pitch, Math.PI+yaw, 0, 'YXZ');
  }
  function display() {
    const height = P.y-world.bridgeHeight(P.x,P.z);
    info.textContent = (landing ? '平稳降落' : P.heli?'阿帕奇 006':'飞天巡查') + ' · 离地 ' + Math.max(0,height).toFixed(1) +
      ' m　X ' + P.x.toFixed(1) + '　Y ' + P.y.toFixed(1) + '　Z ' + P.z.toFixed(1);
  }
  return {toggle,step,follow,display,stop,get landing(){return !!landing;}};
}
