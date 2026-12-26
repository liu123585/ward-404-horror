import * as T from '../vendor/three.module.min.js';

// Original game helicopter. Coordinates are game-art proportions,
// not a model of a named aircraft. Nose +Z, rotor up +Y.
export function sightseeingHeli(scene) {
  const root = new T.Group(), hull = new T.Group();
  root.name = '开元 · 阿帕奇 006';
  root.visible = false;
  root.add(hull);
  scene.add(root);

  const geometries = new Set(), materials = new Set();
  const material = (color, roughness = .45, metalness = 0) => {
    const m = new T.MeshStandardMaterial({ color, roughness, metalness });
    materials.add(m);
    return m;
  };
  const shell = material(0x56604a, .31, .07), teal = material(0x313b31, .35, .11),
    amber = material(0xc6b887, .42), dark = material(0x29383f, .53),
    glazing = material(0x254854, .16, .21), reflection = material(0x62888d, .31, .11);
  const red = material(0xff4863), green = material(0x64e6a0);
  red.emissive.setHex(0xc3182e); green.emissive.setHex(0x268849);
  const cube = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 16, 10);
  function mesh(parent, geo, mat, x, y, z, a=1,b=1,c=1, shadow=true) {
    geometries.add(geo);
    const m = new T.Mesh(geo, mat);
    m.position.set(x,y,z);
    m.scale.set(a,b,c);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  }
  const box=(p,m,x,y,z,w,h,d,shadow)=>mesh(p,cube,m,x,y,z,w,h,d,shadow);
  const orb=(p,m,x,y,z,w,h,d)=>mesh(p,ball,m,x,y,z,w,h,d);
  const segment = new T.CylinderGeometry(1,1,1,8);
  function rod(parent, mat, a, b, radius) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const center = start.clone().lerp(end,.5);
    const m = mesh(parent,segment,mat,center.x,center.y,center.z,radius,start.distanceTo(end),radius);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());
    return m;
  }
  // Cross sections along +Z. Hard chines, narrow nose and raised rear cockpit.
  const alloy=material(0x89927e,.38,.27);
  function loft(parent,paint,sections){
    const pts=[],indices=[];
    for(const [z,w,b,t] of sections){
      const n=pts.length/3;
      for(const [i,j] of [[-1,.22],[-.63,0],[.63,0],[1,.22],[1,.72],[.68,1],[-.68,1],[-1,.72]])
        pts.push(i*w,b+j*(t-b),z);
      if(n)for(let j=0;j<8;j++){
        const a=n+j,b=n+(j+1)%8;
        indices.push(a-8,b-8,b,a-8,b,a);
      }
    }
    const end=pts.length/3-8;
    for(let j=1;j<7;j++)indices.push(0,j+1,j,end,end+j,end+j+1);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setIndex(indices);
    const hard=geo.toNonIndexed();geo.dispose();hard.computeVertexNormals();
    return mesh(parent,hard,paint,0,0,0);
  }
  loft(hull,shell,[[-2.31,.28,-.16,.43],[-1.62,.58,-.48,.83],[-.64,.71,-.64,.91],
    [.18,.69,-.63,.51],[1.42,.56,-.52,.23],[2.21,.43,-.38,.12],[2.53,.27,-.32,-.04]]);
  loft(hull,teal,[[-1.51,.29,-.49,-.26],[-.48,.47,-.73,-.34],[1.55,.32,-.6,-.32],[2.23,.23,-.43,-.31]]);
  // Two stepped windshields, framed at each change in slope.
  const canopy=[[-.48,.59,.48,.97],[-.12,.59,.41,1.1],[.48,.56,.31,1.06],
    [.98,.53,.26,.76],[1.51,.49,.17,.71],[2.18,.38,.08,.19]];
  loft(hull,glazing,canopy);
  for(const [j,[z,w,b,t]] of canopy.entries()){
    rod(hull,teal,[-w*.69,t,z],[w*.69,t,z],.028);
    for(const s of [-1,1]){
      const top=[s*w*.69,t,z],bottom=[s*w,b+(t-b)*.24,z];
      rod(hull,teal,bottom,[s*w,b+(t-b)*.72,z],.026);
      rod(hull,teal,[s*w,b+(t-b)*.72,z],top,.028);
      if(j){
        const [Z,W,B,H]=canopy[j-1];
        rod(hull,teal,[s*W*.69,H,Z],top,.025);
        rod(hull,shell,[s*W,B+(H-B)*.24,Z],bottom,.046);
      }
    }
  }
  for(const s of [-1,1]){
    const engine=new T.Group();hull.add(engine);engine.position.x=s*.785;
    loft(engine,teal,[[-1.98,.20,.12,.56],[-1.53,.35,.04,.83],[-.55,.36,.07,.81],[-.15,.245,.16,.66]]);
    for(const z of [-2,-.13])rod(engine,dark,[0,.4,z-.04],[0,.4,z+.04],.19);
    for(let i=0;i<6;i++)box(engine,alloy,s*.36,.47,-1.33+i*.105,.025,.32,.036).rotation.x=-.24;
    rod(hull,alloy,[s*.49,-.27,.58],[s*.91,-.91,.76],.065);
    rod(hull,teal,[s*.5,-.37,-.03],[s*.91,-.91,.76],.038);
    rod(hull,dark,[s*.82,-.91,.76],[s*1,-.91,.76],.228);
    rod(hull,alloy,[s*1,-.91,.76],[s*1.018,-.91,.76],.106);
    orb(hull,s>0?green:red,s*2.32,-.27,-.08,.048,.06,.074);
    box(hull,teal,s*.714,-.13,-.37,.04,.29,.61);
  }
  for(const s of [-1,1]){
    box(hull,teal,s*1.48,-.21,-.08,1.73,.12,.72).rotation.z=-s*.066;
    rod(hull,teal,[s*1.41,-.48,-.65],[s*1.41,-.48,.55],.228);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      orb(hull,dark,s*1.41+.136*Math.cos(a),-.48+.136*Math.sin(a),.553,.043,.043,.018);
    }
    box(hull,dark,2.05*s,-.35,0,.11,.29,.4);
    rod(hull,alloy,[2.05*s,-.51,-.78],[2.05*s,-.51,.68],.096);
    orb(hull,dark,2.05*s,-.51,.68,.095,.095,.22);
    box(hull,alloy,2.05*s,-.51,-.59,.38,.044,.228);
  }
  orb(hull,teal,0,-.62,1.42,.26,.235,.31);
  rod(hull,dark,[0,-.63,1.29],[0,-.63,2.69],.057);
  orb(hull,glazing,0,-.225,2.52,.218,.18,.16);
  // Tiny registration digits on the cream door sill, geometry so the craft
  // loads without network assets or an additional font.
  const bars=[[0,.060,.059,.010],[-.034,.032,.010,.047],[.034,.032,.010,.047],
    [0,0,.059,.010],[-.034,-.032,.010,.047],[.034,-.032,.010,.047],[0,-.060,.059,.010]];
  for(const s of [-1,1]) {
    const vertices=[], indices=[];
    for(const [i,slots] of [[0,[0,1,2,4,5,6]],[1,[0,1,2,4,5,6]],[2,[0,1,3,4,5,6]]])
      for(const j of slots){
        const [u,v,w,h]=bars[j], z=-.37-s*((i-1)*.10+u), y=-.127+v, offset=vertices.length/3;
        for(const [k,l] of [[-1,-1],[-1,1],[1,1],[1,-1]])vertices.push(s*.743,y+l*h*.5,z+k*w*.5);
        indices.push(...(s>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(n=>n+offset));
      }
    const decal=new T.BufferGeometry();
    decal.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    decal.setIndex(indices);decal.computeVertexNormals();
    mesh(hull,decal,amber,0,0,0,1,1,1,false);
  }
  loft(hull,shell,[[-5.29,.098,.29,.55],[-3.8,.15,.05,.49],[-1.66,.36,-.27,.54]]);
  loft(hull,teal,[[-5.6,.047,1.32,1.41],[-5.26,.09,.32,1.41],[-4.74,.11,.16,.52]]);
  box(hull,shell,0,.2,-4.29,1.62,.076,.39);
  rod(hull,dark,[0,.11,-4.07],[0,-.5,-4.48],.041);
  rod(hull,dark,[-.067,-.51,-4.48],[.067,-.51,-4.48],.143);
  orb(hull,amber,0,1.45,-5.43,.059,.059,.075);
  const main = new T.Group(), rear = new T.Group();
  hull.add(main,rear); main.position.set(0,1.48,-.27); rear.position.set(.17,.95,-5.26);
  rod(hull,dark,[0,.78,-.27],[0,1.69,-.27],.082);
  orb(hull,teal,0,1.74,-.27,.34,.134,.34);
  orb(main,dark,0,0,0,.185,.085,.185);
  for(let i=0;i<4;i++){
    const arm=new T.Group();
    arm.rotation.y=i*Math.PI/2;main.add(arm);
    box(arm,dark,2.25,0,0,4.24,.038,.15,false);
    box(arm,amber,4.25,0,0,.25,.039,.151,false);
  }
  for(let i=0;i<2;i++){
    const arm=new T.Group();
    arm.rotation.x=i*Math.PI/2;rear.add(arm);
    box(arm,dark,0,0,0,.035,1.32,.098,false);
  }
  const blurMat = new T.MeshBasicMaterial({
    color:0x6f7777, transparent:true, opacity:.105, side:T.DoubleSide, depthWrite:false,
  });
  materials.add(blurMat);
  const blur=mesh(main,new T.RingGeometry(.3,4.36,48),blurMat,0,0,0,1,1,1,false);
  blur.rotation.x=-Math.PI/2;

  let x=0,z=0,havePose=false;
  function hide(){root.visible=false;havePose=false;}
  function tick(dt, p, active) {
    if(!active||!p||![p.x,p.y,p.z,p.yaw].every(Number.isFinite)){hide();return;}
    const step = Number.isFinite(dt) ? Math.max(0,Math.min(.25,dt)) : 0;
    const dx=havePose&&step>.0001?p.x-x:0,dz=havePose&&step>.0001?p.z-z:0;
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw), smooth=1-Math.exp(-step*6);
    root.visible=true;
    root.position.set(p.x,p.y+1.14,p.z);
    root.rotation.y=p.yaw;
    hull.rotation.x=T.MathUtils.lerp(hull.rotation.x,T.MathUtils.clamp((s*dx+c*dz)*.058,-.13,.13),smooth);
    hull.rotation.z=T.MathUtils.lerp(hull.rotation.z,T.MathUtils.clamp((c*dx-s*dz)*.076,-.15,.15),smooth);
    main.rotation.y=(main.rotation.y+step*(p.heliParked?4:34))%(2*Math.PI);
    rear.rotation.x=(rear.rotation.x-step*(p.heliParked?6:47))%(2*Math.PI);
    x=p.x;z=p.z;havePose=true;
  }
  function dispose(){
    hide();root.removeFromParent();
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
  }
  return { root,tick,hide,dispose };
}
