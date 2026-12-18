import {T} from './kit.js';

const SIP_TIME = 1.05, TAKE_TIME = .46, THROW_TIME = .61, RELEASE = .39;
const SIPS = 3;
const smooth = v => {v = Math.min(1, Math.max(0, v)); return v*v*(3-2*v);};
const canHold = p => !(p.ride || p.board || p.flying || p.swim || p.air || p.climb ||
  p.punch || p.windup || p.chargeUse || p.hoopPose || p.racketPose || p.mealPose ||
  p.escalator || ['monitor','grandstand'].includes(p.seat?.kind));

function makeCup() {
  const cup = new T.Group();
  cup.name = '手持饮料杯';
  function cylinder(top, bottom, height, color, y, props={}) {
    const mesh = new T.Mesh(new T.CylinderGeometry(top,bottom,height,20),
      new T.MeshStandardMaterial({color,roughness:.49,...props}));
    mesh.position.y = y;
    cup.add(mesh);
    return mesh;
  }
  const shell = cylinder(.070,.053,.17,0xe3edef,.03,{transparent:true,opacity:.32});
  shell.renderOrder = 2;
  const fill = cylinder(.065,.049,.154,0xbe8d64,.02);
  const band = cylinder(.065,.058,.054,0x23604f,.013);
  const cap = cylinder(.073,.073,.019,0xf7f4e9,.124);
  const straw = cylinder(.006,.006,.09,0xc3493c,.168);
  straw.position.z = .016;
  straw.rotation.x = .17;
  const pearls = new T.Group(), pearlMat = new T.MeshStandardMaterial({color:0x3e2925});
  for (let i=0;i<9;i++) {
    const pearl=new T.Mesh(new T.SphereGeometry(.009,8,6),pearlMat);
    const angle=i*2.4, r=.021+.013*(i%2);
    pearl.position.set(r*Math.cos(angle),-.044+.005*(i%3),r*Math.sin(angle));
    pearls.add(pearl);
  }
  cup.add(pearls);
  cup.visible = false;
  function paint(item, sips) {
    const coffee = item.style==='coffee', water = item.style==='water';
    const finish = (sips === 0);
    cup.scale.setScalar(1);
    fill.material.color.set(item.color ?? 0xb7875d);
    fill.visible=!finish;
    fill.scale.y=Math.max(1/3,sips/SIPS);
    fill.position.y=-.059+.077*fill.scale.y;
    shell.material.color.set(coffee?0xfaf1e5:water?0xd6efff:0xf8f0e6);
    shell.material.opacity=coffee? .95 : .32;
    band.material.color.set(coffee?0x6d493b:water?0x408ac0:0x23604f);
    cap.material.color.set(coffee?0x362c2a:0xf7f4e9);
    straw.visible=!coffee;
    cup.userData.coffee=coffee;
    pearls.visible=item.style==='pearl'&&!finish;
  }
  return {cup, paint};
}

// Root-local hand targets sampled by the actor's two-bone arm solver. Keep the
// drink in the right hand only; walking and sitting still drive the other limbs.
export function cupPose({phase,age,cup}, mouth, dip, seated) {
  const x=-.345, y=1.01-dip, z=.302;
  let lift=0, bend=0, sweep=0, reach=0;
  if (phase==='taking') reach=.12*Math.sin(Math.PI*smooth(age/TAKE_TIME));
  if (phase==='sipping') {
    lift=smooth(age/.30)*(1-smooth((age-.69)/.36));
    const coffee=cup.userData.coffee;
    bend=(coffee?-.54:-.21)*lift;
    return [T.MathUtils.lerp(x,mouth.x+.023,lift),
      T.MathUtils.lerp(y,mouth.y-(coffee?.145:.228),lift),
      T.MathUtils.lerp(z,mouth.z-.006,lift),bend];
  }
  if (phase==='throwing') {
    const u=smooth(age/RELEASE), follow=1-smooth((age-RELEASE)/(THROW_TIME-RELEASE));
    sweep=(-.17*Math.sin(Math.PI*u)+.11*u)*follow;
    reach=(-.16*Math.sin(Math.PI*2*u)+.18*u)*follow;
    lift=(.30*Math.sin(Math.PI/2*u))*follow;
    bend=-1.4*u*follow;
  }
  return [x+sweep,y+lift,z+reach+(seated?.036:0),bend];
}

