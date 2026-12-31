import {T, clamp, group, orb, put, shadow} from './kit.js';

const dims={cycle:[.35,1.11,.80],ev:[.41,1.16,.87],moto:[.49,1.21,.68],
  skate:[.17,.48,.13],parcel:[.65,1.42,.85],sedan:[.91,2.24,1.1],suv:[.91,2.31,1.1],truck:[1.08,2.85,1.7]};
const labels=['front','rear','left','right'];

export function applyWear(v, dx, dz, severity, yaw=v.root.rotation.y, rng=Math.random) {
  const d=dims[v.kind];
  if(!d||v.wrecked||!Number.isFinite(severity)||severity<2.9)return null;
  const c=Math.cos(yaw), s=Math.sin(yaw);
  const x=dx*c-dz*s, z=dx*s+dz*c;
  const end=Math.abs(z)>=Math.abs(x)*.82;
  const side=end?(z>=0?'front':'rear'):(x>=0?'left':'right');
  // Cosmetic scuffs never accumulate into mechanical failure.
  const heavy=severity>=15;
  const amount=Math.min(.43,Math.max(0,severity-5)**2*.00095);
  const wear=v.wear??={total:0,front:0,rear:0,left:0,right:0,marks:{},heavyHits:0};
  const wasCritical=wear.total>=.70;
  if(heavy)wear.heavyHits++;
  wear.total=Math.min(1,wear.total+amount);
  wear[side]=Math.min(1,wear[side]+Math.max(.025,amount));
  wear.marks[side]??=(end?x:z);
  if(wear.total>=1) {
    v.wrecked=true;
    // A rare, delayed visual effect on a subsequent hard crash. No area damage.
    const car=['sedan','suv','truck'].includes(v.kind);
    if(car && wasCritical && wear.heavyHits>=3 && severity>=22 && rng()<.05)
      v.wreckFxDelay=4.5;
  }
  if((!wasCritical && wear.total>=.70)||v.wrecked)wear.smokeAge=0;
  redraw(v,d);
  return {side,wrecked:!!v.wrecked,warning:!wasCritical && wear.total>=.70};
}

function redraw(v,[half,len,bodyHeight]) {
  const wear=v.wear;
  if(!wear.originals) {
    wear.originals=[];
    for(const part of new Set([v.body,v.door,v.passengerDoor,v.handlebars]))if(part) {
      for(const mesh of part.children)if(mesh.isMesh&&mesh.geometry.attributes.color){
        const orig=mesh.geometry;
        mesh.geometry=orig.clone();
        wear.originals.push({mesh,orig,part});
      }
    }
  }
  for(const {mesh,orig,part} of wear.originals) {
    const src=orig.attributes.position, old=orig.attributes.color;
    const bend=Math.min(1,len/2.24);
    const dst=mesh.geometry.attributes.position,tint=mesh.geometry.attributes.color;
    for(let i=0;i<src.count;i++){
      const lx=src.getX(i),z=src.getZ(i)+part.position.z, y=src.getY(i);
      const x=part.position.x+part.scale.x*lx;
      const endFade=T.MathUtils.smoothstep((Math.abs(z)/len),.59,1);
      const sideFade=T.MathUtils.smoothstep((Math.abs(x)/half),.55,1);
      const end=wear[z>=0?'front':'rear']*endFade;
      const side=wear[x>=0?'left':'right']*sideFade;
      const ripple=.76+.24*Math.cos(x*13+z*7+y*11);
      const dent=Math.max(end,side);
      dst.setXYZ(i,lx-Math.sign(x)*part.scale.x*side*.17*ripple*bend,
        y+(end*.14-side*.1)*ripple*bend,src.getZ(i)-Math.sign(z)*end*.28*ripple*bend);
      if(v.wrecked){
        // Replace the paint hue rather than dimming it, so even a bright
        // vehicle reads as charcoal black while the dents stay legible.
        const lightness=.2126*old.getX(i)+.7152*old.getY(i)+.0722*old.getZ(i);
        const soot=.007+.018*clamp(lightness,0,1)+.005*ripple;
        tint.setXYZ(i,soot,soot,soot);
      } else {
        const f=Math.max(.32,1-dent*.48);
        tint.setXYZ(i,old.getX(i)*f,old.getY(i)*f,old.getZ(i)*f);
      }
    }
    dst.needsUpdate=tint.needsUpdate=true;
    mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();
  }
  // Broken-paint bands are readable from the driving camera, even on dark cars.
  wear.patches??={};
  for(const side of labels)if(wear[side]){
    const end=side==='front'||side==='rear', sign=side==='front'||side==='left'?1:-1;
    const p=wear.patches[side]??=(group(v.root));
    p.name='impact-scrape-'+side;
    const a=wear[side],small=Math.min(1,half/.91);
    if(end){
      p.position.set(clamp(wear.marks[side],-.5,.5)*.52,bodyHeight*.68,sign*(len+(.082-a*.15)*small));
      p.rotation.y=sign===1?0:Math.PI;
    } else {
      p.position.set(sign*(half+(.021-a*.07)*small),bodyHeight*.70,clamp(wear.marks[side],-.72,.72)*len*.7);
      p.rotation.y=sign*Math.PI/2;
    }
    if(!p.children.length) {
      for(const [i,look] of [0x1a2027,0xa5a6a2,0x343942].entries()){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute([
          -.48,-.033,0,-.22,.046,0,.27,.025,0, .49,-.009,0,.12,-.052,0,-.18,-.04,0,
        ],3));geo.setIndex([0,5,1,1,5,2,2,5,4,2,4,3]);geo.computeVertexNormals();
        const m=put(p,geo,look,0,(i-1)*.045,i*.002);
        m.castShadow=false;m.rotation.z=(i-1)*.19;
      }
    }
    p.scale.setScalar((.62+a*.56)*small);
  }
  if(wear.total>=.70&&!wear.smoke&&v.kind!=='cycle'&&v.kind!=='skate'){
    const smoke=wear.smoke=group(v.root,0,bodyHeight,len*.55);
    smoke.name='wreck-smoke';
    for(let i=0;i<4;i++) {
      plume(smoke,0x272424);
    }
  }
}

