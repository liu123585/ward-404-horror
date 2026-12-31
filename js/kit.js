import {roomGlass,roomBatch,snowOnRoofs} from './campus-light.js';
import * as T from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
export { T };
const release = new URL(import.meta.url).search;
export const asset = (path) => globalThis.campusStartupURLs?.[path] ?? path + release;
export const TAU = Math.PI * 2,
  clamp = T.MathUtils.clamp;
export const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isMobile =
  isIOS ||
  matchMedia('(pointer:coarse)').matches ||
  (navigator.maxTouchPoints > 0 && /Android|Mobile|HarmonyOS/i.test(navigator.userAgent));
let seed = 1952;
export function rnd() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
export function canvas(w, h, draw, readPixels=false) {
  const maxDim = isIOS ? 384 : isMobile ? 512 : 4096;
  const scale = Math.min(1, maxDim / Math.max(w, h, 1));
  const rw = Math.max(16, Math.round(w * scale)),
    rh = Math.max(16, Math.round(h * scale));
  const c = document.createElement('canvas');
  c.width = rw;
  c.height = rh;
  draw(c.getContext('2d',{willReadFrequently:readPixels}), rw, rh);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = isMobile ? 1 : 8;
  if (isIOS) {
    t.generateMipmaps = false;
    t.minFilter = T.LinearFilter;
  }
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const mats = new Map();
export function mat(c) {
  if (c?.isMaterial) return c;
  if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial(c?.isTexture ? { map: c } : { color: c }));
  return mats.get(c);
}
export function surface(base, dx = 0, dy = 0, grain = 14, stagger = false) {
  const sz = isMobile ? 256 : 512;
  return canvas(sz, sz, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    if (dx)
      for (let y = 0; y < h; y += dy)
        for (let x = stagger && (y / dy) % 2 ? -dx / 2 : 0; x < w; x += dx) {
          g.fillStyle = 'rgba(33,38,42,' + rnd() * 0.09 + ')';
          g.fillRect(x, y, dx, dy);
          g.strokeStyle = '#20232966';
          g.lineWidth = 1.5;
          g.strokeRect(x, y, dx, dy);
          g.strokeStyle = '#ffffff77';
          g.lineWidth = 1;
          g.strokeRect(x + 1.6, y + 1.6, dx - 2, dy - 2);
        }
    const p = g.getImageData(0, 0, w, h);
    const rgb=p.data;
    for(let i=0;i<rgb.length;i+=4){
      const a=(rnd()-.5)*grain;
      rgb[i]+=a;rgb[i+1]+=a;rgb[i+2]+=a;
    }
    g.putImageData(p, 0, 0);
  },true);
}
export function group(parent, x = 0, y = 0, z = 0, angle = 0) {
  const o = new T.Group();
  o.position.set(x, y, z);
  o.rotation.y = angle;
  parent.add(o);
  return o;
}
const cube = new T.BoxGeometry(),
  disk = new T.CylinderGeometry(1, 1, 1, 16),
  ball = new T.SphereGeometry(1, 16, 10),
  flat = new T.PlaneGeometry();
