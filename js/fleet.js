import {armor} from './armor.js';
import {registerPlate} from './vehicles.js';
import {hitSystem} from './vehicle-hits.js';
import { garageChargeBay } from './parking.js';
import { passengerSide, startBoarding, boardingPose, advanceBoarding } from './boarding.js';
import { gatePassage } from './district.js';
import { chargerEnds, startCharger, stepCharger } from './charging-action.js';
import { T, clamp, box, sign, group, bake, mat } from './kit.js';
import { vehicle, animate, seated, specs } from './vehicles.js';
import { person } from './people.js';
import { reactionPose } from './reactions.js';
import { tone, speak, bell, nearEngine, vehicleCrash, brakeSound, hornSound, cue } from './sound.js';
import { negotiateCrossings, clearOfBeds, clearOfTrunks, followLimit, districtRoadLanes, roadsideParking, localStreetNetwork, trafficOffsetPose, jamTiming } from './traffic-flow.js';
import { findFootCar, separateFoot, carBlockedByFoot, steerPedestrian, rolledBody, carTopAt, carryCarTop, carRoofJump, vehicleHulls as hulls, vehiclePose, footprintGap, planterContact, planterImpact, vehicleContactNormal, vehicleRebound } from './vehicle-shape.js';
import { gauge } from './dial.js';
import { applyWear, clearWear, ageWreck, stepWear, crashBurst } from './vehicle-wear.js';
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
const acceleration = { cycle:3.25, moto:13, skate:8.3, sedan:14, suv:12, truck:8, parcel:3.8 };
const reverseLimit = { cycle:3.6, moto:2.45, skate:2.45, ev:5.5, sedan:9, suv:9, truck:7.75, parcel:6.65 };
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
export function fleet(w, P, models, notify, keyLabels=s=>s) {
  const list = [], riders = [], trafficLanes = [], departedDrivers = new Set(),
    scene = w.scene;
  let current = null,
    actors = [], lastContact, lastTick = 0,
    lastHorn = -2;
  const dry = (x, z) => !w.solid(x, z, 0.38) && (w.lake(x, z) == null || w.deck(x, z) != null);
  w.footTraffic=(...args)=>findFootCar(list,...args);
  // One broad phase per wheel selection, then reuse the original narrow phase.
  w.localFootTraffic=(x,z,radius)=>{
    const nearby=list.filter(({root:{position:q}})=>
      Math.abs(q.x-x)<=3.4+radius && Math.abs(q.z-z)<=3.4+radius);
    return (...args)=>findFootCar(nearby,...args);
  };
  w.carTopAt=(x,z,y,support)=>carTopAt(w,list,x,z,y,support);
  w.carRoofJump=p=>carRoofJump(w,list,p);
  w.separateFoot=(...args)=>separateFoot(list,...args);
  w.walkByTraffic=(...args)=>steerPedestrian(w,list,...args);
  // Long Jingyuan rows match individual marked bays to physical outlets; the
  // original short sheds elsewhere still use their paired outlets.
  const occupied = new Map();
  const plugOn=new T.MeshLambertMaterial({color:0x39eca6,emissive:0x175f43});
  const plugOff=new T.MeshLambertMaterial({color:0xe9aa55,emissive:0x553511});
  function socket(v) {
    const q = v.root.position;
    if (v.electricCar) {
      const basement=w.parkingAt?.(q.x,q.z,q.y);
      if(basement){
        const bay=garageChargeBay(basement,q.x,q.y,q.z,v.root.rotation.y);
        if(bay)return {id:bay,x:bay.portX,y:bay.y+1.08,z:bay.portZ};
        return;
      }
      if(Math.abs(Math.cos(v.root.rotation.y))<.94)return;
      const bay=w.chargeBays?.find(b=>Math.abs(q.x-b.x)<=1.1&&Math.abs(q.z-b.z)<=1.85&&Math.abs(q.y-b.y)<=1.5);
      if(bay)return {id:bay,x:bay.x,y:bay.y+1.08,z:bay.z+(bay.poleZ??2.6)};
    } else if (v.kind === 'ev') {
      for (const [x, z, , , y = w.land(x,z), row] of w.sheds) {
        if(row?.findBay){
          const bay=row.findBay(q.x,q.z,q.y);
          if(bay) return {id:bay,x:bay.x,y:bay.y,z:bay.z};
          continue;
        }
        if (row) {
          if (Math.abs(q.x-x)>row.length/2 || Math.abs(q.z-z)>1.01 || Math.abs(q.y-y)>1.2) continue;
          const bay=row.bays[Math.floor((q.x-x+row.length/2)/row.pitch)];
          if (bay) return {id:bay,x:bay.x,y:bay.y,z:bay.z};
          continue;
        }
        if (Math.abs(q.x - x) > 6.45 || Math.abs(q.z - z) > 2.55 || Math.abs(q.y - y) > 1.2) continue;
        const dx = q.x - x, post = Math.round(dx / 2) * 2;
        const u = x + post + (dx >= post ? .1 : -.1);
        return { id: u + ':' + z, x: u, y: y + 1.21, z: z + 1.5 };
      }
    }
  }
  function disconnect(v,hang=false) {
    const outlet=v.socket;
    if (outlet) occupied.delete(outlet.id);
    v.socket = null;
    v.charging = false;
    v.looseSocket=hang?outlet:null;
    if (v.looseSocket) drawLead(v,outlet,chargerEnds(v,outlet).loose);
    else if (v.lead) v.lead.visible = false;
  }
  function drawLead(v,outlet,end,powered=false) {
    const g = v.lead ??= group(scene);
    const car=v.electricCar,a=v.root.rotation.y,{side,port}=chargerEnds(v,outlet);
    const hook = new T.Vector3(outlet.x, outlet.y, outlet.z);
    const bend = hook.clone().lerp(end,.51);
    bend.y = Math.min(end.y,hook.y) - .31;
    bend.x += side * (car ? .57 : .45) * Math.cos(a);
    bend.z -= side * (car ? .57 : .45) * Math.sin(a);
    const curve = new T.QuadraticBezierCurve3(hook, bend, end);
    for (let i = 0; i < 6; i++) {
      const p = curve.getPoint(i/6), next = curve.getPoint((i+1)/6);
      const link = g.children[i] || box(g,0x242e38,0,0,0,.038,.038,1);
      link.position.copy(p).lerp(next,.5);
      link.scale.z = p.distanceTo(next) + .007;
      link.lookAt(next);
    }
    const plug = g.children[6] || box(g,plugOn,0,0,0,.1,.09,.14);
    plug.material=powered?plugOn:plugOff;
    plug.position.copy(end);
    plug.rotation.y = a;
    const led=g.children[7]||box(g,plugOn,0,0,0,.12,.052,.067);
    led.position.copy(hook).add(new T.Vector3(0,.108,-.023));
    led.material=plug.material;
    if(!car){
      const dock=g.children[8]||box(g,0x28343a,0,0,0,.115,.116,.185);
      dock.position.copy(port).addScaledVector(new T.Vector3(Math.sin(a),0,Math.cos(a)),-.084);
      dock.rotation.y=a;
    }
    g.visible = true;
  }
  function connect(v, outlet) {
    if (!outlet || v.wrecked || occupied.has(outlet.id)) return false;
    occupied.set(outlet.id, v);
    v.charging = true;
    v.socket = outlet;
    v.looseSocket = null;
    outlet.parkedAt = v.root.position.clone();
    outlet.parkedYaw = v.root.rotation.y;
    drawLead(v,outlet,chargerEnds(v,outlet).port,true);
    return true;
  }
  function park(v) {
    if(v.shared||v.wrecked||v.charging||v.traffic||P.passenger||(v.kind!=='ev'&&!v.electricCar))return;
    const outlet=socket(v);
    // Mounting a just-unplugged scooter must not reconnect it before it moves.
    if (outlet && outlet.id!==v.looseSocket?.id && connect(v,outlet))
      notify(v.electricCar ? '停车就位 · 已接入汽车充电桩' : '已接入车棚充电器');
  }
  function extra() {
    const v = nearest();
    if (v?.kind !== 'ev' || v.shared || v.wrecked || v.traffic || v.fallen || v.tip || P.seat || P.climb || P.escalator) return;
    const q = v.root.position;
    if (Math.hypot(P.x - q.x,P.z - q.z) > 2.35) return;
    const outlet = v.socket || socket(v);
    if (!outlet) return;
    return {
      name: (v.charging ? '拔下' : '接上') + (v.personal ? '自己的' : '他人的') + '电动车充电器 · ' +
        Math.floor(v.energy) + '%',
      enter() {
        if (v.wrecked || nearest() !== v || Math.hypot(P.x-q.x,P.z-q.z)>2.35) return;
        const live=v.socket||socket(v);
        if (!live || live.id!==outlet.id) return;
        if (!v.charging && occupied.has(live.id)) return notify('这个插座正在使用');
        const action=startCharger(w,P,v,live,v.charging);
        if (!action) return notify('请绕到电动车前侧，再按 E');
        P.chargeUse=action;
        P.vx=P.vz=P.speed=0;
        return true;
      },
    };
  }
  function cancelChargeUse() {
    const b=P.chargeUse;
    if (!b) return;
    P.chargeUse=null;
    const {v}=b;
    if(v.socket)drawLead(v,v.socket,chargerEnds(v,v.socket).port,true);
    else if (v.looseSocket)drawLead(v,v.looseSocket,chargerEnds(v,v.looseSocket).loose);
    else if(v.lead)v.lead.visible=false;
  }
  function chargeTransition(dt) {
    const b=P.chargeUse;
    if(!b)return;
    const {v,outlet}=b;
    if(P.air||P.swim||P.climb||P.flying||P.down>lastTick||v.tip||v.fallen||
       b.anchor.distanceToSquared(v.root.position)>.012||
       Math.abs(Math.sin((v.root.rotation.y-b.vehicleYaw)/2))>.045||
       (!b.commit && (b.unplug?v.socket?.id!==outlet.id:socket(v)?.id!==outlet.id||occupied.has(outlet.id)))||
       !stepCharger(w,P,b,dt)) {cancelChargeUse();return;}
    if(!b.commit&&b.phase>=(b.unplug?.47:.62)){
      if(b.unplug)disconnect(v,true);
      else if(!connect(v,outlet)){cancelChargeUse();return notify('这个插座正在使用');}
      b.commit=true;
      notify(b.unplug?'已拔下充电器 · 充电停止':'已连接充电器 · 正在充电');
      bell(!b.unplug);
    }
    if(b.phase>0)drawLead(v,outlet,b.connector,v.charging);
    if(b.phase>=1)cancelChargeUse();
  }
  let serial = 0, bikeSerial=1;
  function add(kind, x, z, yaw = 0, color = colors[list.length % 4], levelOffset = 0, shared = null, edition = '') {
    const id = kind==='cycle'?bikeSerial++%3:kind === 'ev' && !shared ? serial++ : 0;
    if (kind === 'ev' && !shared)
      color = new T.Color()
        .setHSL(
          (id * 0.381966 + 0.023) % 1,
          0.32 + 0.105 * (id % 5),
          0.22 + 0.115 * (Math.floor(id / 3) % 6),
          T.SRGBColorSpace,
        )
        .getHex();
    const showCar=!!edition;
    if(!edition&&kind==='sedan')edition=pick(['兰博基尼 Huracán','兰博基尼 Revuelto','保时捷 911','小米 SU7','奥迪 A8','宝马 7系','凯迪拉克 CT5','宝马 M4','保时捷 911 GT3 RS']);
    if(!edition&&kind==='suv')edition=pick(['大众 途观L','本田 CR-V','比亚迪 宋PLUS DM-i','奔驰 GLS','小米 YU7','奥迪 RS 6 Avant','奔驰 G 63']);
    const v = vehicle(scene, kind, color, id, shared,edition);
    v.showCar=showCar;
    if(showCar)w.routes.push({name:'试驾 · '+edition,x:x+1.39,y:w.bridgeHeight(x+1.39,z),z,yaw:0});
    if((kind==='cycle'||kind==='ev'&&!shared&&id<6)&&!w.routes.some(r=>r.name==='试骑 · '+v.name))
      w.routes.push({name:'试骑 · '+v.name,x:x+1.12,z,yaw:-Math.PI/2});
    driveDefaults(v);
    v.root.position.set(x, w.bridgeHeight(x, z) + levelOffset + 0.055, z);
    v.root.rotation.order = 'YXZ';
    v.root.rotation.y = yaw;
    v.spawn = v.root.position.clone();
    v.homeYaw = yaw;
    list.push(v);
    return v;
  }
  function spaceFor(kind,x,z,yaw){
    const [width,length]=hulls[kind],a=Math.max(.48,width)+.16,b=length+.18;
    if(!clearOfBeds(w,x,z,yaw,a,b)||!clearOfTrunks(w,x,z,yaw,a,b))return false;
    const dx=Math.sin(yaw)*.85,dz=Math.cos(yaw)*.85;
    return [1,-1].some(d=>clearOfBeds(w,x+dx*d,z+dz*d,yaw,a,b+.85));
  }
  function parkLoose(kind,x,z,yaw,color,edition){
    // A road centreline may cross a cut-out with no mesh below it.
    // Move loose vehicles to a free bay outside both, including at offset zero.
    const [half,end]=hulls[kind],sin=Math.sin(yaw),cos=Math.cos(yaw);
    for(const side of [0,2.7,-2.7,5.4,-5.4,8.1,-8.1])
      for(const offset of [0,2.9,-2.9,5.8,-5.8,8.7,-8.7]){
        const u=x+sin*offset+cos*side,v=z+cos*offset-sin*side;
        if(!spaceFor(kind,u,v,yaw)||!dry(u,v)||w.onRoad(u,v,.35)||w.roadClearanceAt?.(u,v))continue;
        if((side||offset)&&!stallFree(kind,u,v,yaw))continue;
        if([-1,1].some(i=>[-1,1].some(j=>{
          const X=u+cos*i*half+sin*j*end,Z=v-sin*i*half+cos*j*end;
          return w.roadClearanceAt?.(X,Z)||w.lake(X,Z)!=null||w.onRoad(X,Z,.05);
        })))continue;
        return add(kind,u,v,yaw,color,0,null,edition);
      }
  }
  parkLoose('cycle', -9.74, -48.6, 0.22, cycleColors[1]);
  for (let [x, z] of [
    [-35, -16],
    [35, -16],
    [-66, 28],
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
    for (let j = -2; j <= 2; j++) if (dry(x + j, z)) parkLoose('cycle', x + j, z, x===-66?0:-0.36, cycleColors[(j + 2) % 3]);
  }
  for (const [x,z,,,,row] of w.sheds) {
    const spots=row?.spawnBays??(row ? [.14,.38,.62,.86].map(f=>row.bays[Math.floor(f*row.bays.length)]) : [{parkX:x-2.5},{parkX:x+2.5}]);
    for (const spot of spots) {
      // Preserve the charging socket alignment. A wired bike cannot be shifted.
      if(!clearOfBeds(w,spot.parkX,spot.parkZ??z,spot.parkYaw??Math.PI,.56,1.3))continue;
      const v = add('ev',spot.parkX,spot.parkZ??z,spot.parkYaw??Math.PI);
      connect(v, socket(v));
    }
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
  function stallFree(kind,x,z,yaw=0){
    const [a,b]=hulls[kind],y=w.bridgeHeight(x,z);
    if(!dry(x,z)||!spaceFor(kind,x,z,yaw))return false;
    const pose=[[x,z,a,b,Math.cos(yaw),Math.sin(yaw)]];
    for(const v of list){
      const q=v.root.position;
      if(Math.abs(q.y-y)>1.65||Math.abs(q.x-x)>8||Math.abs(q.z-z)>8)continue;
      if(footprintGap(pose,vehiclePose(v,q.x,q.z,v.root.rotation.y))<.68)return false;
    }
    return true;
  }
  const showcases=new Map([
    [-26,[['小米 SU7',0x4ed0dc],['小米 YU7',0xe75b26],['凯迪拉克 CT5',0x222938]]],
    [25,[['兰博基尼 Huracán',0xffc31b],['奔驰 GLS',0x1c2732],['奥迪 A8',0x526472]]],
    [-136,[['兰博基尼 Revuelto',0xe85926]]],
    [345,[['保时捷 911 GT3 RS',0xced3db],['奥迪 RS 6 Avant',0x326074],['宝马 M4',0xc2dc42]]],
    [-529,[null,['奔驰 G 63',0x46534b]]],
    [-83,[['保时捷 911',0xbc3031],null,['宝马 7系',0x1a3955]]]
  ]);
  for (let [x, z] of [
    [-26, -31],
    [25, -36],
    [-83, 26],
    [-136, 631],
    [345, 608],
    [-529, -43],
    [275, 784],
  ]) {
    for(let j=0;j<3;j++){
      const kind=j===1?'suv':'sedan',edition=showcases.get(x)?.[j];
      const u=x+(x===-529?0:x===-83?5*j:3.5*j),v=z+(x===-529?6.5*j:0);
      for(const offset of [0,-1,1,-2,2,-4,4,-6,6,-8,8]){
        const px=u+(x===-529?offset:0),pz=v+(x===-529?0:offset);
        if(!stallFree(kind,px,pz)||!dry(px+1.39,pz)||w.onRoad(px,pz,.3))continue;
        add(kind,px,pz,0,edition?.[1]??colors[(list.length+j)%4],0,null,edition?.[0]??'');
        break;
      }
    }
  }
  for (let [x, z] of [
    [-531, 73],
    [-434, 1418],
    [-530, 529],
    [-22, -19],
  ])
    parkLoose('parcel', x, z, 0, 0x2375ae);
  parkLoose('truck', 18, -35, 0, 0xf1f1e5,'开元旅行家房车');
  for (let i = 0; i < 6; i++) parkLoose('ev', 485 + i * 1.38, 943, Math.PI);
  const rideSpots = [
    [-17,-54], [-76,22], [-181,613], [-657,713], [350,613], [492,935], [-330,1268],
  ];
  for (const [j,[x,z]] of rideSpots.entries()) {
    for(const kind of ['moto','skate']) {
      // Park off the moving lanes and leave the mount side and pedestrian path open.
      let ready=false;
      for(let r=0;r<=10&&!ready;r+=2) for(let k=0;k<(r?12:1)&&!ready;k++){
        const a=k*Math.PI/6, u=x+r*Math.sin(a)+(kind==='skate'?2.7:0), v=z+r*Math.cos(a);
        const y=w.bridgeHeight(u,v), shape=hulls[kind];
        if(!stallFree(kind,u,v)||!dry(u+.72,v-.24)||!dry(u,v-1.15)||!dry(u,v+1.15)||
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
  // Fictional game parking, independent of private chargers and permit numbers.
  const rentals = [
    {brand:'美团',color:0xffc400,ink:'#251d0a',paint:'#ffca05',style:4},
    {brand:'哈啰',color:0x128af6,ink:'#ffffff',paint:'#0765c9',style:0},
    {brand:'青桔',color:0x00ba9a,ink:'#ffffff',paint:'#007964',style:1},
  ];
  for (const [area,x,z] of [['北门',-18,-49],['公教',-174,639],['菁园',-684,719],['乾园',492,935],['工科',360,608]]) {
    for (const [i,brand] of rentals.entries()) {
      // Search for a free bay with a clear approach and room to mount.
      search: for (let ring=0;ring<=6;ring++) for (let k=0;k<(ring?16:1);k++) {
        const a=k*Math.PI/8, u=x-i*2.65+ring*2*Math.sin(a), v=z+ring*2*Math.cos(a);
        const y=w.bridgeHeight(u,v);
        if (w.onRoad(u,v,.6)||w.ramp(u,v)||w.zones.some(q=>Math.abs(u-q.x)<q.a+1&&Math.abs(v-q.z)<q.b+1)||
            !dry(u,v)||!dry(u,v+1.3)||!dry(u,v-1.6)||!dry(u+.85,v)||!dry(u-.85,v)||
            list.some(({root:{position:q}})=>Math.abs(q.y-y)<2 &&
              (Math.hypot(q.x-u,q.z-v)<2.15 || Math.hypot(q.x-u,q.z-v+1.35)<1.8 ||
              (Math.abs(q.x-u)<1.55 && q.z>v-2.8 && q.z<v+6.5)))) continue;
        if(!spaceFor('ev',u,v,0))continue;
        add('ev',u,v,0,brand.color,0,brand);
        w.routes.push({name:area+' · '+brand.brand+'共享电动车',x:u,z:v-1.35,y,yaw:0});
        break search;
      }
    }
  }
  // Extend traffic only on unobstructed, routable game corridors. Vehicle
  // controls, charging rows, speed caps and occupancy checks are unchanged.
  // Keep distant drivers virtual until they are within the existing render
  // radius. Their routes and vehicle colliders still run at full fidelity.
  const driver=v=>v.owner??=person(scene,models[v.driverIndex]);
  const nearParked=(x,z,r)=>{
    const y=w.bridgeHeight(x,z);
    return list.some(v=>Math.abs(v.root.position.x-x)<r&&Math.abs(v.root.position.z-z)<r&&
      Math.abs(v.root.position.y-y)<1.65);
  };
  // Stagger the row clear of the two west landings and pedestrian approach.
  const hall=w.zones.find(q=>q.n==='乾园餐厅');
  if(hall){
    const x=hall.x-hall.a-5.55;
    for(let i=0;i<7;i++){
      const z=hall.z+10+i*1.44;
      if(nearParked(x,z,1.25)||![-.91,0,.91].every(dx=>dry(x+dx,z)&&!w.onRoad(x+dx,z,.24)))continue;
      const yaw=Math.PI*.5+.09*(i%3-1);
      if(!spaceFor('ev',x,z,yaw))continue;
      const v=add('ev',x,z,yaw);
      v.qianWest=true;
    }
  }
  const districts=districtRoadLanes(w,nearParked);
  const parkingSpots=roadsideParking(w,(x,z,r)=>nearParked(x,z,r)||
    districts.some(o=>o.points.some(q=>Math.hypot(q.x-x,q.z-z)<3.3)));
  // Use the verified pedestrian access point on the correct side of the road.
  const trials=[['本田 CR-V',0xe8ecef],['比亚迪 宋PLUS DM-i',0x839fa9],['大众 途观L',0x41494f]];
  const missing=[...showcases.values()].flat().filter(e=>e&&!list.some(v=>v.showCar&&v.name===e[0]));
  for(const [i,p] of parkingSpots.entries()){
    const trial=i%3===1?trials.shift()??missing.find(e=>e[0].endsWith("Avant")&&!list.some(v=>v.showCar&&v.name===e[0])):missing.find(e=>!e[0].endsWith("Avant")&&!list.some(v=>v.showCar&&v.name===e[0]));
    const car=add(i%3===1?'suv':'sedan',p.x,p.z,p.yaw,trial?.[1]??colors[i%colors.length],0,null,trial?.[0]??'');
    if(trial)Object.assign(w.routes.at(-1),{x:p.px,y:p.py,z:p.pz,yaw:p.yaw});
    car.roadside=p.label;
    w.routes.push({name:'路边车辆 · '+p.label,x:p.px,y:p.py,z:p.pz,yaw:p.yaw});
  }
  function pavedFootprint(kind,x,z,yaw,y){
    const [a,b]=hulls[kind],c=Math.cos(yaw),s=Math.sin(yaw);
    const U=Math.ceil(a/.64),V=Math.ceil(b/.64);
    for(let i=-U;i<=U;i++)for(let j=-V;j<=V;j++){
      const u=i*a/U,v=j*b/V,X=x+c*u+s*v,Z=z-s*u+c*v;
      if(w.surfaceAt(X,Z,y)==='grass')return false;
    }
    return true;
  }
  const pads=[];
  for(const v of list){
    const {x,z}=v.root.position,y=w.land(x,z),yaw=v.root.rotation.y;
    if(Math.abs(v.root.position.y-y)>.32||w.lake(x,z)!=null||w.onRoad(x,z,.06)||
       pavedFootprint(v.kind,x,z,yaw,y))continue;
    const [width,length]=hulls[v.kind],car=width>1;
    const a=width+(car?.18:.055),b=length+.11;
    if(!clearOfBeds(w,x,z,yaw,a,b,y)||!clearOfTrunks(w,x,z,yaw,a,b))continue;
    pads.push({x,z,yaw,a,b,car});
  }
  w.finishParking?.(pads);
  const streets=localStreetNetwork(w,hulls), flowing=new Set(), pool=new Map();
  w.patrolNetwork={streets,list};
  const carMix=[
    ['sedan',31,6.2,9.6],['suv',20,5.8,9.3],['moto',15,5.4,8.6],
    ['ev',13,4.6,7.1],['cycle',8,3.7,5.6],['parcel',8,4.8,6.8],['truck',5,4.5,6.7],
  ];
  const activeLimit=20, viewVector=new T.Vector3();
  let scanAt=0, spawnAt=0, lastTrafficTime=0, spawnSerial=0;
  const unlink=(v,r)=>{
    const k=r.vehicles.indexOf(v);
    if(k>=0)r.vehicles.splice(k,1);
    const i=trafficLanes.indexOf(r);
    if(i>=0&&!r.vehicles.length)trafficLanes.splice(i,1);
  };
  const attach=(v,r)=>{
    if(!r.vehicles.length)trafficLanes.push(r);
    r.vehicles.push(v);
  };
  function recycle(v,retire=false){
    if(v.guest){v.guest.root.visible=false;v.guest.root.removeFromParent();v.guest=null;}
    v.hasGuest=undefined;
    const state=v.traffic??v.recoverTip?.route??v.wreckRoute;
    if(state)unlink(v,state.route);
    flowing.delete(v);v.traffic=null;v.recoverTip=null;v.localState=null;
    w.vehicleHits?.reset(v);clearWear(v);
    v.root.visible=false;v.root.removeFromParent();
    if(v.owner){
      const i=riders.indexOf(v.owner);
      if(i>=0)riders.splice(i,1);
      v.owner.root.visible=false;v.owner.root.removeFromParent();
    }
    list.splice(list.indexOf(v),1);
    if(retire){
      v.lead?.removeFromParent();
      w.vehicleHits.forget(v);
      w.mapChanged?.();
      return;
    }
    if(!pool.has(v.kind))pool.set(v.kind,[]);
    // Each template is shared by vehicles.js; cap the number of detached rigs.
    if(pool.get(v.kind).length<4)pool.get(v.kind).push(v);
  }
  function escapeAmbient(v){
    // Once a player has taken the controls this is a normal parked/owned
    // record. It must never be recycled behind the player's back.
    const state=v.traffic??v.recoverTip?.route??v.localState;
    if(state)unlink(v,state.route);
    flowing.delete(v);v.localState=null;
  }
  function spawnLocal(route,s,p,y,kind,low,high,t){
    const [a,b]=hulls[kind];
    if(!clearOfBeds(w,p.x,p.z,p.yaw,a,b,y)||!clearOfTrunks(w,p.x,p.z,p.yaw,a,b))return false;
    const palette=kind==='moto'?[0xde4038,0x246f88,0xffb630]:kind==='cycle'?cycleColors:colors;
    let v=pool.get(kind)?.pop();
    if(v){
      list.push(v);scene.add(v.root);
      if(v.owner)scene.add(v.owner.root);
    } else v=add(kind,p.x,p.z,p.yaw,pick(palette));
    v.root.position.set(p.x,y+.055,p.z);
    v.root.rotation.set(0,p.yaw,0,'YXZ');
    v.root.visible=Math.hypot(P.x-p.x,P.z-p.z)<145;
    v.spawn.copy(v.root.position);v.homeYaw=p.yaw;v.bank=null;v.bankYaw=null;
    v.tip=null;v.fallen=false;v.bodyBounce=0;
    v.steer=v.lean=v.angle=v.cruise=0;
    v.driverIndex=spawnSerial++%models.length;
    if(v.owner){
      v.owner.root.visible=false;
    }
    if(kind==='ev'||kind==='moto'||kind==='cycle'||kind==='parcel'){
      const a=driver(v);
      a.riding=v;
      a.owner={name:kind==='moto'?'摩托车骑手':'骑车同学',k:spawnSerial};
      riders.push(a);
    }
    const speed=low+Math.random()*(high-low);
    v.localState=v.traffic={route,s,speed,now:speed*.65,distance:0,turns:0,turning:p.turning,
      since:t,stopped:0,scan:0,plan:null,variant:Math.floor(Math.random()*7),
      branchAt:19+Math.random()*58};
    attach(v,route);flowing.add(v);return true;
  }
  function refreshTraffic(t,camera,allow){
    if(t<lastTrafficTime){
      scanAt=spawnAt=t; // reset on entering a saved game
      for(const v of flowing)if(v.traffic)v.traffic.scan=0;
    }
    lastTrafficTime=t;
    if(t<scanAt)return;
    scanAt=t+.29;
    const n=camera?.position??P;
    if(camera)camera.getWorldDirection(viewVector);
    else viewVector.set(Math.sin(P.yaw),0,Math.cos(P.yaw));
    const viewLen=Math.hypot(viewVector.x,viewVector.z);
    const hidden=(x,z,d)=>d>=151||(viewLen>.09&&
      (x-n.x)*viewVector.x+(z-n.z)*viewVector.z < -13*viewLen);
    let local=0;
    const counts=new Map(), cars=[];
    for(const v of flowing){
      if(!v.traffic&&!v.recoverTip&&!v.wreckRoute){escapeAmbient(v);continue;}
      const q=v.root.position, d=Math.hypot(P.x-q.x,P.z-q.z);
      const state=v.traffic??v.recoverTip?.route??v.wreckRoute;
      if(v!==current&&P.board?.v!==v&&P.carTop?.v!==v&&(d>206||
        (d>(v.wrecked?90:51)&&(v.wrecked||state.stopped>5)&&hidden(q.x,q.z,d)))){recycle(v);continue;}
      if(d<171)local++;
      counts.set(state.route.id,(counts.get(state.route.id)??0)+1);
      cars.push(q);
    }
    if(!allow||P.flying||P.swim||w.below?.(P)||w.parkingAt?.(P.x,P.z,P.y)||
       t<spawnAt||flowing.size>=activeLimit||local>=18)return;
    // One independent event, never a wave. Short failed searches retry
    // separately; a success schedules the next randomized arrival.
    spawnAt=t+.62+Math.random()*.38;
    // Reserve a small share of the existing population for arrivals and departures.
    for(const route of streets.passages){
      const d=route.door;
      if(Math.hypot(P.x-d.cx,P.z-d.cz)>80||route.vehicles.length||t<(route.next??0))continue;
      const kind=d.car?(spawnSerial%2?'sedan':'suv'):(spawnSerial%2?'cycle':'ev');
      const s=3,at=route.sample(s),y=w.bridgeHeight(at.x,at.z);
      if(Math.hypot(P.x-at.x,P.z-at.z)<42||separation({kind},at.x,at.z,y+.055,at.yaw)||
         !pavedFootprint(kind,at.x,at.z,at.yaw,y)||!streets.safe(route,s,kind)||streets.ahead(route,s,kind,14)<14)continue;
      if(!spawnLocal(route,s,at,y,kind,d.car?6.1:3.8,d.car?7.4:5.3,t))continue;
      route.next=t+26+Math.random()*12;
      spawnAt=t+1.55+Math.random()*1.4;
      return;
    }
    const choose=streets.candidates(P.x,P.z,184).flatMap(({route,p})=>{
      const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);
      if(d<49||d>184||(d<151&&!hidden(p.x,p.z,d))||(counts.get(route.id)??0)>=3)return [];
      if(w.doors.some(d=>Math.abs(p.x-d.cx)<10&&Math.abs(p.z-d.cz)<24))return [];
      const gap=11+Math.random()*10;
      if(cars.some(q=>Math.abs(q.x-p.x)<gap&&Math.abs(q.z-p.z)<gap))return [];
      const toward=(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/d;
      // More variety on little side streets; favor cars which subsequently
      // approach play, not those leaving the streaming band immediately.
      return [{route,p,rank:(d>=151?12:23)-Math.abs(d-(d>=151?158:66))*.27
        -toward*13-(counts.get(route.id)??0)*11+Math.random()*32}];
    }).sort((a,b)=>b.rank-a.rank);
    for(const {route,p} of choose.slice(0,24)){
      const s=p.s+(Math.random()-.5)*6.8, at=route.sample(s), d=Math.hypot(at.x-P.x,at.z-P.z);
      if(d<49||d>184||!hidden(at.x,at.z,d))continue;
      const choices=route.width>=9.7?carMix:carMix.slice(0,-1);
      let roll=Math.random()*choices.reduce((sum,k)=>sum+k[1],0);
      const [kind,,low,high]=choices.find(k=>(roll-=k[1])<0)??choices.at(-1);
      const y=w.bridgeHeight(at.x,at.z), headway=11+Math.random()*7;
      if(Math.abs(y-P.y)>12||cars.some(q=>Math.hypot(q.x-at.x,q.z-at.z)<headway)||
         separation({kind},at.x,at.z,y+.055,at.yaw)||!pavedFootprint(kind,at.x,at.z,at.yaw,y)||!streets.safe(route,s-2,kind)||
         actors.some(a=>a.root.visible&&Math.abs(a.root.position.y-y)<1.5&&
           Math.hypot(a.root.position.x-at.x,a.root.position.z-at.z)<4.3)||
         streets.ahead(route,s,kind,18)<18)continue;
      if(!spawnLocal(route,s,at,y,kind,low,high,t))continue;
      spawnAt=t+1.15+Math.random()*2.05;
      return;
    }
  }
  const notice = group(scene, -13.8, 0, -39);
  for (let s of [-1, 1]) box(notice, 0x667684, s * 1.55, 1.14, 0, 0.081, 2.28, 0.09);
  box(notice, 0xf3f9fc, 0, 1.75, 0, 4.56, 1.64, 0.12);
  box(notice, 0x145799, 0, 1.75, -0.07, 4.47, 1.56, 0.04);
  for (let [i, msg] of [
    '共享电动车  ·  共享单车',
    '减速慢行，礼让行人，请在停车区还车',
  ].entries())
    sign(notice, msg, 0, 2.01 - i * 0.52, -0.105, 4.24, 0.46, 'white', '#145799');
  bake(notice);
  w.block(-13.8, -39, 4.55, 0.18);
  let tank;
  function summon(yaw){
    if(P.ride||P.air||P.seat||P.board||P.flying||P.swim||P.carTop||P.climb||P.chargeUse||tank?.drop>0)return notify('请先在开阔地面站稳');
    const s=Math.sin(yaw),c=Math.cos(yaw);
    for(const d of [5.4,7,9,11]) for(const side of [0,3,-3]){
      const x=P.x+d*s+side*c,z=P.z+d*c-side*s,h=w.bridgeHeight(x,z,P.y);
      if(Math.abs(h-P.y)>1||!spaceFor('truck',x,z,yaw))continue;
      const pose=vehiclePose({kind:'truck'},x,z,yaw);
      if(list.some(b=>b!==tank&&Math.abs(b.root.position.y-h)<3&&Math.hypot(b.root.position.x-x,b.root.position.z-z)<7&&
        footprintGap(pose,vehiclePose(b,b.root.position.x,b.root.position.z,b.root.rotation.y))<.5))continue;
      if(actors.some(a=>a.root.visible&&a.root.position.distanceToSquared(new T.Vector3(x,h,z))<12))continue;
      if([-2,0,2].some(k=>!dry(x+s*k,z+c*k)||w.solid(x+s*k,z+c*k,1.2,true,h)||w.solid(x+s*k,z+c*k,1.2,true,h+2)||Math.abs(w.bridgeHeight(x+s*k,z+c*k,h)-h)>.32))continue;
      if(!tank||!list.includes(tank)){tank=add('truck',x,z,yaw);armor(tank)}
      const v=tank;
      v.root.visible=true;v.root.position.set(x,h+2.055,z);v.root.rotation.set(0,yaw,0,'YXZ');
      v.tank.t.rotation.y=v.tank.gun.rotation.x=0;
      v.drop=2;v.dropV=0;v.floorY=h+.055;v.spawn.set(x,v.floorY,z);v.homeYaw=yaw;
      return notify('砺石 T-27 · 靠近侧面按 F 登车',3);
    }
    notify('前方空间不足，请面向空地重试');
  }
  function nearest() {
    if (P.flying || P.board || P.ride || P.chargeUse || P.swim || P.air || P.carTop || P.windup > 0) return null;
    let best = null,
      r = 3.5;
    for (let v of list) {
      if (v.drop>0 || !v.root.visible || v.flying || v.returning) continue;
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
    cancelChargeUse();
    if (P.board?.hinge) P.board.hinge.rotation.y = 0;
    if (P.board?.takeover && !P.board.released) releaseDriver(P.board);
    P.board = null;
    P.braking = P.passenger = false;
    if (!current) return;
    const v = current;
    v.passenger = false;v.seatIndex=1;
    if (water || v.afloat) {
      disconnect(v);
      v.root.position.copy(v.bank || v.spawn);
      v.root.rotation.set(0, v.bankYaw ?? v.homeYaw, 0, 'YXZ');
    } else if (v.narrow) v.root.rotation.z = 0; // Only right the bike; P.yaw is now the pedestrian heading.
    v.lean = v.steer = 0;
    v.afloat=false;v.fold=0;
    v.recoil=null;
    resetTrick(v);
    animate(v, 0);
    current = null;
    P.ride = false;
    P.speed = 0;
    gauge(null);
  }
  function exitWreck(v) {
    const q=v.root.position, y0=q.y-.055, layer=w.parkingAt?.(q.x,q.z,y0);
    for(const r of [1.6,2.1,2.8,3.5,4.4,5.4])for(let i=0;i<16;i++){
      const a=v.root.rotation.y+(i+4)*Math.PI/8;
      const x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r,y=w.bridgeHeight(x,z,q.y);
      if(Math.abs(y-y0)>.50||layer!==w.parkingAt?.(x,z,y)||
        w.solid(x,z,.34,false,y+.05)||w.solid(x,z,.31,false,y+1.4)||
        (w.lake(x,z)!=null&&w.deck(x,z,y)==null)||findFootCar(list,x,z,y,.35,null,x,z,false)) continue;
      leave();
      Object.assign(P,{x,y,z,vy:0,vx:0,vz:0,air:false});
      return true;
    }
    return false;
  }
  function toggle() {
    if (P.board || P.chargeUse || P.braking || P.air || P.swim || P.windup > 0) return false;
    if(current?.afloat){notify('水上行驶中 · 靠岸后再下车');return false;}
    if (current && !P.passenger && Math.abs(P.speed) > 0.05) {
      P.braking = true;
      return true;
    }
    const v = current || nearest();
    if (!v) return false;
    if (!current&&v.wrecked){notify('车辆已报废，请换一辆车');return false;}
    if(v.tip){notify('等车辆停稳，再按 F 扶正');return false;}
    if (!current && (v.kind === 'ev' || v.kind==='moto')) {
      if (v.charging) {
        notify('请先靠近按 E 拔下电动车充电器');
        return false;
      }
    }
    driveDefaults(v);
    if (current) sync(0, true); // Commit the final braking substep before the driver turns to leave.
    const oldRoll=v.root.rotation.z,wasFallen=v.fallen;
    if(wasFallen){v.root.rotation.z=0;v.fallen=false;}
    const b = startBoarding(P, v, !!current, w);
    if (!b) {
      // If the wreck is boxed in, try a safe nearby landing instead of
      // trapping the player in a car with no controls.
      if(current&&v.wrecked&&exitWreck(v))return true;
      if(wasFallen){v.fallen=true;v.root.rotation.z=oldRoll;}
      notify(v.open?'旁边空间不足，请绕到车头或车尾':'车门旁没有站立空间，请换一侧');
      return false;
    }
    if(!current && !v.traffic && v.localState){escapeAmbient(v);v.recoverTip=null;}
    if (current) park(v); // F can brake and start exiting in the very same substep.
    P.board = b;
    P.vx = P.vz = P.speed = 0;
    P.punch = 0;
    if(!current&&v.guest){
      const right=b.passenger?b:startBoarding(P,v,false,w,true);
      if(right)releaseDriver({...right,guest:true});
      else {v.guest.root.visible=false;v.guest=null;v.hasGuest=false;}
    }
    if (v.traffic && b.passenger) v.traffic.now = 0;
    if (v.traffic && !b.passenger) {
      const owner=driver(v);
      seated(owner,v,lastTick);
      b.savedRoute=v.traffic;
      if(v.localState)escapeAmbient(v);
      v.traffic = null;
      b.takeover = true;
      owner.root.visible = true;
    }
    if(wasFallen) {
      if(v.recoverTip&&v.owner)v.owner.root.visible=false;
      v.recoverTip=null;
      rightVehicle(v);
      v.root.position.y=w.bridgeHeight(v.root.position.x,v.root.position.z,v.root.position.y)+.055;
    }
    return true;
  }
  function clearDriverFoot(x,z,y,skip=null) {
    return !w.solid(x,z,.30,false,y)&&!w.solid(x,z,.28,false,y+1.34)&&
      (w.lake(x,z)==null||w.deck(x,z,y)!=null)&&!findFootCar(list,x,z,y,.30,skip,x,z,false);
  }
  function releaseDriver(b) {
    const v=b.v,a=b.guest?v.guest:v.owner;
    if(!a||b.released)return;
    b.released=true;
    // Detach the person from the vehicle (and from its pooled rider slot).
    // Their exit is in world coordinates so the car can be driven away immediately.
    if(b.guest){v.guest=null;v.hasGuest=false;}else v.owner=null;
    a.owner??={name:b.guest?'乘客':'司机',dx:0,dz:0,k:v.driverIndex||0};
    const i=riders.indexOf(a);
    if(i>=0)riders.splice(i,1);
    a.riding=null;
    const {x,y,z}=b.foot,c=Math.cos(b.yaw),s=Math.sin(b.yaw);
    const entry={x,y,z},nearby=w.parkingAt?.(x,z,y);
    let end=entry;
    for(const [side,along] of [[.8,-.85],[.40,-1.15],[.65,1.0],[1.05,0]]) {
      const dx=b.side*c*side+s*along,dz=-b.side*s*side+c*along;
      let footY=y,ok=true;
      for(let j=1;j<=8;j++){
        const u=x+dx*j/8,f=z+dz*j/8,nextY=w.bridgeHeight(u,f,footY);
        if(Math.abs(nextY-footY)>.18||Math.abs(nextY-y)>.45||
          nearby!==w.parkingAt?.(u,f,nextY)||!clearDriverFoot(u,f,nextY,v)){ok=false;break;}
        footY=nextY;
      }
      if(ok){end={x:x+dx,y:footY,z:z+dz};break;}
    }
    a.root.visible=true;
    departedDrivers.add({a,car:b.savedRoute?v:null,saved:b.savedRoute,heading:b.yaw+b.side*.91,thrown:v.open,side:b.side,age:0,entry,end,from:a.root.position.clone(),yaw:b.yaw+b.side*Math.PI/2});
  }
  function walkFormerDriver(d,dt,t,goal){
    const a=d.a,p=a.root.position,step=Math.min(.14,dt*(goal?3.55:1.31));
    const dir=goal?Math.atan2(goal.x-p.x,goal.z-p.z):d.heading;
    for(const turn of [0,.58,-.58,1.24,-1.24,1.9,-1.9,Math.PI]){
      const yaw=dir+turn,x=p.x+step*Math.sin(yaw),z=p.z+step*Math.cos(yaw);
      const y=w.bridgeHeight(x,z,p.y);
      if(Math.abs(y+.055-p.y)>.3||!clearDriverFoot(x,z,y))continue;
      const closer=q=>(q.x-x)**2+(q.z-z)**2<.41&&(q.x-x)**2+(q.z-z)**2<(q.x-p.x)**2+(q.z-p.z)**2;
      if((!P.ride&&Math.abs(P.y-y)<1.65&&closer(P))||
        actors.some(b=>b!==a&&!b.riding&&b.root.visible&&Math.abs(b.root.position.y-y)<1.6&&closer(b.root.position)))continue;
      p.set(x,y+.055,z);
      d.heading=yaw;d.stride=(d.stride||0)+step*5.2;
      a.root.rotation.set(0,yaw,0,'YXZ');
      a.pose(d.stride,false,true,{gait:goal?3.55:1.31,talk:goal?t+.2:0,line:2},t);return;
    }
    a.pose(0,false,false,{},t);
  }
  function abandon(d){
    if(d.car?.returning===d)delete d.car.returning;
    if(d.entryMove?.hinge)d.entryMove.hinge.rotation.y=0;
    d.car=d.saved=d.entryMove=null;
  }
  function resumeRoute(d,t){
    const v=d.car,st=d.saved,a=d.a;
    st.now=st.stopped=st.scan=0;
    st.jam=st.recoil=st.crossLeader=st.lastCross=null;
    st.yieldUntil=0;st.end=undefined;
    v.owner=a;a.riding=v;
    if(v.open&&!riders.includes(a))riders.push(a);
    v.traffic=v.localState=st;attach(v,st.route);flowing.add(v);
    departedDrivers.delete(d);abandon(d);seated(a,v,t);
    notify('车主已取回车辆',1.6);
  }
  function pursue(d,dt,t){
    const v=d.car,p=d.a.root.position,q=v.root.position;
    if(v.wrecked||v.fallen||v.tip||v.afloat||v.traffic||v.charging||!list.includes(v)||
       Math.hypot(p.x-q.x,p.z-q.z)>17||Math.abs(p.y-q.y)>1.4){abandon(d);return;}
    if(d.entryMove){
      const done=advanceBoarding(d.walker,d.entryMove,dt);
      boardingPose(d.a,d.walker,d.entryMove,t);
      if(done)resumeRoute(d,t);
      return;
    }
    if(P.board?.reclaim===d){
      const phase=clamp(P.board.age/P.board.duration,0,1);
      d.a.pose(0,false,false,{talk:t+.3,line:2,reachPose:Math.sin(phase*Math.PI)},t);
      return;
    }
    if(d.age>6.5||current!==v&&P.board?.v!==v||P.board?.exit){abandon(d);return;}
    const yaw=v.root.rotation.y,s=Math.sin(yaw),c=Math.cos(yaw);
    const side=v.open?d.side*.91:v.kind==='truck'?1.8:1.57;
    const forward=v.kind==='truck'?.89:v.open?-1.02:-.98;
    const x=q.x+side*c+forward*s,z=q.z-side*s+forward*c;
    if(Math.hypot(x-p.x,z-p.z)>.14){walkFormerDriver(d,dt,t,{x,z});return;}
    d.a.root.rotation.set(0,Math.atan2(q.x-p.x,q.z-p.z),0,'YXZ');
    d.a.pose(0,false,false,{talk:t+.4,line:2},t);
    if(P.board||current!==v||P.passenger||P.braking||Math.abs(P.speed)>.55||t<(d.retry||0))return;
    d.retry=t+.25;
    // Rejoin the original route only if the car is still aligned with it.
    const st=d.saved;
    let best=.26,station;
    for(let j=-100;j<=100;j++){
      const at=st.s+j*.1;
      if(at<0||at>st.route.length)continue;
      const pos=st.bypass?trafficOffsetPose(st.route,at,st.bypass):st.route.sample(at,{});
      const dist=Math.hypot(pos.x-q.x,pos.z-q.z);
      if(dist<best&&Math.cos(yaw-pos.yaw)>.98){best=dist;station=at;}
    }
    if(station==null)return;
    const exit=startBoarding(P,v,true,w,d.side<0);
    const walker={x:p.x,y:p.y-.055,z:p.z,yaw:d.a.root.rotation.y};
    const enter=startBoarding(walker,v,false,w,false);
    if(!exit||!enter||exit.side!==d.side||Math.hypot(exit.foot.x-p.x,exit.foot.z-p.z)<.62||
       actors.some(a=>a!==d.a&&a.root.visible&&!a.riding&&a.root.position.distanceToSquared(exit.foot)<.42))return;
    st.s=station;
    d.walker=walker;d.nextMove=enter;
    P.speed=P.vx=P.vz=0;P.board=exit;exit.reclaim=d;
    notify('车主追上来了，正在把你拉下车！',1.5);
  }
  function stepDepartedDriver(d,dt,t) {
    const {a,entry,end,from,yaw}=d,p=a.root.position;
    d.age+=dt;
    if(a.owner?.reaction){abandon(d);d.settled=true;d.quiet=false;reactionPose(w,a,P,t,dt);return;}
    if(a.owner?.dead){abandon(d);a.root.visible=false;a.root.removeFromParent();departedDrivers.delete(d);return;}
    // Distance culling is reversible; seated/vehicle visibility can no longer hide this NPC.
    a.root.visible=Math.hypot(P.x-p.x,P.z-p.z)<90;
    if(!a.root.visible&&d.settled){
      abandon(d);
      if(d.age>30){a.root.removeFromParent();departedDrivers.delete(d);}
      return;
    }
    if(d.settled){
      if(d.car)pursue(d,dt,t);
      else walkFormerDriver(d,dt,t,null);
      return;
    }
    const u=clamp(d.age/.43,0,1),f=u*u*(3-2*u);
    if(u<1){
      p.set(T.MathUtils.lerp(from.x,entry.x,f),T.MathUtils.lerp(from.y,entry.y+.055,f),
        T.MathUtils.lerp(from.z,entry.z,f));
    }else{
      const k=clamp((d.age-.43)/.60,0,1);
      const x=T.MathUtils.lerp(entry.x,end.x,k),z=T.MathUtils.lerp(entry.z,end.z,k);
      const y=w.bridgeHeight(x,z,entry.y);
      if(clearDriverFoot(x,z,y)){
        p.set(x,y+.055,z);
      }else if(!d.grounded){
        // Another vehicle may have arrived since the door opened. Stay at the
        // checked door exit until a free spot is available, never in the seat.
        p.set(entry.x,entry.y+.055,entry.z);
      }
      d.grounded=true;
      d.settled=k===1&&(!d.thrown||d.age>=1.32);
    }
    if(d.thrown&&d.age<1.32){
      const fall=T.MathUtils.smoothstep(d.age,.08,.53),up=T.MathUtils.smoothstep(d.age,.77,1.32);
      const lean=fall-up;
      p.y+=.21*Math.sin(Math.PI*u)+.12*lean;
      a.root.rotation.set(-.21*lean,yaw,-d.side*lean*1.37,'YXZ');
      a.pose(0,false,false,{talk:t+.4},t);
      return;
    }
    const walking=d.age<1.03;
    a.root.rotation.set(0,walking?yaw:yaw+Math.PI,Math.sin(Math.PI*u)*.23,'YXZ');
    a.pose(walking?d.age*8:0,false,walking,{talk:d.age<2.6?t+1:0,line:2},t);
  }
  function transition(dt) {
    const b = P.board;
    if (!b) return;
    const v = b.v,
      done = advanceBoarding(P, b, dt);
    if (b.takeover && !b.released && b.age > b.approach + (v.open ? 0.03 : 0.17)) {
      releaseDriver(b);
      const line = v.open?'哎！我的车！':pick(['同学，那是我的车！', '我刚停好，你就开走啦？', '哎，给我留个座儿！']);
      notify(line, 2.6);
      speak(line);
    }
    if (!done) return;
    if (b.exit) {
      leave();
      if(b.reclaim?.car===v){
        v.returning=b.reclaim;
        b.reclaim.entryMove=b.reclaim.nextMove;
      }
      P.yaw = b.yaw - b.side * (v.open ? 0.24 : 1.27);
    } else {
      current = v;
      P.ride = true;
      if (v.shared) notify(v.name+' · 电量 '+Math.round(v.energy)+'% · 按 F 停车下车');
      else if (v.kind === 'ev') v.personal = true;
      P.passenger = v.passenger = b.passenger;
      v.seatIndex=b.passenger?2:1;
      if (b.passenger) notify('副驾驶 · 环顾车内，按 F 下车');
      if(v.kind==='skate') notify('滑板 · T 小跳，Shift + T 翻板');
      P.yaw = b.yaw;
      P.board = null;
    }
  }
  function separation(v, x, z, y, yaw, skip, fromX, fromZ, fromYaw, explicitRoll) {
    const c=Math.cos(yaw),s=Math.sin(yaw),shape=hulls[v.kind]||hulls.cycle;
    const body = explicitRoll!=null || v.tip || v.fallen ? rolledBody(v,explicitRoll) : null;
    const active=body?[Math.max(.18,body.width),shape[1]]:shape;
    const shift=body?.shift||0;
    let candidate, previous;
    for (const other of list) {
      if((v.tank&&other.wrecked)||other===v || other===skip || other.flying || v.overBikes?.has(other)) continue;
      const q=other.root.position, dy=Math.abs(q.y-y);
      if(dy>(other.kind==='truck'||v.kind==='truck'?1.75:1.3) || Math.abs(q.x-x)>6.5 || Math.abs(q.z-z)>6.5) continue;
      const angle=other.root.rotation.y, k=Math.cos(angle), t=Math.sin(angle), target=hulls[other.kind]||hulls.cycle;
      const down=other.tip||other.fallen?rolledBody(other):null;
      const precise=!body&&!down&&(v.narrow||other.narrow);
      if(precise) {
        // The handlebar is not the full width of a bike at its wheel or tail.
        // Use the same component outline whichever vehicle initiated the move.
        const obstacles=vehiclePose(other,q.x,q.z,angle);
        candidate??=vehiclePose(v,x,z,yaw);
        const gap=footprintGap(candidate,obstacles);
        if(gap>=.008) continue;
        if(fromYaw!=null){
          previous??=vehiclePose(v,fromX,fromZ,fromYaw);
          if(gap>footprintGap(previous,obstacles)+.0001)continue;
        }
        return other;
      }
      const collider=down?[down.width,target[1]]:target;
      const center=down?{x:q.x+k*down.shift,z:q.z-t*down.shift}:q;
      const gap=clearance(x+c*shift,z-s*shift,c,s,active,center,k,t,collider);
      if(gap>=.025) continue;
      // Old overlapping spawn slots or a game reset can be driven apart, never deeper.
      if(fromYaw!=null){
        const cc=Math.cos(fromYaw),ss=Math.sin(fromYaw);
        if(gap>clearance(fromX+cc*shift,fromZ-ss*shift,cc,ss,active,center,k,t,collider)+.0001) continue;
      }
      return other;
    }
  }
  const tippingKinds=new Set(['cycle','ev','moto','skate']);
  const impacts=Array.from({length:4},()=>null);
  const burst=crashBurst(scene);
  function halt(v){
    if(v.traffic)unlink(v,v.traffic.route);
    flowing.delete(v);v.localState=null;v.traffic=null;v.cruise=0;
    if(v===current)P.speed=0;
  }
  w.vehicleHits=hitSystem(w,scene,list,notify,v=>{
    halt(v);
    const i=riders.indexOf(v.owner);
    if(i>=0)riders.splice(i,1);
    v.owner=null;
  },(v,silent=false)=>{
    halt(v);disconnect(v);
    for(let i=0;i<3&&!v.wrecked;i++)applyWear(v,0,1,30,0,()=>1);
    v.wrecked=true;v.recoil=null;v.tip=null;v.wreckFxDelay=0;
    if(v.owner)v.owner.root.visible=false;
    if(v.guest)v.guest.root.visible=false;
    if(v.open){v.root.rotation.z=1.37;v.root.position.y+=.12;}
    if(!silent){burst.fire(v);vehicleCrash(1,false,0);w.mapChanged?.();}
    if(v===current)notify('车辆已报废 · 按 F 下车');
  });
  function damage(v,x,z,weight,yaw) {
    if(v.tank)return;
    // One impact can touch a wall, a planter and a car in the same substep.
    if((v.wearHitAt??-Infinity)+.45>lastTick)return;
    const hit=applyWear(v,x,z,weight,yaw);
    if(!hit)return;
    v.wearHitAt=lastTick;
    w.mapChanged?.();
    if(!hit.wrecked){
      if(hit.warning&&v===current)notify('车身严重受损 · 请减速停车',2);
      return;
    }
    disconnect(v);
    const recover=v.recoverTip?.route;
    if(recover){v.wreckRoute=recover;v.recoverTip=null;unlink(v,recover.route);}
    if(v.traffic){
      const state=v.traffic;
      unlink(v,state.route);
      if(v.localState)v.wreckRoute=state;
      v.traffic=null;
      if(v.owner){v.owner.riding=null;v.owner.root.visible=false;}
    }
    if(v===current){
      P.vx=P.vz=P.speed=0;
      P.braking=false;v.cruise=0;
      notify('车辆已报废 · 按 F 下车');
    }
  }
  function hitBarrier(v,dx,dz,speed) {
    const d=Math.hypot(dx,dz);
    if(!v||!d||!Number.isFinite(speed)||Math.abs(speed)<2.9||v.wrecked||
      (v.barrierWearAt??-Infinity)+.46>lastTick)return;
    v.barrierWearAt=lastTick;
    damage(v,dx/d,dz/d,Math.abs(speed),P.yaw);
  }
  function trafficFooting(v,roll,dir,striker) {
    const q=v.root.position,yaw=v.root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw);
    const {width,shift}=rolledBody(v,roll),depth=hulls[v.kind][1];
    const y=w.bridgeHeight(q.x,q.z,q.y);
    const layer=w.parkingAt?.(q.x,q.z,q.y);
    const inside=(x,z,r=.29)=>{
      const level=w.bridgeHeight(x,z,q.y);
      return Math.abs(level-y)<.27&&layer===w.parkingAt?.(x,z,level)&&
        !w.solid(x,z,r,false,level)&&(w.lake(x,z)==null||w.deck(x,z,level)!=null);
    };
    for(const u of [shift-width,shift,shift+width])for(const b of [0,-depth*.81,depth*.81]){
      const x=q.x+u*c+b*s,z=q.z-u*s+b*c;
      if(!inside(x,z,.065))return;
    }
    if(separation(v,q.x,q.z,q.y,yaw,striker,null,null,null,roll))return;
    if(v!==current&&!v.traffic)return {x:q.x,y,z:q.z};
    for(const [u,b] of [[dir*(width+Math.abs(shift)+.56),0],[dir*(width+Math.abs(shift)+.62),-.9],
      [0,-(depth+.8)],[0,depth+.8],[-dir*(width+Math.abs(shift)+.62),0]]){
      const a=q.x+u*c+b*s,z=q.z-u*s+b*c;
      if(!inside(a,z)||findFootCar(list,a,z,y,.31,v,a,z,false))continue;
      return {x:a,z,y:w.bridgeHeight(a,z,q.y),yaw};
    }
  }
  function rightVehicle(v) {
    v.tip=null;
    v.fallen=false;
    v.root.rotation.x=0;
    v.root.rotation.z=0;
    v.lean=0;v.steer=0;
  }
  function beginTip(v,side,striker) {
    if(!tippingKinds.has(v.kind)||v.wrecked||v.tip||v.fallen||v===P.board?.v)return false;
    const roll=side*(v.kind==='skate'?1.2:1.40);
    const safe=trafficFooting(v,roll,side,striker);
    if(!safe)return false;
    if(v===current){
      if(P.passenger||P.board)return false;
      leave();
      Object.assign(P,{x:safe.x,z:safe.z,y:safe.y,vy:0,vx:0,vz:0,air:false});
    }
    if(v.traffic) {
      const route=v.traffic;
      v.traffic=null;
      v.recoverTip={route,wait:13};
      const rider=v.owner;
      if(rider){
        rider.riding=null;
        rider.root.position.set(safe.x,safe.y+.055,safe.z);
        rider.root.rotation.set(0,safe.yaw,0);
        rider.pose(0,false,false,{},lastTick);
      }
    }
    disconnect(v);
    resetTrick(v);
    v.tip={age:0,roll,at:v.root.rotation.z,seconds:.42};
    return true;
  }
  function animateCrash(v,dt) {
    if(v.tip) {
      const p=v.tip,u=Math.min(1,(p.age+=dt)/p.seconds);
      v.root.rotation.z=T.MathUtils.lerp(p.at,p.roll,T.MathUtils.smoothstep(u,0,1));
      if(u===1){v.fallen=true;v.tip=null;}
    }
    if(v.bodyBounce){
      v.bodyBounce*=Math.exp(-dt*11);
      if(Math.abs(v.bodyBounce)<.001) v.bodyBounce=0;
      if(!v.tip&&!v.fallen&&v!==current)v.root.rotation.z=v.bodyBounce;
    }
    const pending=v.recoverTip;
    if(!pending)return;
    pending.wait-=dt;
    if(v.owner){const a=v.owner.root;
      a.visible=!v.traffic&&Math.hypot(P.x-a.position.x,P.z-a.position.z)<48;
    }
    if(!v.fallen||v===current||P.board?.v===v||pending.wait>0)return;
    if(v.localState&&Math.hypot(P.x-v.root.position.x,P.z-v.root.position.z)<145)return;
    const p=pending.route.route.sample(pending.route.s),y=w.bridgeHeight(p.x,p.z)+.055;
    if(Math.hypot(p.x-P.x,p.z-P.z)<4.2||w.solid(p.x,p.z,.52,false,y)||
       separation(v,p.x,p.z,y,p.yaw,null,null,null,null,0)){
      pending.wait=1;return;
    }
    rightVehicle(v);
    v.root.position.set(p.x,y,p.z);
    v.root.rotation.y=p.yaw;
    v.traffic=pending.route;
    v.traffic.now=0;
    v.recoverTip=null;
    if(v.owner)v.owner.riding=v;
  }
  function spark(x,y,z,nx,nz,force,light,concrete=false) {
    if(Math.hypot(x-P.x,z-P.z)>48)return;
    const i=impacts.findIndex(p=>!p||!p.group.visible), idx=i<0?0:i;
    let e=impacts[idx];
    if(!e){
      const g=group(scene);
      const items=Array.from({length:8},(_,j)=>{
        const m=box(g,j<4?0xffca66:0x988d7a,0,0,0,.055,.042,.16);
        m.castShadow=false;return m;
      });
      e=impacts[idx]={group:g,items,speeds:new Float32Array(24)};
    }
    Object.assign(e,{age:0,life:concrete?.44:light?.36:.27,concrete});
    e.group.visible=true;
    e.group.position.set(x,y,z);
    for(let j=0;j<e.items.length;j++){
      const m=e.items[j],spread=j*.78+force*1.3,acc=(1.1+force*3.1)*(j<4?1:.52);
      m.position.set(0,0,0);
      m.material=mat(concrete?(j<2?0xffc676:j<5?0xe2d5bf:0xb4a898):(j<4?0xffca66:0x988d7a));
      e.speeds[j*3]=acc*(Math.sin(spread)*.48+nx*.25);
      e.speeds[j*3+1]=.85+force*1.85+(j%4)*.23;
      e.speeds[j*3+2]=acc*(Math.cos(spread)*.48+nz*.25);
      m.rotation.y=spread;
      m.scale.set(.038,.037,j<4 ? .155:.11);
    }
  }
  function stepImpacts(dt) {
    for(const e of impacts)if(e?.group.visible){
      e.age+=dt;
      if(e.age>=e.life){e.group.visible=false;continue;}
      const k=e.age,q=1-k/e.life;
      e.items.forEach((m,j)=>{
        const i=j*3;
        m.position.set(k*e.speeds[i],k*e.speeds[i+1]-k*k*4.8,k*e.speeds[i+2]);
        m.scale.set((e.concrete&&j>=2?.072:.045)*q,.035*q+.004,(j<4 ? .153:.105)*q);
      });
    }
  }
  function hitVehicles(v,b,px,pz,speed,yaw) {
    const p=b.root.position, len=Math.max(.001,Math.hypot(p.x-px,p.z-pz));
    const dx=(p.x-px)/len,dz=(p.z-pz)/len;
    const bv=b===current&&!P.passenger?P.speed:b.traffic?.now||0,ay=b.root.rotation.y;
    const closing=(speed*Math.sin(yaw)-bv*Math.sin(ay))*dx+(speed*Math.cos(yaw)-bv*Math.cos(ay))*dz;
    if(closing<.88||!Number.isFinite(closing))return;
    const last=v.lastCrash, other=b.lastCrash;
    if((last?.vehicle===b&&lastTick-last.t<.38)||(other?.vehicle===v&&lastTick-other.t<.38))return;
    v.lastCrash={vehicle:b,t:lastTick};b.lastCrash={vehicle:v,t:lastTick};
    const force=clamp((closing-.85)/11,.05,1);
    const distance=Math.hypot(P.x-(p.x+px)/2,P.z-(p.z+pz)/2)+Math.abs(P.y-p.y)*4;
    const light=tippingKinds.has(v.kind)||tippingKinds.has(b.kind);
    vehicleCrash(force,light,distance);
    const reach=(vehicle,a)=>{
      const [half,front]=hulls[vehicle.kind]||hulls.cycle, c=Math.cos(a),s=Math.sin(a);
      return half*Math.abs(dx*c-dz*s)+front*Math.abs(dx*s+dz*c);
    };
    const edge=(reach(v,yaw)-reach(b,ay))*.5;
    spark((p.x+px)*.5+edge*dx,Math.min(p.y,v.root.position.y)+.41,(p.z+pz)*.5+edge*dz,dx,dz,force,light);
    const direction=Math.sign(-dx*Math.cos(ay)+dz*Math.sin(ay))||1;
    const attacker=(hulls[v.kind]||hulls.cycle)[2], defender=(hulls[b.kind]||hulls.cycle)[2];
    const side=Math.sign(dx*Math.cos(yaw)-dz*Math.sin(yaw))||-direction;
    damage(v,dx,dz,closing*Math.min(1,Math.sqrt(defender/attacker)),yaw);
    damage(b,-dx,-dz,closing*Math.min(1,Math.sqrt(attacker/defender)),ay);
    if(!b.fallen&&!b.tip)b.bodyBounce=-direction*force*.042;
    if(!v.fallen&&!v.tip)v.bodyBounce=side*force*.035;
    const tipOther=closing>=4.15&&closing*Math.sqrt(attacker/defender)>=7.8&&beginTip(b,direction,overrun(v,b,speed)?v:null);
    const tipSelf=!tipOther&&closing>=6.3&&closing*Math.sqrt(defender/attacker)>=9&&beginTip(v,side);
    if(tipOther&&v===current)notify(b.name+'侧倒了 · 停稳后下车，靠近按 F 扶正',1.8);
    if(tipSelf&&!v.traffic&&distance<3.5)notify(v.name+'已侧倒 · 靠近按 F 扶正',1.8);
  }

  function hitPlanter(v,hit,speed,yaw) {
    const closing=planterImpact(hit,speed,yaw);
    if(!closing||v.wrecked||(v.planterImpactAt??-Infinity)+.38>lastTick)return;
    v.planterImpactAt=lastTick;
    const force=clamp((closing-.60)/10,.07,1), light=tippingKinds.has(v.kind);
    const dist=Math.hypot(P.x-hit.x,P.z-hit.z)+Math.abs(P.y-hit.y)*4;
    vehicleCrash(force,light,dist);
    spark(hit.x,hit.y,hit.z,hit.nx,hit.nz,force,light,true);
    if(closing>=2.9)damage(v,-hit.nx,-hit.nz,closing,yaw);
    if(!v.fallen&&!v.tip)v.bodyBounce=Math.sign(hit.nx*Math.cos(yaw)-hit.nz*Math.sin(yaw)||1)*force*.038;
  }

  function blockPostMove(v,x,z,yaw,speed,previousYaw){
    if(!v||v.flying||P.passenger)return false;
    const hit=planterContact(w.postsNear?.(x,z),v,x,z,P.y+.055,yaw,P.x,P.z,previousYaw);
    if(!hit)return false;
    // Resolve against the closest face of the vehicle, including diagonal impacts.
    const [px,pz]=hit.planter.pose,c=Math.cos(yaw),s=Math.sin(yaw);
    const [half,end]=hulls[v.kind],dx=px-P.x,dz=pz-P.z;
    const side=c*dx-s*dz,along=s*dx+c*dz;
    const u=clamp(side,-half,half)-side,f=clamp(along,-end,end)-along;
    const len=Math.hypot(u,f);
    if(len>.001){hit.nx=(c*u+s*f)/len;hit.nz=(c*f-s*u)/len;}
    const closing=planterImpact(hit,speed,yaw);
    hitPlanter(v,hit,speed,yaw);
    if(!v.wrecked&&closing>.85){
      const push=Math.min(8,closing*.42);
      v.recoil={x:hit.nx*push+.56*(speed*s+closing*hit.nx),
        z:hit.nz*push+.56*(speed*c+closing*hit.nz),time:.65};
      resolveBounce(v,v.recoil,yaw);
    }else P.speed*=-.16;
    return true;
  }
  function blockPlanterMove(v,x,z,yaw,speed,previousYaw=v?.root.rotation.y) {
    if(!v) return false;
    const q=v.root.position, ours=v===current && !P.passenger;
    const y=v.afloat?q.y:w.bridgeHeight(x,z,q.y)+.055;
    const planter=planterContact(w.planters,v,x,z,y,yaw,ours?P.x:q.x,ours?P.z:q.z,previousYaw);
    if(!planter)return false;
    hitPlanter(v,planter,speed,yaw);
    if(ours)resolveBounce(v,vehicleRebound(planter,speed,yaw,0,0),yaw);
    return true;
  }

  function resolveBounce(v,k,yaw){
    if(!k||v.wrecked){if(!v.recoil)P.speed*=-.17;return}
    const s=Math.sin(yaw),c=Math.cos(yaw);
    P.speed=k.x*s+k.z*c;
    v.recoil={x:k.x-P.speed*s,z:k.z-P.speed*c,time:.6};
    v.recoilAt=lastTick;
  }
  function overrun(v,b,speed){
    return v===current&&!P.passenger&&!v.wrecked&&['sedan','suv','truck'].includes(v.kind)&&
      tippingKinds.has(b.kind)&&!b.charging&&b!==P.board?.v&&Math.abs(speed)>=8;
  }
  function blockVehicleMove(v,x,z,yaw,speed,previousYaw=v?.root.rotation.y) {
    if(!v) return false;
    const q=v.root.position, ours=v===current && !P.passenger, px=ours?P.x:q.x, pz=ours?P.z:q.z;
    const y=v.afloat?q.y:w.bridgeHeight(x,z,q.y)+.055;
    // Ignore only a scooter already under this car until it clears the back axle.
    if(v.overBikes)for(const bike of v.overBikes){
      const b=bike.root.position;
      if(!bike.tip&&!bike.fallen||Math.hypot(b.x-px,b.z-pz)>4.9)v.overBikes.delete(bike);
    }
    const hit=separation(v,x,z,y,yaw,null,px,pz,previousYaw);
    if(!hit) return false;
    if(ours&&v.tank&&!hit.tank&&Math.abs(speed)>.1){
      w.vehicleHits.crush(hit);v.crossedAt=lastTick;P.speed*=.94;
      return !!separation(v,x,z,y,yaw,null,px,pz,previousYaw);
    }
    const ay=hit.root.rotation.y, p=hit.root.position;
    const normal=vehicleContactNormal(x,z,yaw,hulls[v.kind]||hulls.cycle,p.x,p.z,ay,hulls[hit.kind]||hulls.cycle);
    const recoil=vehicleRebound(normal,speed,yaw,hit.traffic?.now??0,ay);
    const lightContact=overrun(v,hit,speed);
    if(Math.abs(speed)>.8)hitVehicles(v,hit,px,pz,speed,yaw);
    if(lightContact&&!v.wrecked&&(hit.tip||hit.fallen)){
      (v.overBikes??=new Set()).add(hit);
      P.speed*=hulls[v.kind][2]/(hulls[v.kind][2]+hulls[hit.kind][2]*.75);
      v.crossedAt=lastTick;
      return blockVehicleMove(v,x,z,yaw,P.speed,previousYaw);
    }
    if(ours) {
      if(!v.wrecked&&!v.tip&&!v.fallen&&recoil){
        // Project retained tangential motion onto the drive axis. The rest
        // slides sideways and recoils independently of throttle.
        const sx=Math.sin(yaw),sz=Math.cos(yaw),n=normal.nx*sx+normal.nz*sz;
        P.speed=recoil.x*sx+recoil.z*sz;
        v.recoilAt=lastTick;
        v.recoil={x:recoil.x-P.speed*sx,z:recoil.z-P.speed*sz,time:.74};
      }else if(!v.recoil){P.speed=0;}
    }
    // Parked props may yield a small amount along the opposite contact normal,
    // but never move into a road edge, stone planter, different layer or car.
    if(!v.tip&&!hit.tip&&!hit.fallen&&!hit.wrecked&&!hit.traffic && hit!==current && hit!==P.board?.v && recoil && Math.abs(speed)>.9) {
      const p=hit.root.position, a=hit.root.rotation.y, shape=hulls[hit.kind]||hulls.cycle;
      const {nx,nz}=normal;
      const weight=Math.min(1.35,(hulls[v.kind]||hulls.cycle)[2]/shape[2]);
      const d=Math.min(.24, Math.abs(speed)*.020*weight);
      const u=p.x-d*nx,b=p.z-d*nz,h=w.bridgeHeight(u,b,p.y)+.055;
      const old=w.parkingAt?.(p.x,p.z,p.y);
      const foot=t=>!w.solid(u+Math.sin(a)*t,b+Math.cos(a)*t,shape[0],false,h);
      if(Math.abs(h-p.y)<.22 && old===w.parkingAt?.(u,b,h) &&
        (w.lake(u,b)==null || w.deck(u,b)!=null) && foot(0) && foot(shape[1]-.34) && foot(-shape[1]+.34) &&
        !planterContact(w.planters,hit,u,b,h,a,p.x,p.z,a) &&
        !actors.some(actor=>actor.owner&&actor.root.visible&&!actor.riding&&carBlockedByFoot(hit,u,b,h,a,actor.root.position)) &&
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
    v.skateMotion=null;
    v.rig.position.y=0;
    v.rig.rotation.set(0,0,0);
  }
  function trick(flip=false) {
    const v=current;
    if(v?.kind!=='skate'||P.board||P.braking||P.air||P.swim||P.flying||
        v.trick||Math.abs(P.speed)<1.2) return false;
    if(w.ramp(P.x,P.z,P.y)||w.below?.(P)) return false;
    v.trick={age:0,duration:flip ? .76 : .68,flip};
    return true;
  }
  function animateSkate(v,dt,forward,stop){
    if(!v.rig)return;
    const m=v.skateMotion??={phase:0,push:0,carve:0,preload:0,tuck:0,land:0,clear:0};
    m.carve=T.MathUtils.damp(m.carve,-v.steer*Math.min(1,Math.abs(P.speed)*.47),10,dt);
    if(!v.trick){
      // Finish a push before returning to the two-foot coast stance.
      const push=forward>.3&&!stop&&P.speed>=-.2&&(P.speed<v.max-.22||m.phase>0);
      if(m.phase>0||push){
        m.phase+=dt*(1.28+.37*Math.min(1,Math.max(0,P.speed)/6));
        if(m.phase>=1)m.phase=0;
      }
      const p=m.phase, rise=T.MathUtils.smoothstep(p,.03,.26), home=T.MathUtils.smoothstep(p,.68,.97);
      m.push=rise*(1-home);
      m.preload=m.land=m.tuck=m.clear=0;
      v.rig.position.y=0;
      v.rig.rotation.set(0,0,0);
      return;
    }
    const q=v.trick,p=Math.min(1,(q.age+=dt)/q.duration);
    const air=T.MathUtils.clamp((p-.22)/.57,0,1);
    const bell=Math.sin(Math.PI*air);
    m.push=T.MathUtils.damp(m.push,0,20,dt);m.phase=0;
    m.preload=T.MathUtils.smoothstep(p,0,.19)*(1-T.MathUtils.smoothstep(p,.22,.36));
    m.tuck=bell;
    m.land=T.MathUtils.smoothstep(p,.74,.85)*(1-T.MathUtils.smoothstep(p,.85,1));
    m.clear=q.flip ? bell*.16 : bell*.021;
    const deckPitch=(-.27*Math.sin(T.MathUtils.clamp((p-.15)/.40,0,1)*Math.PI))+
      .09*Math.sin(T.MathUtils.clamp((p-.57)/.22,0,1)*Math.PI);
    v.rig.rotation.x=deckPitch;
    v.rig.rotation.z=q.flip?Math.PI*2*T.MathUtils.smoothstep(air,.12,.88):0;
    const tail=Math.max(0,Math.sin(-deckPitch)*.29-.04);
    v.rig.position.y=Math.max((q.flip?.43:.34)*bell,tail);
    if(!q.popped&&p>=.22){q.popped=true;tone(325,126,0,.055,.105);}
    if(!q.landed&&p>=.79){
      q.landed=true;
      v.trickCount=(v.trickCount||0)+1;
      notify(q.flip?'翻板 · 安全落地':'小跳 · 安全落地',.95);
      tone(185,73,0,.083,.072);
    }
    if(p>=1){
      v.trick=null;
      v.rig.position.y=0;
      v.rig.rotation.set(0,0,0);
    }
  }

  function drive(dt, forward = 0, turn = 0, fast = false, stop = false) {
    if (!current || !Number.isFinite(dt) || dt <= 0) return 0;
    if(P.air&&!current.afloat&&!current.wrecked)return 0;
    if(current.wrecked){P.speed=0;P.braking=false;return 0;}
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

    const brakingNow=stop||forward*P.speed<-.8;
    v.brakingLights=brakingNow;
    if(brakingNow&&!v.brakeCue&&Math.abs(P.speed)>1.5) {
      brakeSound(v.kind,Math.abs(P.speed));
      v.brakeCue=true;
    } else if(!brakingNow) v.brakeCue=false;
    if (v.charging && (Math.abs(P.speed) > .05 || (forward && !stop))) disconnect(v);
    const motor=!twoWheels;
    // Stable reference for the lens even when Shift changes the target speed.
    const scale=skate ? 1 : (bike||ev||v.kind==='parcel') ? .91 : motor ? .935*.80 : .80;
    v.driveLimit=v.max*scale;
    let speed=(fast||bike||skate)?v.driveLimit:v.normal*scale;
    if ((ev || v.electricCar) && v.energy <= 0) speed = 1.35;
    if(v.afloat)speed*=.71;
    if(v.flatRear)speed*=v.flatRear===1?.53:.22;
    if(v.flatFront){
      const grip=Math.min(1,Math.abs(P.speed)/8);
      turn=turn*.62+grip*(.34*Math.sin(lastTick*6.4)+.19*Math.sin(lastTick*10.3))*v.flatFront;
      speed*=.82;
    }
    const reverse = reverseLimit[v.kind] || 3;
    const target = stop ? 0 : forward * (forward < 0 ? Math.min(reverse, speed) : speed);
    // Player input controls braking. Autonomous drivers still yield in advanceTraffic.
    let rate = P.braking
      ? 36
      : stop
        ? Math.max(16,v.max*.62)
        : !forward
          ? 2.1
          : target * P.speed < 0
            ? 9
            : v.accel;
    // Ease into torque, taper near cruising speed and relax the chase camera on lift-off.
    const power=motor&&forward>0&&!P.braking&&!stop&&P.speed>=0&&target>P.speed;
    v.thrust=T.MathUtils.damp(v.thrust||0,power?1:0,power?6:12,dt);
    if(power)rate*= (.44+.56*v.thrust)*(1-.4*(P.speed/Math.max(1,target))**2);
    if(forward>0&&target>P.speed&&P.speed>=0)rate*=bike||ev||v.kind==='parcel'?.82:.66;
    const gain=power?Math.min(rate,(target-P.speed)/dt)/Math.max(1,v.accel):0;
    v.surge=T.MathUtils.damp(v.surge||0,gain,5,dt);
    const pedalBlend=v.recoil?.time>0 ? .20 : 1;
    P.speed += clamp(target - P.speed, -dt * rate, dt * rate) * pedalBlend;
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
    const omega = v.tank ? -turn*(1.16-Math.min(.59,Math.abs(P.speed)*.032)) : (P.speed * Math.tan(v.steer)) / v.base;
    v.lean = T.MathUtils.damp(
      v.lean,
      twoWheels && turn ? -clamp(Math.atan((P.speed * omega) / 9.81) * .14, -.105, .105) : 0,
      twoWheels ? (turn ? 5.4 : 10) : 7,
      dt,
    );
    if(skate)animateSkate(v,dt,forward,stop);
    return Number.isFinite(omega) ? omega * dt : 0;
  }
  function rideMotion(dt) {
    let dx=P.speed*Math.sin(P.yaw)*dt,dz=P.speed*Math.cos(P.yaw)*dt;
    const bump=!P.passenger&&!current?.wrecked&&current?.recoil;
    if(bump){
      const elapsed=Math.min(dt,bump.time), fade=Math.exp(-3.15*elapsed);
      const integral=(1-fade)/3.15;
      dx+=bump.x*integral; dz+=bump.z*integral;
      bump.x*=fade; bump.z*=fade; bump.time-=elapsed;
      if(bump.time<=0) current.recoil=null;
    }
    return [dx,dz];
  }
  function clearRecoil() { if(current)current.recoil=null; }
  function blockRecoilFoot(x,z,yaw) {
    if(!current?.recoil)return false;
    const y=w.bridgeHeight(x,z,current.root.position.y)+.055;
    return actors.some(p=>p.owner&&p.root.visible&&!p.riding&&carBlockedByFoot(current,x,z,y,yaw,p.root.position));
  }
  function sync(d, draw) {
    let v = current;
    if (!v || P.passenger) return;
    if ((v.kind === 'ev' || v.electricCar) && !v.charging)
      v.energy = Math.max(0, v.energy - Math.abs(d) * (v.electricCar ? .002 : .011));
    animate(v, d);
    if (draw) {
      const sx = Math.sin(P.yaw) * v.base * 0.5,
        sz = Math.cos(P.yaw) * v.base * 0.5;
      const h = (x, z) => w.bridgeHeight(x, z, P.y);
      const pitch = v.afloat ? -.034*Math.min(1,P.speed/12) : clamp(Math.atan2(h(P.x - sx, P.z - sz) - h(P.x + sx, P.z + sz), v.base), -0.26, 0.26);
      const crossed=lastTick-(v.crossedAt??-Infinity);
      const bump=crossed<.38?.076*Math.sin(Math.PI*crossed/.38)**2:0;
      v.root.position.set(P.x, P.y + 0.055+bump-(v.compression||0), P.z);
      if (w.lake(P.x, P.z) == null && !w.ramp(P.x, P.z, P.y)) {
        v.bank ??= new T.Vector3();
        v.bank.copy(v.root.position);
        v.bankYaw = P.yaw;
      }
      v.root.rotation.set(P.air?clamp(-Math.atan2(P.vy*Math.sign(P.speed),Math.max(1,Math.abs(P.speed))),-.4,.4):pitch, P.yaw, v.lean+(v.bodyBounce||0), 'YXZ');
    }
  }
  function horn(t) {
    if (!current || current.kind==='skate' || P.passenger || t - lastHorn < 0.48) return;
    lastHorn = t;
    hornSound(current.kind);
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
  const point={}, gateDriver={ride:true,x:0,y:0,z:0,yaw:0};
  let lastNpcHorn=-Infinity;
  function clearJam(state) {
    if(state.jam){state.episodes=(state.episodes??0)+1;state.jam=null;}
  }
  function obstruction(v,a,y,pedestrians,nearGate,strict=false) {
    const q=v.root.position;
    if(nearGate&&!gatePassage(w,Object.assign(gateDriver,{x:q.x,y:q.y,z:q.z,yaw:a.yaw}),a.x,a.z,v))
      return {kind:'wall'};
    if(v!==current&&P.carTop?.v!==v&&!P.ride&&!P.flying&&!P.board&&!P.swim&&
       carBlockedByFoot(v,a.x,a.z,y+.055,a.yaw,P))return {kind:'player'};
    const others=separation(v,a.x,a.z,y+.055,a.yaw,null,...(strict?[]:[q.x,q.z,v.root.rotation.y]));
    if(others)return {kind:'vehicle',object:others};
    const planter=planterContact(w.postsNear?.(a.x,a.z),v,a.x,a.z,y+.055,a.yaw,q.x,q.z,strict?null:v.root.rotation.y)||planterContact(w.planters,v,a.x,a.z,y+.055,a.yaw,q.x,q.z,strict?null:v.root.rotation.y);
    if(planter)return {kind:'wall',planter};
    const foot=pedestrians.find(p=>carBlockedByFoot(v,a.x,a.z,y+.055,a.yaw,p.root.position));
    return foot?{kind:'foot',object:foot}:null;
  }
  function chooseBypass(v,state,sides,pedestrians,block){
    const {route,s}=state, shape=hulls[v.kind];
    if(route.door||state.plan)return;
    const threat=block.object?.root?.position;
    const origin=route.sample(s,{});
    const ahead=threat?(threat.x-origin.x)*Math.sin(origin.yaw)+(threat.z-origin.z)*Math.cos(origin.yaw):0;
    const obstacle=hulls[block.object?.kind];
    const ramp=Math.max(4.2,shape[1]*1.78);
    const length=Math.max(ramp*2+2.5,ahead+shape[1]+(obstacle?.[1]??.36)+ramp+1.1);
    if(length>26||s+length>route.length-.9)return;
    for(const side of sides)for(const spare of [.32,.62]){
      const pass={start:s,side:side*(shape[0]+(obstacle?.[0]??.36)+spare),length,ramp};
      let ok=true;
      for(let u=.36;u<=length+.2;u+=.40){
        const a=trafficOffsetPose(route,s+Math.min(length,u),pass),y=w.bridgeHeight(a.x,a.z);
        if(a.turning||!clearOfBeds(w,a.x,a.z,a.yaw,shape[0]+.14,shape[1]+.2,y)||w.gates.some(([x,z])=>Math.hypot(x-a.x,z-a.z)<22)||!streets.clear(a,v.kind)||
          obstruction(v,a,y,pedestrians,false,true)){ok=false;break;}
      }
      if(ok)return pass;
    }
  }
  function urgeYield(v,p,t){
    const owner=p?.owner;
    if(!owner||owner.role||owner.reaction||owner.down>t||owner.dodge>t)return false;
    const q=p.root.position,c=Math.cos(v.root.rotation.y),s=Math.sin(v.root.rotation.y);
    const side=(q.x-v.root.position.x)*c-(q.z-v.root.position.z)*s<0?-1:1;
    for(const f of [side,-side]){
      const tx=q.x+c*f*1.85,tz=q.z-s*f*1.85;
      if(!dry(tx,tz)||Math.abs(w.bridgeHeight(tx,tz,q.y)-q.y)>.39||
        findFootCar(list,tx,tz,q.y,.34)||w.gates.some(([x,z])=>Math.hypot(x-tx,z-tz)<22))continue;
      Object.assign(owner,{dodge:t+2.1,tx,tz,fx:q.x,fz:q.z,dx:0,dz:0});
      return true;
    }
    return false;
  }
  // Low-speed courtesy shove is purely lateral and only on a checked,
  // walkable side. The vehicle still stops short of the avatar.
  function moveStandingPlayerAside(v,t){
    if(P.ride||P.flying||P.board||P.swim||P.air||P.seat||P.climb||P.shove?.until>t||
      Math.hypot(P.vx??0,P.vz??0)>.24)return false;
    const q=v.root.position,y=P.y,c=Math.cos(v.root.rotation.y),s=Math.sin(v.root.rotation.y);
    const dx=P.x-q.x,dz=P.z-q.z,front=dx*s+dz*c,lateral=dx*c-dz*s;
    const [width,end]=hulls[v.kind];
    if(front<end+.29||front>end+.73||Math.abs(lateral)>width+.32||Math.abs(q.y-y)>.36)return false;
    const preferred=lateral<0?-1:1;
    for(const direction of [preferred,-preferred]){
      const a=direction*c,b=-direction*s,distance=width+direction*-lateral+.64;
      let safe=true;
      for(let i=1;i<=9;i++){
        const d=distance*i/9,x=P.x+a*d,z=P.z+b*d,h=w.bridgeHeight(x,z,y);
        if(Math.abs(h-y)>.27||w.solid(x,z,.34,false,y)||w.ramp(x,z,y)||
          (w.lake(x,z)!=null&&w.deck(x,z,h)==null)||findFootCar(list,x,z,y,.32,v)){
          safe=false;break;
        }
      }
      if(!safe)continue;
      const seconds=.62;
      P.shove={x:a*distance/seconds,z:b*distance/seconds,until:t+seconds};
      return true;
    }
    return false;
  }
  function waitInTraffic(v,state,block,dt,t,pedestrians,nearGate){
    if(!block||!['vehicle','foot','player'].includes(block.kind)){clearJam(state);return;}
    const key=block.object??block.kind;
    if(state.jam?.key!==key){
      clearJam(state);
      state.jam={key,age:0,attempt:0,hornAt:0,behavior:jamTiming((state.variant??0)*41+(v.driverIndex??0),state.episodes??0)};
    }
    const jam=state.jam,b=jam.behavior;
    jam.age+=dt;
    const q=v.root.position, distance=Math.hypot(P.x-q.x,P.z-q.z);
    if(jam.age>=b.horn&&t>=jam.hornAt&&t-lastNpcHorn>=.65&&distance<31&&Math.abs(P.y-q.y)<4){
      const sound=v.kind==='cycle'?'hornBike':v.kind==='ev'||v.kind==='parcel'?'hornEv':v.kind==='truck'?'hornTruck':'hornCar';
      cue(sound,Math.max(.18,.53*(1-distance/36)));
      lastNpcHorn=t;
      jam.hornAt=t+b.repeat;
    }
    if(jam.age<(block.kind==='vehicle'?1.05:b.act)||t<jam.attempt||nearGate||state.bypass)return;
    jam.attempt=t+1.65+(state.variant??0)*.19;
    const request=()=>{
      if(block.kind==='foot')return urgeYield(v,block.object,t);
      return block.kind==='player'&&!P.ride&&!P.air&&!P.board&&!P.seat&&Math.hypot(P.vx??0,P.vz??0)<.24;
    };
    if(b.preferYield&&request()){
      state.yieldUntil=t+(block.kind==='player'?10.4:2.4);state.yieldKind=block.kind;
      return;
    }
    const pass=chooseBypass(v,state,[-1],pedestrians,block);
    if(pass){
      state.bypass=pass;state.yieldUntil=0;
      clearJam(state);return;
    }
    if(request())state.yieldUntil=t+(block.kind==='player'?10.4:2.4);state.yieldKind=block.kind;
  }
  function advanceTraffic(v, dt, t, contact) {
    const q=v.root.position, state=v.traffic, {route}=state, shape=hulls[v.kind];
    const turn=route.sample(state.s,point).turning;
    const pass=state.bypass;
    // A late arrival at the corner can already be touching the lead car.
    // Ease back only on a checked, clear piece of the same route.
    if(state.crossLimit<-.9&&!pass&&!turn&&!route.door&&state.s>.2&&state.stopped>.22){
      const back=state.s-Math.min(.1,dt*1.35);
      const a=route.sample(back,{}),y=w.bridgeHeight(a.x,a.z);
      const nearby=actors.filter(p=>p.owner&&p.root.visible&&!p.riding);
      if(!a.turning&&streets.safe(route,back,v.kind)&&Math.abs(y+.055-q.y)<.2&&
         !obstruction(v,a,y,nearby,true)){
        animate(v,back-state.s);state.s=back;state.now=0;
        q.set(a.x,y+.055,a.z);v.root.rotation.y=a.yaw;
        return 0;
      }
    }
    if(state.recoil){
      const kick=state.recoil;
      const d=Math.min(.125,kick.speed*dt);
      const back=state.s-d;
      const a=back>=0&&route.sample(back,point), y=a&&w.bridgeHeight(a.x,a.z);
      const nearby=actors.filter(p=>p.owner&&p.root.visible&&!p.riding&&Math.abs(p.root.position.x-q.x)<8&&Math.abs(p.root.position.z-q.z)<8);
      const safe=a&&!a.turning&&streets.safe(route,back,v.kind)&&Math.abs(y+.055-q.y)<.21&&
        !obstruction(v,a,y,nearby,true);
      kick.time-=dt;kick.speed*=Math.exp(-6.4*dt);
      if(!safe||kick.time<=0||kick.speed<.10)state.recoil=null;
      if(safe){
        state.s=back;state.now=0;
        q.set(a.x,y+.055,a.z);v.root.rotation.y=a.yaw;
        animate(v,-d);
        return 0; // Recoil is not progress along the autonomous route.
      }
    }
    let cap=Infinity, desired=state.speed*(turn ? .70 : 1)*(v.flatRear?.42:1)*(v.flatFront?.66:1), queued=null;
    if(pass)desired=Math.min(desired,2.15);
    if(state.crossLeader){
      cap=Math.max(0,state.crossLimit);
      desired=Math.min(desired,Math.sqrt(8*cap));
    }

    for(const other of pass?[]:route.vehicles){
      if(other===v||other.traffic?.route!==route) continue;
      const delta=other.traffic.s-state.s;
      if(delta<0||delta>45)continue;
      if(other.traffic.bypass)continue;
      const limit=followLimit(delta-shape[1]-hulls[other.kind][1],other.traffic.now,desired);
      if(limit.step<cap&&other.traffic.now<.2)queued={kind:'vehicle',object:other};
      cap=Math.min(cap,limit.step);
      desired=limit.speed;
    }
    const door=route.door;
    if(door){
      const d=Math.abs(q.z-door.cz);
      if(d<(door.car?11:6))door.hold=.52;
      desired=Math.min(desired,(door.car?2.8:2.1)+Math.max(0,d-4)*.34);
    }
    if(!pass&&state.plan==null&&t>=state.scan){
      state.scan=t+.32;
      const d=streets.ahead(route,state.s,v.kind);
      if(d<7.5){
        if(route.into && d>=route.length-state.s-.52)
          state.plan={at:route.length,...route.into};
        else if(d>1.1)
          state.plan=streets.link(route,state.s+Math.min(3.2,d-.4),v.kind,state.variant)??null;
      } else if(!route.door&&!route.into&&state.distance>=state.branchAt){
        // Seek an alternate street at some intersections, not only at the
        // end of the source line. Each car independently tries other turns.
        state.branchAt=state.distance+11+Math.random()*45;
        const turn=streets.link(route,state.s+3.2,v.kind,state.variant);
        if(turn&&turn.route.id!==route.id)state.plan=turn;
      }
      state.end=state.s+d;
    }
    const end=Math.max(0,(state.plan?.at??state.end??route.length)-state.s);
    if(end<5.4){
      cap=Math.min(cap,end);
      if(!state.plan)desired=Math.min(desired,Math.sqrt(end*5.3));
    }
    // Separate the player from the autonomous lane even when the player is on foot.
    const co=Math.cos(v.root.rotation.y),si=Math.sin(v.root.rotation.y);
    const dx=P.x-q.x,dz=P.z-q.z, ahead=dx*si+dz*co, side=Math.abs(dx*co-dz*si);
    const playerInLane=v!==current&&P.carTop?.v!==v&&!P.ride&&!P.flying&&Math.abs(P.y-q.y)<1.45&&ahead>0&&side<shape[0]+.42;
    if(state.yieldKind==='player'&&!playerInLane){state.yieldUntil=0;state.yieldKind=null;}
    if(state.yieldUntil>t)desired=Math.min(desired,.78);
    // Leave room for a lateral transition before touching a stopped vehicle.
    if(!pass&&!turn&&!state.plan&&!door){
      for(const other of list){
        if(other===v||other.flying||other.traffic?.now>.6||other.traffic?.crossLeader===v)continue;
        const p=other.root.position,ox=p.x-q.x,oz=p.z-q.z;
        if(Math.abs(ox)>16||Math.abs(oz)>16||Math.abs(p.y-q.y)>1.5)continue;
        const along=ox*si+oz*co,across=Math.abs(ox*co-oz*si);
        if(along<=0||along>15)continue;
        const [half,len]=hulls[other.kind],delta=other.root.rotation.y-v.root.rotation.y;
        const wide=Math.abs(Math.sin(delta)),straight=Math.abs(Math.cos(delta));
        if(across>shape[0]+half*straight+len*wide+.16)continue;
        const gap=along-shape[1]-len*straight-half*wide;
        if(gap<0)continue;
        const room=Math.max(0,gap-4.7);
        if(room<=cap){
          cap=room;desired=Math.min(desired,Math.sqrt(8*room));
          if(room<.2)queued={kind:'vehicle',object:other};
        }
      }
    }
    if(!pass&&playerInLane){
      if(ahead-shape[1]-1<=4.35)queued={kind:'player'};
      const gateAhead=!!door||w.gates.some(([x,z])=>Math.hypot(q.x-x,q.z-z)<22);
      const creep=state.yieldUntil>t&&!gateAhead;
      if(creep){
        const space=Math.max(0,ahead-shape[1]-.59);
        cap=Math.min(cap,space);
        desired=Math.min(desired,space*1.8,.78);
        if(space<.115&&moveStandingPlayerAside(v,t))state.yieldUntil=Math.max(state.yieldUntil,t+1);
      }else{
        const limit=followLimit(ahead-shape[1]-1,0,desired);
        cap=Math.min(cap,limit.step);
        desired=limit.speed;
      }
    }
    // Controlled braking gives the traffic a readable gap; swept OBB checks also
    // cover a manually parked car, a cross-lane player, lag, and the U-turn arc.
    state.now+=clamp(desired-state.now,-5.5*dt,2.25*dt);
    let d=Math.min(cap,state.now*dt);
    if(contact&&!pass&&!state.jam&&!(state.yieldUntil>t)&&v.root.visible&&d>0&&contact(v,q.x,q.z,v.root.rotation.y,state.now,t)) d*=.94;
    const steps=Math.max(1,Math.ceil(d/.155));
    let traveled=0;
    const atGate=!!door||w.gates.some(([x,z])=>Math.abs(q.x-x)<24&&Math.abs(q.z-z)<24);
    const pedestrians=actors.filter(p=>p.owner&&p.root.visible&&!p.riding&&
      Math.abs(p.root.position.x-q.x)<(pass?10:22)&&Math.abs(p.root.position.z-q.z)<(pass?10:22));
    let blocked=queued;
    for(let i=0;i<steps&&d>0;i++){
      const segment=d/steps,s=state.s+traveled+segment;
      let a=pass?trafficOffsetPose(route,s,pass):route.sample(s,point);
      // Flat fronts wander with distance, even when traffic is AI-driven. Project
      // from the lane centre so the error stays bounded and stops with the wheel.
      if(v.flatFront&&!pass&&!turn&&!a.turning&&!atGate){
        const phase=s*.87, amplitude=Math.min(.36,.21*v.flatFront);
        const side=amplitude*Math.sin(phase),slip=amplitude*.42*Math.cos(phase);
        const candidate={...a,x:a.x+Math.cos(a.yaw)*side,z:a.z-Math.sin(a.yaw)*side,yaw:a.yaw+slip,slip};
        if(streets.clear(candidate,v.kind)&&!obstruction(v,candidate,w.bridgeHeight(candidate.x,candidate.z),pedestrians,false,true))a=candidate;
      }
      const y=w.bridgeHeight(a.x,a.z);
      const problem=!(pass?streets.clear(a,v.kind):streets.safe(route,s,v.kind))?{kind:'wall'}:obstruction(v,a,y,pedestrians,atGate);
      if(problem){
        if(problem.planter)hitPlanter(v,problem.planter,state.now,a.yaw);
        if(problem.kind==='vehicle'&&!pass&&!atGate&&!turn){
          const other=problem.object,p=other.root.position,ay=other.root.rotation.y;
          const n=vehicleContactNormal(a.x,a.z,a.yaw,shape,p.x,p.z,ay,hulls[other.kind]||hulls.cycle);
          const recoil=vehicleRebound(n,state.now,a.yaw,other===current&&!P.passenger?P.speed:other.traffic?.now??0,ay);
          const rear=recoil&&-(recoil.x*Math.sin(a.yaw)+recoil.z*Math.cos(a.yaw));
          if(rear>.11){
            state.recoil={speed:rear,time:.44};
            if(!v.tip&&!v.fallen)v.bodyBounce=Math.sign(n.nx*Math.cos(a.yaw)-n.nz*Math.sin(a.yaw)||1)*Math.min(.033,rear*.025);
          }
        }
        blocked=problem;state.now=0;break;
      }
      if(!state.turning&&a.turning) state.turns++;
      state.turning=a.turning;
      v.steer=pass?clamp(Math.atan(a.sideSlope)*.64,-.35,.35):a.turning?(a.steerDir||1)*Math.atan(v.base/route.radius):0;
      if(a.slip)v.steer=clamp(v.steer+a.slip*1.5,-.36,.36);
      q.set(a.x,y+.055,a.z);
      v.root.rotation.y=a.yaw;
      traveled+=segment;
    }
    state.s=route.wrap(state.s+traveled);
    if(pass&&state.s>=pass.start+pass.length){state.bypass=null;clearJam(state);}
    if(!state.bypass&&state.plan&&state.s>=state.plan.at-.001){
      const next=state.plan;
      unlink(v,route);state.route=next.route;state.s=next.s;
      state.plan=null;state.scan=0;state.end=undefined;
      attach(v,next.route);
    }
    state.distance+=traveled;
    state.now=traveled>0?traveled/dt:0;
    state.stopped=traveled>dt*.12?0:state.stopped+dt;
    if(state.crossLeader||queued?.object?.traffic?.crossLeader)clearJam(state);
    else if(traveled<=dt*.12)waitInTraffic(v,state,blocked,dt,t,pedestrians,atGate);
    else if(!state.bypass)clearJam(state);
    animate(v,traveled);
    return traveled;
  }
  const expired=[];
  function update(dt, t, cast, contact, camera, allow=true) {
    const support=allow&&!P.ride&&!P.board&&!P.seat&&!P.flying&&!P.air&&!P.swim&&!P.climb&&!P.escalator
      ?P.carTop:null;
    actors = cast;
    lastContact = contact;
    lastTick = t;
    stepImpacts(dt);
    burst.step(dt);w.vehicleHits.tick(dt,t);
    refreshTraffic(t,camera,allow);
    negotiateCrossings(flowing,hulls,P.board?.v);
    let motorDistance=48,motorSpeed=0;
    for (let v of list) {
      const q = v.root.position;
      if(v.drop>0&&allow){
        v.dropV+=12.4*dt;v.drop=Math.max(0,v.drop-v.dropV*dt);q.y=v.floorY+v.drop;
        if(!v.drop){vehicleCrash(.5,false,5);v.bodyBounce=.036;}
      }
      animateCrash(v,dt);
      if(v.wear&&stepWear(v,dt)&&Math.hypot(P.x-q.x,P.z-q.z)<85){
        burst.fire(v);
        vehicleCrash(1,false,Math.hypot(P.x-q.x,P.z-q.z));
      }
      if(v.wrecked&&ageWreck(v,dt,v===current||P.board?.v===v||P.carTop?.v===v)){
        expired.push(v);continue;
      }
      if (v.traffic && v !== current && P.board?.v !== v) advanceTraffic(v, dt, t, contact);
      const dist = Math.hypot(P.x - q.x, P.z - q.z);
      v.root.visible = v === current || dist < 145;
      if(dist<28&&!v.plate)registerPlate(v);
      if(v.kind==='moto'&&v.traffic&&Math.abs(P.y-q.y)<3&&dist<motorDistance){motorDistance=dist;motorSpeed=v.traffic.now;}
      if (v.charging) {
        // A mission may reset its electric scooter to a starting point.
        if (q.distanceToSquared(v.socket.parkedAt) > .04) disconnect(v);
      } else if (v === current && !P.board && !v.recoil && P.speed === 0) park(v);
      if(v.looseSocket&&P.chargeUse?.v!==v){
        const o=v.looseSocket;
        if(occupied.has(o.id)||q.distanceToSquared(o.parkedAt)>.04||
          Math.abs(Math.sin((v.root.rotation.y-o.parkedYaw)/2))>.08)disconnect(v);
        else v.lead.visible=dist<55;
      }
      if (v.charging) {
        v.lead.visible = dist < 55;
        v.energy = Math.min(100, v.energy + dt * (v.electricCar ? 8 : 24));
      }
      if(v.blastHop&&v!==current){
        const h=v.blastHop,u=Math.min(1,(h.age+=dt)/.83);
        v.root.position.y=h.y+4*h.height*u*(1-u);v.root.rotation.z=h.tilt+Math.sin(Math.PI*u)*.38;
        if(u===1)delete v.blastHop;
      }
      if (v.owner?.owner?.reaction && !reactionPose(w,v.owner,P,t,dt)) v.owner.root.visible = false;
      if (v.traffic) {
        if (dist < (v.open?110:52)) seated(driver(v), v, t);
        else if (v.owner) v.owner.root.visible = false;
        if(!v.passenger&&!v.wrecked&&dist<52&&(v.kind==='sedan'||v.kind==='suv')&&(v.hasGuest??=Math.random()<.34)){
          v.guest??=person(scene,models[((v.driverIndex||0)+1)%models.length]);
          v.guest.riding=v;seated(v.guest,v,t);
        }else if(v.guest)v.guest.root.visible=false;
      }
    }
    // Remove from the same live array used by traffic, weapons and walking collision.
    for(const v of expired)recycle(v,true);
    expired.length=0;
    for(const d of departedDrivers){stepDepartedDriver(d,dt,t);if(!d.a.riding&&d.a.root.visible&&!cast.includes(d.a))cast.push(d.a);}
    // The walking substeps run before traffic. Carry the exact panel contact
    // in vehicle-local coordinates once after its final traffic transform.
    let carried=null;
    if(P.carTop){
      const q=support&&carryCarTop(w,support);
      if(!q||Math.hypot(q.x-P.x,q.y-P.y,q.z-P.z)>Math.max(1.2,(support?.v.max??0)*dt+1)||
        w.solid(q.x,q.z,.30,false,q.y)||w.solid(q.x,q.z,.26,false,q.y+1.46)){
        P.carTop=null;
        if(support){P.air=true;P.vy=0;}
      }else{
        const x=q.x-P.x,y=q.y-P.y,z=q.z-P.z;
        if(Math.abs(x)+Math.abs(y)+Math.abs(z)>1e-8)carried={x,y,z};
        Object.assign(P,q);
        Object.assign(support,q);
      }
    }
    nearEngine(motorDistance,motorSpeed);
    const n = nearest(),
      el = document.getElementById('board');
    let msg = '';
    if (n) {
      if(n.wrecked)msg='车辆已报废 · '+n.name;
      else if(n.tip)msg='车辆停止侧倒后可扶正';
      else if(n.fallen)msg='按 F 扶正并骑行 · '+n.name;
      else if(n.traffic&&n.open)msg='F 拉下骑手并骑行 · '+n.name;
      else if (n.kind === 'ev' && n.charging) msg = '靠近并按 E 拔下充电器';
      else msg = '按 F ' + (n.passengerDoor ? passengerSide(P,n) ? '坐副驾驶' : '坐主驾驶' : '骑行') + ' · ' + n.name;
    }
    if(msg)msg=keyLabels(msg);
    if (el.textContent !== msg) el.textContent = msg;
    const displayedSpeed=instrumentSpeed();
    if(current?.pointer)current.pointer.rotation.z=4.84*(Math.min(1,Math.abs(displayedSpeed)*3.6/240)-.5);
    gauge(current, displayedSpeed, t);
    return carried;
  }
  function instrumentSpeed(){
    if(P.passenger&&current?.traffic&&!P.board)return current.cruise||0;
    const kick=current?.recoil;
    if(!kick)return P.speed;
    const s=Math.sin(P.yaw),c=Math.cos(P.yaw);
    const x=P.speed*s+kick.x,z=P.speed*c+kick.z;
    return Math.hypot(x,z)*(x*s+z*c<0?-1:1);
  }
  return {
    instrumentSpeed,
    switchSeat(n,occupied){
      const v=current;
      if(!v||v.open||v.wrecked||P.board||n<1||n>5)return false;
      if(n===(P.passenger?(v.seatIndex||2):1))return true;
      if(n>2&&v.kind==='truck'){notify('货车没有后排座位');return false}
      if(n===1&&v.traffic||n===2&&occupied){notify('这个座位已有人');return false}
      if(!v.traffic&&n!==1&&Math.abs(P.speed)>1){notify('请先停车再离开驾驶位');return false}
      v.seatIndex=n;P.passenger=v.passenger=n!==1;P.speed=0;P.braking=false;
      notify(['','驾驶位','副驾驶','后排左侧','后排右侧','后排中间'][n]);return true;
    },
    list, riders, trafficLanes, extra, passengerView, blockPostMove, blockPlanterMove, blockVehicleMove, hitBarrier, trick,
    chargeTransition, cancelChargeUse,
    summon,nearest,
    toggle,
    transition,
    drive,
    sync, rideMotion, clearRecoil, blockRecoilFoot,
    update,
    leave,
    horn,
    get active() {
      return current;
    },
  };
}