// Exactly one cup may be purchased at a time. A sip is counted only after the
// mouth hold ends; other activities interrupt the gesture but not possession.
export function drinks(w, P, {notify, pay, occupied, floor, sound}) {
  const {cup,paint}=makeCup(), velocity=new T.Vector3();
  w.scene.add(cup);
  let item=null, sips=0, phase='idle', age=0, flight=0, floorY=0, grounded=false;
  const available=()=>canHold(P)&&!occupied();
  const hint=()=>!item || phase==='spent' ? '' :
    phase==='taking' ? '接过'+item.name+'…' :
    phase==='sipping' ? '正在喝'+item.name+'…' :
    phase==='throwing' ? '正在丢空杯…' :
    sips ? item.name+' · 喝一口（'+sips+'）' : '丢掉空杯';
  function showPose() {
    const active=!!item&&phase!=='spent'&&available();
    P.drinkPose=active ? {cup,phase,age,show:!flight&&(phase!=='taking'||age>=.16)} : null;
    if(!active&&!flight) cup.visible=false;
  }
  function buy(drink) {
    if(item) {
      notify(phase==='spent'?'空杯正在落地，请稍等':sips?'手上还有饮料，喝完后按 G 丢空杯':'请先按 G 丢掉空杯');
      return false;
    }
    if(!available()) {notify('先腾出手再拿饮料'); return false;}
    if(!drink || !Number.isFinite(drink.cost) || drink.cost<0 || !pay(drink.cost)) return false;
    item=drink; sips=SIPS; phase='taking'; age=0;
    paint(item,sips);
    showPose();
    notify('已购买'+item.name+'，可以边走边拿，按 G 或「喝一口」饮用');
    return true;
  }
  function use() {
    if(!item || phase==='spent') return false;
    if(!available()) {
      notify('腾出手后再喝饮料或丢空杯');
      return true;
    }
    if(phase==='carry') {phase=sips?'sipping':'throwing'; age=0; showPose();}
    return true;
  }
  function release() {
    const at=cup.getWorldPosition(new T.Vector3()), s=Math.sin(P.yaw), c=Math.cos(P.yaw);
    // The cup was attached by the actual pose, not by a player-position proxy.
    // Keep the positional fallback for a skipped first frame (resume / pose test).
    if(!cup.visible) at.set(P.x-.27*c+.36*s,P.y+1.28,P.z+.27*s+.36*c);
    w.scene.add(cup);
    cup.position.copy(at);
    cup.visible=true;
    velocity.set(s*2.8-c*.55,2.0,c*2.8+s*.55);
    floorY=P.y; grounded=false; flight=.001;
    sound?.('drop');
  }
  function tick(dt) {
    if(!item) return;
    if(phase==='taking' || phase==='sipping' || phase==='throwing') {
      age+=dt;
      if(!available()&&!flight) {phase='carry'; age=0;}
      else if(phase==='taking'&&age>=TAKE_TIME) {phase='carry'; age=0;}
      else if(phase==='sipping'&&age>=SIP_TIME) {
        sips--; phase='carry'; age=0; paint(item,sips);
        if(!sips) notify('喝完了，按 G 或「丢掉空杯」把空杯丢掉');
      } else if(phase==='throwing') {
        if(age>=RELEASE&&!flight) release();
        if(age>=THROW_TIME) {phase='spent'; age=0;}
      }
    }
    if(flight) {
      // Bounded substeps prevent an empty cup clipping through a wall during a hitch.
      let remain=dt;
      while(remain>1e-5&&!grounded) {
        const h=Math.min(remain,.03); remain-=h;
        const n=cup.position.clone().addScaledVector(velocity,h);
        if(w.solid?.(n.x,n.z,.068,false,n.y)) {
          n.x=cup.position.x; n.z=cup.position.z;
          velocity.x *= -.32; velocity.z *= -.32;
        }
        const y=floor?.(n.x,n.z,floorY) ?? floorY;
        if(n.y<=y+.072) {
          n.y=y+.072;
          if(velocity.y < -.85) {velocity.y*=-.23; velocity.x*=.4; velocity.z*=.4;}
          else {grounded=true; cup.rotation.x=Math.PI*.47;}
        }
        cup.position.copy(n);
        velocity.y-=9.8*h;
        if(!grounded) {cup.rotation.x+=h*5.1; cup.rotation.z+=h*3.8;}
      }
      flight+=dt;
      cup.scale.setScalar(1-smooth((flight-1.1)/.36));
      if(flight>=1.46) {
        cup.visible=false; item=null; phase='idle'; flight=0;
      }
    }
    showPose();
  }
  return {buy,use,tick,hint, available, holding:()=>!!item&&phase!=='spent', inspect:()=>({item,sips,phase,flight,cup})};
}
