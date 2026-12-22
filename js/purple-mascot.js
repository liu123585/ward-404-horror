// Original geometry adapted from the two player-supplied purple mascot references.
// The underlying skeleton still owns movement, boarding and interactions.
import { T, group, orb, put, bake } from './kit.js';

const plum=0x8c45d1, shade=0x663093, ink=0x251331;
const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.57});
const soft=new T.MeshStandardMaterial({color:plum,roughness:.61});
const up=new T.Vector3(0,1,0);
function faceAndBody(g,smug,badge){
  const profile=new T.CatmullRomCurve3([
    [.004,.303,.005],[.27,.33,.23],[.41,.45,.325],[.47,.71,.385],
    [.462,.91,.383],[.405,1.09,.348],[.331,1.24,.298],
    [smug?.308:.255,1.383,.255],[.226,1.566,.216],[.197,1.678,.182],
    [.129,1.754,.124],[.003,1.78,.003]
  ].map(([x,y,z])=>new T.Vector3(x,y,z)));
  const rgb=[],pos=[],idx=[],rows=90,n=96;
  const lilac=new T.Color(0xe6cbff),base=new T.Color(plum),flush=new T.Color(0xff926e);
  const p=new T.Vector3(),tint=new T.Color();
  for(let i=0;i<=rows;i++){
    profile.getPointAt(i/rows,p);
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,c=Math.cos(a),x=p.x*Math.sin(a),y=p.y;
      const cheek=Math.exp(-(((Math.abs(x)-.171)/.074)**2+((y-1.421)/.068)**2))*Math.max(0,c);
      const z=p.z*c+(smug?.056:.01)*cheek;
      const bib=(x/.347)**2+((y-.73)/.485)**2;
      const blend=c<=0?0:1-T.MathUtils.smoothstep(bib,.96,1.045);
      tint.copy(base).lerp(lilac,blend).lerp(flush,cheek*(smug?1:.22));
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
  const arc=(color,pts,r)=>put(g,new T.TubeGeometry(
    new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),18,r,8),color,0,0,0);
  for(const s of [-1,1]){
    const eye=group(g,s*.112,1.566,.188,s*.43);
    if(smug){
      eye.rotation.z=-s*.125;
      orb(eye,0x803ab9,0,.01,0,.078,.041,.031);
      orb(eye,ink,0,0,.021,.065,.017,.017);
      orb(eye,0xf5ead7,-s*.037,-.005,.032,.014,.005,.004);
      arc(0xb573e4,[[s*.061,1.608,.211],[s*.111,1.635,.187],[s*.155,1.61,.152]],.009);
    }else{
      orb(eye,ink,0,0,0,.053,.061,.028);
      orb(eye,0x8edca0,0,0,.005,.05,.058,.029);
      orb(eye,0x10151c,-s*.004,-.007,.027,.029,.035,.016);
      orb(eye,0xf6fff3,-.01,.01,.041,.007,.008,.003);
    }
  }
  arc(0x381747,[[-.092,1.458,.23],[-.045,1.454,.244],[0,smug?1.461:1.445,.249],
    [.045,1.454,.244],[.092,smug?1.439:1.458,.23]],.0045);
  // Curve the crest around the belly instead of floating a flat card in front.
  const patch=new T.PlaneGeometry(.33,.33,20,20), a=patch.attributes.position;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i);
    a.setZ(i,.393-.88*x*x-.47*y*y+.046*y);
  }
  patch.computeVertexNormals();
  put(g,patch,badge,0,.696,0);
}
export function purpleMascot(body,height,look,badge){
  const scale=height/1.76,smug=look.outfit===24;
  const root=body.parent, shell=group(root);
  faceAndBody(shell,smug,badge);
  bake(shell);shell.name='紫色奶娃';shell.scale.setScalar(scale);
  body.getObjectByName('Spine2').attach(shell);
  const parts=group(root),delta=new T.Vector3();
  const point=(o,v)=>root.worldToLocal(o.getWorldPosition(v));
  const local=(x,y,z,v)=>root.worldToLocal(shell.localToWorld(v.set(x,y,z)));
  function segment(radius,color=soft){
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
    const toe=orb(parts,shade,0,0,0,.154*scale,.105*scale,.202*scale);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),e=new T.Vector3();
    return (ride,act,moving)=>{
      point(foot,c);c.x+=s*.079*scale;
      local(s*.178,.521,-.01,a);
      if(!ride&&!act.seat)c.y=Math.max(.053*scale,c.y);
      leg(a,c);
      toe.position.copy(c);toe.position.z+=.037*scale;
      const free=!ride&&!act.seat&&!act.swim&&!act.climb&&!act.drinkPose?.show&&!act.punch&&
        !act.hoopPose&&!act.racketPose&&!act.chargeUse&&!act.washUse&&!act.boarding;
      local(s*.301,1.196,0,a);
      point(elbow,b);point(hand,c);
      if(free&&!moving&&!act.air){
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
  return (root,ride,act,moving)=>{for(const draw of limbs)draw(ride,act,moving);};
}
