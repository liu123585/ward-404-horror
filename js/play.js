import {railAt} from './handrails.js';
import { fallStep } from './object-fall.js';
import { farmPortalFootOnly } from './farm-buildings.js';
import { librarySouthFootOnly, libraryNorthFootOnly } from './library-facade.js';
import { T, box, group, cyl, bake, clamp, put, orb } from './kit.js';

import { tone, speak, cue } from './sound.js';
import { floor } from './halls.js';
import { academicBridgeFloor } from './teaching.js';
import { nearbyLift, moveLifts } from './lifts.js';
import { gates, gatePassage } from './district.js';
import { carBlockedByFoot, vehicleHulls } from './vehicle-shape.js';
import { target, react, damageActor } from './reactions.js';

const propGap=([u,v,a,b,c,s],x,z)=>Math.max(Math.abs((x-u)*c-(z-v)*s)-a,Math.abs((x-u)*s+(z-v)*c)-b);
import {suspension} from "./armor.js";
export function propSurface(w,x,z,feet,next,ground) {
  let best;
  const rail=railAt(w,x,z,feet);
  if(rail&&rail.top>ground+.012&&rail.top>=next-.012&&!w.solid(x,z,.09,false,rail.top+1.38))best={key:rail,y:rail.top};
  const probe=(key,pose,y)=>{
    if(y<=ground+.012||y>feet+.008||y<next-.012||(best&&y<=best.y)||
       propGap(pose,x,z)>.008)return;
    // Don't snap players onto blocked tops or into a low solid ceiling.
    if(w.solid(x,z,.10,false,y+.008)||w.solid(x,z,.12,false,y+.66)||
       w.solid(x,z,.12,false,y+1.53))return;
    best={key,y};
  };
  for(const p of w.planters??[])probe(p,p.pose,p.walkTop??p.top);
  for(const p of w.propTops??[])probe(p,p.pose,p.top);
  for(const d of w.doors??[]){
    if(!d.car||Math.abs(d.leaves[0].rotation.z)>=1e-4)continue;
    probe(d,[d.cx,d.cz,d.width*.5,.0525,d.co,d.si],d.arm.position.y+1.03+(d.boomHalf??.070));
  }
  const model=w.masonry,drop=model?.offset(x,z)||0;
  const land=(key,y,tolerance=.015)=>{
    if(y<=ground+.01||y>feet+tolerance||y<next-tolerance||best&&best.y>=y||model?.cutAt(x,y,z))return;
    best={key,y};
  };
  const canopy=w.standRoof;
  if(canopy&&Math.abs(x-canopy.x)<=10.3&&Math.abs(z-canopy.z)<19.85)
    land(canopy,canopy.y+.32+(x-canopy.x)*Math.tan(.099),.12);
  for(const b of w.cells?.get(Math.floor(x/24)+128*Math.floor(z/24))||[]){
    const [l,f,r,d,poly,top,,o,panels]=b;
    if(!Number.isFinite(top)||top-drop<next-.02||top-drop>feet+.02||x<l||x>r||z<f||z>d||panels||poly&&!o)continue;
    if(o&&propGap([o.x,o.z,o.a,o.b,o.c,o.s],x,z)>.01)continue;
    land(b,top-drop);
  }
  if(model&&feet>ground+1){
    const site=model.footprint(x,z);
    if(site?.b.h)land(site,(site.b.level??0)+site.b.h-drop,.08);
  }
  return best&&!model?.cutAt(x,best.y,z)?best:null;
}
export function blocksPlanterFoot(w,p,x,z,r) {
  for(const bed of w.planters??[]){
    if(p.y>=(bed.walkTop??bed.top)-.002||p.y+1.56<=bed.bottom)continue;
    const gap=propGap(bed.pose,x,z);
    if(gap<r&&gap<=propGap(bed.pose,p.x,p.z)+.0002)return true;
  }
  return false;
}
export function activity(w, P, models, notify) {
  let scene = w.scene,
    actors = [],
    last = -10,
    hit = false,
    shake = 0,
    next = 0;
  const rings = [],
    drops = [];
  for (let i = 0; i < 8; i++) {
    let o = put(
      scene,
      new T.RingGeometry(0.42, 0.45, 28),
      new T.MeshBasicMaterial({ color: 0xedffff, transparent: true }),
      0,
      0,
      0,
    );
    o.rotation.x = -Math.PI / 2;
    o.visible = false;
    rings.push(o);
  }
  for (let i = 0; i < 17; i++) {
    let m = orb(scene, 0xe1faff, 0, 0, 0, 0.057, 0.11, 0.057);
    m.visible = false;
    drops.push(m);
  }
  for (let [x, z] of [
    [-16, -8],
    [16, -8],
    [-19, -8],
    [19, -8],
    [-505, 110],
    [-330, 1277],
  ]) {
    let g = group(scene, x, w.land(x, z) + 0.045, z);
    if (z < 0) {
      put(g, new T.CylinderGeometry(0.055, 0.25, 0.68, 12), 0xe8622b, 0, 0.34, 0);
      cyl(g, 0xffffff, 0, 0.35, 0, 0.16, 0.1);
    } else {
      box(g, 0x438573, 0, 0.46, 0, 0.62, 0.92, 0.63);
      box(g, 0x295449, 0, 0.95, 0, 0.72, 0.09, 0.72);
    }
    bake(g);
    w.props.push(g);
  }
  function punch(t, kick = false) {
    const aerial = !!(P.air || P.windup || P.flying);
    if (P.board || P.ride || P.swim || P.climb || (kick && aerial) || t-last < (aerial ? .202 : .295)) return;
    // Aerial combos are a visual, alternating boxing motion, not an aerial target lock.
    const a = !aerial && target(actors,P,t,kick,w);
    P.lowKick = !!a && a.owner.down > t;
    P.combo = aerial ? (t-last < .86 && P.combo===0 ? 1 : 0)
      : (kick || P.lowKick) ? 2 : t-last < .95 ? ((P.combo ?? -1)+1)%3 : 0;
    if (P.lowKick) {
      const q=a.root.position;
      P.yaw=Math.atan2(q.x-P.x,q.z-P.z);
      P.aimUntil=t+.24;
    }
    last=t;
    hit=aerial;
    cue('swing');
    tone(380,60,0,.17,.08);
  }
  // An optional second, text-only punchline. Never hand it to a speech engine.
  const studentQuips = [
    '我早八没迟到，只是赶上了下一节。',
    '说好一起复习，结果我们一起找了半小时插座。',
    '琴湖的风很公平，骑哪边都是逆风。',
    '你也来借书？我借个地方把作业赶完。',
    '我说去跑步，室友听成跑去吃饭。都没错。',
    '去食堂之前我还有选择困难，进门后我只看哪队短。',
    '三园跑完，微信步数没动。原来是你在替我跑。',
    '今天的运动量：宿舍到快递站，负重返程。',
  ];
  function talk(a, t) {
    let p = a.owner,
      o = a.root.position;
    if (p.reaction || p.down>t || p.flee>t) return;
    Object.assign(p, { talkStart: t, fx: o.x, fz: o.z, dodge: 0 });
    // Keep each actor in one register. These are exact keys in the original
    // voice pack and recovered Gemini takes, including the older 二食堂 name.
    const list=p.guard ? [
      '同学，进门慢点。','校园卡收好啦。','车停在棚子里啊。','等行人先走。','天热，别忘带水。',
    ] : a.look?.female ? [
      '琴湖的风一吹，早八都清醒了。','下次一起去看牡丹吧。','走路去公教正好消食。','下课去取快递吧，我在菁园十一号楼等你。','今天二食堂排队了吗？',
      '我这杯柠檬水才四块！','去龙祥街整碗牛肉汤？','菁园的快递取了吗？','图书馆还有座吗？',
      '你看琴湖边的柳树。','今天去二食堂？我先去找个座儿。','菁园十二号楼下，老规矩，冰鲜柠檬水。',
    ] : [
      '早上的琴湖最安静。沿这条路往里走，过桥就能看到树荫。','小北门出去就能吃夜宵。',
      '去工科楼记得看楼号，绕一圈可就要迟到了。','要拍北门全景，往开元大道退一点，校名才能拍全。',
      '走进大北门，右手边就是图书馆。','天热，别忘带水。','等行人先走。',
    ];
    const hour = new Date().getHours();
    if(!p.guard && a.look?.female) {
      if(P.ride) list.unshift('捎我一段呗，快迟到了！');
      if(hour>=6 && hour<9) list.unshift('早八还有五分钟，快走！');
    }
    const choices=list.filter(x=>!p.recent?.includes(x));
    const msg =
      choices[
        Math.floor(Math.random() * (Math.random() < 0.58 ? Math.min(2, choices.length) : choices.length))
      ];
    p.recent = [msg, ...(p.recent || [])].slice(0, 3);
    p.line = ((p.line ?? Math.floor(Math.random() * 4)) + 1) % 4;
    p.talk = t + clamp(0.55 + msg.length * 0.17, 2, 5);
    speak(msg, p.k);
    const count = p.quipCount = (p.quipCount || 0) + 1;
    const quip = !p.guard && count % 2 === 0
      ? studentQuips[(p.k + count / 2 - 1) % studentQuips.length] : '';
    if (quip) p.talk = Math.max(p.talk, t + 4.8);
    notify(p.name + '　' + msg.replace('龙祥街', '龙翔街') +
      (quip ? '　· 彩蛋字幕：' + quip : ''), p.talk - t);
  }
  function updateSwing(t) {
    const age = t - last, kicking=P.combo===2;
    const duration=kicking ? .29 : .34;
    P.punch=age>=0 && age<duration && !P.board && !P.ride ?
      Math.sin(Math.PI*age/duration)**(kicking ? .64 : 1) : 0;
  }
  function leap() {
    if (P.ride || P.board || P.air || P.windup > 0 || nearbyLift(w,P)?.inside(P)) return;
    if (P.swim) {
      if(P.diveDepth>.12)return;
      let best;
      for (let j = 0; j < 24; j++) {
        let a = P.yaw + (j * Math.PI) / 12;
        for (let d = 0.45; d < 3.8; d += 0.3) {
          let x = P.x + Math.sin(a) * d,
            z = P.z + Math.cos(a) * d;
          if (w.lake(x, z) != null || w.solid(x, z)) continue;
          let y = w.land(x, z);
          if (y - P.y < 2 && (!best || d < best.d)) best = { x, z, y, d, from: [P.x, P.y, P.z], age: 0 };
          break;
        }
      }
      if (best) {
        P.climb = best;
        P.swim = false;
        P.air = true;
        P.vx = P.vz = 0;
        P.yaw = Math.atan2(best.x - P.x, best.z - P.z);
      } else notify('游近岸边，再按空格上岸', 1.4);
      return;
    }
    P.roofHop = P.carTop ? 5.6 : Math.max(w.carRoofJump?.(P)??5.6,w.handRails?.has(Math.floor(P.x/8)*4096+Math.floor(P.z/8))?6.02:5.6);
    P.windup = 0.085;
  }
  function allowed(x,z,r,vehicle) {
    if (!gatePassage(w,P,x,z,vehicle)) return false;
    if(!P.ride&&!vehicle&&!P.flying&&!P.board){
      const blocked=a=>{
        if(!a.root.visible||a.riding||a.owner?.dead||a.owner?.reaction?.crash)return false;
        const q=a.root.position;
        if(q.y-P.y>1.55||P.y-q.y>1.62)return false;
        const d=(x-q.x)**2+(z-q.z)**2;
        // Allow separating steps if a moving actor has stepped into the player.
        return d<(r+.28)**2&&d<(P.x-q.x)**2+(P.z-q.z)**2;
      };
      if(w.passers?.some(blocked)||w.classActors?.some(blocked))return false;
    }
    if(P.ride && (librarySouthFootOnly(x,z)||libraryNorthFootOnly(x,z)))return false;
    if(P.ride && farmPortalFootOnly(w,x,z,r))return false;
    if(P.ride&&w.market.flights.some(({rect:[l,f,a,b]})=>x+r>l&&x-r<a&&z+r>f&&z-r<b)) return false;
    if(w.below(P)&&!w.arcade(x,z,r)) return false;
    const rail=P.propTop?.key?.section&&railAt(w,x,z,P.y,.18);
    if (w.solid(x, z, r, false, rail?Math.max(rail.top,P.y):P.y)) return false;
    if(!P.ride&&blocksPlanterFoot(w,P,x,z,r))return false;
    const lift=nearbyLift(w,P);
    if (lift?.inside(P) && lift.target!==lift.y && !lift.inside({ x,z })) return false;
    if (P.ride && w.shafts.get(Math.floor(x/16)+256*Math.floor(z/16))?.some(L=>L.inside({x,z}))) return false;
    if (w.ramp(P.x, P.z, P.y) < -3.8 && !w.ramp(x, z, P.y)) return false;
    if (
      academicBridgeFloor(w,P,P.x,P.z) != null &&
      !w.linkGap(x, z) &&
      !w.zones.some((q) => Math.abs(x - q.x) < q.a && Math.abs(z - q.z) < q.b)
    )
      return false;
    let h = floor(w, P, x, z);
    if(vehicle && vehicle.kind!=='skate' && !P.passenger && !w.frozen &&
       w.lake(x,z)!=null && w.deck(x,z,P.y)==null) return true;
    const elevated=!P.ride&&!P.swim&&P.y>h+.54;
    const top=elevated?w.carTopAt?.(x,z,P.y,P.carTop?.v):null;
    const overHood=P.air&&elevated&&!w.parkingAt?.(x,z,h);
    if(!P.ride&&w.footTraffic?.(x,z,P.swim||elevated?P.y:h,r,top?.v??P.carTop?.v??null,
      P.x,P.z,true,overHood))return false;
    if (h > P.y + 0.36 && !P.swim && w.lake(P.x, P.z) == null) return false;
    if (P.climb) return false;
    if (P.swim && w.lake(x, z) == null && h - P.y > 1.22) return false;
    if (P.y - h > 2 && !P.air && !P.carTop && !P.propTop && !P.swim && w.lake(x, z) == null) return false;
    return true;
  }
  function integrate(dt, t, fleet) {
    if (P.windup > 0) {
      P.windup = Math.max(0, P.windup - dt);
      if (!P.windup) {
        P.air = true;
        P.vy = P.roofHop ?? 5.6;
        P.jumpSpeed=P.vy;
        P.jumpStart=t;
        P.jumpDrive=Math.min(1,Math.hypot(P.vx,P.vz)/6);
        P.roofHop = 0;
        P.carTop = null;
        P.propTop = null;
        tone(145, 258, 0, 0.09, 0.06);
      }
    }
    P.crouch =
      P.windup > 0
        ? Math.sin((1 - P.windup / 0.085) * Math.PI * 0.76)
        : (P.landingForce||0)*T.MathUtils.smoothstep(t-(P.land??-2),0,.064)*
          (1-T.MathUtils.smoothstep(t-(P.land??-2),.064,.265));
    if (P.climb) {
      const b = P.climb,
        u = Math.min(1, (b.age += dt) / 0.51),
        k = u * u * (3 - 2 * u);
      P.x = T.MathUtils.lerp(b.from[0], b.x, k);
      P.z = T.MathUtils.lerp(b.from[2], b.z, k);
      P.y = T.MathUtils.lerp(b.from[1], b.y, k) + 0.47 * Math.sin(Math.PI * u);
      if (u === 1) {
        P.climb = null;
        P.air = false;
        P.vy = 0;
        P.land = t;
        cue('step');
      }
    }
    moveLifts(w,P,dt);
    gates(w, P, dt, notify, fleet.active);
    let ground = floor(w, P, P.x, P.z),
      water = !w.frozen && (w.deck(P.x, P.z, P.y) == null || w.masonry?.cutAt(P.x,w.deck(P.x,P.z,P.y),P.z)) ? w.lake(P.x, P.z) : null;
    const car=P.ride&&(!P.passenger||fleet.active?.afloat)&&fleet.active;
    if(car && car.kind!=='skate'){
      const afloat=water!=null;
      if(afloat&&!car.afloat)cue('splash',.68,1,.24);
      car.afloat=afloat;
      car.fold=T.MathUtils.damp(car.fold||0,afloat?1:0,9,dt);
      if(afloat){
        // Keep the hub at the surface, with the outer rim above it.
        ground=water-car.r*.47+.032*Math.sin(3.2*t);
        water=null;
        P.y=T.MathUtils.damp(P.y,ground,11,dt);
        ground=P.y;
        P.air=P.swim=false;
        P.vy=0;
      }
    }
    if(car) suspension(P,car,ground,dt);
    const leftProp=P.propTop;
    const onFoot=!P.ride&&!P.board&&!P.swim&&!P.climb&&!P.flying;
    const descending=!P.air||P.vy<=0;
    const lead=P.air?P.y+P.vy*dt-6.2*dt*dt:P.y;
    const track=onFoot&&leftProp?.key?.section&&!P.air&&railAt(w,P.x,P.z,P.y,.18);
    const prop=track&&!w.masonry?.cutAt(P.x,track.top,P.z)&&Math.abs(track.top-P.y)<.2?{key:track,y:track.top}:onFoot&&descending?propSurface(w,P.x,P.z,P.y,lead,ground):null;
    P.propTop=null;
    if(prop)ground=prop.y;
    else if(onFoot&&leftProp&&P.y>ground+.025&&!P.air){P.air=true;P.vy=0;}
    const support=(!P.ride&&!P.board&&!P.swim&&!P.climb&&(!P.air||P.vy<=0)&&P.y>ground+.54)
      ?w.carTopAt?.(P.x,P.z,P.y,P.carTop?.v):null;
    P.carTop=null;
    if(support&&support.y>ground+.45)ground=support.y;
    if (P.climb) {
      P.swim = false;
    } else if (water != null && ground < water - 0.79 && P.y <= water - 0.68 && P.vy <= 0) {
      if (!P.swim) {
        P.splash = t;
        P.splashAt = [P.x, water, P.z];
        cue('splash',.73,1,.24);
        if (P.ride) {
          P.ride = false;
          P.speed = 0;
          fleet.leave(true);
        }
      }
      P.swim = true;
      P.air = false;
      P.vy = 0;
      P.diveDepth=clamp((P.diveDepth||0)+(P.diveAxis||0)*dt*2.45,0,Math.max(0,water-ground-1.01));
      P.y = T.MathUtils.damp(P.y, water - 0.85 - P.diveDepth + 0.045 * Math.sin(4 * t), 14, dt);
    } else if (!P.air && P.swim && water != null) {
      P.y = T.MathUtils.damp(P.y, water - 0.83, 14, dt);
    } else {
      P.swim = false;
      if (P.air || P.y > ground + 0.34) {
        P.air = true;
        P.y += P.vy * dt - 6.2 * dt * dt;
        P.vy -= 12.4 * dt;
      }
      if (!P.air || P.y <= ground) {
        if (P.air) {
          if(prop?.key?.section){
            const rail=prop.key;
            const delta=(P.x-rail.x)*rail.c-(P.z-rail.z)*rail.s;
            P.x-=delta*rail.c;P.z+=delta*rail.s;
            const speed=P.vx*rail.s+P.vz*rail.c;P.vx=speed*rail.s;P.vz=speed*rail.c;
          }
          P.land = t;
          P.landingForce=clamp(-P.vy/6,.28,1.22);
          P.jumpStart=null;
          cue('step');
        }
        P.air = false;
        P.y = ground;
        P.carTop = support?.y===ground ? support : null;
        P.propTop = prop?.y===ground ? prop : null;
        P.vy = 0;
      }
    }
    if(!P.swim)P.diveDepth=0;
    P.swimBlend = T.MathUtils.damp(P.swimBlend || 0, P.swim ? 1 : 0, 14, dt);
    updateSwing(t);
    if (P.swim && !P.diveDepth && t > next) {
      next = t + 0.21;
      let m = rings.shift();
      rings.push(m);
      m.position.set(P.x - 0.32 * Math.sin(P.yaw), water + 0.02, P.z - 0.32 * Math.cos(P.yaw));
      m.birth = t;
    }
    for (let m of rings) {
      let v = t - m.birth;
      m.visible = v < 1.2;
      if (m.visible) {
        m.scale.setScalar(0.6 + v * 2);
        m.material.opacity = 0.75 - v * 0.6;
      }
    }
    drops.forEach((m, i) => {
      let v = t - P.splash;
      m.visible = v < 0.54;
      if (m.visible)
        m.position.set(
          P.splashAt[0] + Math.cos(i * 4) * v * 2,
          P.splashAt[1] + 0.03 + v * (3 + (i % 3)) - 9 * v * v,
          P.splashAt[2] + Math.sin(i * 4) * v * 2,
        );
    });
  }
  function bounce(a,t,sx,sz,speed,crash) {
    const q=a.root.position,distance=Math.hypot(P.x-q.x,P.z-q.z,3*(P.y-q.y));
    const p=a.owner;
    if(!crash && p.companion)w.releaseCompanion?.(a);
    if(!crash && p.reaction?.crash){
      // Keep the existing fall animation and its ground anchor.
      w.greenImpacts?.splash(q,t,sx,sz,false);
      cue('kickHit',.73,1,.08);
    }else if(!react(w,a,t,sx,sz,speed,crash,notify,distance))return false;
    if(!crash)shake=.055+Math.min(.1,speed*.01);
    if(!crash){
      damageActor(p,t,P.combo===2?3:2);
      P.hitStop=.046;w.reportDamage?.(10);
    }
    return true;
  }
  function contact(v, x, z, yaw, speed, t, companion) {
    if (Math.abs(speed) <= .22 || v.flying) return false;
    const dir=Math.sign(speed), s=Math.sin(yaw), c=Math.cos(yaw);
    const height=w.bridgeHeight(x,z,v.root.position.y)+.055;
    let struck=false;
    for (const a of actors) {
      const p=a.owner;
      if (!p || !a.root.visible || a.riding || p.dead)continue;
      if(p.reaction?.crash){
        // Only a second, deep overlap with the car footprint counts. Brushing
        // the bumper, coasting, bicycles and ambient traffic cannot remove NPCs.
        const r=p.reaction,hull=vehicleHulls[v.kind];
        if(!r.pressureChecked&&hull&&hull[2]>=10&&!v.traffic&&!p.role&&!p.guard&&t<p.down&&
          Math.abs(height-r.y)<.7&&Math.abs(speed)>1.2){
          const dx=r.x-x,dz=r.z-z;
          if(Math.abs(dx*c-dz*s)<hull[0]-.1&&Math.abs(dx*s+dz*c)<hull[1]*.66){
            // One severity roll per knockdown, never one per physics substep.
            r.pressureChecked=true;
            const severity=clamp((Math.abs(speed)-6)/22,0,1);
            const offset=Math.abs(dx*c-dz*s)/hull[0];
            if(Math.random()>=severity*.72*(1-offset*.72))continue;
            w.reportDamage?.(22);
            p.dead=true;p.diedAt=t;p.down=p.recover=Infinity;
            notify((p.name||'行人')+' 已死亡',2);
          }
        }
        continue;
      }
      if(p.down>t||p.recover>t)continue;
      const friend=companion?.active;
      if (a.owner.companion && (friend?.actor!==a || friend.seated || friend.boarding)) continue;
      const q=a.root.position, dx=q.x-x, dz=q.z-z;
      const shape=vehicleHulls[v.kind];
      if(shape&&!p.door&&!p.role&&!p.guard&&!p.companion&&!p.hop&&!(p.talk>t)&&Math.abs(speed)>4&&
        Math.abs(height-q.y)<.55&&Math.abs(dx*c-dz*s)<shape[0]+.22){
        const gap=(dx*s+dz*c)*dir-shape[1], lead=Math.min(8,.38*Math.abs(speed));
        if(gap>0&&gap<lead){
          const once=!(p.closeUntil>t);
          p.closeUntil=t+2;
          if(once&&Math.random()<.015){
            const dist=(dx*c-dz*s<0?-1:1)*(shape[0]+.64)-dx*c+dz*s;
            const ax=c*dist,az=-s*dist;
            if([.25,.5,.75,1].every(f=>{
              const u=q.x+ax*f,vz=q.z+az*f;
              return !w.solid(u,vz,.32,false,q.y)&&w.lake(u,vz)==null&&Math.abs(w.bridgeHeight(u,vz)-q.y)<.38;
            }))p.hop={t,x:q.x,z:q.z,ax,az};
          }
        }
      }
      if ((dx*s+dz*c)*dir<0 || !carBlockedByFoot(v,x,z,height,yaw,q,.31)) continue;
      const side=dx*c-dz*s<0 ? -.8 : .8;
      if (bounce(a,t,.6*s*dir+c*side,.6*c*dir-s*side,Math.abs(speed),true)) {
        if(!v.traffic&&!P.passenger)w.reportDamage?.(15);
        p.hop=null;
        if (a.owner.companion) companion.clear();
        struck=true;
      }
    }
    return struck;
  }
  function tick(list, dt, t, fleet) {
    actors = list;
    for(const a of fleet.riders)if(a.riding||a.owner?.reaction){
      if(actors===list)actors=list.slice();
      actors.push(a);
    }
    const kick=P.combo===2, age=t-last;
    const striking=!P.flying && !P.board && !P.ride && !P.swim && !hit &&
      age>=(kick ? .058 : .09) && age<.32;
    // Mounted scooter riders are not part of the pedestrian crowd. Share its
    // reach, line-of-sight and reaction checks; don't also hit the scooter.
    const victim=striking && target(actors,P,t,kick,w);
    if(victim) {
      const q=victim.root.position;
      if(kick || victim.owner.down>t) {
        P.lowKick=victim.owner.down>t;
        P.yaw=Math.atan2(q.x-P.x,q.z-P.z);
        P.aimUntil=t+.14;
      }
      if (bounce(victim,t,Math.sin(P.yaw),Math.cos(P.yaw),kick ? 5 : 2,false) && victim.riding) {
        const name=victim.riding.name;
        victim.riding.traffic = null;
        victim.riding.steer = 0;
        victim.riding = null;
        notify('骑手已离车 · 靠近'+name+'按 F 骑行', 2.1);
      }
      hit=true;
    }
    const strike=striking && !victim;
    const sx=Math.sin(P.yaw),sz=Math.cos(P.yaw);
    function toss(m, v) {
      let q = m.position,
        b = m.userData;
      if (strike && Math.abs(q.y - P.y) < 1.25 && Math.hypot(q.x - P.x - sx, q.z - P.z - sz) < 1.27) {
        hit = true;
        Object.assign(b, {
          vx: sx * (P.combo === 2 ? 8 : 5),
          vz: sz * (P.combo === 2 ? 8 : 5),
          vy: P.combo === 2 ? 4 : 2.65,
          flight: true,
        });
        if (v) v.flying = true;
        cue(kick?'kickHit':'impact',.68,1,.08);
        shake = 0.085;
      }
      if (!b.flight) return;
      for (let left = dt; left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120),
          x = q.x + b.vx * h,
          z = q.z + b.vz * h;
        if (!w.solid(x, z, 0.18) && w.lake(x, z) == null) {
          q.x = x;
          q.z = z;
        } else {
          b.vx *= -0.32;
          b.vz *= -0.32;
        }
        m.rotation.z = Math.min(1.53, m.rotation.z + h * 5);
        const ground = w.bridgeHeight(q.x, q.z) + (v ? 0.28 : 0.2);
        const vertical=fallStep(q.y,b.vy,ground,h,v ? .18 : .34);
        q.y=vertical.y;b.vy=vertical.vy;
        if(vertical.hit){
          b.vx*=v ? .48 : .68;
          b.vz*=v ? .48 : .68;
          if(vertical.rest){
            b.flight=false;
            if(v){v.flying=false;v.fallen=true;}
            break;
          }
        }
      }
    }
    for (let m of w.props) toss(m);
    for (let v of fleet.list)
      if (v.kind === 'cycle' && v !== fleet.active && !v.traffic && v !== P.board?.v && (strike || v.flying))
        toss(v.root, v);
    shake *= Math.exp(-10 * dt);
    return shake * Math.sin(t * 91);
  }
  return { tick, integrate, allowed, leap, talk, punch, updateSwing, contact };
}
