// Original geometry adapted from the two player-supplied purple mascot references.
// The underlying skeleton still owns movement, boarding and interactions.
import { T, group, orb, put, bake } from './kit.js';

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
// Three campus companions share the player's skeleton and expression timeline.
function companionShell(g,k,badge,coat){
  const fish=k===27,bot=k===28,navy=0x10263c,white=0xe8fcff,light=bot?0xffdc83:0x67ffde;
  const eyes=[],cheeks=[];
  const shell=new T.MeshStandardMaterial({color:coat,roughness:fish?.37:.5,metalness:fish?.02:.12});
  const porcelain=new T.MeshStandardMaterial({color:white,roughness:.48});
  const strip=(parent,col,points,r)=>put(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),22,r,8),col,0,0,0);
  const pod=(parent,col,x,y,z,a,b,c)=>put(parent,new T.SphereGeometry(1,42,28),col,x,y,z,a,b,c);
  const tail=group(g,0,.86,-.31),fins=[];
  const crown=group(g,0,1.53,-.01);
  pod(g,shell,0,.88,0,.474,.58,.388);
  pod(g,porcelain,0,.795,.123,.407,.45,.296);
  pod(g,shell,0,1.334,0,fish?.546:bot?.462:.43,fish?.407:.339,.389);
  if(fish){
    pod(g,0x095abb,0,1.527,-.21,.068,.274,.153).rotation.x=-.65;
    pod(tail,shell,0,.012,-.177,.161,.14,.295).rotation.x=.31;
    for(const s of [-1,1]){
      const fin=group(tail,s*.173,.107,-.396);
      fin.rotation.z=s*.62;
      pod(fin,shell,s*.04,0,0,.289,.132,.087);
      pod(fin,0x64d7ff,s*.036,-.056,-.012,.244,.071,.081);
      strip(fin,0xa4ebff,[[0,-.079,-.081],[s*.108,-.055,-.084],[s*.205,-.012,-.068]],.009);
      for(let i=0;i<3;i++)pod(g,0x54cafa,s*(.195+i*.071),1.45-.042*i,-.332+.021*i,.037-i*.005,.023,.017);
    }
    strip(g,0x50dafa,[[-.335,1.48,-.27],[0,1.41,-.383],[.335,1.48,-.27]],.021);
    for(const s of [-1,1])pod(g,porcelain,s*.26,1.639,.147,.078,.024,.038).rotation.z=-s*.45;
  }else{
    const visor=new T.MeshPhongMaterial({color:navy,specular:0x578098,shininess:70});
    pod(g,porcelain,0,1.344,.161,.431,.285,.25);
    pod(g,visor,0,1.344,.177,.404,.257,.251);
    if(bot){
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const petal=pod(crown,i%2?0xff9c34:0xffc35d,Math.sin(a)*.316,Math.cos(a)*.277,-.079,.088,.143,.068);
        petal.rotation.z=-a;
      }
      pod(g,navy,0,1.27,-.352,.322,.226,.078);
      for(const s of [-1,1])strip(g,light,[[.098*s,1.35,-.431],[.172*s,1.27,-.424],[.098*s,1.19,-.431]],.021);
      strip(g,0xff9455,[[.033,1.361,-.433],[-.033,1.179,-.433]],.016);
    }else{
      const rim=new T.MeshStandardMaterial({color:0xa6ffdf,emissive:0x14634d,roughness:.32});
      for(const s of [-1,1]){
        const leaf=group(crown,s*.054,.126,0);leaf.rotation.z=-s*.89;
        pod(leaf,0x087a53,0,.114,-.01,.094,.188,.052);
        pod(leaf,rim,0,.108,.019,.081,.163,.045);
        strip(leaf,0x258360,[[0,.002,.054],[0,.123,.067],[0,.246,.041]],.007);
        for(const k of [-1,1])strip(leaf,0x258360,[[0,.099,.068],[k*.032,.131,.064],[k*.06,.156,.053]],.004);
      }
      for(let i=0;i<3;i++){
        const arc=put(g,new T.TorusGeometry(.152,.033,10,42),i===1?white:light,(i-1)*.09,1.225,-.365);
        arc.rotation.z=i*.84;arc.scale.x=.64;
      }

    }
  }
  for(const s of [-1,1]){
    if(fish){
      const fin=group(g,s*.421,1.114,-.094);
      fins.push({fin,s});
      pod(fin,0x2394ed,s*.12,0,0,.226,.064,.137);
      pod(fin,0x83e4ff,s*.19,.005,-.038,.163,.046,.114);
      for(let j=0;j<3;j++)pod(g,0x0856a6,s*(.451-.014*j),1.31-.049*j,.19,.019,.01,.052).rotation.z=s*.23;
      orb(g,white,s*.168,1.39,.344,.097,.118,.055);
      orb(g,white,s*.146,1.421,.45,.016,.016,.009);
    }else{
      orb(g,navy,s*.433,1.326,0,.058,.132,.129);
      orb(g,light,s*.478,1.326,0,.023,.093,.093);
    }
    eyes.push(orb(g,fish?navy:light,s*.154,1.382,fish?.395:.411,fish?.05:.027,.063,.046));
    cheeks.push(orb(g,fish?0xff9692:coat,s*.248,1.253,fish?.33:.373,.053,.022,.022));
  }
  const mouth=orb(g,fish?navy:light,0,1.245,.412,.085,.015,.019);
  const geo=new T.PlaneGeometry(.285,.285,16,16),p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,.123+.296*Math.sqrt(1-(p.getX(i)/.407)**2-(p.getY(i)/.45)**2)+.004);
  geo.computeVertexNormals();put(g,geo,badge,0,.795,0);
  return (pose,phase=0,moving=false)=>{
    const laugh=pose?.kind==='laugh',puff=pose?.kind==='puff';
    const time=performance.now()*.001;
    for(const {fin,s} of fins){
      fin.rotation.z=s*(.36+.14*Math.sin(time*3.1))+(moving?.23*Math.cos(phase):0);
      fin.rotation.x=.16*Math.sin(time*3.1);
    }
    tail.rotation.y=(moving?.47*Math.sin(phase):.18*Math.sin(time*3.4))+(laugh?.22*(pose.beat||0):0);
    tail.rotation.x=.14+.095*Math.sin(time*2.7);
    crown.rotation.z=moving?.126*Math.cos(phase-.48):.065*Math.sin(time*2.5);
    for(const eye of eyes)eye.scale.y=laugh?.012:.063;
    for(const cheek of cheeks)cheek.scale.y=puff?.071:.022;
    mouth.scale.y=laugh?.045+.046*(pose.beat||0):.015;mouth.scale.x=puff?.019:.085;
  };
}
export function purpleMascot(body,height,look,badge){
  const scale=height/1.76,kind=look.outfit;
  const root=body.parent, shell=group(root);
  const extra=kind>=27&&kind<=29;
  const coat=extra?[0x1479ec,0xef7536,0x20b89d][kind-27]:kind===25?0xffc32f:kind===26?0x2589b2:soft;
  const express=extra?companionShell(shell,kind,badge,coat):faceAndBody(shell,kind,badge);
  shell.name=extra?['蓝色大肥鱼','橘核','薄荷'][kind-27]:kind===25?'黄色奶龙':kind===26?'声波獭':'紫色奶娃';shell.scale.setScalar(scale);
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
    const toe=orb(parts,extra?0x123757:kind===25?0xcc7223:kind===26?0x194469:shade,0,0,0,.154*scale,.105*scale,.202*scale);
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
      }else if(extra&&free&&!moving&&!act.air){
        local(s*.483,.949,.055,b);local(s*.482,.79,.208,c);
        upper(a,b);lower(b,c);bridge(b,b);tip(c,c);palm.rotation.y=-s*.58;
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
  return (root,ride,act,moving,phase)=>{express(act.expression,phase,moving&&!ride&&!act.air);for(const draw of limbs)draw(ride,act,moving);};
}
