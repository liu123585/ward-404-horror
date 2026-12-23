// Original geometry adapted from the two player-supplied purple mascot references.
// The underlying skeleton still owns movement, boarding and interactions.
import { T, group, orb, put, bake } from './kit.js';

const plum=0x8c45d1, shade=0x663093, ink=0x251331;
const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.57});
const soft=new T.MeshStandardMaterial({color:plum,roughness:.61});
const up=new T.Vector3(0,1,0);
function faceAndBody(g,kind,badge){
  const bunny=kind===25,otter=kind===26;
  const face=new T.Group(),laugh=new T.Group(),puff=new T.Group();
  const plush=bunny?0xffb735:otter?0x2589b2:plum;
  const profile=new T.CatmullRomCurve3([
    [.004,.303,.005],[.27,.33,.23],[.41,.45,.325],[.47,.71,.385],
    [.462,.91,.383],[.405,1.09,.348],[.331,1.24,.298],
    [.255,1.383,.255],[.226,1.566,.216],[.197,1.678,.182],
    [.129,1.754,.124],[.003,1.78,.003]
  ].map(([x,y,z])=>new T.Vector3(x,y,z)));
  const rgb=[],pos=[],idx=[],rows=90,n=96;
  const lilac=new T.Color(bunny?0xfff4d3:otter?0xd9fff6:0xe6cbff),base=new T.Color(plush),flush=new T.Color(0xff926e);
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
    if(bunny){
      const ear=group(g,s*.109,1.857,-.03);
      ear.rotation.z=-s*(s>0?.23:.49);
      orb(ear,plush,0,0,0,.082,.236,.07);
      orb(ear,0xff997e,0,.027,.044,.05,.172,.026);
      orb(g,0xfff7da,s*.052,1.459,.236,.063,.049,.027);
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
  if(otter||bunny)orb(g,ink,0,1.507,.247,.034,.021,.021);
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
export function purpleMascot(body,height,look,badge){
  const scale=height/1.76,kind=look.outfit;
  const root=body.parent, shell=group(root);
  const express=faceAndBody(shell,kind,badge);
  const coat=kind===25?0xffb735:kind===26?0x2589b2:soft;
  shell.name=kind===25?'桂花兔':kind===26?'声波獭':'紫色奶娃';shell.scale.setScalar(scale);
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
    const toe=orb(parts,kind===25?0xcc7223:kind===26?0x194469:shade,0,0,0,.154*scale,.105*scale,.202*scale);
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
  return (root,ride,act,moving)=>{express(act.expression);for(const draw of limbs)draw(ride,act,moving);};
}