// Material overrides belong to this wreck only. Vehicle templates are shared.
export function ageWreck(v,dt,occupied){
  if(!v.wrecked)return false;
  if(!v.charred){
    const parts=[],materials=new Map();
    v.root.traverse(m=>{
      if(!m.isMesh||m.parent===v.wear?.smoke||m.parent===v.fire||m.name==='车载地图')return;
      const original=m.material;
      const coat=src=>{
        const key=src===shadow?'shadow':src.vertexColors?'dented':'trim';
        if(!materials.has(key)){
          const mat=key==='shadow'?shadow.clone():new T.MeshStandardMaterial({
            color:key==='trim'?0x191a1c:0xaca9a7,vertexColors:key==='dented',roughness:.94,
            metalness:.09,side:T.DoubleSide});
          materials.set(key,mat);
        }
        return materials.get(key);
      };
      parts.push([m,original]);m.material=Array.isArray(original)?original.map(coat):coat(original);
    });
    v.charred={parts,materials,age:0,opacity:1};
  }
  const c=v.charred;
  c.age=occupied?0:c.age+dt;
  const opacity=1-T.MathUtils.smoothstep(c.age,16,18);
  if(c.opacity!==opacity){
    c.opacity=opacity;
    for(const [key,m] of c.materials){
      const blend=opacity<1||key==='shadow';
      if(m.transparent!==blend){m.transparent=blend;m.depthWrite=!blend;m.needsUpdate=true;}
      m.opacity=opacity*(key==='shadow'?shadow.opacity:1);
    }
    if(v.wear?.smoke)for(const m of v.wear.smoke.children)m.material.opacity*=opacity;
  }
  return c.age>=18;
}

export function stepWear(v,dt) {
  const s=v.wear?.smoke;
  if(s){
    const t=v.wear.smokeAge=(v.wear.smokeAge??0)+dt;
    s.visible=t<24;
    if(s.visible)s.children.forEach((m,i)=>{
      const a=(t*.58+i*.247)%1;
      m.position.set((i-1.5)*.10+a*.38, a*3.4,(i%2-.5)*.25);const size=.55+a*1.8;m.scale.set(size,size,1);
      m.material.opacity=(v.wrecked?.64:.32)*Math.sin(a*Math.PI);
    });
  }
  if(v.wreckFxDelay!==undefined&&(v.wreckFxDelay-=dt)<=0) {
    delete v.wreckFxDelay;
    return true;
  }
  return false;
}

