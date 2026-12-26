// Original geometry adapted from the two player-supplied purple mascot references.
// The underlying skeleton still owns movement, boarding and interactions.
import { T, group, orb, put, bake, box, rod } from './kit.js';

const plum=0x8c45d1, shade=0x663093, ink=0x251331;
const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.57});
const soft=new T.MeshStandardMaterial({color:plum,roughness:.61});
const up=new T.Vector3(0,1,0);
function faceAndBody(g,kind,badge){
  const golden=kind===25,otter=kind===26;
  const face=new T.Group(),laugh=new T.Group(),puff=new T.Group();
  const plush=golden?0xffc32f:otter?0x2589b2:plum;
  const profile=new T.CatmullRomCurve3([
    [.004,.303,.005],[.27,.33,.23],[.41,.45,.325],[.47,.71,.385],
    [.462,.91,.383],[.405,1.09,.348],[.331,1.24,.298],
    [.255,1.383,.255],[.226,1.566,.216],[.197,1.678,.182],
    [.129,1.754,.124],[.003,1.78,.003]
  ].map(([x,y,z])=>new T.Vector3(x,y,z)));
  const rgb=[],pos=[],idx=[],rows=90,n=96;
  const lilac=new T.Color(golden?0xfff4d3:otter?0xd9fff6:0xe6cbff),base=new T.Color(plush),flush=new T.Color(0xff926e);
  const p=new T.Vector3(),tint=new T.Color();
  for(let i=0;i<=rows;i++){
    profile.getPointAt(i/rows,p);
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,c=Math.cos(a),x=p.x*Math.sin(a),y=p.y;
      const cheek=Math.exp(-(((Math.abs(x)-.171)/.074)**2+((y-1.421)/.068)**2))*Math.max(0,c);
      const z=p.z*c+.01*cheek;
      const bib=(x/.347)**2+((y-.73)/.485)**2;
      const blend=c<=0?0:1-T.MathUtils.smoothstep(bib,.96,1.045);
      tint.copy(base).lerp(lilac,blend).lerp(flush,cheek*.22);
      tint.multiplyScalar(.78+.28*i/rows);
      pos.push(x,y,z);rgb.push(tint.r,tint.g,tint.b);
      if(i){const h=(i-1)*n+j,k=(i-1)*n+(j+1)%n;idx.push(h,k,h+n,k,k+n,h+n);}
    }
  }
  const body=new T.BufferGeometry();
  body.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  body.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  body.setIndex(idx);body.computeVertexNormals();
  put(g,body,skin,0,0,0);
  const arc=(parent,color,pts,r)=>put(parent,new T.TubeGeometry(
    new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),18,r,8),color,0,0,0);
  for(const s of [-1,1]){
    if(golden){
      orb(g,0xff9f4f,s*.144,1.465,.197,.044,.019,.012).rotation.y=s*.54;
    }else if(otter){
      orb(g,plush,s*.182,1.687,-.025,.082,.09,.065);
      orb(g,0xffdfa8,s*.188,1.69,.017,.048,.057,.033);
      orb(g,0x162d48,s*.221,1.535,-.01,.068,.118,.105);
      orb(g,0x3cf4d3,s*.27,1.535,-.01,.026,.073,.071);
      orb(g,ink,s*.285,1.535,-.01,.017,.057,.055);
      for(let j=-1;j<=1;j++)arc(g,0xe7ffff,[[s*.152,1.451+j*.021,.207],[s*.245,1.452+j*.03,.184],[s*.30,1.445+j*.04,.167]],.003);
    }
    const eye=group(face,s*.112,1.566,.188,s*.43);
    orb(eye,ink,0,0,0,.053,.061,.028);
    orb(eye,kind===23?0x8edca0:0xfffcf1,0,0,.005,.05,.058,.029);
    orb(eye,0x10151c,-s*.004,-.007,.027,.029,.035,.016);
    orb(eye,0xf6fff3,-.01,.01,.041,.007,.008,.003);
    arc(laugh,ink,[[s*.047,1.55,.222],[s*.104,1.59,.196],[s*.168,1.553,.16]],.009);
    orb(laugh,0xff977f,s*.156,1.489,.203,.052,.022,.012).rotation.y=s*.58;
    orb(puff,ink,s*.11,1.565,.202,.064,.012,.016).rotation.y=s*.48;
    orb(puff,0xffa98c,s*.168,1.433,.19,.081,.069,.063);
  }
  if(otter)arc(g,ink,[[-.226,1.58,0],[-.153,1.751,0],[0,1.807,0],[.153,1.751,0],[.226,1.58,0]],.023);
  if(otter)orb(g,ink,0,1.507,.247,.034,.021,.021);
  arc(face,ink,[[-.087,1.458,.237],[0,1.452,.262],[.087,1.458,.237]],.004);
  arc(puff,ink,[[-.075,1.451,.246],[0,1.47,.26],[.075,1.451,.246]],.005);
  const mouth=group(laugh,0,1.445,.259);
  orb(mouth,0x361333,0,0,0,.109,.081,.025);
  orb(mouth,0xf0788c,0,-.042,.014,.069,.03,.014);
  arc(mouth,0xfff5e2,[[-.079,.038,.015],[0,.029,.025],[.079,.038,.015]],.009);
  // Curve the crest around the belly instead of floating a flat card in front.
  const patch=new T.PlaneGeometry(.33,.33,20,20), a=patch.attributes.position;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i);
    a.setZ(i,.393-.88*x*x-.47*y*y+.046*y);
  }
  patch.computeVertexNormals();
  put(g,patch,badge,0,.696,0);
  bake(g);bake(face);bake(puff);g.add(face,laugh,puff);
  laugh.name='捧腹大笑';puff.name='鼓脸';face.name='常态';
  return (pose)=>{
    laugh.visible=pose?.kind==='laugh';puff.visible=pose?.kind==='puff';
    face.visible=!laugh.visible&&!puff.visible;
    mouth.scale.y=.38+.72*(pose?.beat||0);
  };
}
// Original player silhouettes. Use the same animated skeleton for walking,
// grabbing a handlebar and sitting, with the tail hinged to the torso.
const costumes={
  27:{name:'蓝色大肥鱼',coat:0x206bea,foot:0x103995},
  28:{name:'终端橘',coat:0xe77946,foot:0x602e29},
  29:{name:'对话星',coat:0x23b497,foot:0x0b5557},
};
function assistantBody(g,id){
  const fish=id===27,terminal=id===28,{coat,foot}=costumes[id];
  const navy=0x0c2246, milk=0xf7ffff, aqua=0x66f7df;
  const tube=(parent,color,points,r)=>put(parent,new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,7),color,0,0,0);
  const face=group(g),open=new T.Group(),laugh=new T.Group(),puff=new T.Group();
  let tail,flippers=[];
  if(fish){
    const skinGeo=new T.SphereGeometry(1,64,56), p=skinGeo.attributes.position;
    const colors=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const color=new T.Color(0x0d48cc).lerp(new T.Color(0x328fff),.5+.5*y)
        .lerp(new T.Color(0xdafaff),1-T.MathUtils.smoothstep(y-.37*z,-.56,-.405));
      colors.push(color.r,color.g,color.b);
      p.setXYZ(i,x*(.64+.06*z),1.02+y*.683,z*.674);
    }
    skinGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));skinGeo.computeVertexNormals();
    put(g,skinGeo,skin,0,0,0);
    orb(g,0x1553c7,0,1.655,-.11,.085,.231,.166).rotation.x=-.63;
    tail=new T.Group();tail.position.set(0,.93,-.53);
    orb(tail,coat,0,0,-.085,.189,.141,.22);
    for(const s of [-1,1]){
      orb(tail,0x195bdc,s*.173,.061,-.253,.119,.076,.252).rotation.y=-s*.78;
      orb(tail,0x52c3ff,s*.218,.097,-.25,.045,.049,.139).rotation.y=-s*.78;
      const fin=new T.Group();fin.position.set(s*.562,1.012,-.028);
      orb(fin,0x134abf,s*.13,-.034,-.09,.113,.24,.15).rotation.z=s*.52;
      flippers.push(fin);
      for(let j=0;j<3;j++)orb(g,0x8cd9ff,s*(.49-j*.095),1.30+.081*j,-.29-j*.038,.048,.04,.05);
    }
    face.position.set(0,1.208,.627);
  }else{
    orb(g,coat,0,.783,0,.423,.48,.33);
    orb(g,foot,0,1.115,0,.295,.142,.289);
    for(const s of [-1,1])orb(g,foot,s*.421,1.4,0,.083,.141,.131);
    if(terminal){
      box(g,coat,0,1.408,0,.867,.595,.619);
      box(g,navy,0,1.415,.315,.754,.424,.041);
      box(g,foot,0,1.419,-.316,.616,.31,.033);
      for(let i=0;i<5;i++)box(g,0xf7aa6f,.093*(i-2),1.41,-.34,.044,.146,.03);
      for(const s of [-1,1])rod(g,foot,[s*.25,1.688,0],[s*.316,1.811,0],.042);
      tube(g,milk,[[-.125,.87,.339],[-.055,.799,.344],[-.125,.742,.335]],.017);
      box(g,milk,.064,.74,.338,.135,.028,.029);
      face.position.set(0,1.441,.35);
    }else{
      orb(g,milk,0,1.39,0,.463,.393,.366);
      orb(g,navy,0,1.411,.185,.369,.278,.208);
      orb(g,coat,.264,1.137,.066,.118,.162,.117).rotation.z=.74;
      rod(g,foot,[0,1.634,0],[0,1.851,0],.024);
      orb(g,aqua,0,1.871,0,.079,.079,.079);
      for(const s of [-1,0,1])orb(g,milk,s*.102,.797,.326,.036,.036,.036);
      face.position.set(0,1.436,.398);
    }
  }
  const eyeColor=fish?navy:terminal?0xffd69d:aqua;
  for(const s of [-1,1]){
    const x=s*(fish?.215:.156),z=fish?-.014:terminal?0:-.018;
    orb(open,eyeColor,x,0,z,.046,.074,.032);
    if(fish)orb(open,milk,x-.009,.024,z+.027,.015,.019,.009);
    tube(laugh,eyeColor,[[x-.061,-.01,z],[x,.042,z+.019],[x+.061,-.01,z]],.016);
    orb(puff,eyeColor,x,.012,z,.053,.013,.025);
    orb(puff,0xff9994,x,-.104,z+.021,.095,.075,.066);
    orb(face,0xff9a9c,x*1.19,-.088,z-.008,.057,.025,.027);
  }
  tube(open,eyeColor,[[-.078,-.055,.029],[0,-.091,.042],[.078,-.055,.029]],.012);
  orb(laugh,fish?navy:eyeColor,0,-.096,.037,.089,.069,.022);
  orb(laugh,0xf76e81,0,-.121,.053,.057,.028,.013);
  orb(puff,eyeColor,0,-.068,.04,.023,.024,.022);
  const origin=face.position.clone();
  bake(g);
  for(const part of [open,laugh,puff]){bake(part);part.position.copy(origin);g.add(part);}
  if(fish){g.add(tail,...flippers);bake(tail);flippers.forEach(f=>bake(f));}
  return (pose,ride,act,moving)=>{
    laugh.visible=pose?.kind==='laugh';puff.visible=pose?.kind==='puff';open.visible=!laugh.visible&&!puff.visible;
    if(fish){
      const t=performance.now()*.001,active=moving||act.swim;
      tail.rotation.y=Math.sin(t*(active?9:3))*(active?.36:.16);
      tail.rotation.x=(ride||act.seat ? .69 : .09)+.09*Math.sin(t*3);
      flippers.forEach((f,i)=>f.rotation.z=(i?1:-1)*(.15+Math.sin(t*(active?9:3))*.21));
    }
  };
}