export function put(g, geo, col, x, y, z, w = 1, h = 1, d = 1) {
  const m = new T.Mesh(geo, mat(col));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  m.castShadow = geo !== flat;
  g.add(m);
  return m;
}
export const box = (g, c, x, y, z, w, h, d) => put(g, cube, c, x, y, z, w, h, d);
// One transparent two-sided surface per panel. A shared sky-gradient texture
// supplies legible low-cost reflection, while the Phong highlight changes with view.
let sharedGlass,dormPane;
function glassMaterial() {
  if(sharedGlass)return sharedGlass;
  const map=canvas(192,192,(c,W,H)=>{
    const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'rgba(137,189,218,.5)');
    g.addColorStop(.38,'rgba(157,207,222,.25)');
    g.addColorStop(.8,'rgba(108,170,189,.25)');
    g.addColorStop(1,'rgba(181,210,219,.4)');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    const shine=c.createLinearGradient(W*.15,H*.16,W*.84,H*.7);
    shine.addColorStop(0,'rgba(222,246,250,0)');
    shine.addColorStop(.41,'rgba(222,246,250,0)');
    shine.addColorStop(.45,'rgba(222,246,250,.39)');
    shine.addColorStop(.515,'rgba(222,246,250,.11)');
    shine.addColorStop(.57,'rgba(222,246,250,0)');
    shine.addColorStop(.72,'rgba(222,246,250,0)');
    shine.addColorStop(.745,'rgba(225,250,252,.26)');
    shine.addColorStop(.775,'rgba(225,250,252,0)');
    shine.addColorStop(1,'rgba(225,250,252,0)');
    c.fillStyle=shine;c.fillRect(0,0,W,H);
    c.fillStyle='#e4faff41';c.fillRect(0,1,W,2);c.fillRect(1,0,2,H);
  });
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
  sharedGlass=new T.MeshPhongMaterial({
    name:'Window glazing · double-sided',map,transparent:true,opacity:.89,side:T.DoubleSide,
    depthWrite:false,shininess:114,specular:0x779fad,emissive:0x385664,emissiveIntensity:.13,
  });
  sharedGlass.forceSinglePass=true;
  return sharedGlass;
}
export function glaze(g,x,y,z,A,H,B,{frame=0x455861,bar=.062,divisions=1,room=false}={}) {
  const side=A<B, width=side?B:A, d=side?A:B;
  const p=group(g,x,y,z,side?Math.PI/2:0);
  const count=Math.max(1,Math.min(28,Math.round(divisions)));
  const span=width/count, rim=frame===false?0:Math.min(bar,span*.16,H*.14);
  for(let i=0;i<count;i++){
    const u=(i+.5)*span-width/2;
    const glazing=room?(dormPane??=roomGlass(null,glassMaterial())):glassMaterial();
    const m=put(p,flat,glazing,u,0,0,span-rim,H-rim,1);
    m.castShadow=false;m.receiveShadow=false;
  }
  if(rim){
    const depth=Math.max(.045,Math.min(d,.14));
    for(const s of [-1,1])box(p,frame,0,s*(H-rim)/2,0,width,rim,depth);
    for(let j=0;j<=count;j++)box(p,frame,j*span-width/2+(j===0?rim*.5:j===count?-rim*.5:0),
      0,0,rim,H,depth);
  }
  return p;
}