export function clearWear(v) {
  if(v.charred){
    for(const [mesh,material] of v.charred.parts)mesh.material=material;
    for(const m of v.charred.materials.values())m.dispose();
    delete v.charred;
  }
  const w=v.wear;
  if(w) {
    for(const {mesh,orig} of w.originals??[]){mesh.geometry.dispose();mesh.geometry=orig;}
    for(const o of [...Object.values(w.patches??{}),w.smoke].filter(Boolean)){
      o.traverse(m=>{if(m.isMesh||m.isSprite){if(o!==w.smoke)m.geometry.dispose();else m.material.dispose();}});
      o.removeFromParent();
    }
  }
  delete v.wear;delete v.wrecked;delete v.wreckFxDelay;delete v.wreckRoute;delete v.barrierWearAt;delete v.wearHitAt;delete v.planterImpactAt;
}

let puff;
export function plume(parent,color,hot=false){
  if(!puff){
    const c=document.createElement('canvas');c.width=c.height=96;
    const ctx=c.getContext('2d');
    for(let i=0;i<21;i++){
      const x=48+Math.sin(i*7)*i*.97,y=48+Math.cos(i*7)*i*.89,r=36-i*.83;
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(255,255,255,.46)');g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
    }
    puff=new T.CanvasTexture(c);
  }
  const m=new T.Sprite(new T.SpriteMaterial({map:puff,color,depthWrite:false,transparent:true,toneMapped:false,blending:hot?T.AdditiveBlending:T.NormalBlending}));
  parent.add(m);return m;
}
export function crashBurst(scene) {
  const events=[];
  const flash=new T.MeshBasicMaterial({color:0xffa438,transparent:true,depthWrite:false});
  const ember=new T.MeshBasicMaterial({color:0xffcf66,transparent:true,depthWrite:false});
  const shell=new T.SphereGeometry(1,9,6);
  return {
    fire(v) {
      const q=v.root.position;
      let e=events.find(e=>!e.root.visible);
      if(!e && events.length>=4)e=events.reduce((x,y)=>x.age>y.age?x:y);
      if(!e){
        const root=group(scene);
        root.name='arcade-wreck-burst';
        const core=plume(root,flash.color,true);
        core.castShadow=false;
        for(let i=0;i<26;i++){
          const mat=ember.clone();
          if(i>=18)mat.color.setHex(0x403937);
          else mat.blending=T.AdditiveBlending;
          if(i>=18||i<7){plume(root,mat.color,i<7);mat.dispose()}
          else put(root,shell,mat,0,0,0).castShadow=false;
        }
        const wave=put(root,new T.RingGeometry(.88,1,44),new T.MeshBasicMaterial({color:0xffcb89,side:T.DoubleSide,transparent:true,depthWrite:false}),0,-.9,0);
        wave.rotation.x=-Math.PI/2;wave.castShadow=false;
        const lamp=new T.PointLight(0xff9238,0,11);root.add(lamp);
        e={root,lamp,age:0};events.push(e);
      }
      e.root.position.set(q.x,q.y+1,q.z);
      e.root.visible=true;e.age=0;
    },
    step(dt) {
      for(const e of events)if(e.root.visible){
        const a=e.age+=dt;
        if(a>1.85){e.root.visible=false;continue;}
        e.root.children.forEach((m,i)=>{
          const b=i*2.4,w=Math.min(1,a/.82);
          if(m===e.lamp){m.intensity=66*Math.exp(-a*7);return;}
          if(i===27){m.scale.setScalar(.24+4.3*Math.sqrt(w));m.material.opacity=.8*(1-w)**3;return;}
          if(i>18){
            const t=a/1.85;
            m.position.set(Math.cos(b)*(.4+t),.36+t*(2.6+i%3),Math.sin(b)*(.4+t));
            m.scale.setScalar(1.1+3.4*t);m.material.rotation=b+t;
            m.material.opacity=.59*Math.min(1,8*t)*(1-t);
            return;
          }
          if(i){
            m.position.set(Math.cos(b)*a*(2+i%3*.37),a*(2+i%4*.19)-a*a*1.35,Math.sin(b)*a*(2+i%3*.37));
            m.scale.setScalar(i<=7?1.6+1.5*w:(1-w)*.068+.01);m.material.opacity=1-w;
          }else {
            m.position.y=a*.9;m.scale.setScalar(.8+Math.sqrt(w)*5.8);
            m.material.opacity=.74*Math.max(0,1-w*1.6);
          }
        });
      }
    },
  };
}
