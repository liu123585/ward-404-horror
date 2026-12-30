import {T} from './kit.js';
import {roadNoise} from './sound.js';

// Four draw calls at most, shared by the entire near field.
export function roadFeedback(scene,low){
  const pose=new T.Object3D(),point=new T.Vector3(),tint=new T.Color();
  function batch(name,n,additive,track=false){
    const map=document.createElement('canvas');map.width=map.height=64;
    const c=map.getContext('2d');
    if(track){
      for(let x=0;x<64;x++){
        c.fillStyle='rgba(255,255,255,'+(x%16<3?.26:.82)*Math.min(1,x/5,(64-x)/5)+')';
        c.fillRect(x,0,1,64);
      }
    }else{
      const g=c.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,'white');g.addColorStop(.26,'#ffffff77');g.addColorStop(1,'#ffffff00');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    }
    const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(map),transparent:true,depthWrite:false,
      opacity:track?.62:1,blending:additive?T.AdditiveBlending:T.NormalBlending,
      polygonOffset:track,polygonOffsetFactor:-2,polygonOffsetUnits:-1});
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(),material,n);
    mesh.count=0;mesh.frustumCulled=false;mesh.name=name;scene.add(mesh);
    return mesh;
  }
  const lights=batch('行车灯晕',128,true),mist=batch('车轮扬尘与水雾',low?32:80,true),rubber=batch('急刹胎印',low?64:160,false,true);
  // Tapered blue plume with a short hot core, in exhaust-local space.
  const jets=batch('加速尾焰',64,true);
  const jetPoint=new T.Vector3();
  function boost(v,ports,gain,time,camera){
    const bike=v.kind==='moto'?.62:1;
    for(const [x,y,z,tilt] of ports){
      const length=bike*(.33+.69*gain)*(.94+.07*Math.sin(time*53+x*31));
      for(let i=0;i<12;i++){
        const u=i/11,f=length*u;
        jetPoint.set(x,y+tilt*f,z-.045-f).applyQuaternion(v.root.quaternion).add(v.root.position);
        pose.position.copy(jetPoint);
        pose.quaternion.copy(camera.quaternion);
        pose.scale.setScalar(bike*(.43-.24*u)*(.7+.3*gain));
        tint.setRGB(.035+.73*(1-u)**7,.08+.82*(1-u)**3,1.2).multiplyScalar(gain*(1-u*u));
        put(jets,tint);
      }
    }
  }
  // One pooled billboard batch for the whole street. Exhaust is translucent
  // rather than luminous. Decouple old vapor from the moving tailpipe.
  const budget=low?36:104,vapor=batch('排气冷凝雾',budget,false);
  const alpha=new T.InstancedBufferAttribute(new Float32Array(budget),1);
  vapor.geometry.setAttribute('vaporAlpha',alpha);
  vapor.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float vaporAlpha; varying float density;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n density=vaporAlpha;');
    shader.fragmentShader='varying float density;\n'+
      shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=density;');
  };
  const pool=Array.from({length:budget},()=>({at:new T.Vector3(),velocity:new T.Vector3(),life:0}));
  const emitters=new WeakMap();
  let cursor=0;
  function exhaust(v,ports,dt,time,speed,load,cold,fade){
    let e=emitters.get(v);
    if(!e){e={clock:1};emitters.set(v,e);}
    const magnitude=Math.abs(speed);
    const rate=(cold>.6?10:6)+7*load;
    e.clock+=dt*rate;
    if(e.clock<1)return;
    e.clock%=1;
    for(const [x,y,z,tilt] of ports){
      const puff=pool[cursor++%budget],jitter=Math.random()-.5;
      const jet=.84+load*1.83+.15*Math.sin(time*21);
      puff.at.set(x,y,z-.048).applyQuaternion(v.root.quaternion).add(v.root.position);
      puff.velocity.set(jitter*.34,.21+tilt*jet,.32*speed-jet).applyQuaternion(v.root.quaternion);
      puff.age=0;
      puff.life=(.45+.64*cold+.12*jitter)/(1+magnitude*.053);
      puff.amount=fade*(.079+.31*cold+.062*load)/(1+magnitude*.095);
      puff.size=(v.kind==='moto'?.75:1)*(.91+jitter*.19);
    }
  }
  function drawExhaust(dt,time,camera,night){
    vapor.count=0;
    tint.setHex(night?0x8591a3:0xe6e9ed);
    for(const m of pool){
      if(!m.life)continue;
      const u=m.age/m.life;
      if(u>=1){m.life=0;continue;}
      m.at.addScaledVector(m.velocity,dt);
      m.velocity.multiplyScalar(Math.exp(-dt*2.8));
      m.velocity.y+=dt*1.16;
      m.velocity.x+=dt*(.24+.19*Math.sin(time*1.7+m.at.z));
      pose.position.copy(m.at);
      pose.quaternion.copy(camera.quaternion);
      const size=m.size*(.164+u*.86);
      pose.scale.set(size,size*(.85+u*.31),1);
      alpha.setX(vapor.count,m.amount*(1-u)**1.7);
      put(vapor,tint);
      m.age+=dt;
    }
    if(vapor.count)alpha.needsUpdate=true;
  }
  const particles=[],lines=[],previous=new WeakMap();
  let last=null;
  function put(mesh,color){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    pose.updateMatrix();mesh.setMatrixAt(mesh.count,pose.matrix);mesh.setColorAt(mesh.count++,color);
  }
  function rear(v,side){
    return point.set(side*(v.kind==='truck'?1.018:.848),0,v.wheels[0]?.parent.position.z??-v.base/2)
      .applyQuaternion(v.root.quaternion).add(v.root.position);
  }
  return (dt,time,p,traffic,world,camera,night)=>{
    lights.count=mist.count=rubber.count=jets.count=0;
    const wet=!!world.climate?.rain,snow=world.frozen,dim=night||wet||world.climate?.label==='浓雾';
    let loud=0,pan=0,rate=0;
    for(const v of traffic.list){
      if(!v.root.visible||v.wrecked||(v.open&&v.kind!=='moto')||(!v.traffic&&v!==traffic.active))continue;
      const q=v.root.position,d=q.distanceTo(camera.position);
      if(d>88)continue;
      const ours=v===traffic.active&&!p.passenger,speed=ours?p.speed:v.traffic?.now||0;
      const prev=previous.get(v);
      const ports=v.root.userData.outlets;
      if(ports&&!v.afloat&&!v.flying&&!v.charging&&d<(low?21:38)){
        const load=ours?Math.min(1,(v.thrust||0)+(v.kind==='moto'&&p.speed>0?.28:0)):
          T.MathUtils.clamp((speed-(prev??speed))/Math.max(.005,dt)*.22,0,1);
        const cold=snow?1:wet?.43:world.climate?.label==='浓雾'?.59:night?.24:0;
        if(ours&&speed>.35&&!v.brakingLights&&v.surge>.08)
          boost(v,ports,Math.min(1,v.surge*1.65),time,camera);
        exhaust(v,ports,dt,time,speed,load,cold,1-T.MathUtils.smoothstep(d,13,low?21:38));
      }
      if(v.open)continue;
      const brake=ours?v.brakingLights:prev!=null&&prev-speed>dt*1.7;
      previous.set(v,speed);
      const level=Math.min(1,Math.abs(speed)/13)*Math.max(0,1-d/29)**2;
      if(!ours&&level>loud){
        loud=level;rate=speed;
        pan=point.copy(q).sub(camera.position).normalize().dot(pose.position.setFromMatrixColumn(camera.matrixWorld,0));
      }
      const end=v.kind==='truck'?2.91:v.kind==='suv'?2.39:2.32;
      for(const front of [-1,1]){
        const reversing=front<0&&speed<-.4,stopping=front<0&&brake;
        if(!dim&&!stopping&&!reversing)continue;
        const facing=point.copy(camera.position).sub(q).normalize().applyAxisAngle(up,-v.root.rotation.y).z*front;
        if(facing<=0)continue;
        const glow=(stopping?1.55:reversing?.93:front>0?.64:.32)*Math.min(1,facing*2);
        tint.setHex(front>0||reversing?0xddefff:0xff1806).multiplyScalar(glow);
        for(const side of [-1,1]){
          pose.position.set(side*.63,v.kind==='truck'?.94:.8,front*end).applyQuaternion(v.root.quaternion).add(q);
          pose.quaternion.copy(camera.quaternion);pose.scale.set(.94,.49,1);put(lights,tint);
        }
      }
    }
    drawExhaust(dt,time,camera,night);
    roadNoise(loud,pan,rate,wet,p.ride?Math.abs(p.speed):0);
    const v=p.ride&&!p.passenger&&!p.board&&!p.air?traffic.active:null;
    const speed=Math.abs(p.speed);
    // Include the segment leading into the first brake frame, even when
    // a slow render spans several fixed physics steps.
    const initial=last?.v===v?Math.max(speed,last.speed):speed;
    if(v?.afloat&&speed>.4){
      const level=world.lake(p.x,p.z),strength=Math.min(1,speed/11);
      for(const side of [-1,1])for(let i=0;i<12;i++){
        const u=(i+time*10)%12/12;
        pose.position.set(side*((v.narrow?.24:1.12)+u*1.8),0,Math.sign(p.speed)*(v.base*.42-u*(4+strength*5)))
          .applyAxisAngle(up,p.yaw).add(v.root.position);
        if(world.lake(pose.position.x,pose.position.z)==null)continue;
        pose.position.y=level+.065+.19*strength*(1-u)*Math.abs(Math.sin(i*7+time*8));
        pose.quaternion.copy(camera.quaternion);
        pose.scale.set(1.3+u,.32+strength*.63,1);
        put(mist,tint.setHex(0xceefff).multiplyScalar((1-u)*strength));
      }
    }
    if(v&&!v.afloat&&!v.open&&!v.wrecked&&initial>5){
      const hard=v.brakingLights&&initial>7;
      const road=world.surfaceAt(p.x,p.z,p.y)!=='grass';
      const current={v,speed,ends:[]};
      for(const side of [-1,1]){
        const a=rear(v,side),b=last?.ends[side===-1?0:1];
        if(road&&!wet&&!snow&&world.surfaceAt(a.x,a.z,a.y)!=='grass'){
          current.ends[side===-1?0:1]=a.clone();
          if(hard&&last?.v===v&&b&&a.distanceTo(b)<Math.min(10,dt*initial+1)){
            lines.push({a:a.clone(),b,time});
            if(lines.length>rubber.instanceMatrix.count)lines.shift();
          }
        }
        if(wet||snow||hard||(!road&&speed>10)){
          if(particles.length>=mist.instanceMatrix.count)particles.shift();
          particles.push({x:a.x,y:a.y,z:a.z,dx:side*Math.cos(p.yaw),dz:-side*Math.sin(p.yaw),
            age:0,life:wet?.43:.68,color:wet?0x9fc6ec:snow?0xf1fcff:road?0xbbbdc2:0xc19a68});
        }
      }
      last=current;
    }else last=null;
    for(let i=particles.length-1;i>=0;i--){
      const m=particles[i],u=m.age/m.life;m.age+=dt;
      if(u>=1){particles.splice(i,1);continue;}
      pose.position.set(m.x+m.dx*u*.42,m.y+.14+u*.58,m.z+m.dz*u*.42);
      pose.quaternion.copy(camera.quaternion);pose.scale.setScalar(.38+u*1.2);
      put(mist,tint.setHex(m.color).multiplyScalar((1-u)**2*(night?.065:.21)));
    }
    while(lines.length&&time-lines[0].time>11)lines.shift();
    if(wet||snow)lines.length=0;
    for(const {a,b} of lines){
      pose.position.lerpVectors(a,b,.5);pose.position.y+=.017;
      point.subVectors(a,b);
      pose.rotation.set(-Math.PI/2+Math.atan2(point.y,Math.hypot(point.x,point.z)),Math.atan2(point.x,point.z),0,'YXZ');
      pose.scale.set(.194,point.length()+.01,1);
      put(rubber,tint.setHex(0x111214));
    }
    for(const m of [lights,mist,rubber,vapor,jets])if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
  };
}
const up=new T.Vector3(0,1,0);