export function purpleMascot(body,height,look,badge){
  const scale=height/1.76,kind=look.outfit;
  const root=body.parent, shell=group(root);
  const suit=costumes[kind],express=suit?assistantBody(shell,kind):faceAndBody(shell,kind,badge);
  const coat=suit?suit.coat:kind===25?0xffc32f:kind===26?0x2589b2:soft;
  shell.name=suit?suit.name:kind===25?'黄色奶龙':kind===26?'声波獭':'紫色奶娃';shell.scale.setScalar(scale);
  body.getObjectByName('Spine2').attach(shell);
  const parts=group(root),delta=new T.Vector3();
  const point=(o,v)=>root.worldToLocal(o.getWorldPosition(v));
  const local=(x,y,z,v)=>root.worldToLocal(shell.localToWorld(v.set(x,y,z)));
  function segment(radius,color=coat){
    const m=orb(parts,color,0,0,0,1,1,1);
    return (from,to)=>{
      delta.subVectors(to,from);
      m.position.lerpVectors(from,to,.5);
      m.scale.set(radius*scale,delta.length()/2+radius*scale*.66,radius*scale);
      if(delta.lengthSq()>1e-8)m.quaternion.setFromUnitVectors(up,delta.normalize());
    };
  }
  const limbs=[-1,1].map(s=>{
    const side=s<0?'Right':'Left',bone=name=>body.getObjectByName(side+name);
    const hand=bone('Hand'),foot=bone('Foot'),elbow=bone('ForeArm');
    const upper=segment(.125),lower=segment(.109),leg=segment(.139);
    const bridge=segment(.103),tip=segment(.082);
    const palm=group(parts);
    for(let i=-1;i<=1;i++)orb(palm,ink,i*.031,0,0,.026,.033,.073-.009*Math.abs(i));
    palm.scale.setScalar(scale);
    const toe=orb(parts,suit?suit.foot:kind===25?0xcc7223:kind===26?0x194469:shade,0,0,0,.154*scale,.105*scale,.202*scale);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),e=new T.Vector3();
    return (ride,act,moving)=>{
      point(foot,c);c.x+=s*.079*scale;
      local(s*.178,.521,-.01,a);
      if(!ride&&!act.seat)c.y=Math.max(.053*scale,c.y);
      leg(a,c);
      toe.position.copy(c);toe.position.z+=.037*scale;
      const free=!ride&&!act.seat&&!act.swim&&!act.climb&&!act.drinkPose?.show&&!act.punch&&
        !act.hoopPose&&!act.racketPose&&!act.chargeUse&&!act.washUse&&!act.boarding&&!act.weaponPose;
      local(s*.301,1.196,0,a);
      point(elbow,b);point(hand,c);
      if(act.weaponPose&&!ride){
        const h=act.weaponPose,r=s>0?h.reach:0;
        b.set(s*.427*scale,1.04*scale,.24);
        c.set(h.x+(s>0?.043:0),h.y-.06+r*Math.sin(h.angle),h.z+r*Math.cos(h.angle));
        local(s*.28,1.18,.29,d);
        if(s>0){
          local(.04,1.164,.413,e);
          upper(a,b);lower(b,d);bridge(d,e);tip(e,c);
        }else{upper(a,b);lower(b,c);bridge(b,b);tip(c,c);}
        palm.rotation.y=0;
      }else if(free&&act.expression){
        const cheek=act.expression.kind==='puff', beat=act.expression.beat;
        local(s*.461,cheek?1.18:.975,.181,b);
        local(s*(cheek?.202:.131),cheek?1.404:.942+beat*.054,cheek?.255:.411,c);
        upper(a,b);lower(b,c);bridge(b,b);tip(c,c);palm.rotation.y=-s*.94;
      }else if(free&&!moving&&!act.air){
        local(s*.422,.988,.204,b);
        local(-s*.229,1.112+s*.063,.348,c);
        local(s*.178,1.031+s*.057,.408,d);
        local(-s*.085,1.075+s*.057,.415,e);
        upper(a,b);lower(b,d);bridge(d,e);tip(e,c);
        palm.rotation.y=-s*1.32;
      }else{
        b.x+=s*.212*scale;
        if(free)c.x+=s*.183*scale;
        upper(a,b);lower(b,c);bridge(b,b);tip(c,c);
        palm.rotation.y=0;
      }
      palm.position.copy(c);palm.position.z+=.04*scale;
    };
  });
  return (root,ride,act,moving)=>{express(act.expression,ride,act,moving);for(const draw of limbs)draw(ride,act,moving);};
}
