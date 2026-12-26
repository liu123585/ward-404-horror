import * as T from '../vendor/three.module.min.js';

// Fictional civilian sightseeing craft. Coordinates are game-art proportions,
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
  // Body profiles curve to a blunt passenger cabin and taper into the tail.
  const profile = new T.LatheGeometry([
    [0,-1.87],[.39,-1.76],[.62,-1.46],[.77,-1.04],[.82,-.62],[.82,.41],
    [.8,.86],[.72,1.2],[.64,1.45],[.44,1.73],[.21,1.88],[0,1.92],
  ].map(p=>new T.Vector2(...p)),24);
  profile.rotateX(Math.PI/2);
  mesh(hull,profile,shell,0,0,0,1.24,.96,1);
  orb(hull,teal,0,-.43,.08,.94,.37,1.79);
  orb(hull,shell,0,.69,-.46,.62,.35,.91);
  orb(hull,teal,0,.79,-.72,.49,.27,.64);
  // Tinted windshield with a painted center pillar. Side panels have softened
  // curves and are inset behind a visible door edge.
  orb(hull,glazing,0,.32,1.07,.89,.55,.77);
  rod(hull,shell,[0,.34,1.856],[0,.86,1.16],.035);
  function panel(side,x0,y0,z0,points,mat) {
    const verts = points.flatMap(([x,y,z])=>[side*(x0+x),y0+y,z0+z]);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setIndex(side>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]);
    geo.computeVertexNormals();
    return mesh(hull,geo,mat,0,0,0,1,1,1,false);
  }
  for (const s of [-1,1]) {
    panel(s,.96,.02,-.29,[[0,.13,-.63],[.034,.16,.42],[-.146,.56,.42],[-.19,.54,-.63]],glazing);
    panel(s,.961,.04,-.32,[[0,.255,-.62],[.022,.315,.37],[-.027,.374,.37],[-.052,.306,-.62]],reflection);
    const post = rod(hull,shell,[s*.98,.11,-.34],[s*.82,.61,-.34],.026);
    post.castShadow = false;
    box(hull,amber,s*.947,-.271,-.26,.047,.072,1.56);
    box(hull,dark,s*1.00,-.066,-.87,.045,.045,.22);
    rod(hull,dark,[s*.64,-.6,.57],[s*1.00,-1.02,.66],.061);
    rod(hull,dark,[s*.64,-.6,-.67],[s*1.00,-1.02,-.76],.061);
    rod(hull,dark,[s*1.0,-1.02,-1.34],[s*1.0,-1.02,1.06],.073);
    rod(hull,dark,[s*1.0,-1.02,1.06],[s*1.0,-.90,1.43],.073);
    orb(hull,s>0?green:red,s*.96,-.3,-.98,.069,.067,.105);
  }
  const alloy=material(0x89927e,.38,.27);
  for(const s of [-1,1]){
    box(hull,teal,s*1.48,-.21,-.08,1.73,.12,.72).rotation.z=-s*.066;
    rod(hull,shell,[s*.66,.51,-1.46],[s*.66,.51,-.27],.27);
    rod(hull,dark,[s*.66,.51,-1.54],[s*.66,.51,-1.46],.202);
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
  orb(hull,teal,0,-.58,1.21,.26,.235,.31);
  rod(hull,dark,[0,-.63,1.29],[0,-.63,2.21],.057);
  orb(hull,glazing,0,-.24,1.82,.21,.16,.14);
  // Tiny registration digits on the cream door sill, geometry so the craft
  // loads without network assets or an additional font.
  const bars=[[0,.060,.059,.010],[-.034,.032,.010,.047],[.034,.032,.010,.047],
    [0,0,.059,.010],[-.034,-.032,.010,.047],[.034,-.032,.010,.047],[0,-.060,.059,.010]];
  for(const s of [-1,1]) {
    const vertices=[], indices=[];
    for(const [i,slots] of [[0,[0,1,2,4,5,6]],[1,[0,1,2,4,5,6]],[2,[0,1,3,4,5,6]]])
      for(const j of slots){
        const [u,v,w,h]=bars[j], z=-.37+s*((i-1)*.10+u), y=-.127+v, offset=vertices.length/3;
        for(const [k,l] of [[-1,-1],[-1,1],[1,1],[1,-1]])vertices.push(s*1.025,y+l*h*.5,z+k*w*.5);
        indices.push(...(s>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(n=>n+offset));
      }
    const decal=new T.BufferGeometry();
    decal.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    decal.setIndex(indices);decal.computeVertexNormals();
    mesh(hull,decal,teal,0,0,0,1,1,1,false);
  }
  const tail = new T.CylinderGeometry(.12,.37,2.35,12);
  tail.rotateX(-Math.PI/2);
  mesh(hull,tail,teal,0,.095,-2.4,1,1,1).rotation.x=.11;
  // Rounded civilian tail surfaces, skids and perpendicular rotor are strictly decorative.
  const fin = orb(hull,shell,0,.47,-3.43,.11,.65,.53);
  fin.rotation.x = -.47;
  box(hull,teal,0,.06,-3.07,1.18,.083,.35);
  orb(hull,amber,0,1.03,-3.54,.076,.065,.10);
  const main = new T.Group(), rear = new T.Group();
  hull.add(main,rear); main.position.set(0,1.25,-.27); rear.position.set(.13,.4,-3.57);
  rod(hull,dark,[0,1.0,-.27],[0,1.30,-.27],.082);
  orb(main,dark,0,0,0,.185,.085,.185);
  for(let i=0;i<4;i++){
    const arm=new T.Group();
    arm.rotation.y=i*Math.PI/2;main.add(arm);
    box(arm,dark,1.55,0,0,2.84,.038,.15,false);
    box(arm,amber,2.85,0,0,.25,.039,.151,false);
  }
  for(let i=0;i<2;i++){
    const arm=new T.Group();
    arm.rotation.x=i*Math.PI/2;rear.add(arm);
    box(arm,dark,0,0,0,.035,.72,.098,false);
  }
  const blurMat = new T.MeshBasicMaterial({
    color:0x6f7777, transparent:true, opacity:.105, side:T.DoubleSide, depthWrite:false,
  });
  materials.add(blurMat);
  const blur=mesh(main,new T.RingGeometry(.3,2.94,48),blurMat,0,0,0,1,1,1,false);
  blur.rotation.x=-Math.PI/2;

  let x=0,z=0,havePose=false;
  function hide(){root.visible=false;havePose=false;}
  function tick(dt, p, active) {
    if(!active||!p||![p.x,p.y,p.z,p.yaw].every(Number.isFinite)){hide();return;}
    const step = Number.isFinite(dt) ? Math.max(0,Math.min(.25,dt)) : 0;
    const dx=havePose&&step>.0001?p.x-x:0,dz=havePose&&step>.0001?p.z-z:0;
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw), smooth=1-Math.exp(-step*6);
    root.visible=true;
    root.position.set(p.x,p.y+.9,p.z);
    root.rotation.y=p.yaw;
    hull.rotation.x=T.MathUtils.lerp(hull.rotation.x,T.MathUtils.clamp((s*dx+c*dz)*.058,-.13,.13),smooth);
    hull.rotation.z=T.MathUtils.lerp(hull.rotation.z,T.MathUtils.clamp((c*dx-s*dz)*.076,-.15,.15),smooth);
    main.rotation.y=(main.rotation.y+step*34)%(2*Math.PI);
    rear.rotation.x=(rear.rotation.x-step*47)%(2*Math.PI);
    x=p.x;z=p.z;havePose=true;
  }
  function dispose(){
    hide();root.removeFromParent();
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
  }
  return { root,tick,hide,dispose };
}
