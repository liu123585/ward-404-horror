import { passengerSide, startBoarding, advanceBoarding } from './boarding.js';
import { T, clamp, box, sign, group, bake } from './kit.js';
import { vehicle, animate, seated, specs } from './vehicles.js';
import { person } from './people.js';
import { reactionPose } from './reactions.js';
import { tone, speak, bell, nearEngine } from './sound.js';
import { laneLoop, followLimit } from './traffic-flow.js';
import { gauge } from './dial.js';
// Some cached or game-supplied vehicle records predate the steering/energy fields.
function driveDefaults(v) {
  const [, radius, wheelbase, normal, top] = specs[v.kind] || specs.cycle;
  const positive = (x, fallback) => Number.isFinite(x) && x > 0 ? x : fallback;
  v.r = positive(v.r, radius);
  v.base = positive(v.base, wheelbase);
  v.normal = positive(v.normal, normal);
  v.max = positive(v.max, top);
  v.response = positive(v.response, 8.5);
  v.accel = positive(v.accel, acceleration[v.kind] || 4.6);
  if (!Number.isFinite(v.energy)) v.energy = v.kind === 'ev' ? 73 : 100;
  if (!Number.isFinite(v.angle)) v.angle = 0;
  if (!Number.isFinite(v.steer)) v.steer = 0;
  if (!Number.isFinite(v.lean)) v.lean = 0;
}
const acceleration = { cycle:3.6, moto:5.75, skate:3.7, sedan:6.8, suv:6.55, truck:4.65, parcel:5 };
const reverseLimit = { cycle:3.3, moto:2.2, skate:2.2, ev:5, sedan:8, suv:8, truck:7, parcel:6 };
const hulls = {
  cycle:[.35,1.11,1], ev:[.41,1.16,1.2], moto:[.49,1.21,2.3], skate:[.29,.48,.32], parcel:[.65,1.42,3],
  sedan:[1.065,2.32,12], suv:[1.065,2.39,14], truck:[1.19,2.92,22],
};
// Signed clearance between oriented game footprints, positive when separated.
// Bounding tests in the caller eliminate the many mounts outside this tile.
function clearance(x,z,c,s,shape,q,k,t,other) {
  const [a,b]=shape,[u,v]=other, dx=q.x-x,dz=q.z-z;
  const parallel=Math.abs(c*k+s*t), cross=Math.abs(c*t-s*k);
  return Math.max(
    Math.abs(dx*c-dz*s)-(a+u*parallel+v*cross),
    Math.abs(dx*s+dz*c)-(b+u*cross+v*parallel),
    Math.abs(dx*k-dz*t)-(u+a*parallel+b*cross),
    Math.abs(dx*t+dz*k)-(v+a*cross+b*parallel),
  );
}
const colors = [0xf4f4f0, 0x232f40, 0xbac5cb, 0x2862a2],
  cycleColors = [0x128aff, 0xffc119, 0x18cfb3];
