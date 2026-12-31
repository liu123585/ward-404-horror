import { gaitStyle, footfall, travelPhase } from './character-gait.js';
import {actorServiceProps,serviceLocked,serviceMotion} from './service-action.js';
import {cupPose} from './drinks.js';
import { reactionPose } from './reactions.js';
import { fitLook, studentLook } from './wardrobe.js';
import { T, group, tile, shadow, clamp, asset, cyl, box, put } from './kit.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.module.js';
import { clone } from '../vendor/SkeletonUtils.js';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export function playerRacket(parent) {
  const g=group(parent);g.name='网球拍';
  cyl(g,0x263642,0,.065,0,.019,.13);
  cyl(g,0x485c69,0,.16,0,.015,.13);
  const rim=put(g,new T.TorusGeometry(.15,.011,7,28),0x43889c,0,.36,0);
  rim.scale.set(.76,1.11,1);
  const weave=0xb6cbd4;
  for(let i=-3;i<=3;i++){
    const u=i*.027,v=i*.037;
    box(g,weave,u,.36,0,.0028,.308*Math.sqrt(1-(u/.114)**2),.0032);
    box(g,weave,0,.36+v,0,.215*Math.sqrt(1-(v/.1665)**2),.0028,.0034);
  }
  return g;
}

export async function cast(onLoad = () => {}) {
  return Promise.all(
    ['li', 'zhang', 'zhao', 'chen'].map(async (key, index) => {
      const url=asset('./assets/models/npc/npc_' + key + '.glb');
      const response=await (window.takeStartup||fetch)(url);
      const model=(await loader.parseAsync(await response.arrayBuffer(),new URL('.',new URL(url,document.baseURI)).href)).scene;
      // Fleet riders also get campus dress, without changing the boarding or vehicle code.
      model.userData.student = { female: index % 2 === 1, outfit: index };
      model.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.frustumCulled = false;
          o.material.metalness = 0;
          o.material.roughness = 0.82;
        }
      });
      onLoad();
      return model;
    }),
  );
}
export function person(parent, model, height = 1.76, look = model.userData.student) {
  const root = group(parent),
    body = clone(model);
  root.add(body);
  body.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(body, true),
    size = height / (bounds.max.y - bounds.min.y);
  body.scale.multiplyScalar(size);
  body.position.y = -bounds.min.y * size;
  root.updateMatrixWorld(true);
  const bindY = body.position.y;
  function joint(side, name, end) {
    const bone = body.getObjectByName(side + name),
      tip = body.getObjectByName(side + end);
    const axis = tip
      .getWorldPosition(new T.Vector3())
      .sub(bone.getWorldPosition(new T.Vector3()))
      .normalize();
    const bind = bone.getWorldQuaternion(new T.Quaternion()),
      q = new T.Quaternion(),
      v = new T.Vector3(),
      p = new T.Quaternion();
    return (x, y, z) => {
      const target = v.set(x, y, z).normalize();
      q.setFromUnitVectors(axis, target).multiply(bind);
      bone.parent.getWorldQuaternion(p).invert();
      bone.quaternion.copy(p.multiply(root.quaternion).multiply(q));
    };
  }
  // Solve a two-bone chain in rider space against the actual moving grips/pedals.
  function chain(side, names, axis) {
    const [a, b, c] = names.map((n) => body.getObjectByName(side + n).getWorldPosition(new T.Vector3()));
    const origin=new T.Vector3(),jointStart=body.getObjectByName(side+names[0]);
    const u = a.distanceTo(b),
      v = b.distanceTo(c),
      d = new T.Vector3(),
      mid = new T.Vector3();
    return (first, second, x, y, z, offset, live=false) => {
      if(live)root.worldToLocal(jointStart.getWorldPosition(origin));
      d.set(x, y - offset, z).sub(live?origin:a);
      const r = clamp(d.length(), Math.abs(u - v) + 0.001, u + v - 0.001);
      d.normalize();
      const along = (r * r + u * u - v * v) / (2 * r);
      mid
        .copy(axis)
        .addScaledVector(d, -axis.dot(d))
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0, u * u - along * along)))
        .addScaledVector(d, along);
      first(mid.x, mid.y, mid.z);
      d.multiplyScalar(r).sub(mid);
      second(d.x, d.y, d.z);
    };
  }
  const restPoint=name=>body.getObjectByName(name).getWorldPosition(new T.Vector3());
  const limbs = ['Right', 'Left'].map((s, i) => ({
    side: i * 2 - 1,
    reach: chain(s, ['Arm', 'ForeArm', 'Hand'], new T.Vector3((i * 2 - 1) * 0.4, -1, -0.2)),
    pedal: chain(s, ['UpLeg', 'Leg', 'Foot'], new T.Vector3(0, 0, 1)),
    arm: joint(s, 'Arm', 'ForeArm'),
    elbow: joint(s, 'ForeArm', 'Hand'),
    thigh: joint(s, 'UpLeg', 'Leg'),
    knee: joint(s, 'Leg', 'Foot'),
    ankle: joint(s, 'Foot', 'ToeBase'),
    shoeAxis: body.getObjectByName(s+'ToeBase').getWorldPosition(new T.Vector3()).sub(body.getObjectByName(s+'Foot').getWorldPosition(new T.Vector3())).normalize(),
    fall:{},
    shoulder:body.getObjectByName(s+'Arm'),
    hip:body.getObjectByName(s+'UpLeg'),
    legReach:restPoint(s+'UpLeg').distanceTo(restPoint(s+'Leg'))+restPoint(s+'Leg').distanceTo(restPoint(s+'Foot')),
  }));
  const updateLook = look && fitLook(body, height, look);
  const carrying = look?.role==='cook'||look?.prop==='book'||look?.prop==='cup'||look?.prop==='ladle';
  const lids=body.getObjectByName('portraitLids')?.morphTargetInfluences;
  const blinkOffset=(root.id*.61803398875%1)*4.1;
  const shade = tile(root, shadow, 0, 0.025, 0, 1.06, 0.78, 1);
  shade.geometry.attributes.uv.copy(new T.PlaneGeometry().attributes.uv);
  const head = body.getObjectByName('Head'),
    neck = head?.quaternion.clone(),
    hand = body.getObjectByName('RightHand');
  const mouth = new T.Vector3(), grip = new T.Vector3();
  const bookElbow=new T.Vector3(),bookDirection=new T.Vector3();
  let racket;
  const wrists=[hand,body.getObjectByName('LeftHand')], wristRest=look?.hero?wrists.map(w=>w?.quaternion.clone()):null;
  let serviceProps;
  const shoulderSpace=new T.Vector3();
  const nominal=height/1.76, shoeTurn=new T.Vector3(), hipSpace=new T.Vector3(), gaitPitchAxis=new T.Vector3(1,0,0);
  function pose(t = 0, ride = false, moving = false, act = {}, now = 0) {
    if(lids){
      const blink=(now+blinkOffset)%(3.28+.32*blinkOffset);
      lids[0]=now>0?1-T.MathUtils.smoothstep(Math.abs(blink-.094),.009,.093):0;
    }
    if(wristRest)wrists.forEach((w,i)=>{if(w&&wristRest[i])w.quaternion.copy(wristRest[i]);});
    const run = moving&&!ride&&!act.seat&&!act.air&&!act.climb ? clamp(((act.gait || 0) - 3.25) / 3.35, 0, 1) : 0,
      stride = moving ? clamp((act.gait ?? 3) / 2.6, 0, 1) : 0;
    const cleanGait=look&&!ride&&!act.boarding&&!act.vehicle&&!act.seat&&!act.swim&&!act.air&&!act.climb&&
      !act.punch&&!(act.down>now)&&!(act.recover>now)&&!act.flying&&!act.escalator&&!act.chargeUse&&!act.washUse&&
      !act.crouch&&!act.hoopPose&&!act.racketPose&&!act.defensePose;
    const grounded=cleanGait&&Number.isFinite(act.groundLift);
    const gait=grounded?gaitStyle(moving?act.gait||0:0):null;
    const b = act.boarding,
      vehicle = act.vehicle,
      plugReach = act.chargeUse?.reach,
      plugWeight = plugReach?.weight || 0,
      wash=act.washUse?.pose, washLean=wash?.body||0, learning=act.learning,
      study=learning?.kind==='read'||learning?.kind==='note',
      dip = Math.max(act.crouch || 0, .93*plugWeight),
      swim = act.swimBlend || 0;
    const gesture =
      act.talk > now
        ? clamp(Math.min((now - (act.talkStart ?? now - 0.45)) * 5, (act.talk - now) * 4), 0, 1)
        : 0;
    const jumping=act.air&&!act.flying&&!ride&&!act.climb&&!act.swim&&!b;
    const launched=jumping&&act.jumpStart!=null;
    const drive=launched?act.jumpDrive||0:0;
    const v=jumping?(act.vy||0)/(act.jumpSpeed||5.6):0;
    const fold=launched?T.MathUtils.smoothstep(now-act.jumpStart,0,.22)*T.MathUtils.smoothstep(v,-.91,-.13):0;
    const spread=jumping?1-T.MathUtils.smoothstep(v,-.82,.06):0;
    const lead=act.jumpLead||1;
    const beat = now * 6,
      down = act.down > now,
      lean = b
        ? b.bend * (b.v.open ? 0.25 : 0.47)
        : swim * 1.1 + (gait?.run??run) * (gait ? .13+.046*gait.sprint : .145) + dip * 0.18 + .24*plugWeight+.23*washLean + (act.climb?.age ? 0.48 : 0);
    const skater=vehicle?.kind==='skate', sk=skater?(vehicle.skateMotion??{}):null;
    const scoot=sk?.push??0, carve=sk?.carve??0, load=sk?.preload??0, air=sk?.tuck??0, land=sk?.land??0;
    body.rotation.x = lean+(jumping?.11*fold+.045*spread:0);
    body.rotation.z = 0;
    body.rotation.y = skater ? (.91-.49*scoot+.29*carve)*(b?.seat??1) : 0;
    body.position.x = 0;
    body.position.z = -0.88 * Math.sin(lean);
    body.position.y =
      bindY +
      0.88 * (1 - Math.cos(lean)) -
      (moving ? 0.036 * stride * Math.abs(Math.sin(t)) : -0.006 * Math.sin(now * 3)) -
      0.16 * dip - .15*plugWeight - .045*washLean -
      0.108 * swim;
    if(jumping){
      body.position.y=bindY+.88*(1-Math.cos(body.rotation.x));
      body.position.z=-.88*Math.sin(body.rotation.x);
      body.rotation.y=lead*fold*(.043+.123*drive);
      body.rotation.z=-lead*.054*drive*fold;
    }
    if (gait) {
      const q=gait.stride, phase=t*2;
      // A small lateral weight shift and a soft roll, not a rigid whole-body bounce.
      body.rotation.z=.026*Math.cos(t-1.42)*q*(1-.46*gait.run);
      body.rotation.y=.083*Math.cos(t-.43)*q*(1+.47*gait.run);
      body.position.x=.031*Math.sin(t-.19)*q*(1-.38*gait.run);
      body.position.y=bindY+.88*(1-Math.cos(lean))-
        (.049+.043*gait.run)*q+(.006-.003*gait.run)*q*Math.sin(phase-1.05);
      // Limit fore-aft reach at heel strike instead of dragging the pelvis down.
      for(const l of limbs){
        const f=footfall(t,l.side,gait,l.fall);
        // Project the stride into aim space, keeping the feet on their own sides.
        const forward=act.stepForward??1, side=act.stepSide??0;
        f.pitch*=forward;
        const c=Math.cos(f.pitch), sin=Math.sin(f.pitch);
        f.tx=l.side*(.101-.015*gait.run)*nominal+clamp(f.z*side,-.056,.056)*nominal;
        f.z*=forward;
        f.ty=(.074*c+.05*sin+Math.hypot(.028*c,.144*sin))*nominal-act.groundLift+f.y;
        f.tz=f.z-.023*nominal;
        root.worldToLocal(l.hip.getWorldPosition(hipSpace));
        const lateral=hipSpace.x-f.tx, leg=l.legReach-.004;
        const dy=hipSpace.y-f.ty;
        const span=Math.sqrt(Math.max(0,leg*leg-lateral*lateral-dy*dy));
        f.tz=hipSpace.z+clamp(f.tz-hipSpace.z,-span,span);
      }
    }
    if(act.expression){
      const k=act.expression.beat;
      body.rotation.x+=act.expression.kind==='laugh'?.17*k-.07:.045*k;
      body.rotation.z+=.056*k;
      body.position.z-=.88*Math.sin(body.rotation.x-lean);
    }
    if (vehicle) {
      if(skater){
        const weight=b?.seat??1;
        body.rotation.x+=(.11*scoot+.24*load-.12*air+.27*land)*weight;
        body.rotation.z=(.62*carve-.10*scoot)*weight;
        body.position.y-= (.018+.13*load+.127*air+.16*land+.044*scoot)*weight;
        body.position.x=(.20*carve+.063*scoot)*weight;
        body.position.z+=(.115*scoot-.055*load+.041*air)*weight;
      }
      else body.position.y += (vehicle.kind === 'cycle' ? -0.047 : -0.128) * (b?.seat ?? 1);
    }
    const drink = !ride && !b && !act.punch && !act.air && !act.swim && !act.climb &&
      !act.chargeUse && !act.washUse && !act.mealPose && !act.hoopPose && !act.racketPose && !down &&
      !act.escalator && !act.flying && act.drinkPose;
    if (drink && act.seat) body.position.y=bindY-.36;
    let drinkTarget;
    const service=act.serviceUse&&!ride&&!drink&&!down&&!serviceLocked(act) ?
      serviceMotion(act.serviceUse,{seat:act.seat,yaw:root.rotation.y,crouch:dip}) : null;
    if (head) {
      head.quaternion.copy(neck);
      if(act.glance&&!down&&!ride)head.rotateY(act.glance);
      if(gait)head.rotateX(-lean*.66);
      if(act.expression)head.rotateX(act.expression.kind==='laugh'?-.26+.21*act.expression.beat:.095*act.expression.beat);
      if(act.headHit&&act.dead){
        const drop=T.MathUtils.smoothstep(now-act.diedAt,.015,.22);
        head.rotateX(.89*drop);head.rotateZ(.31*drop);
      }
      if(act.fallPose){head.rotateY(.73*act.fallPose.flat);head.rotateX(-.18*act.fallPose.kneel);}
      head.rotateX(gesture * Math.sin(beat * 0.77) * 0.14 + (service?.head??0));
      if(learning){
        head.rotateX(study ? .41+.041*Math.sin(now*1.9) : .046*Math.sin(now*3.4));
        head.rotateY(Math.sin(now*1.65)*(learning.kind==='lecture'?.11:.045));
      }
      if (drink && hand) {
        root.worldToLocal(head.getWorldPosition(mouth));
        mouth.y += .025;
        mouth.z += .108;
        const holdDip=act.seat?.36:.16*dip;
        drinkTarget=cupPose(drink,mouth,holdDip,!!act.seat);
        if(drink.phase==='sipping') head.rotateX(Math.min(.12,Math.max(0,(drinkTarget[1]-1.10+holdDip)*.52)));
      }
    }
    for (const l of limbs) {
      let s = l.side,

        k = moving ? Math.cos(t - 0.17) * s * stride : 0;
      if(act.fallPose) {
        const {flat,brace,kneel}=act.fallPose;
        // Hands catch the fall, then press into the ground as one knee folds.
        const lead=s===1?1:.54;
        const {pitch,height:base}=act.fallPose;
        const angle=pitch??root.rotation.x;
        root.worldToLocal(l.shoulder.getWorldPosition(shoulderSpace));
        const palmY=shoulderSpace.y-.54+.55*brace-.12*flat;
        const reachZ=.05+.38*brace;
        const ground=(base??.17)+palmY*Math.cos(angle)-reachZ*Math.sin(angle);
        const raise=Math.max(0,.105-ground);
        l.reach(l.arm,l.elbow,s*(.22+.11*brace),palmY+raise*Math.cos(angle),
          reachZ-raise*Math.sin(angle),0,true);
        l.thigh(s*(.09+.12*flat),-1+lead*.78*kneel,.18*flat+lead*.94*kneel);
        l.knee(s*.035,-1,-.26*flat-(1.53-lead)*kneel);
        shoeTurn.copy(l.shoeAxis).applyAxisAngle(gaitPitchAxis,.91*flat+.41*kneel);
        l.ankle(shoeTurn.x,shoeTurn.y,shoeTurn.z);
        continue;
      }
      if(act.seat) {
        body.position.y=bindY-.36;
        l.pedal(l.thigh,l.knee,s*.13,.087,.44,-.36);
        if(study){
          const jot=learning.kind==='note'&&s===-1, reading=learning.kind==='read';
          l.reach(l.arm,l.elbow,(reading?s*.135:jot?-.022+.054*Math.sin(now*8.7):.045),
            reading?.905:jot?.93+.018*Math.sin(now*13):.898,
            reading?.318+(s===-1?.026*Math.sin(now*2.1):0):jot?.37+.031*Math.sin(now*5.7):.325,-.36);
        } else if(learning) l.reach(l.arm,l.elbow,s*.141,.68,.265,-.36);
        else l.reach(l.arm,l.elbow,s*.2,act.seat.kind==='monitor'?.96:.85,.44,-.36);
      } else if(skater) {
        const rear=s<0, phase=sk.phase??0;
        const deckPitch=vehicle.rig?.rotation.x??0, c=Math.cos(deckPitch),h=Math.sin(deckPitch);
        const along=rear?-.232:.194;
        const deck=.219;
        let x=rear ? -.032 : .029, y=deck*c-along*h+(sk.clear??0), z=along*c+deck*h;
        if(rear&&scoot>.001){
          const push=clamp((phase-.29)/.33,0,1);
          const recover=clamp((phase-.62)/.37,0,1);
          const sweep=.135-.65*push+.33*recover;
          const tap=.047+.09*(Math.sin(recover*Math.PI)**2);
          x+=(-.287-x)*scoot;
          y+=(tap-y)*scoot;
          z+=(sweep-z)*scoot;
        }else if(!rear){
          z+=air*.052;
          y+=air*.055;
        }
        body.updateWorldMatrix(false,true);
        l.pedal(l.thigh,l.knee,x,y,z,0,true);
        l.reach(l.arm,l.elbow,s*(.37+.17*air+.14*scoot)+carve*.25,
          1.06+.27*air-.16*load-.20*land+.075*s*carve,
          .09+s*.18-.18*s*scoot+.11*land,0,true);
      } else if(vehicle?.rearSeat&&act.passenger){
        l.reach(l.arm,l.elbow,s*.211,1.02,.306,body.position.y-bindY);
        l.pedal(l.thigh,l.knee,s*.227,.361,.143,body.position.y-bindY);
      } else if (vehicle && !vehicle.open) {
        if(act.passenger||b?.passenger) l.reach(l.arm,l.elbow,s*.16,.78,.35,body.position.y-bindY);
        else l.reach(l.arm, l.elbow, s * (vehicle.pointer?.17:.21), (vehicle.pointer?1.122:1.18) + s * vehicle.steer * 0.19, 0.46, body.position.y - bindY);
        l.pedal(l.thigh, l.knee, s * 0.14, 0.39, 0.46, body.position.y - bindY);
      } else if (vehicle) {
        const a = vehicle.steer,
          k = vehicle.crank?.rotation.x ?? 0;
        const x = s * 0.29 * Math.cos(a) - 0.26 * Math.sin(a),
          z =
            vehicle.base * 0.5 -
            0.26 * Math.cos(a) -
            s * 0.29 * Math.sin(a) +
            (vehicle.kind === 'parcel' ? -0.01 : 0.215);
        l.reach(l.arm, l.elbow, x, 1.17, z - 0.055, body.position.y - bindY);
        if (vehicle.crank)
          l.pedal(
            l.thigh,
            l.knee,
            0.15 * s,
            0.424 + 0.168 * s * Math.cos(k),
            0.137 + 0.168 * s * Math.sin(k),
            body.position.y - bindY,
          );
        else l.pedal(l.thigh, l.knee, 0.147 * s, 0.36, 0.33, body.position.y - bindY);
      } else if(gait) {
        const q=l.fall, sway=Math.cos(t-.27)*s*gait.stride;
        // Counter-swing from the shoulder with a relaxed, flexed elbow.
        const drive=gait.run, arm=-.09-.16*drive-sway*(.27+.34*drive+.12*gait.sprint);
        const fore=arm+.31-.095*Math.cos(t-.61)*s*gait.stride+drive*(.91-.13*sway+.12*Math.sin(t-.55)*s);
        l.arm(s*(.095+.09*drive),-Math.cos(arm),Math.sin(arm));
        l.elbow(-s*(.09+(.24-.10*sway)*drive),-Math.cos(fore),Math.sin(fore));
        l.pedal(l.thigh,l.knee,q.tx,q.ty,q.tz,0,true);
      } else {
        const amp = 0.55 + run * 0.63;
        l.arm(0.16 * s, -1, -0.12 - k * amp);
        l.elbow(-0.12 * s, -1 + run * 0.8, 0.29 + run * 0.6 - k * amp);
        const phase = (t / (2 * Math.PI) + (s === 1 ? 0 : 0.5)) % 1,
          stance = 0.56 - 0.15 * run;
        const progress = phase < stance ? phase / stance : (phase - stance) / (1 - stance);
        const swing = phase < stance ? 0 : Math.sin(progress * Math.PI);
        const reach = (1.47 + 0.71 * run) * stance;
        const z = phase < stance ? 0.5 - progress : progress * progress * (3 - 2 * progress) - 0.5;
        l.pedal(
          l.thigh,
          l.knee,
          s * 0.106,
          0.118 + stride * swing * (0.16 + 0.24 * run),
          stride * z * reach - 0.046,
          body.position.y - bindY,
        );
      }
      if (b) {
        if (b.v.open && b.v.kind!=='skate') {
          const lift = b.swing;
          if (s < 0 && lift > 0.01) {
            l.thigh(-1.6 * lift, -1 + 1.35 * lift, -0.6 * lift);
            l.knee(-0.5 * lift, -1, -lift);
          }
          if (b.swing > 0.03) {
            const d = b.seat;
            l.reach(l.arm, l.elbow, s * 0.29 - (1 - d) * 0.29, 1.16, 0.46, body.position.y - bindY);
            if (s > 0)
              l.pedal(l.thigh, l.knee, 0.15, 0.12 + d * 0.47, 0.04 + d * 0.09, body.position.y - bindY);
          }
        } else if (b.door > 0.03) {
          const grab = b.door;
          if (s === (b.passenger?-1:1)) {
            const reach = Math.sin(grab * 1.56);
            l.reach(
              l.arm,
              l.elbow,
              (.28+.09*reach)*s,
              1.06 + 0.14 * grab,
              0.41 + 0.11 * reach,
              body.position.y - bindY,
            );
          }
          // Lead with the inside foot and keep the outside leg planted longer.
          const step = (b.passenger?s>0:s<0) ? Math.min(1, b.seat * 1.55) : Math.max(0, (b.seat - 0.32) / 0.68);
          const lift = 0.118 + 0.272 * step + 0.16 * Math.sin(Math.PI * step);
          l.pedal(l.thigh, l.knee, s * 0.14, lift, -0.046 + 0.506 * step, body.position.y - bindY);
        }
        if (b.takeover && b.swing > 0.15) l.elbow(s * 0.28, 0.12, 1);
      } else if (act.swim) {
        l.arm(s * (0.45 + 0.56 * Math.abs(Math.cos(t))), Math.cos(t) * 0.68 * s, Math.sin(t) * s);
        l.elbow(-s * 0.38, -0.38 + 0.48 * s * Math.cos(t), s * Math.sin(t + 0.37));
        l.thigh(0.1 * s, -0.22, -1);
        l.knee(0, -0.18 + Math.cos(t * 2) * s * 0.34, -1);
      } else if (act.climb) {
        l.arm(s * 0.37, -0.3, 1);
        l.elbow(0, -1, 0.21);
        l.thigh(0.1 * s, -0.35, 1);
        l.knee(0, -1, 0);
      } else if (act.air) {
        // The take-off foot trails the raised knee. Open the legs before contact.
        const side=s*lead, split=side*(.16+.55*drive);
        const thigh=.17+fold*(.85+split)+spread*(.09+split*.29);
        const shin=-.24-fold*(.65-split*.42)-.11*spread;
        l.thigh(s*(.095+.09*spread),-Math.cos(thigh),Math.sin(thigh));
        l.knee(0,-Math.cos(shin),Math.sin(shin));
        if (act.punch && act.combo !== 2) {
          const reach = act.punch;
          if (s === (act.combo === 0 ? 1 : -1)) {
            l.arm(s*(1-.84*reach), -.2+.27*reach, .15+.9*reach);
            l.elbow(-s*.15, -.32+.47*reach, 1);
          } else {
            l.arm(s*(1-.55*reach), -.2-.6*reach, .15+.45*reach);
            l.elbow(-s*.22, -.32+1.20*reach, .72);
          }
        } else {
          const swing=fold*(.18-split*1.24)-.22*spread;
          l.arm(s*(.24+.47*spread+.18*fold),-.88+.24*fold,swing);
          l.elbow(-s*.16,-.79+.43*fold,.28+.61*fold+swing*.65);
        }
      } else if(act.crouch&&!act.punch&&!ride&&!act.seat&&!act.swim&&!act.climb){
        const load=act.crouch;
        l.pedal(l.thigh,l.knee,s*.117,.112,lead*s*.105-.028,body.position.y-bindY);
        l.arm(s*(.16+.21*load),-1,(act.windup?-.66:.43)*load);
        l.elbow(-s*.12,-.86,.31+.32*load);
      } else if (act.punch) {
        let j = act.punch;
        if (act.combo === 2 && s > 0) {
          if (act.lowKick) {
            // Lift the knee, then plant the foot toward the prone target.
            l.thigh(.12,-1+j*.94,j*1.12);
            l.knee(.02,-1,j*.68);
          } else {
            l.thigh(.12,-1+j*1.13,j);
            l.knee(0,-1+j,j);
          }
          l.arm(s*.4,-1+j*.7,-j);
        } else if ((act.combo === 0 ? 1 : -1) === s) {
          l.arm(s * 0.2, -1 + j, j);
          l.elbow(act.combo === 1 ? 0.7 : 0, -0.45 + j * 0.45, 1);
        }
      } else if (down || (act.flee > now && now > act.recover)) {
        l.arm(0.8 * s, 0.19, 0.3);
        l.elbow(-0.64 * s, 1, 0.13);
      } else if (act.recover > now) {
        const dust = clamp((act.recover - now - 0.36) * 2, 0, 1);
        l.arm(s * 0.75, -0.8, 0.24);
        l.elbow(-s * 0.89, -0.1 + dust * Math.sin(beat * 3) * 0.72, 0.4);
      } else if (gesture) {
        const g = gesture,
          j = act.line % 4;
        if (j === 2 || s > 0) {
          l.arm(
            s * (0.16 + g * (j === 2 ? 0.8 : 0.4)),
            -1 + g * (j === 3 ? 0.44 : 1),
            g * (j === 1 ? 1 : 0.4),
          );
          l.elbow(
            s * g * (j === 0 ? Math.sin(beat * 1.8) * 0.61 : j === 2 ? 0.44 : 0.06),
            -1 + g * (j === 0 ? 2 : j === 1 ? 1.08 : 1.46 + 0.16 * Math.cos(beat)),
            0.29 + g * (j === 1 ? 0.9 : 0.07),
          );
        }
      }
      if(act.expression){
        const k=act.expression.beat, laugh=act.expression.kind==='laugh';
        const y=laugh?(s<0?1.01+.048*k:1.22+.06*k):1.41+.05*k;
        l.reach(l.arm,l.elbow,s*(laugh?.108:.17),y,laugh?.26:.19,body.position.y-bindY);
      }
      if (!ride && !b && !act.swim && !act.punch && !act.climb &&
          !act.seat && ((!act.air && act.mealPose) || act.hoopPose || act.racketPose)) {
        const offset = body.position.y - bindY;
        if (act.hoopPose?.release > 0) {
          l.reach(l.arm, l.elbow, 0.13 * s, 1.44 + 0.37 * act.hoopPose.release, 0.42, offset);
        } else if (s === (act.hoopPose?.hand||1) && act.hoopPose?.bounce != null) {
          const h=act.hoopPose;
          l.reach(l.arm,l.elbow,(h.lateral??s)*.39,.69+.41*h.bounce,.18+.13*(h.cut||0),offset);
        } else if(act.hoopPose?.bounce!=null){
          const k=act.hoopPose.cut||0;
          l.reach(l.arm,l.elbow,s*(.42-.23*k),1.04-.18*k,.27+.13*k,offset);
        } else if (act.racketPose) {
          // Both rackets attach to RightHand (negative local X).
          const r=act.racketPose,k=clamp(r.swing||0,0,1),phase=r.phase??0;
          const overhead=r.smash||r.stroke==='serve',slice=r.stroke==='slice';
          if(s<0)l.reach(l.arm,l.elbow,-.43+(.13+.57*phase)*k,
            1.02+(overhead?.89:slice?.52-.79*phase:.34)*k,.23+(overhead?.26:.45)*k,offset);
          else l.reach(l.arm,l.elbow,.31+.24*k,1.01+.23*k,.23-.19*k,offset);
        } else if (act.mealPose) {
          l.reach(l.arm, l.elbow, s * 0.26, 0.965, 0.43, offset);
        }
      } else if (carrying && s < 0 && !down && !(act.recover > now)) {
        const book = look.prop === 'book';
        l.reach(l.arm, l.elbow, book ? -.075 : -.215, book ? 1.18 : 1.12 + .035 * Math.sin(beat),
          book ? .18 : .245, body.position.y - bindY);
      }
      if(wash){
        const i=s<0?0:1,k=wash.weights[i],h=wash.wrist[i],lerp=T.MathUtils.lerp;
        l.reach(l.arm,l.elbow,lerp(s*.24,h[0],k),lerp(.765,h[1],k),lerp(.04,h[2],k),body.position.y-bindY);
      }
      if(!ride&&act.defensePose>0){
        const strength=act.defensePose;
        l.reach(l.arm,l.elbow,s*(.28+.13*strength),1.06+.48*strength,.34+.06*Math.sin(now*6+s),body.position.y-bindY);
      }
      if(!ride&&act.reachPose&&s<0){
        const k=act.reachPose;
        l.reach(l.arm,l.elbow,-.38+.29*k,1.22-.28*k,.32+.44*k,body.position.y-bindY);
      }
      if(plugWeight>0&&s>0){
        const h=plugReach,k=plugWeight,mix=T.MathUtils.lerp;
        l.reach(l.arm,l.elbow,mix(.24,h.x-.075,k),mix(.74,h.y-.082,k),mix(.02,h.z+.085,k),body.position.y-bindY);
      }
      if(!act.seat&&learning){
        const lift=s===learning.side, board=learning.kind==='blackboard';
        const emphasis=Math.pow(.5+.5*Math.sin(now*3.35),2);
        l.reach(l.arm,l.elbow,s*(lift?.32+.10*emphasis:.26),
          lift?(board?1.46+.11*Math.sin(now*5.2):1.03+.26*emphasis):.85,
          lift?.41:.18,body.position.y-bindY);
      }
      if(gait) {
        shoeTurn.copy(l.shoeAxis).applyAxisAngle(gaitPitchAxis,l.fall.pitch);
        l.ankle(shoeTurn.x,shoeTurn.y,shoeTurn.z);
      } else if(skater)l.ankle(.68*(1-(s<0?.84:.70)*scoot),-.42,.72+.24*scoot);
      else l.ankle(0, -0.43, 1);
      const gestureTarget=s<0?service?.right:service?.left, wrist=wrists[s<0?0:1];
      if(act.tether){
        const wall=act.tether.close,phase=Math.sin(now*8)*s;
        l.arm(s*.3,wall?.55+.48*phase:1,.52);
        l.elbow(s*.08,.94,.26);
        if(wall){l.thigh(.16*s,-.66,.49-.44*phase);l.knee(.04*s,-.86,-.4);}
      }else if(act.jet&&act.flying){
        l.arm(s*.42,-.96,-.26);l.elbow(s*.14,-1,-.22);
        l.thigh(s*.1,-.95,-.2+s*.14);l.knee(0,-.98,-.28);
      }
      if(act.weaponPose&&wrist&&!ride&&!act.seat){
        const h=act.weaponPose,d=s>0?h.reach:0;
        l.reach(l.arm,l.elbow,h.x+(s>0?.045:0),h.y+(s>0&&h.heavy?.155:-.071)+d*Math.sin(h.angle)-(s>0?.21*h.draw:0),
          h.z+d*Math.cos(h.angle)-(s>0?.12*h.draw:h.heavy?.095:0),0,true);
      }
      if(gestureTarget&&wrist&&service.weight>0) {
        root.worldToLocal(wrist.getWorldPosition(grip));
        const t=service.weight, mix=T.MathUtils.lerp;
        l.reach(l.arm,l.elbow,mix(grip.x,gestureTarget[0],t),mix(grip.y,gestureTarget[1],t),
          mix(grip.z,gestureTarget[2],t),body.position.y-bindY);
      }
      if(act.seat&&act.classBook?.hands(s,grip,bookElbow,bookDirection)){
        root.worldToLocal(grip.addScaledVector(bookDirection,.046));
        l.reach(l.arm,l.elbow,grip.x,grip.y,grip.z,body.position.y-bindY);
      } else if(drinkTarget&&s<0) l.reach(l.arm,l.elbow,...drinkTarget.slice(0,3),body.position.y-bindY);
    }
    if(drinkTarget&&drink.show) {
      const {cup}=drink;
      if(cup.parent!==root) root.add(cup);
      root.worldToLocal(hand.getWorldPosition(grip));
      cup.position.set(grip.x-.023,grip.y+.017,grip.z+.032);
      cup.rotation.set(drinkTarget[3],0,0);
      cup.visible=true;
    } else if(drink?.cup?.parent===root) drink.cup.visible=false;
    if((act.racketPose?.tennis||act.racketPose?.badminton)&&hand&&!ride){
      racket??=playerRacket(root);
      root.worldToLocal(hand.getWorldPosition(grip));
      racket.scale.setScalar(act.racketPose.badminton?.84:1);
      racket.position.copy(grip);
      const swing=clamp(act.racketPose.swing||0,0,1);
      const r=act.racketPose,through=(r.phase??0)*swing;
      racket.rotation.set(.36+swing*(r.smash||r.stroke==='serve'?.24:.64)+through*.47,
        .09+swing*.54-through*.95,.44-swing*1.12+(r.stroke==='slice'?.68:0)*through,'YXZ');
      racket.visible=true;
    }else if(racket)racket.visible=false;
    const studyProp=study&&act.seat ? (learning.kind==='read'?{prop:'book',anchor:'both',angle:-.37,visible:true}:
      {prop:'board',anchor:'left',angle:-.27,visible:true}) : null;
    const propPose=service??studyProp;
    if(propPose?.prop) serviceProps??=actorServiceProps(root,...wrists);
    serviceProps?.(propPose);
    updateLook?.(root,ride,act,moving,t);
    shade.visible = !ride && !act.swim && !act.air && !act.fallPose;
  }
  pose();
  return { root, pose, body, look };
}
export function walkers(w, models, low, vehicles = [], stations = []) {
  const people = [],
    pool = [],
    names = [
      '晨读的学姐',
      '工科生小程',
      '摄影社阿远',
      '图书馆志愿者',
      '研一学长',
      '社团小林',
      '跑团学长',
      '同桌小夏',
    ];
  const talk = [
    '早上的琴湖最安静。沿这条路往里走，过桥就能看到树荫。',
    '去工科楼记得看楼号，绕一圈可就要迟到了。',
    '要拍北门全景，往开元大道退一点，校名才能拍全。',
    '走进大北门，右手边就是图书馆。',
    '今天去菁园餐厅？我先去找个座儿。',
    '菁园十二号楼下，老规矩，冰鲜柠檬水。',
    '我绕琴湖跑了一圈，准备去喝碗牛肉汤。',
    '下课去取快递吧，我在菁园十一号楼等你。',
  ];
  const add = (x, z, dx, dz, k = people.length) =>
    people.push({ x, z, dx, dz, k, name: names[k % 8], dialog: talk[k % 8] });
  add(-16, -10, 0, 0, 2);
  add(14, -9, 0, 0, 3);
  add(-6, -14, 9, 0, 0);
  add(26, -8, 9, 0, 1);
  for (let s of [-1, 1]) for (let i = 0; i < 17; i++) add(s * 17.75, 30 + i * 32, 0, 9);
  for (let i = 0; i < 8; i++) add(-57 - i * 12, 32, 5.4, 0);
  for (let [x, z, , name] of w.gates) {
    if (x === 0 && z === 0 || name==='南门') continue; // North has a booth; south is permanently shut.
    add(x + 5, z + 5, 0, 0);
    Object.assign(people.at(-1), { guard: true, name: '校园保安' });
  }
  for (let q of w.routes) add(q.x + 4, q.z, 2, 0);
  const shops=[];
  for(const spot of w.stops){
    if(spot.poi?.zone==='street'){shops.push(spot);continue;}
    if(spot.poi?.zone!=='underground')add(spot.x-3,spot.z-2,0,0);
  }
  for (const [x, z] of [
    [0, w.dingZ - 22],
    [-181, 643],
    [-286, 691],
    [92, 851],
    [-348, 1286],
    [387, 658],
    [-154, 302],
    [170, 376],
    [-615, 491],
    [348, 755],
  ])
    for (let i = 0; i < 8; i++) add(x - 35 + i * 10, z - 28, 4, 0);
  // Reserve the whole walking path at load time, not the walker's current phase.
  // This keeps both directions apart even when an NPC pauses to talk.
  const parked = vehicles.filter(v => !v.traffic);
  const lanes = [...new Set(vehicles.filter(v => v.traffic?.route).map(v => v.traffic.route))];
  // Build a small, temporary index for sidewalk checks; do not scan all campus
  // segments for every half-metre sample. Discard it once the routes are ready.
  const roadsAt = new Map();
  for (const [x, z, u, v, r] of w.segments) {
    const pad = r + .56, dx = u - x, dz = v - z;
    const edge = { x, z, dx, dz, len2: dx * dx + dz * dz || 1, pad2: pad * pad };
    for (let i = Math.floor((Math.min(x, u) - pad) / 32); i <= (Math.max(x, u) + pad) / 32; i++)
      for (let j = Math.floor((Math.min(z, v) - pad) / 32); j <= (Math.max(z, v) + pad) / 32; j++) {
        const key = i + j * 1024;
        if (!roadsAt.has(key)) roadsAt.set(key, []);
        roadsAt.get(key).push(edge);
      }
  }
  const onLane = (x, z) => roadsAt.get(Math.floor(x / 32) + Math.floor(z / 32) * 1024)?.some(e => {
    const u = x - e.x, v = z - e.z;
    const t = clamp((u * e.dx + v * e.dz) / e.len2, 0, 1);
    return (u - e.dx * t) ** 2 + (v - e.dz * t) ** 2 < e.pad2;
  });
  // Only ground-level stations can obstruct a pavement on the same layer.
  const posts=new Map();
  const cell=(x,z)=>Math.floor(x/16)+Math.floor(z/16)*256;
  for(const post of stations)for(const u of [-.72,.72])for(const v of [-.72,.72]){
    const key=cell(post.x+u,post.z+v);
    if(!posts.has(key))posts.set(key,new Set());
    posts.get(key).add(post);
  }
  function atPost(x,z,y){
    const near=posts.get(cell(x,z));
    if(near)for(const p of near)
      if(Math.abs(p.y-y)<1.45&&Math.hypot(x-p.x,z-p.z)<.72)return true;
    return false;
  }
  const seeds = people.splice(0);
  let nextKey = seeds.length;
  function path(x, z, dx, dz, seed) {
    const a = Math.abs(dx), b = Math.abs(dz);
    if (people.some(p => Math.abs(x - p.x) < a + Math.abs(p.dx) + 1.1 &&
                         Math.abs(z - p.z) < b + Math.abs(p.dz) + 1.1)) return;
    if (parked.some(v => {
      const q = v.root.position, pad = v.base + .9;
      return Math.abs(q.x - x) < a + pad && Math.abs(q.z - z) < b + pad;
    })) return;
    // Reject junctions and turns. The NPC traffic loops turn inside the plaza,
    // so their actual arcs matter in addition to the mapped road edges.
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 4));
    let prev;
    for (let j = 0; j <= count; j++) {
      const k = 2 * j / count - 1, u = x + dx * k, v = z + dz * k;
      if ((!seed && onLane(u, v)) || lanes.some(lane =>
        Math.abs(Math.hypot(u, v - clamp(v, lane.north, lane.south)) - lane.radius) < 1.28)) return;
      const y = w.bridgeHeight(u, v);
      if (atPost(u,v,y) || (prev !== undefined && Math.abs(y - prev) > .32) || w.solid(u, v, .59, false, y) ||
          (w.lake(u, v) != null && w.deck(u, v) == null)) return;
      prev = y;
    }
    if (seed) people.push(seed);
    else add(x, z, dx, dz, nextKey++);
  }
  // Several map entries point at the same door. Keep their destination in the
  // map, but only render walkers whose entire path fits without overlapping.
  for (const p of seeds) path(p.x, p.z, p.dx, p.dz, p);
  // Uneven queues on the street side of the counter, keeping the entrance free.
  const shift=Math.floor(Date.now()/900000);
  shops.forEach(({x,z,yaw,name},i)=>{
    const count=[0,1,0,2,1,3,0,1][(i*5+shift)%8];
    for(let j=0;j<count;j++){
      const d=1.35+j*.97,side=j%2?.75:-.75,n=people.length;
      path(x-Math.sin(yaw)*d+Math.cos(yaw)*side,z-Math.cos(yaw)*d-Math.sin(yaw)*side,0,0);
      if(people.length>n)Object.assign(people.at(-1),{shopYaw:yaw,customer:name});
    }
  });
  for (const s of [-1, 1]) {
    path(s * 24, -15, s * 5, 0);
    path(s * 42, -17, 0, s * 3.5);
    path(s * 24, 12, 0, -s * 6);
    path(s * 32, 8, s * 5, 0);
  }
  // Follow the same sidewalk edges as landscape.js, inside the tree row.
  for (const [id, road] of w.roads.entries()) {
    if (road.guideOnly || road.w < 7 || [78, 79, 81].includes(id)) continue;
    for (let i = 1; i < road.pts.length; i++) {
      const [x, z] = road.pts[i - 1], [u, v] = road.pts[i];
      const length = Math.hypot(u - x, v - z);
      if (length < 20) continue;
      const ax = (u - x) / length, az = (v - z) / length;
      const n = Math.floor(length / 20);
      for (let j = 0; j < n; j++) for (const s of [-1, 1]) {
        const along = (j + .5) * length / n + s * 1.4;
        const offset = s * (road.w / 2 + 1.06);
        const cx = x + ax * along + az * offset, cz = z + az * along - ax * offset;
        if (cz < -35 || cz > 1640 || Math.abs(cx) > 1000 || (Math.abs(cx) < 8 && cz < 245)) continue;
        path(cx, cz, s * ax * 5.5, s * az * 5.5);
      }
    }
  }
  // Use actual pedestrian apertures. A commuter crosses in the posted
  // direction, and only starts another trip when the start is out of sight.
  for(const d of w.doors){
    if(d.kind!=='walk'||![0,-525,-984].includes(d.gate[0]))continue;
    const dir=d.dir||-d.s,dx=dir*d.si,dz=dir*d.co;
    let from=0,to=0;
    const fits=u=>{const x=d.cx+dx*u,z=d.cz+dz*u;
      const y=w.bridgeHeight(x,z);
      return !w.solid(x,z,.32,false,y)&&!atPost(x,z,y)&&!w.footTraffic?.(x,z,y,.42);
    };
    while(from>-32&&fits(from-.4))from-=.4;
    while(to<39&&fits(to+.4))to+=.4;
    if(from>-5||to<5)continue;
    add(d.cx,d.cz,dx,dz,nextKey++);
    Object.assign(people.at(-1),{door:d,from,to,progress:Math.max(from,-5-(nextKey%4)*3.5),
      pace:1.18+.085*(nextKey%5)});
  }
  roadsAt.clear();
  for (let i = 0; i < (low ? 8 : 16); i++) {
    const look = studentLook(i), { female } = look;
    pool.push(person(w.scene, models[female ? 1 : 0], (female ? 1.65 : 1.74) + (i % 3) * .027, look));
  }
  // The player already checks walkers before moving. Also keep a moving or
  // newly pooled walker from stepping into a stationary player on the same floor.
  function yieldToPlayer(player,a,p,x,z,y,dt){
    if(player.ride||player.board||player.flying||Math.abs(player.y-y)>1.52)return;
    const dx=x-player.x,dz=z-player.z,r=.65;
    if(dx*dx+dz*dz>=r*r)return;
    const at=a.root.position;
    const prior=Math.hypot(at.x-player.x,at.z-player.z);
    const mapped=!a.gaitNew&&prior>=r-.008&&prior<1.5;
    const angle=Math.atan2(dx,dz),side=p.k%2?1:-1;
    for(const turn of [0,.55,-.55,1.1,-1.1,1.68,-1.68,2.25,-2.25,Math.PI]){
      let u=player.x+r*Math.sin(angle+side*turn),v=player.z+r*Math.cos(angle+side*turn);
      if(mapped){
        const step=Math.min(1,2.35*dt/Math.max(.001,Math.hypot(u-at.x,v-at.z)));
        u=at.x+(u-at.x)*step;v=at.z+(v-at.z)*step;
        if(Math.hypot(u-player.x,v-player.z)<r-.008)continue;
      }
      if(w.solid(u,v,.28,false,y)||atPost(u,v,y)||Math.abs(w.bridgeHeight(u,v,y)-y)>.32||
         (w.lake(u,v)!=null&&w.deck(u,v,y)==null)||w.footTraffic?.(u,v,y,.3)||
         pool.some(b=>b!==a&&b.owner&&b.root.visible&&Math.abs(b.root.position.y-y)<1.48&&
           Math.hypot(b.root.position.x-u,b.root.position.z-v)<.57))continue;
      return [u,v];
    }
    if(mapped)return [at.x,at.z];
  }
  let next = 0,
    nearby = [];
  return (player, t, dt) => {
    for(const p of people){
      if(!p.door||p.dead||p.companion||p.reaction||p.talk>t||p.dodge>t)continue;
      const d=p.door;
      if(p.progress>=p.to){
        if(Math.hypot(player.x-p.x,player.z-p.z)<36||
          Math.hypot(player.x-d.cx-p.from*p.dx,player.z-d.cz-p.from*p.dz)<28)continue;
        p.progress=p.from;
      }
      if(p.progress>=-2.7&&p.progress<1.1)d.hold=.48;
      const blocked=p.progress<0&&p.progress>-.96&&d.open<.94;
      const ahead=(player.x-p.x)*p.dx+(player.z-p.z)*p.dz;
      const across=(player.x-p.x)*p.dz-(player.z-p.z)*p.dx;
      if(!blocked&&!(ahead>0&&ahead<1.08&&Math.abs(across)<.58))
        p.progress=Math.min(p.to,p.progress+p.pace*dt);
      p.x=d.cx+p.dx*p.progress;p.z=d.cz+p.dz*p.progress;
    }
    if (t >= next) {
      next = t + 0.28;
      const distance2 = p => (p.x - player.x) ** 2 + (p.z - player.z) ** 2;
      const pinned = pool.filter(a=>a.owner?.companion || a.owner?.reaction).map(a=>a.owner);
      const free = people
        .filter(p => !p.dead && !p.companion && !p.reaction && distance2(p) < 56 ** 2)
        .sort((a, b) => distance2(a) - distance2(b))
        .slice(0, pool.length-pinned.length);
      nearby = [...pinned, ...free];
      for (let a of pool)
        if (!nearby.includes(a.owner)) {
          a.owner = null;
          a.root.visible = false;
        }
      for (let p of nearby) if (!pool.some((a) => a.owner === p)) {
        const a=pool.find((a) => !a.owner); a.owner=p; a.gaitPhase=p.k; a.gaitNew=true;
      }
    }
    for (let a of pool) {
      const p = a.owner;
      if(p?.dead&&!p.reaction){a.root.visible=false;continue;}
      if (!p || p.companion) continue;
      if (reactionPose(w,a,player,t,dt)) continue;
      const l = Math.hypot(p.dx, p.dz),
        u = (((t - (p.pause || 0)) * 1.31) / (l || 1) + p.k * 1.51) % 4,
        f = u < 2 ? 1 : -1;
      let x = p.x + (1 - Math.abs(u - 2)) * p.dx,
        z = p.z + (1 - Math.abs(u - 2)) * p.dz;
      if(p.door){x=p.x;z=p.z;}
      if (p.talk > t) {
        p.pause = (p.pause || 0) + dt;
      }
      if (p.dodge > t) {
        const fraction=1-Math.exp(-dt*5);
        x=p.x=p.fx+=(p.tx-p.fx)*fraction;
        z=p.z=p.fz+=(p.tz-p.fz)*fraction;
      } else if (p.talk>t) {
        x=p.fx; z=p.fz;
      }
      let hopLift=0;
      if(p.hop){
        const h=p.hop,age=t-h.t;
        if(age>=2.5)p.hop=null;
        else{
          const u=T.MathUtils.smoothstep(age,0,.32),back=T.MathUtils.smoothstep(age,.96,2.5);
          x=T.MathUtils.lerp(h.x+h.ax*u,x,back);
          z=T.MathUtils.lerp(h.z+h.az*u,z,back);
          hopLift=.16*Math.sin(Math.PI*u);
        }
      }
      if (w.solid(x, z) || (w.lake(x, z) != null && w.deck(x, z) == null)) {
        a.root.visible = false;
        continue;
      }
      a.root.visible = true;
      const ox=a.root.position.x,oz=a.root.position.z;
      const step=!p.hop&&w.walkByTraffic?.(a,p,x,z,w.bridgeHeight(x,z),dt);
      if(step){x=step.x;z=step.z;}
      const aside=yieldToPlayer(player,a,p,x,z,w.bridgeHeight(x,z),dt);
      if(aside)[x,z]=aside;
      a.root.position.set(x,.051+hopLift+w.bridgeHeight(x,z),z);
      const followYaw=step?.moved&&Math.hypot(x-ox,z-oz)>.006?Math.atan2(x-ox,z-oz):null;
      const yaw = p.customer&&!(p.talk>t)&&!(p.flee>t)?p.shopYaw:
        p.door&&!(p.talk>t)?Math.atan2(p.dx,p.dz):l && !(p.talk > t)
          ? (followYaw??Math.atan2(f * p.dx, f * p.dz))
          : Math.atan2(player.x - x, player.z - z) + (p.flee > t ? Math.PI : 0);
      a.root.rotation.y +=
        Math.atan2(Math.sin(yaw - a.root.rotation.y), Math.cos(yaw - a.root.rotation.y)) *
        (1 - Math.exp(-dt * 10));
      a.root.rotation.x = 0;
      a.root.rotation.z = 0;
      const moved=a.gaitNew?0:Math.min(Math.hypot(x-ox,z-oz),dt*6);
      a.gaitNew=false;
      const factor=1-Math.exp(-Math.max(0,dt)*13);
      p.gait=(p.gait||0)+(moved/Math.max(dt,.001)-(p.gait||0))*factor;
      a.gaitPhase=travelPhase(a.gaitPhase??p.k,moved,p.gait);
      p.groundLift=.051;
      // A brief look at a passing runner or car, without steering off the sidewalk.
      const dx=player.x-x,dz=player.z-z;
      const noticed=player.ride?Math.abs(player.speed)>5:player.gait>4;
      const range=player.ride?10:5;
      let glance=0;
      if(noticed&&dx*dx+dz*dz<range*range&&Math.abs(player.y-a.root.position.y)<2.5&&
         !(p.down>t||p.talk>t||p.flee>t||p.recover>t||p.hop)){
        const bearing=Math.atan2(dx,dz)-a.root.rotation.y;
        const angle=Math.atan2(Math.sin(bearing),Math.cos(bearing));
        if(Math.abs(angle)<1.9){
          if(t>=(p.nextLook??0)){
            p.lookUntil=t+.55+.14*(Math.abs(p.k)%4);
            p.nextLook=t+4;
          }
          if(t<p.lookUntil)glance=T.MathUtils.clamp(angle,-.85,.85);
        }
      }
      p.glance=T.MathUtils.damp(p.glance||0,glance,8,dt);
      if ((x - player.x) ** 2 + (z - player.z) ** 2 < 24 ** 2 || !a.last || t - a.last > 0.14) {
        a.pose(
          a.gaitPhase,
          false,
          p.gait>.04 && !(p.down > t || p.talk > t || p.recover > t),
          p,
          t,
        );
        a.last = t;
      }
    }
    return pool;
  };
}
