import { playerRacket } from './people.js';
import { T, clamp } from './kit.js';
import { playerHandPalette } from './wardrobe.js';

// Finger bases and nails are modeled, rather than painted on the screen.
// Local +Z is the direction away from the wrist, +Y is the back of the hand.
const ball = new T.SphereGeometry(1, 12, 8);
const sleeveMesh = new T.CylinderGeometry(.047, .073, 1, 12);
const cuffMesh = new T.CylinderGeometry(.049, .054, 1, 12);
const unitY=new T.Vector3(0,1,0);
const v=()=>new T.Vector3(), smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
function mesh(parent,shape,material,x=0,y=0,z=0,a=1,b=1,c=1){
  const m=new T.Mesh(shape,material);
  m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m;
}
function finger(parent,skin,nails,x,y,z,r,len,nail=true){
  const base=new T.Group();parent.add(base);base.position.set(x,y,z);
  mesh(base,ball,skin,0,0,len*.22,r,r*.84,len*.36);
  const hinge=new T.Group();base.add(hinge);hinge.position.z=len*.51;
  mesh(hinge,ball,skin,0,0,len*.17,r*.88,r*.76,len*.32);
  if(nail)mesh(hinge,ball,nails,0,r*.67,len*.31,r*.62,r*.14,len*.17);
  return {base,hinge};
}
function arm(parent,side,skin,sleeve,accent,nails){
  const piece=new T.Group();piece.name=side<0?'FirstPersonRightArm':'FirstPersonLeftArm';parent.add(piece);
  const hand=new T.Group();hand.name='ModeledPalm';piece.add(hand);
  const tube=mesh(piece,sleeveMesh,sleeve),cuff=mesh(piece,cuffMesh,accent);
  const wrist=mesh(hand,ball,skin,0,0,.004,.035,.026,.036);
  const palm=mesh(hand,ball,skin,0,.002,.049,.044,.026,.055);
  wrist.name='Wrist';palm.name='PalmMesh';
  const digits=[.052,.063,.060,.048].map((len,i)=>
    finger(hand,skin,nails,side*(-.029+i*.019),.002,.084,.0104+(i===1?.001:0),len));
  const thumb=finger(hand,skin,nails,side*-.031,-.005,.04,.014,.055);
  function pose(curl,spread=0){
    digits.forEach(({base,hinge},i)=>{
      base.rotation.set(curl*(.71+i*.051),side*(i-1.25)*spread,0);
      hinge.rotation.x=curl*(.76+i*.044);
    });
    thumb.base.rotation.set(.48+.48*curl,side*(-.68+.18*curl),side*.22);
    thumb.hinge.rotation.x=.33+.7*curl;
  }
  const dir=v(),axisX=v(),axisY=v(),axisZ=v(),basis=new T.Matrix4();
  function point(at,tip,up,elbow,curl,spread=0){
    hand.position.copy(at);
    axisZ.copy(tip).normalize();axisX.crossVectors(up,axisZ);
    if(axisX.lengthSq()<1e-6)axisX.set(1,0,0);
    axisX.normalize();axisY.crossVectors(axisZ,axisX).normalize();
    hand.quaternion.setFromRotationMatrix(basis.makeBasis(axisX,axisY,axisZ));
    dir.copy(at).sub(elbow);
    const L=dir.length();dir.normalize();
    tube.position.copy(elbow).addScaledVector(dir,L*.48);
    tube.quaternion.setFromUnitVectors(unitY,dir);
    tube.scale.y=L*.97;
    cuff.position.copy(at).addScaledVector(dir,-.018);
    cuff.quaternion.copy(tube.quaternion);cuff.scale.y=.052;
    pose(curl,spread);
  }
  return {point,piece,hand};
}