const pick = (items) => items[Math.floor(Math.random() * items.length)];
export function fleet(w, P, models, notify) {
  const list = [], riders = [], trafficLanes = [],
    scene = w.scene;
  let current = null,
    actors = [], lastContact, lastTick = 0,
    lastHorn = -2;
  const dry = (x, z) => !w.solid(x, z, 0.38) && (w.lake(x, z) == null || w.deck(x, z) != null);
  // EV sheds have one pair of sockets per two metres. Only local player actions
  // can disconnect one; an unplugged bystander's scooter stays unplugged.
  const occupied = new Map();
  function socket(v) {
    const q = v.root.position;
    if (v.electricCar) {
      if (Math.abs(Math.cos(v.root.rotation.y)) < .94) return;
      const basement = w.parkingAt?.(q.x,q.z,q.y);
      const bay = (basement ? w.garagePorts : w.chargeBays)?.find(b =>
        Math.abs(q.x - b.x) <= (basement ? .78 : 1.1) &&
        Math.abs(q.z - b.z) <= (basement ? 1.1 : 1.85) && Math.abs(q.y - b.y) <= 1.5);
      if (bay) return { id: bay, x: bay.x, y: bay.y + 1.08, z: bay.z + (bay.poleZ ?? 2.6) };
    } else if (v.kind === 'ev') {
      for (const [x, z, , , y = w.land(x,z)] of w.sheds) {
        if (Math.abs(q.x - x) > 6.45 || Math.abs(q.z - z) > 2.55 || Math.abs(q.y - y) > 1.2) continue;
        const dx = q.x - x, post = Math.round(dx / 2) * 2;
        const u = x + post + (dx >= post ? .1 : -.1);
        return { id: u + ':' + z, x: u, y: y + 1.21, z: z + 1.5 };
      }
    }
  }
  function disconnect(v) {
    if (v.socket) occupied.delete(v.socket.id);
    v.socket = null;
    v.charging = false;
    if (v.lead) v.lead.visible = false;
  }
  function connect(v, outlet) {
    if (!outlet || occupied.has(outlet.id)) return false;
    occupied.set(outlet.id, v);
    v.charging = true;
    v.socket = outlet;
    outlet.parkedAt = v.root.position.clone();
    // A reusable lead hangs from the actual charger to the side of the vehicle.
    const g = v.lead ??= group(scene);
    const car = v.electricCar, q = v.root.position, a = v.root.rotation.y;
    const side = (outlet.x - q.x) * Math.cos(a) - (outlet.z - q.z) * Math.sin(a) > 0 ? 1 : -1;
    const along = (outlet.z - q.z) * Math.cos(a) + (outlet.x - q.x) * Math.sin(a);
    const port = new T.Vector3(side * (car ? .935 : .22), car ? .74 : .56,
      car ? Math.sign(along) * 1.85 : -.5).applyQuaternion(v.root.quaternion).add(q);
    const hook = new T.Vector3(outlet.x, outlet.y, outlet.z);
    const bend = hook.clone().lerp(port,.51);
    bend.y = Math.min(port.y,hook.y) - .31;
    bend.x += side * (car ? .57 : .14) * Math.cos(a);
    bend.z -= side * (car ? .57 : .14) * Math.sin(a);
    const curve = new T.QuadraticBezierCurve3(hook, bend, port);
    for (let i = 0; i < 6; i++) {
      const p = curve.getPoint(i/6), next = curve.getPoint((i+1)/6);
      const link = g.children[i] || box(g,0x242e38,0,0,0,.038,.038,1);
      link.position.copy(p).lerp(next,.5);
      link.scale.z = p.distanceTo(next) + .007;
      link.lookAt(next);
    }
    const plug = g.children[6] || box(g,0x40efac,0,0,0,.1,.09,.14);
    plug.position.copy(port);
    plug.rotation.y = a;
    g.visible = true;
    return true;
  }
  function park(v) {
    if (!v.charging && !v.traffic && !P.passenger && (v.kind === 'ev' || v.electricCar) && connect(v, socket(v)))
      notify(v.electricCar ? '停车就位 · 已接入汽车充电桩' : '已接入车棚充电器');
  }
  function extra() {
    const v = nearest();
    if (v?.kind !== 'ev' || v.traffic) return;
    const q = v.root.position;
    if (Math.hypot(P.x - q.x,P.z - q.z) > 2.35) return;
    const outlet = v.socket || socket(v);
    if (!outlet) return;
    return {
      name: (v.charging ? '拔下' : '接上') + (v.personal ? '自己的' : '他人的') + '电动车充电器 · ' +
        Math.floor(v.energy) + '%',
      enter() {
        if (nearest() !== v) return;
        if (v.charging) {
          disconnect(v);
          notify('已拔下充电器 · 充电停止');
        } else notify(connect(v, outlet) ? '已连接充电器' : '这个插座正在使用');
        bell(v.charging);
      },
    };
  }
  let serial = 0;
  function add(kind, x, z, yaw = 0, color = colors[list.length % 4], levelOffset = 0) {
    const id = kind === 'ev' ? serial++ : 0;
    if (kind === 'ev')
      color = new T.Color()
        .setHSL(
          (id * 0.381966 + 0.023) % 1,
          0.32 + 0.105 * (id % 5),
          0.22 + 0.115 * (Math.floor(id / 3) % 6),
          T.SRGBColorSpace,
        )
        .getHex();
    const v = vehicle(scene, kind, color, id);
    driveDefaults(v);
    v.root.position.set(x, w.bridgeHeight(x, z) + levelOffset + 0.055, z);
    v.root.rotation.order = 'YXZ';
    v.root.rotation.y = yaw;
    v.spawn = v.root.position.clone();
    v.homeYaw = yaw;
    list.push(v);
    return v;
  }
  add('cycle', -9.74, -48.6, 0.22, cycleColors[1]);
  for (let [x, z] of [
    [-35, -16],
    [35, -16],
    [-71, 28],
    [-114, 630],
    [-331, 1275],
    [-684, 719],
    [360, 608],
    [-528, 18],
    [-521, -66],
    [-517, 135],
    [-20, 205],
    [22, 379],
  ]) {
    for (let j = -2; j <= 2; j++) if (dry(x + j, z)) add('cycle', x + j, z, -0.36, cycleColors[(j + 2) % 3]);
  }
  for (let [x, z] of w.sheds)
    for (let side of [-1, 1]) {
      const v = add('ev', x + side * 2.5, z, Math.PI);
      connect(v, socket(v));
    }
  // Spawn on the level slab, not at the varying height of the grass overhead.
  // Keep a clear through lane and never occupy a charging bay at startup.
  for (const deck of w.parkingDecks) {
    const dryBays = deck.bays.filter(b => !b.ev);
    for (let j=0;j<14;j++) {
      const bay = dryBays[Math.floor((j+.5)*dryBays.length/14)];
      add(j%2 ? 'suv' : 'sedan', bay.x,bay.z,bay.yaw,colors[j%4],bay.y - w.bridgeHeight(bay.x,bay.z));
    }
  }
  for (let [x, z] of [
    [-26, -31],
    [25, -36],
    [-83, 26],
    [-136, 631],
    [345, 608],
    [-529, -43],
    [275, 784],
  ]) {
    for (let j = 0; j < 3; j++)
      if (dry(x + (x === -529 ? 0 : 3 * j), z + (x === -529 ? 6 * j : 0)))
        add(
          j === 1 ? 'suv' : 'sedan',
          x + (x === -529 ? 0 : 3 * j),
          z + (x === -529 ? 6 * j : 0),
          0,
          colors[(list.length + j) % 4],
        );
  }
  for (let [x, z] of [
    [-531, 73],
    [-434, 1418],
    [-530, 529],
    [-22, -19],
  ])
    add('parcel', x, z, 0, 0x2375ae);
  add('truck', 18, -35, 0, 0xf1f1e5);
  for (let i = 0; i < 6; i++) add('ev', 485 + i * 1.38, 943, Math.PI);
  const rideSpots = [
    [-17,-54], [-76,22], [-117,604], [-657,713], [350,613], [492,935], [-330,1268],
  ];
  for (const [j,[x,z]] of rideSpots.entries()) {
    for(const kind of ['moto','skate']) {
      // Park off the moving lanes and leave the mount side and pedestrian path open.
      let ready=false;
      for(let r=0;r<=10&&!ready;r+=2) for(let k=0;k<(r?12:1)&&!ready;k++){
        const a=k*Math.PI/6, u=x+r*Math.sin(a)+(kind==='skate'?2.7:0), v=z+r*Math.cos(a);
        const y=w.bridgeHeight(u,v), shape=hulls[kind];
        if(!dry(u,v)||!dry(u+.72,v-.24)||!dry(u,v-1.15)||!dry(u,v+1.15)||
          w.onRoad(u,v,.3)||w.ramp(u,v)||w.zones.some(q=>Math.abs(u-q.x)<q.a+.7&&Math.abs(v-q.z)<q.b+.7)||
          w.solid(u,v,shape[0]+.1,false,y)||
          list.some(b=>Math.abs(b.root.position.y-y)<1.3&&Math.hypot(b.root.position.x-u,b.root.position.z-v)<2.3)) continue;
        const style = kind==='moto' ? [0x254e86,0xd94635,0x151e24,0x237e67] : [0xace200,0xb347d3,0x1e96cd,0xf68227];
        add(kind,u,v,0,style[j%style.length]);ready=true;
        if(!w.routes.some(r=>r.name.startsWith(kind==='moto'?'摩托车 ·':'滑板 ·')))
          w.routes.push({name:kind==='moto'?'摩托车 · 停放点':'滑板 · 练习点',x:u+.86,y,z:v-1.15,yaw:-.55});
      }
    }
  }
  // The two loops share intersections visually but never merge lanes. Stable
  // order and separate envelopes keep opposing and faster vehicles from locking.
  const streams=[
    [11.1,['sedan','truck','suv','parcel','sedan','truck','sedan','suv','sedan']],
    [16.4,['moto','ev','cycle','moto','ev','moto','cycle','ev','moto']],
  ];
  for(const [i,[radius,kinds]] of streams.entries()){
    const route=laneLoop(radius);
    trafficLanes.push(route);
    for(const [j,kind] of kinds.entries()){
      const s=route.length*(j+.19+i*.27)/kinds.length, point=route.sample(s);
      const colorset=kind==='moto'?[0xde4038,0x246f88,0xffb630]:kind==='cycle'?cycleColors:colors;
      const v=add(kind,point.x,point.z,point.yaw,colorset[j%colorset.length]);
      const limit={truck:5.7,parcel:6.2,cycle:4.9,ev:6.1,moto:7.6};
      v.traffic={route,s,speed:limit[kind]??6.7,now:0,distance:0,turns:0,turning:point.turning};
      v.owner=person(scene,models[(i*3+j)%4]);
      if(kind==='ev'||kind==='moto'){
        v.owner.riding=v;
        v.owner.owner={name:kind==='moto'?'摩托车骑手':'骑车同学',k:i*10+j};
        riders.push(v.owner);
      }
    }
  }
  const notice = group(scene, -13.8, 0, -39);
  for (let s of [-1, 1]) box(notice, 0x667684, s * 1.55, 1.14, 0, 0.081, 2.28, 0.09);
  box(notice, 0xf3f9fc, 0, 1.75, 0, 4.56, 1.64, 0.12);
  box(notice, 0x145799, 0, 1.75, -0.07, 4.47, 1.56, 0.04);
  for (let [i, msg] of [
    '温馨提示：校园内禁止骑行共享电动车，',
    '请文明骑行共享单车或合规登记的个人电动车',
  ].entries())
    sign(notice, msg, 0, 2.01 - i * 0.52, -0.105, 4.24, 0.46, 'white', '#145799');
  bake(notice);
  w.block(-13.8, -39, 4.55, 0.18);
  function nearest() {
    if (P.flying || P.board || P.ride || P.swim || P.air || P.windup > 0) return null;
    let best = null,
      r = 3.5;
    for (let v of list) {
      if (!v.root.visible || v.flying) continue;
      let q = v.root.position,
        d = Math.hypot(P.x - q.x, P.y + 0.055 - q.y, P.z - q.z);
      if (d <= r && Math.abs(P.y + 0.055 - q.y) < 1.35) {
        best = v;
        r = d;
      }
    }
    return best;
  }
  function leave(water = false) {
    if (P.board?.hinge) P.board.hinge.rotation.y = 0;
    if (P.board?.takeover && !P.board.released) P.board.v.owner.root.visible = false;
    P.board = null;
    P.braking = P.passenger = false;
    if (!current) return;
    const v = current;
    v.passenger = false;
    if (water) {
      disconnect(v);
      v.root.position.copy(v.bank || v.spawn);
      v.root.rotation.set(0, v.bankYaw ?? v.homeYaw, 0, 'YXZ');
    } else if (v.narrow) v.root.rotation.z = 0; // Only right the bike; P.yaw is now the pedestrian heading.
    v.lean = v.steer = 0;
    resetTrick(v);
    animate(v, 0);
    current = null;
    P.ride = false;
    P.speed = 0;
    gauge(null);
  }
  function toggle() {
    if (P.board || P.braking || P.air || P.swim || P.windup > 0) return false;
    if (current && !P.passenger && Math.abs(P.speed) > 0.05) {
      P.braking = true;
      return true;
    }
    const v = current || nearest();
    if (!v) return false;
    if (!current && (v.kind === 'ev' || v.kind==='moto')) {
      if (v.traffic) {
        notify('车上还有骑手，不能直接上车');
        return false;
      }
      if (v.charging && !v.personal) {
        notify('请先靠近按 E 拔下电动车充电器');
        return false;
      }
    }
    driveDefaults(v);
    if (current) sync(0, true); // Commit the final braking substep before the driver turns to leave.
    const b = startBoarding(P, v, !!current, w);
    if (!b) {
      notify('车门旁没有站立空间');
      return false;
    }
    if (current) park(v); // F can brake and start exiting in the very same substep.
    P.board = b;
    P.vx = P.vz = P.speed = 0;
    P.punch = 0;
    if (v.traffic && b.passenger) v.traffic.now = 0;
    if (v.traffic && !b.passenger) {
      v.traffic = null;
      b.takeover = true;
      v.owner.root.visible = true;
    }
    if (v.fallen) {
      v.root.rotation.z = 0;
      v.root.position.y = w.bridgeHeight(v.root.position.x, v.root.position.z, v.root.position.y) + 0.055;
      v.fallen = false;
    }
    return true;
  }
  function transition(dt) {
    const b = P.board;
    if (!b) return;
    const v = b.v,
      done = advanceBoarding(P, b, dt);
    if (b.takeover && !b.released && b.age > b.approach + (v.open ? 0.03 : 0.17)) {
      b.released = true;
      v.stumble = 2.6;
      v.ownerStart = v.owner.root.position.clone();
      const line = pick(['同学，那是我的车！', '我刚停好，你就开走啦？', '哎，给我留个座儿！']);
      notify(line, 2.6);
      speak(line);
    }
    if (!done) return;
    if (b.exit) {
      leave();
      P.yaw = b.yaw - b.side * (v.open ? 0.24 : 1.27);
    } else {
      current = v;
      P.ride = true;
      if (v.kind === 'ev') v.personal = true;
      P.passenger = v.passenger = b.passenger;
      if (b.passenger) notify('副驾驶 · 环顾车内，按 F 下车');
      if(v.kind==='skate') notify('滑板 · T 小跳，Shift + T 翻板');
      P.yaw = b.yaw;
      P.board = null;
    }
  }
  function separation(v, x, z, y, yaw, skip, fromX, fromZ, fromYaw) {
    const c=Math.cos(yaw),s=Math.sin(yaw),shape=hulls[v.kind]||hulls.cycle;
    for (const other of list) {
      if(other===v || other===skip || other.flying) continue;
      const q=other.root.position, dy=Math.abs(q.y-y);
      if(dy>(other.kind==='truck'||v.kind==='truck'?1.75:1.3) || Math.abs(q.x-x)>6.5 || Math.abs(q.z-z)>6.5) continue;
      const angle=other.root.rotation.y, k=Math.cos(angle), t=Math.sin(angle), target=hulls[other.kind]||hulls.cycle;
      const gap=clearance(x,z,c,s,shape,q,k,t,target);
      if(gap>=.025) continue;
      // Old overlapping spawn slots or a game reset can be driven apart, never deeper.
      if(fromYaw!=null && gap>clearance(fromX,fromZ,Math.cos(fromYaw),Math.sin(fromYaw),shape,q,k,t,target)+.0001) continue;
      return other;
    }
  }
  function blockVehicleMove(v,x,z,yaw,speed,previousYaw=v?.root.rotation.y) {
    if(!v) return false;
    const q=v.root.position, ours=v===current && !P.passenger, px=ours?P.x:q.x, pz=ours?P.z:q.z;
    const y=w.bridgeHeight(x,z,q.y)+.055;
    const hit=separation(v,x,z,y,yaw,null,px,pz,previousYaw);
    if(!hit) return false;
    // A firm bump stops the mover; parked props may give a little if the
    // next position has room. Moving NPCs are never forced off their routes.
    if(!hit.traffic && hit!==current && hit!==P.board?.v && Math.abs(speed)>.9) {
      const p=hit.root.position, a=hit.root.rotation.y, shape=hulls[hit.kind]||hulls.cycle;
      const dx=p.x-px,dz=p.z-pz,len=Math.max(.01,Math.hypot(dx,dz));
      const weight=Math.min(1.35,(hulls[v.kind]||hulls.cycle)[2]/shape[2]);
      const d=Math.min(.24, Math.abs(speed)*.020*weight);
      const u=p.x+d*dx/len,b=p.z+d*dz/len,h=w.bridgeHeight(u,b,p.y)+.055;
      const old=w.parkingAt?.(p.x,p.z,p.y);
      const foot=t=>!w.solid(u+Math.sin(a)*t,b+Math.cos(a)*t,shape[0],false,h);
      if(Math.abs(h-p.y)<.22 && old===w.parkingAt?.(u,b,h) &&
        (w.lake(u,b)==null || w.deck(u,b)!=null) && foot(0) && foot(shape[1]-.34) && foot(-shape[1]+.34) &&
        !separation(hit,u,b,h,a,v,p.x,p.z,a)) {
        disconnect(hit);
        p.set(u,h,b);
      }
    }
    return true;
  }
  function passengerView(camera, view, pitch, player) {
    if (!P.passenger || P.board || !current) return false;
    const q = current.root, truck = current.kind === 'truck';
    player.root.visible = false;
    camera.position.set(-.385, truck ? 2.08 : current.kind === 'suv' ? 1.47 : 1.28, truck ? 2.07 : .16)
      .applyQuaternion(q.quaternion).add(q.position);
    camera.rotation.set(pitch - q.rotation.x, Math.PI + view, 0, 'YXZ');
    return true;
  }
  function resetTrick(v) {
    if(!v.rig) return;
    v.trick=null;
    v.rig.position.y=0;
    v.rig.rotation.set(0,0,0);
  }
  function trick(flip=false) {
    const v=current;
    if(v?.kind!=='skate'||P.board||P.braking||P.air||P.swim||P.flying||
        v.trick||Math.abs(P.speed)<1.2) return false;
    if(w.ramp(P.x,P.z,P.y)||w.below?.(P)) return false;
    v.trick={age:0,duration:flip ? .54 : .41,flip};
    tone(325,126,0,.055,.105);
    return true;
  }
  function animateTrick(v,dt) {
    if(!v.trick) return;
    const q=v.trick,t=Math.min(1,(q.age+=dt)/q.duration);
    v.rig.position.y=(q.flip ? .46 : .36)*Math.sin(Math.PI*t);
    v.rig.rotation.x=-.26*Math.sin(t*Math.PI*2);
    v.rig.rotation.z=q.flip?Math.PI*2*T.MathUtils.smoothstep(t,.13,.87):0;
    if(t<1) return;
    v.trickCount=(v.trickCount||0)+1;
    notify(q.flip?'翻板 · 安全落地':'小跳 · 安全落地',.95);
    tone(185,73,0,.083,.072);
    resetTrick(v);
  }
  function drive(dt, forward = 0, turn = 0, fast = false, stop = false) {
    if (!current || !Number.isFinite(dt) || dt <= 0) return 0;
    driveDefaults(current);
    if (!Number.isFinite(P.speed)) P.speed = 0;
    if (!Number.isFinite(forward)) forward = 0;
    if (!Number.isFinite(turn)) turn = 0;
    if (P.passenger) {
      // The driver owns the route, not the passenger's WASD. Advance the car in the
      // same fixed substep as the camera, never again in the ambient traffic loop.
      P.speed = 0;
      if (!current.traffic) return 0;
      const d = advanceTraffic(current, dt, lastTick, lastContact);
      const root = current.root;
      current.cruise = d / dt;
      P.x = root.position.x;
      P.y = root.position.y - .055;
      P.z = root.position.z;
      const angle = root.rotation.y - P.yaw;
      return Math.atan2(Math.sin(angle), Math.cos(angle));
    }
    if (P.braking) {
      stop = true;
      turn = 0;
    }
    const v = current,
      bike = v.kind === 'cycle',
      ev = v.kind === 'ev', skate = v.kind==='skate', twoWheels = bike || ev || v.kind==='moto' || skate;
    animateTrick(v,dt);
    if (v.charging && (Math.abs(P.speed) > .05 || (forward && !stop))) disconnect(v);
    let speed = fast || bike || skate ? v.max : v.normal;
    if ((ev || v.electricCar) && v.energy <= 0) speed = 1.35;
    const reverse = reverseLimit[v.kind] || 3;
    const target = stop ? 0 : forward * (forward < 0 ? Math.min(reverse, speed) : speed);
    const rate = P.braking
      ? 36
      : stop
        ? 13
        : !forward
          ? 2.1
          : target * P.speed < 0
            ? 9
            : v.accel;
    P.speed += clamp(target - P.speed, -dt * rate, dt * rate);
    if (P.braking && Math.abs(P.speed) < 0.05) {
      P.braking = false;
      P.speed = 0;
      toggle();
      return 0;
    }
    v.steer = T.MathUtils.damp(
      v.steer,
      -turn * Math.min(twoWheels ? .39 : .56, Math.atan(((twoWheels ? 1.18 : 1.85) * v.base) / (Math.abs(P.speed) || .01))),
      twoWheels ? (turn ? 6.7 : 11) : v.response,
      dt,
    );
    const omega = (P.speed * Math.tan(v.steer)) / v.base;
    v.lean = T.MathUtils.damp(
      v.lean,
      twoWheels && turn ? -clamp(Math.atan((P.speed * omega) / 9.81) * .14, -.105, .105) : 0,
      twoWheels ? (turn ? 5.4 : 10) : 7,
      dt,
    );
    return Number.isFinite(omega) ? omega * dt : 0;
  }
  function sync(d, draw) {
    let v = current;
    if (!v || P.passenger) return;
    if ((v.kind === 'ev' || v.electricCar) && !v.charging)
      v.energy = Math.max(0, v.energy - Math.abs(d) * (v.electricCar ? .008 : .044));
    animate(v, d);
    if (draw) {
      const sx = Math.sin(P.yaw) * v.base * 0.5,
        sz = Math.cos(P.yaw) * v.base * 0.5;
      const h = (x, z) => w.bridgeHeight(x, z, P.y);
      const pitch = clamp(Math.atan2(h(P.x - sx, P.z - sz) - h(P.x + sx, P.z + sz), v.base), -0.26, 0.26);
      v.root.position.set(P.x, P.y + 0.055, P.z);
      if (w.lake(P.x, P.z) == null && !w.ramp(P.x, P.z, P.y)) {
        v.bank ??= new T.Vector3();
        v.bank.copy(v.root.position);
        v.bankYaw = P.yaw;
      }
      v.root.rotation.set(pitch, P.yaw, v.lean, 'YXZ');
    }
  }
  function horn(t) {
    if (!current || current.kind==='skate' || P.passenger || t - lastHorn < 0.48) return;
    lastHorn = t;
    let k = current.kind;
    if (k === 'cycle') {
      for (let n of [0, 0.145]) for (let f of [1570, 2490, 3240]) tone(f, f * 0.995, n, 0.39, 0.094);
    } else if (k === 'ev' || k === 'parcel') for (let n of [0, 0.17]) tone(920, 915, n, 0.137, 0.18);
    else {
      let f = k === 'truck' ? 115 : 202;
      for (let ratio of [1, 1.25, 2, 2.5, 3])
        tone(f * ratio, f * ratio * 0.984, 0, k === 'truck' ? 0.72 : 0.48, 0.16);
    }
    let count = 0;
    for (let a of actors) {
      if (!a.root.visible || !a.owner || a.owner.role || a.owner.reaction || a.owner.down > t) continue;
      const q = a.root.position,
        x = q.x - P.x,
        z = q.z - P.z,
        s = Math.sin(P.yaw),
        c = Math.cos(P.yaw);
      if (x * s + z * c <= 0 || Math.hypot(x, z) > 10 || Math.abs(q.y - P.y) > 1.6) continue;
      let side = x * c - z * s >= 0 ? 1 : -1;
      for (let d of [2.65, 1.6, -1.6]) {
        let u = q.x + side * c * d,
          b = q.z - side * s * d;
        if (dry(u, b)) {
          Object.assign(a.owner, { dodge: t + 2.1, tx: u, tz: b, fx: q.x, fz: q.z, dx: 0, dz: 0 });
          count++;
          break;
        }
      }
    }
    if (count) {
      let msg = pick([
        '同学，进门慢点。',
        '捎我一段呗，快迟到了！',
        '早八还有五分钟，快走！',
        '我这杯柠檬水才四块！',
      ]);
      notify(msg, 2.4);
      speak(msg);
    }
  }
  const point={};
  function advanceTraffic(v, dt, t, contact) {
    const q=v.root.position, state=v.traffic, {route}=state, shape=hulls[v.kind];
    const turn=route.sample(state.s,point).turning;
    let cap=Infinity, desired=state.speed*(turn ? .70 : 1);
    for(const other of list){
      if(other===v||other.traffic?.route!==route) continue;
      const delta=route.wrap(other.traffic.s-state.s);
      if(delta>45) continue;
      const limit=followLimit(delta-shape[1]-hulls[other.kind][1],other.traffic.now,desired);
      cap=Math.min(cap,limit.step);
      desired=limit.speed;
    }
    // Separate the player from the autonomous lane even when the player is on foot.
    const co=Math.cos(v.root.rotation.y),si=Math.sin(v.root.rotation.y);
    const dx=P.x-q.x,dz=P.z-q.z, ahead=dx*si+dz*co, side=Math.abs(dx*co-dz*si);
    if(v!==current && !P.ride && !P.flying && Math.abs(P.y-q.y)<1.45&&ahead>0&&side<shape[0]+.42){
      const limit=followLimit(ahead-shape[1]-1,0,desired);
      cap=Math.min(cap,limit.step);
      desired=limit.speed;
    }
    // Controlled braking gives the traffic a readable gap; swept OBB checks also
    // cover a manually parked car, a cross-lane player, lag, and the U-turn arc.
    state.now+=clamp(desired-state.now,-5.5*dt,2.25*dt);
    let d=Math.min(cap,state.now*dt);
    if(contact&&v.root.visible&&d>0&&contact(v,q.x,q.z,v.root.rotation.y,state.now,t)) d*=.94;
    const steps=Math.max(1,Math.ceil(d/.155));
    let traveled=0;
    for(let i=0;i<steps&&d>0;i++){
      const segment=d/steps,a=route.sample(state.s+traveled+segment,point);
      const y=w.bridgeHeight(a.x,a.z);
      if((w.lake(a.x,a.z)!=null&&w.deck(a.x,a.z)==null)||
          w.solid(a.x,a.z,shape[0],false,y)||
          blockVehicleMove(v,a.x,a.z,a.yaw,state.now)){
        state.now=0;break;
      }
      if(!state.turning&&a.turning) state.turns++;
      state.turning=a.turning;
      v.steer=a.turning?Math.atan(v.base/route.radius):0;
      q.set(a.x,y+.055,a.z);
      v.root.rotation.y=a.yaw;
      traveled+=segment;
    }
    state.s=route.wrap(state.s+traveled);
    state.distance+=traveled;
    state.now=traveled>0?traveled/dt:0;
    animate(v,traveled);
    return traveled;
  }
  function update(dt, t, cast, contact) {
    actors = cast;
    lastContact = contact;
    lastTick = t;
    let motorDistance=48,motorSpeed=0;
    for (let v of list) {
      let q = v.root.position;
      if (v.traffic && v !== current && P.board?.v !== v) advanceTraffic(v, dt, t, contact);
      const dist = Math.hypot(P.x - q.x, P.z - q.z);
      v.root.visible = v === current || dist < 145;
      if(v.kind==='moto'&&v.traffic&&Math.abs(P.y-q.y)<3&&dist<motorDistance){motorDistance=dist;motorSpeed=v.traffic.now;}
      if (v.charging) {
        // A mission may reset its electric scooter to a starting point.
        if (q.distanceToSquared(v.socket.parkedAt) > .04) disconnect(v);
      } else if (v === current && !P.board && P.speed === 0) park(v);
      if (v.charging) {
        v.lead.visible = dist < 55;
        v.energy = Math.min(100, v.energy + dt * (v.electricCar ? 8 : 24));
      }
      if (v.owner?.owner?.reaction && !reactionPose(w,v.owner,P,t,dt)) v.owner.root.visible = false;
      if (v.traffic && v.owner) {
        if (dist < 52) seated(v.owner, v, t);
        else v.owner.root.visible = false;
      }
      if (v.stumble > 0) {
        const a = v.owner,
          p = a.root.position,
          age = 2.6 - v.stumble,
          turn = v.root.rotation.y;
        const u = clamp(age / 0.58, 0, 1),
          back = 1 - (1 - u) ** 2;
        p.copy(v.ownerStart);
        p.x += Math.cos(turn) * back * 2.45 - Math.sin(turn) * u * 0.9;
        p.z -= Math.sin(turn) * back * 2.45 + Math.cos(turn) * u * 0.9;
        p.y =
          T.MathUtils.lerp(v.ownerStart.y, w.bridgeHeight(p.x, p.z) + 0.055, back) +
          0.09 * Math.abs(Math.sin(u * Math.PI * 2));
        a.root.rotation.set(0, turn - u * 1.2, Math.sin(u * Math.PI) * 0.36, 'YXZ');
        a.pose(u * Math.PI * 4, false, u < 1, { talk: t + v.stumble, line: 2 }, t);
        v.stumble -= dt;
        a.root.visible = v.stumble > 0;
      }
    }
    nearEngine(motorDistance,motorSpeed);
    const n = nearest(),
      el = document.getElementById('board');
    let msg = '';
    if (n) {
      if (n.traffic && (n.kind==='ev'||n.kind==='moto')) msg = '骑手在车上 · 请选停放车辆';
      else if (n.kind === 'ev' && !n.personal && n.charging) msg = '靠近并按 E 拔下充电器';
      else msg = '按 F ' + (n.passengerDoor ? passengerSide(P,n) ? '坐副驾驶' : '坐主驾驶' : '骑行') + ' · ' + n.name;
    }
    if (el.textContent !== msg) el.textContent = msg;
    gauge(current, P.passenger && current?.traffic && !P.board ? current.cruise || 0 : P.speed, t);
  }
  return {
    list, riders, trafficLanes, extra, passengerView, blockVehicleMove, trick,
    nearest,
    toggle,
    transition,
    drive,
    sync,
    update,
    leave,
    horn,
    get active() {
      return current;
    },
  };
}