const drums=new Map([[16,disk]]);
export function cyl(g,c,x,y,z,r,h,n=16){
  if(!drums.has(n))drums.set(n,new T.CylinderGeometry(1,1,1,n));
  return put(g,drums.get(n),c,x,y,z,r,h,r);
}
export const orb = (g, c, x, y, z, w, h, d) => put(g, ball, c, x, y, z, w, h, d);
export function rod(g, c, a, b, r) {
  const v = new T.Vector3(...a),
    u = new T.Vector3(...b),
    mid = v.clone().lerp(u, 0.5);
  const m = cyl(g, c, mid.x, mid.y, mid.z, r, v.distanceTo(u), 5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u.sub(v).normalize());
  return m;
}
export function tile(g, c, x, y, z, w, d, repeat = 1, angle = 0) {
  const geo =
      Math.max(w, d) > 8 ? new T.PlaneGeometry(1, 1, Math.ceil(w / 3), Math.ceil(d / 3)) : flat.clone(),
    uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / repeat, (uv.getY(i) * d) / repeat);
  const m = put(g, geo, c, x, y, z, w, d, 1);
  m.rotation.set(-Math.PI / 2, angle, 0, 'YXZ');
  m.castShadow = false;
  return m;
}
const labels = new Map();
export function sign(
  g,
  s,
  x,
  y,
  z,
  w,
  h,
  fg = '#fff',
  bg = '#153d43',
  rot = Math.PI,
  font = 'Microsoft YaHei, sans-serif',
  weight = 700,
) {
  let id = [s, fg, bg, font, w, h].join('|'),
    material = labels.get(id);
  if (!material) {
    const H0 = isIOS ? (bg ? 64 : 112) : bg ? 96 : 256;
    const maxW = isIOS ? 512 : bg ? 1536 : 4096;
    const tex = canvas(Math.min(maxW, Math.round((H0 * w) / h)), H0, (p, W, H) => {
      if (bg) {
        p.fillStyle = bg;
        p.fillRect(0, 0, W, H);
      }
      p.fillStyle = fg;
      p.textAlign = 'center';
      p.textBaseline = 'middle';
      p.font = weight + ' ' + Math.min(H * 0.75, W / (s.length + 0.4)) + 'px ' + font;
      p.fillText(s, W / 2, H * 0.53, W * 0.96);
    });
    material = new T.MeshBasicMaterial({ map: tex, transparent: !bg, alphaTest: 0.1, depthWrite: !!bg });
    material.userData.board=true;
    labels.set(id, material);
  }
  const m = put(g, flat, material, x, y, z, w, h);
  m.rotation.y = rot;
  m.receiveShadow = false;
  return m;
}
// Bake meshes in a local coordinate frame. Keep small movable groups independent.
const paint = snowOnRoofs(new T.MeshLambertMaterial({ vertexColors: true }));
// Static painted parts dominate the hall meshes. Write their triangles once
// into the final buffers, preserving traversal order and independent normals.
function staticGeometry(parts,inverse,solid){
  let count=0;
  for(const {geometry:g} of parts)count+=g.index?.count??g.attributes.position.count;
  const xyz=new Float32Array(count*3), normals=new Float32Array(count*3), rgb=solid?new Float32Array(count*3):null;
  const tex=!solid&&parts[0].geometry.attributes.uv?new Float32Array(count*2):null;
  const local=new T.Matrix4(),normal=new T.Matrix3();
  let i=0;
  for(const m of parts){
    const {index,attributes:{position,normal:n}}=m.geometry;
    local.multiplyMatrices(inverse,m.matrixWorld);
    normal.getNormalMatrix(local);
    const color=m.material.color,end=index?.count??position.count;
    // Direct writes keep the hot loop monomorphic across mesh types.
    const p=local.elements,h=normal.elements;
    for(let j=0;j<end;j++,i+=3){
      const k=index?index.getX(j):j;
      const x=position.getX(k),y=position.getY(k),z=position.getZ(k);
      xyz[i]=p[0]*x+p[4]*y+p[8]*z+p[12];
      xyz[i+1]=p[1]*x+p[5]*y+p[9]*z+p[13];
      xyz[i+2]=p[2]*x+p[6]*y+p[10]*z+p[14];
      const a=n.getX(k),b=n.getY(k),c=n.getZ(k);
      const u=h[0]*a+h[3]*b+h[6]*c,l=h[1]*a+h[4]*b+h[7]*c,w=h[2]*a+h[5]*b+h[8]*c;
      const inv=1/(Math.sqrt(u*u+l*l+w*w)||1);
      normals[i]=u*inv;normals[i+1]=l*inv;normals[i+2]=w*inv;
      if(solid){rgb[i]=color.r;rgb[i+1]=color.g;rgb[i+2]=color.b;}
      if(tex){
        const uv=m.geometry.attributes.uv,t=i/3*2;
        tex[t]=uv.getX(k);tex[t+1]=uv.getY(k);
      }
    }
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.BufferAttribute(xyz,3));
  out.setAttribute('normal',new T.BufferAttribute(normals,3));
  if(solid)out.setAttribute('color',new T.BufferAttribute(rgb,3));
  if(tex)out.setAttribute('uv',new T.BufferAttribute(tex,2));
  return out;
}
export function bake(root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(),
    batches = new Map();
  root.traverse((m) => {
    if (!m.isMesh) return;
    const solid =
      m.material.isMeshLambertMaterial &&
      !m.material.map &&
      !m.material.transparent &&
      !m.material.vertexColors;
    const key = m.material.userData.carPane ? m.uuid : (solid ? paint : m.material).uuid + Number(m.castShadow);
    if (!batches.has(key)) batches.set(key, { m, solid, geos: [] });
    batches.get(key).geos.push(m);
  });
  const outputs=[];
  for (const { m, solid, geos:parts } of batches.values()) {
    // Textured static panels can also stream directly into the merged buffers.
    // Keep the general path for seeded glass, colors and special attributes.
    const direct=!m.material.userData.roomGlass&&parts.every(({geometry:g})=>g.attributes.normal&&
      (solid||!!g.attributes.uv===!!m.geometry.attributes.uv)&&
      !g.morphAttributes.position&&Object.keys(g.attributes).every(k=>k==='position'||k==='normal'||k==='uv'));
    const geos=direct?[]:parts.map(part=>{
      const geo=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
      roomBatch(geo,part);
      if(solid){
        const rgb=new Float32Array(geo.attributes.position.count*3);
        for(let j=0;j<rgb.length;j+=3)part.material.color.toArray(rgb,j);
        geo.setAttribute('color',new T.BufferAttribute(rgb,3));
        geo.deleteAttribute('uv');
      }
      return geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld));
    });
    const geo=direct?staticGeometry(parts,inverse,solid):mergeGeometries(geos,false);
    const out = new T.Mesh(geo, solid ? paint : m.material);
    out.castShadow = m.castShadow;
    out.receiveShadow = m.receiveShadow;
    outputs.push(out);
    for (const item of geos) item.dispose();
  }
  root.clear();
  for(const out of outputs)root.add(out);
  return root;
}
export function instances(parent, proto, locations) {
  proto.updateMatrixWorld(true);
  const o = new T.Object3D(),
    mx = new T.Matrix4();
  proto.traverse((m) => {
    if (!m.isMesh) return;
    const inst = new T.InstancedMesh(m.geometry, m.material, locations.length);
    locations.forEach(([x, z, a = 0, s = 1, y = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.y = a;
      o.scale.setScalar(s);
      o.updateMatrix();
      inst.setMatrixAt(i, mx.multiplyMatrices(o.matrix, m.matrixWorld));
    });
    inst.castShadow = m.castShadow;
    inst.receiveShadow = true;
    parent.add(inst);
  });
}
export const shadow = new T.MeshBasicMaterial({
  map: canvas(128, 128, (p) => {
    let a = p.createRadialGradient(64, 64, 0, 64, 64, 64);
    a.addColorStop(0, '#12182aba');
    a.addColorStop(0.54, '#131c2e65');
    a.addColorStop(1, '#15213400');
    p.fillStyle = a;
    p.fillRect(0, 0, 128, 128);
  }),
  transparent: true,
  depthWrite: false,
});
// One additive batch for all lamps. The coordinates come from the lamp model,
// not a random city skyline; the depth buffer hides light behind buildings.
function litStreets(scene) {
  const sites = scene.userData.streetLights;
  if (!sites?.length) return;
  const glow = canvas(64, 64, (p, w, h) => {
    const a = p.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
    a.addColorStop(0, '#fffde6');
    a.addColorStop(.1, '#ffe6abdd');
    a.addColorStop(.29, '#ffb65c66');
    a.addColorStop(1, '#ffb65c00');
    p.fillStyle = a;
    p.fillRect(0, 0, w, h);
  });
  const points = sites.map(([x,z,a=0,s=1,y=0],i) => sites[i].broken?new T.Vector3(0,-1000,0):new T.Vector3(
    x + 2.5*s*Math.cos(a), y + 8.09*s, z - 2.5*s*Math.sin(a)));
  const lamps = new T.Points(new T.BufferGeometry().setFromPoints(points),
    new T.PointsMaterial({ map:glow, size:3.95, transparent:true, depthWrite:false,
      blending:T.AdditiveBlending, fog:true }));
  lamps.name = '夜间路灯';scene.userData.lampDots=lamps.geometry.attributes.position;
  scene.add(lamps);
  return lamps;
}
export function sky(scene, low, quality=1) {
  scene.background = new T.Color(0xc1e2f5);
  scene.fog = new T.FogExp2(0xd1e6f2, 0.00295);
  const dome = new T.Mesh(
    new T.SphereGeometry(750, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      uniforms:{dusk:{value:0}},
      fragmentShader: `varying vec3 v;
 uniform float dusk;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.545);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(v); float a=clamp(d.y,0.,1.);
 vec3 c=mix(vec3(.71,.821,.92),vec3(.045,.225,.53),pow(smoothstep(0.,.68,a),.62));
 vec2 p=d.xz/(a+.04)*1.8;float f=0.,t=.55;
 for(int j=0;j<5;j++){f+=t*noise(p);p=p*2.08+3.75;t*=.51;}
 vec3 cloud=mix(vec3(.54,.65,.79),vec3(1.,.985,.94),smoothstep(.48,.83,f+.055*d.x));
 c=mix(c,cloud,smoothstep(.48,.72,f)*smoothstep(.025,.19,a)*.94);
 float distanceToSun=length(d-normalize(vec3(-.84,1.13,.64)));
 float veil=1.-.68*smoothstep(.56,.8,f);
 c+=vec3(1.,.86,.64)*veil*(.27*exp(-distanceToSun*5.)+.65*exp(-distanceToSun*27.)+
    1.9*(1.-smoothstep(.010,.014,distanceToSun)));
 if (dusk > 0.) {
   vec3 evening = mix(vec3(.036,.067,.119),vec3(.002,.006,.024),smoothstep(0.,.65,a));
   vec2 cells = (d.xz / (1. + a)) * 155.;
   vec2 fleck = fract(cells) - .5;
   float star = step(.986,hash(floor(cells))) * (1.-smoothstep(.02,.145,length(fleck)));
   float moon = length(d-normalize(vec3(.23,.32,.98)));
   evening += vec3(.85,.91,1.) * (star * smoothstep(.06,.4,a) + 1.-smoothstep(.032,.035,moon) + .18*exp(-moon*12.));
   evening += vec3(.034,.045,.068)*smoothstep(.58,.77,f)*smoothstep(.02,.15,a);
   c = mix(c, evening, dusk);
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  // The survey camera can rise above the sky sphere: draw it before distant terrain.
  dome.renderOrder = -100;
  scene.add(dome);
  const fill = new T.HemisphereLight(0xe5f1ff, 0xf2dec4, 1.65);
  scene.add(fill);
  const sun = new T.DirectionalLight(0xfff0cd, 2.04);
  sun.castShadow = !isIOS;
  function setQuality(n){
    const size=low?1024:[1024,1536,2048][n];
    if(sun.shadow.mapSize.x===size)return;
    sun.shadow.map?.dispose();sun.shadow.map=null;
    sun.shadow.mapSize.setScalar(size);sun.shadow.needsUpdate=true;
  }
  setQuality(quality);
  scene.add(sun, sun.target);
  let lamps, lastNight;
  const update = (pos, night = false) => {
    if (night !== lastNight) {
      lastNight = night;
      dome.material.uniforms.dusk.value = Number(night);
      scene.background.setHex(night ? 0x28385b : 0xc1e2f5);
      scene.fog.color.setHex(night ? 0x36495f : 0xdce9f4);
      fill.color.setHex(night ? 0x94add7 : 0xcce2ff);
      fill.groundColor.setHex(night ? 0xab9f9a : 0xf1d8c0);
      fill.intensity = night ? 1.07 : 1.42;
      sun.color.setHex(night ? 0xb3cdff : 0xffedcd);
      sun.intensity = night ? .74 : 2.44;
      if (night && !lamps) lamps = litStreets(scene);
      if (lamps) lamps.visible = night;
    }
    dome.position.copy(pos);
    // The final shadow camera is fitted after weather, traffic and camera motion.
  };
  update.setQuality=setQuality;return update;
}