export function firstPersonHands(scene,camera){
  const root=new T.Group();root.name='FirstPersonHands';root.visible=false;scene.add(root);
  const color=new T.Color();
  const mat=(color)=>new T.MeshLambertMaterial({color});
  const skin=mat(0xf3ba98),sleeve=mat(0xf7f4e9),cuff=mat(0x406693),nails=mat(0xffd2bb);
  const arms=[-1,1].map(s=>arm(root,s,skin,sleeve,cuff,nails));
  const fx=v(),up=v(),pos=v(),elbow=v(),target=v(),wheelAxis=v();
  const cupPivot=new T.Group();cupPivot.name='ViewDrink';root.add(cupPivot);
  let cupSource,cupCopy,lastLook,racket;
  const swingRotation=new T.Quaternion(),stroke=new T.Euler();
  const worldFrom=(o,p)=>p.applyQuaternion(o.quaternion).add(o.position);
  const worldDir=(o,p)=>p.applyQuaternion(o.quaternion);
  function drinkCopy(source,at,f,amount){
    if(source!==cupSource){
      cupSource=source;if(cupCopy)cupPivot.remove(cupCopy);
      cupCopy=source.clone(true);cupPivot.add(cupCopy);
    }
    source.children.forEach((node,i)=>{
      const clone=cupCopy.children[i];clone.visible=node.visible;
      clone.scale.copy(node.scale);clone.position.copy(node.position);clone.quaternion.copy(node.quaternion);
    });
    cupCopy.visible=true;cupCopy.position.copy(at).addScaledVector(f,.066);cupCopy.position.y+=.018;
    const yaw=Math.atan2(f.x,f.z);
    cupCopy.rotation.set(-.53*amount,yaw,0,'YXZ');
    cupPivot.visible=true;
  }
  return {
    root, hide(){root.visible=false;},
    paint(p,actor,vehicle,step,t,slot=0){
      root.visible=true;root.userData.context=p.ride&&vehicle?(p.passenger&&!vehicle.open?'passenger':vehicle.kind):'foot';
      cupPivot.visible=false;
      if(racket)racket.visible=false;
      const look=actor?.look;
      if(look!==lastLook){
        lastLook=look;
        const c=playerHandPalette(look);
        skin.color.set(c.skin);sleeve.color.set(c.sleeve);cuff.color.set(c.accent);
        nails.color.copy(skin.color).lerp(color.setHex(0xffe3d1),.42);
      }
      if(slot){
        root.userData.context='equipment';
        for(const [i,s] of [-1,1].entries()){
          const right=s===1;
          const heavy=slot>=8;
          pos.set(right ? .154 : heavy ? .066 : .024,heavy ? -.246 : right ? -.207 : -.203,
            right ? -.283 : slot===1 ? -.35 : heavy ? -.539 : -.464);
          const h=p.weaponPose;
          if(h){
            pos.y-=.08*h.dip+(right?0:.19*h.draw);
            pos.z+=.033*h.kick+(right?0:.104*h.draw);
            pos.x+=(right?-.022:.056)*h.dip;
          }
          if(slot===9&&h)pos.set(right?.163:.126,(right?-.32:-.102)-.086*h.dip,right?-.41:-.659);
          if(slot===3&&h){
            pos.set(.15+.054*h.lift-.31*h.swing,-.243+.056*h.lift-.035*h.swing,right?-.326:-.405);
          }
          elbow.set(s*.287,-.376,-.092);
          fx.set(right?-.32:.56,.24,-1);up.set(0,1,0);
          arms[i].point(worldFrom(camera,pos),worldDir(camera,fx),worldDir(camera,up),
            worldFrom(camera,elbow),1.23,.011);
        }
        return;
      }
      const wheel=p.ride&&!p.passenger&&vehicle?.steeringWheel;
      const bar=p.ride&&vehicle?.handlebars;
      if(wheel||bar){
        const q=vehicle.root;
        for(const [i,s] of [-1,1].entries()){
          if(wheel){
            const rim=wheel.children[0],a=s*1.19;
            fx.set(Math.sin(a),Math.cos(a),0).applyQuaternion(rim.quaternion).applyQuaternion(wheel.quaternion);
            up.set(0,0,-1).applyQuaternion(wheel.quaternion);
            target.set(.173*Math.sin(a),.173*Math.cos(a),0).applyQuaternion(rim.quaternion)
              .applyQuaternion(wheel.quaternion).add(wheel.position);
            // The base of the fingers sits at the wheel tube, not on the dash.
            pos.copy(target).addScaledVector(fx,-.062).addScaledVector(up,.017);
            elbow.set(.385+s*.217,vehicle.kind==='truck'?1.405:.805,vehicle.kind==='truck'?1.69:.088);
          } else {
            const isMoto=vehicle.kind==='moto';
            target.set(s*(isMoto?.300:.299),isMoto?1.089:1.16,isMoto?-.312:-.26);
            worldFrom(bar,target); // includes front fork's exact steering angle
            fx.set(0,0,1).applyQuaternion(bar.quaternion);up.set(0,1,0);
            pos.copy(target).addScaledVector(fx,-.098);pos.y+=.025;
            elbow.set(s*.286,isMoto?.841:.88,vehicle.kind==='parcel'?-.035:-.155);
          }
          arms[i].point(worldFrom(q,pos),worldDir(q,fx),worldDir(q,up),worldFrom(q,elbow),1.22,.018);
        }
        return;
      }
      if(p.ride&&vehicle&&!vehicle.open){
        // The passenger is seated on the other side and keeps both hands low.
        const q=vehicle.root,truck=vehicle.kind==='truck',h=truck?1.765:vehicle.kind==='suv'?1.009:.944,z=truck?2.30:.499;
        for(const [i,s] of [-1,1].entries()){
          pos.set(-.385+s*.134,h-.018*s,z);elbow.set(-.385+s*.24,h+.014,z-.31);
          fx.set(s*-.17,-.2,1);up.set(0,1,0);
          arms[i].point(worldFrom(q,pos),worldDir(q,fx),worldDir(q,up),worldFrom(q,elbow),.39,.068);
        }
        return;
      }
      // A seated reader reaches toward the actual tabletop/book in the scene.
      // Turning the camera or pressing V does not reposition the desk or book.
      if(p.classBook&&(!p.drinkPose?.show||p.classBook.phase!=='closed')){
        root.userData.context='classroom';
        for(const [i,s] of [-1,1].entries()){
          const grip=p.classBook.hands(s,target,elbow,fx);
          if(!grip){
            const yaw=p.seat.yaw, c=Math.cos(yaw), a=Math.sin(yaw);
            target.set(p.x+c*s*.135+a*.20,p.y+.698,p.z-a*s*.135+c*.20);
            elbow.set(p.x+c*s*.207+a*.065,p.y+.749,p.z-a*s*.207+c*.065);
            fx.set(a,-.24,c);
          }
          up.set(0,1,0);
          arms[i].point(target,fx,up,elbow,grip?.64:.43,grip?.025:.05);
        }
        return;
      }
      const gait=clamp((p.gait||0)/7.8,0,1),breathe=Math.sin(t*2.1),narrow=clamp(camera.aspect*.82,.55,1);
      const drink=!p.ride&&p.drinkPose?.show&&p.drinkPose?.cup?.visible?p.drinkPose:null;
      for(const [i,s] of [-1,1].entries()){
        const swing=Math.sin(step+s*Math.PI*.5),jump=p.air?.055:0;
        const attack=p.punch&&p.combo!==2&&s===(p.combo===0?1:-1)?p.punch:0;
        const swim=p.swim?Math.cos(t*4+s*1.7):0;
        const hold=drink&&s>0;
        const sip=hold&&drink.phase==='sipping'?smooth(drink.age/.30)*(1-smooth((drink.age-.69)/.36)):0;
        const take=hold&&drink.phase==='taking'?.095*Math.sin(Math.PI*smooth(drink.age/.46)):0;
        const toss=hold&&drink.phase==='throwing'?Math.sin(Math.PI*smooth(drink.age/.48))*.11:0;
        const skate=p.ride&&vehicle?.kind==='skate';
        pos.set(s*(.246*narrow+Math.abs(swim)*.087-.094*attack-.11*sip)+(skate?(vehicle.lean||0)*.105:0),
          -.293+.011*breathe+.104*gait*swing+jump+.125*attack+.102*swim+.058*Number(!!hold)+.12*sip+.055*toss,
          -.635-.10*gait*swing-.25*attack-.106*swim+.19*sip-take-toss);
        const batting=s>0&&p.racketPose?.badminton;
        const hit=batting?p.racketPose.swing:0;
        if(batting)pos.set(.29*narrow-.27*hit,-.236+.14*hit,-.57-.22*hit);
        elbow.set(s*.321*narrow,-.479,-.326);
        fx.set(-s*.21,.24+attack*.20,-1);
        up.set(0,1,0);
        arms[i].point(worldFrom(camera,pos),worldDir(camera,fx),worldDir(camera,up),worldFrom(camera,elbow),
          batting?1.25:hold?1.07:attack?1.25:.34+.5*gait,.074*(1-gait));
        if(batting){
          racket??=playerRacket(root);
          racket.visible=true;racket.scale.setScalar(.84);
          racket.position.copy(pos).addScaledVector(fx,.05);
          stroke.set(-.42-.72*hit,.07,-.31+.92*hit,'YXZ');
          racket.quaternion.copy(camera.quaternion).multiply(swingRotation.setFromEuler(stroke));
        }
        if(hold)drinkCopy(drink.cup,pos,fx,sip);
      }
    },
  };
}
