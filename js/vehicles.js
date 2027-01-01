import {coachwork,alloyWheel} from './coachwork.js';
import { T, box, rod, cyl, orb, put, sign, bake, group, tile, shadow } from './kit.js';
const steel = 0xa6b4b8,
  dark = 0x1b2731,
  rubber = 0x171d23,
  lamp = 0xfff5c5,
  red = 0xef392f, metalEngine = 0x364352;
// Player speed ceilings in m/s. Autonomous drivers use route-local speeds.
export const specs = {
  cycle: ['共享单车', 0.342, 1.14, 31 / 3.6, 35 / 3.6],
  moto: ['摩托车', .337, 1.51, 90 / 3.6, 137 / 3.6],
  skate: ['滑板', .054, .532, 53 / 3.6, 58 / 3.6],
  ev: ['个人电动车', 0.276, 1.22, 10, 13],
  sedan: ['轿车', 0.326, 2.63, 118 / 3.6, 170 / 3.6],
  suv: ['SUV', 0.37, 2.74, 118 / 3.6, 170 / 3.6],
  truck: ['环卫车', 0.445, 3.21, 82 / 3.6, 121 / 3.6],
  parcel: ['快递三轮', 0.284, 1.68, 36 / 3.6, 46 / 3.6],
};
const templates = new Map();
let registration=0;
// Instance numbers must never be baked into shared model geometry.
export function registerPlate(v){
  if(v.plate||v.kind==='skate'||v.wrecked)return;
  const small=v.open,truck=v.kind==='truck',cargo=v.kind==='parcel';
  const mark=v.shared||({cycle:'开元单车',ev:'开元电动',moto:'K-MOTO',parcel:'开元速递',truck:'开元环卫'})[v.kind]||v.name.split(' ')[0];
  const id=v.plate=(v.kind==='cycle'?'KY':'豫C')+String(++registration).padStart(5,'0');
  const z=truck?2.85:v.kind==='suv'?2.31:2.24;
  const rear=cargo?1.29:v.kind==='cycle'?1.003:v.kind==='moto'?1.13:1.025;
  const y=small?(cargo?.77:v.kind==='cycle'?.745:.629):truck?.63:.59;
  const color=truck||cargo||v.kind==='moto'?'#efb94a':v.electricCar||v.kind==='ev'?'#8de7ae':'#1654a7';
  const ink=color==='#1654a7'?'white':'#102631';
  const rack=group(v.root,0,y,small?-rear:-z-.055);
  const a=small?.31:.482,b=small?.093:.138;
  box(rack,dark,0,0,0,a+.025,b+.022,.022);
  sign(rack,id,0,0,-.013,a,b,ink,color);
  if(small||truck)sign(rack,mark,0,b*.86,0,a*.88,b*.51,'#f2f4fa','#1c2837');
  if(!small)sign(rack,id,0,truck?-.2:-.17,2*z+.132,a,b,ink,color,0);
  bake(rack);
}
const windowGlass = new T.MeshPhongMaterial({
  color: 0x355b70,
  shininess: 95,
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
  side: T.DoubleSide,
});
windowGlass.userData.carPane=true;
// Cross sections in vehicle space give the glasshouse a sloping windshield and tapered roof.
function cabin(g, suv, col,top,convertible) {
  const low=top<1.45;
  const
    rear = suv ? -1.85 : -1.55,
    front = 1.25,
    r = suv ? -1.53 : low?-.68:-0.96,
    f = 0.51;
  const p = [
    [-0.858, 0.98, rear],
    [0.858, 0.98, rear],
    [0.858, 0.98, front],
    [-0.858, 0.98, front],
    [-0.73, top, r],
    [0.73, top, r],
    [0.73, top, f],
    [-0.73, top, f],
  ];
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3));
  geo.setIndex([0, 4, 5, 0, 5, 1]);
  geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(16), 2));
  geo.computeVertexNormals();
  const pane=(points,material)=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));
    geo.setIndex(points[0][0]>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);geo.computeVertexNormals();
    put(g,geo,material,0,0,0);
  };
  for(const s of [-1,1]){
    const a=[s*.858,.98,rear],b=[s*.73,top,r],c=[s*.855,.98,-.31],d=[s*.75,top,-.31];
    const foot=[s*.859,.98,rear+(low?.61:.2)],head=[s*.732,top,r+(low?.1:.075)];
    pane([foot,head,d,c],windowGlass);
    pane([a,b,head,foot],col);
    rod(g,col,foot,head,.025);
    if(low){
      const fin=[s*.805,.985,-1.97];
      pane([fin,b,head,foot],col);
      rod(g,col,fin,b,.038);
      rod(g,dark,foot,c,.023);
    }
  }
  put(g, geo, windowGlass, 0, 0, 0);
  pane([p[2],p[6],p[7],p[3]],windowGlass);
  if(convertible){
    // A fixed rear hoop retains the side glass. Two rigid roof sections
    // stack above it, slide aft, then descend into the rear body.
    box(g,col,0,top+.024,(r-.31)/2,1.51,.066,-.31-r);
    const roof=group(g.parent,0,top+.03,-.31);
    roof.name='retractableTop';
    for(let i=0;i<2;i++){
      const panel=group(roof,0,0,.205+i*.41);
      box(panel,col,0,0,0,1.51,.062,.411);
      box(panel,dark,0,-.033,0,1.438,.014,.405);
      for(const side of [-1,1])box(panel,steel,side*.733,.031,0,.014,.01,.408);
      bake(panel);
    }
  }else box(g, col, 0, top + 0.03, (r + f) / 2, 1.51, 0.082, f - r + 0.05);
  for (let i = 0; i < 4; i++) {
    rod(g, col, p[i], p[i + 4], 0.047);
    rod(g, dark, p[i], p[(i + 1) % 4], 0.03);
  }
  for (let s of [-1, 1]) {
    rod(g, dark, [s * 0.86, 0.98, -0.31], [s * 0.73, top, -0.31], 0.055);
    box(g, 0x283641, s * 0.396, 1.09, -0.32, 0.49, 0.49, 0.15);
    box(g, 0x273341, s * 0.396, 1.29, -0.32, 0.32, 0.22, 0.16);
    if(!low)box(g, steel, s * 0.65, top + 0.095, (r + f) / 2, 0.036, 0.068, f - r);
    box(g, dark, s * 0.67, 0.47, suv ? -2.32 : -2.25, 0.33, 0.06, 0.09);
  }
}
// Name, free-running speed (m/s), acceleration (m/s²), wheelbase (m), steering response (1/s).
export const scooters = [
  ['复古圆灯', 15.68, 4.8, 1.23, 8.3],
  ['运动踏板', 19.20, 6.25, 1.26, 9.4],
  ['彩箱通勤', 16.56, 5.05, 1.24, 7.9],
  ['风挡车筐', 15.16, 4.65, 1.19, 7.6],
  ['轻巧通勤', 14.15, 5.55, 1.09, 10.8],
  ['双人长座', 17.7, 5.35, 1.34, 7.3],
];
const visor = new T.MeshPhongMaterial({
  color: 0xaad8e9,
  opacity: 0.35,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
});
function customise(body, front, col, style) {
  // Front mudguard and indicators move with the steering assembly.
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.235;
    box(front, col, 0, 0.276 + Math.cos(a) * 0.314, Math.sin(a) * 0.314, 0.179, 0.033, 0.081).rotation.x = a;
  }
  for (let s of [-1, 1]) {
    orb(front, 0xffb535, s * 0.232, 1.092, -0.185, 0.047, 0.031, 0.043);
    box(body, 0x717c82, s * 0.166, 0.314, 0.153, 0.055, 0.021, 0.398);
    rod(front, dark, [s * 0.13, 1.15, -0.24], [s * 0.324, 1.16, -0.178], 0.009);
  }
  if (style === 0) {
    orb(body, col, 0, 0.58, -0.51, 0.29, 0.25, 0.46);
    orb(front, col, 0, 0.81, -0.12, 0.264, 0.38, 0.135);
    cyl(front, steel, 0, 1.09, -0.035, 0.152, 0.2, 24).rotation.x = Math.PI / 2;
    cyl(front, lamp, 0, 1.09, 0.071, 0.128, 0.028, 24).rotation.x = Math.PI / 2;
    orb(body, 0x71452c, 0, 0.757, -0.33, 0.196, 0.074, 0.34);
  } else if (style === 1) {
    for (let s of [-1, 1]) {
      box(front, col, 0.121 * s, 0.86, -0.12, 0.21, 0.53, 0.16).rotation.set(-0.44, 0, -s * 0.24);
      box(front, lamp, 0.147 * s, 0.984, 0.034, 0.214, 0.055, 0.045).rotation.z = 0.29 * s;
      box(body, dark, 0.215 * s, 0.56, -0.31, 0.04, 0.14, 0.64).rotation.x = 0.32;
      box(body, 0xf8bd39, 0.238 * s, 0.61, -0.3, 0.012, 0.037, 0.53).rotation.x = 0.32;
    }
  } else if (style === 2) {
    box(body, steel, 0, 0.845, -0.79, 0.47, 0.06, 0.48);
    box(body, col, 0, 1.035, -0.83, 0.56, 0.39, 0.49);
    box(body, 0xf3d8ae, 0, 1.226, -0.83, 0.574, 0.084, 0.505);
    box(body, red, 0, 1.096, -1.083, 0.51, 0.077, 0.03);
    box(body, dark, 0, 1.07, -1.104, 0.107, 0.115, 0.027);
  } else if (style === 3) {
    box(front, visor, 0, 1.39, -0.062, 0.66, 0.68, 0.029).rotation.x = -0.18;
    for (let s of [-1, 1]) {
      rod(front, steel, [s * 0.29, 0.86, -0.12], [s * 0.29, 1.66, -0.12], 0.011);
      for (let i = 0; i < 6; i++) {
        box(front, 0xac7c48, s * 0.24, 0.705 + 0.045 * i, 0.096, 0.016, 0.022, 0.37);
        box(front, 0xac7c48, 0, 0.705 + 0.045 * i, 0.096 + s * 0.18, 0.49, 0.022, 0.016);
      }
    }
    box(front, woodBasket, 0, 0.688, 0.1, 0.49, 0.049, 0.37);
  } else if (style === 4) {
    for (let s of [-1, 1]) {
      rod(body, col, [s * 0.09, 0.36, -0.52], [s * 0.09, 0.75, -0.22], 0.033);
      rod(body, steel, [s * 0.09, 0.35, -0.51], [s * 0.09, 0.42, 0.27], 0.026);
    }
    box(body, col, 0, 0.453, -0.16, 0.25, 0.34, 0.32);
    box(body, steel, 0, 0.69, -0.666, 0.32, 0.04, 0.41);
    box(front, creamTrim, 0, 1.075, -0.1, 0.32, 0.12, 0.14);
  } else {
    box(body, dark, 0, 0.765, -0.52, 0.361, 0.126, 0.928);
    for (let s of [-1, 1]) {
      rod(body, steel, [s * 0.16, 0.68, -0.81], [s * 0.16, 1.03, -0.94], 0.022);
      box(body, creamTrim, s * 0.184, 0.785, -0.52, 0.019, 0.018, 0.89);
      box(body, steel, s * 0.235, 0.36, -0.51, 0.14, 0.042, 0.23);
    }
    box(body, 0x52332a, 0, 1.03, -0.94, 0.43, 0.21, 0.1);
  }
}
const woodBasket = 0x8e5e32,
  creamTrim = 0xffebbf;
function camper(g,col){
  box(g,col,0,1.91,-.92,2.14,1.56,3.73);
  box(g,col,0,2.708,.18,2.16,.18,5.59);
  box(g,0xced9db,0,2.88,-.94,1.05,.17,1.14);
  for(const s of [-1,1]){
    box(g,0x23545a,s*1.075,1.33,-.92,.022,.28,3.71);
    for(const d of [-2,-.75]){
      box(g,dark,s*1.082,2.064,d,.036,.73,1.137);
      box(g,0x385668,s*1.108,2.064,d,.022,.637,1.035);
      box(g,steel,s*1.128,2.064,d,.02,.65,.026);
    }
    box(g,steel,s*1.095,2.6,-.92,.087,.105,3.68);
    box(g,dark,s*1.081,1.65,.412,.03,1.66,.81);
    box(g,col,s*1.105,1.65,.412,.03,1.592,.733);
    box(g,0x2a4052,s*1.126,2,.412,.022,.465,.512);
    box(g,dark,s*1.131,1.57,.677,.025,.133,.048);
    box(g,steel,.693+s*.192,1.97,-2.899,.03,1.793,.04);
  }
  for(let i=0;i<7;i++)box(g,steel,.693,1.179+i*.253,-2.901,.411,.03,.035);
  sign(g,'开元风云 · 旅行家',-.231,1.853,-2.808,1.223,.299,'white','#23545a');
}
// Z points forwards. Bake the metal with the body; keep only local lip
// coordinates on each cloned vehicle so the plume follows suspension and lean.
const tube=new T.CylinderGeometry(1,1,1,20,1,true);
const rim=new T.TorusGeometry(1,.083,6,20);
const metalLip=new T.MeshPhongMaterial({color:0xb8c3ce,specular:0xe8f3ff,shininess:78});
const innerPipe=new T.MeshPhongMaterial({color:0x29272a,side:T.DoubleSide,shininess:12});
function installExhaust(root,body,kind,id){
  const moto=kind==='moto',truck=kind==='truck';
  if(!moto&&!truck&&(!id||id.startsWith('小米')))return;
  const high=id.endsWith('Revuelto'),quad=id.startsWith('兰')&&!high;
  const wide=/奔驰|奥迪|宝马/.test(id);
  const rear=truck?-2.97:moto?-1.064:kind==='suv'?-2.43:-2.36;
  const y=moto?.415:truck?.359:high?.76:quad?.632:.419;
  const ports=root.userData.outlets=[];
  for(const s of truck?[-1]:[-1,1]){
    const x=s*(moto?.251:truck?.763:high?.144:quad?.533:wide?.588:.598);
    const tilt=moto?.15:truck?-.16:0;
    const throat=group(body,x,y,rear);
    throat.rotation.x=tilt;
    const r=moto?.043:truck?.059:high?.081:quad?.051:.063;
    if(moto){
      cyl(throat,0x343941,0,0,.327,.079,.504,16).rotation.x=Math.PI/2;
      for(const z of [.093,.53])cyl(throat,steel,0,0,z,.082,.022,16).rotation.x=Math.PI/2;
      rod(body,0x867666,[x,.335,-.49],[s*.182,.26,.054],.038);
    }else{
      box(throat,0x101318,0,0,.115,quad?.287:.235,r*2.68,.082);
      if(!high&&!quad){
        box(throat,0x41454a,0,-.103,.431,.256,.14,.495);
        for(const z of [.267,.573])box(throat,0x737882,0,-.103,z,.262,.148,.022);
      }
    }
    for(const delta of quad?[-.058,.058]:[0]){
      const w=r*(wide?1.54:1);
      put(throat,tube,metalLip,delta,0,.069,w,.138,r).rotation.x=Math.PI/2;
      put(throat,tube,innerPipe,delta,0,.032,w*.88,.065,r*.88).rotation.x=Math.PI/2;
      put(throat,rim,metalLip,delta,0,0,w,r,r);
      // Recess the soot-black end behind the rolled rim.
      const cap=cyl(throat,0x050608,delta,0,.062,r,.008,20);
      cap.scale.x=w;
      cap.rotation.x=Math.PI/2;
      ports.push([x+delta,y,rear,tilt]);
    }
  }
}
// Dimensions in local game metres, fitted to the existing parking envelope.
// Tyre radius, axle spacing, front and rear belt lift, crown drop, hood setback.
const profiles={
  '奔驰 G 63':[.411,2.81,.145,.145,.018,.27],
  '奔驰 GLS':[.393,2.82,.122,.175,.038,.12],
  '宝马 M4':[.344,2.754,-.024,.103,.096,.187],
  '宝马 7系':[.352,2.82,.047,.096,.05,.09],
  '奥迪 A8':[.35,2.795,.037,.098,.064,.088],
  '奥迪 RS 6 Avant':[.361,2.764,.033,.145,.052,.08],
  '凯迪拉克 CT5':[.346,2.73,.038,.136,.087,.09],
  '小米 SU7':[.354,2.755,-.033,.108,.122,.122],
  '小米 YU7':[.401,2.86,.057,.206,.137,.199],
  '大众 途观L':[.357,2.736,.082,.135,.043,.039],
  '本田 CR-V':[.37,2.657,.081,.167,.064,.072],
  '比亚迪 宋PLUS DM-i':[.372,2.695,.091,.201,.085,.067],
  '保时捷 911':[.347,2.43,-.058,.031,.087,.196],
  '保时捷 911 GT3 RS':[.354,2.45,-.05,.034,.081,.162],
  '兰博基尼 Revuelto':[.355,2.635,-.117,.012,.056,-.108],
  '兰博基尼 Huracán':[.344,2.626,-.102,.015,.05,-.092]
};
// Shape only template buffers produced by bake. Door points share the closed
// body coordinates. The mirrored door reuses this geometry without a second pass.
function contour(part,id,top,ox=0,oy=0,oz=0){
  const spec=profiles[id];if(!spec)return;
  const [radius,,front,rear,drop,setback]=spec;
  const square=id.endsWith('G 63'),sport=id.startsWith('兰'),round=id.startsWith('保时捷');
  const center=square?-.44:sport?-.15:-.276;
  const {smoothstep:smooth,clamp}=T.MathUtils;
  for(const mesh of part.children){
    if(!mesh.isMesh)continue;
    const geo=mesh.geometry,p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)+ox,y=p.getY(i)+oy,z=p.getZ(i)+oz;
      if(y<.19)continue;
      const side=smooth(Math.abs(x),.46,.86);
      const glass=clamp((y-.99)/(top-.99),0,1);
      const t=clamp((z-center)/(z>center?.95:1.55),-1.42,1.42);
      const belt=front+(rear-front)*smooth(-z,-1.14,1.66);
      const archWeight=smooth(y,.75,.995);
      const roof=drop*(.24-1.05*t*t);
      const lift=archWeight*T.MathUtils.lerp(belt,roof,glass);
      const nose=smooth(z,1.27,2.24),tail=smooth(-z,1.85,2.27);
      const chin=(nose+tail)*(square?.105:sport?.016:.068)*(1-smooth(y,.22,.59));
      const shoulder=side*(square?.014:.026)*smooth(y,.39,.91)*(1-glass);
      const dx=Math.sign(x)*(shoulder+(square?.102:.018)*glass*side);
      const dz=-setback*smooth(z,.05,1.19)*(1-smooth(z,1.24,2.11))*smooth(y,.84,.99);
      p.setXYZ(i,x+dx-ox,y+lift+chin-oy,z+dz-oz);
    }
    geo.boundingBox=null;geo.boundingSphere=null;
  }
}

function build(kind, col, style, edition) {
  const custom=edition && kind!=='truck', sport=edition.startsWith('兰')||edition.endsWith('GT3 RS');
  const root = new T.Group(),
    rig = kind==='skate' ? group(root) : root,
    body = group(rig),
    [, stockR, stockBase] = specs[kind],
    [r,standardBase]=profiles[edition]??[stockR,stockBase],
    base = kind === 'ev' ? scooters[style][3] : standardBase,
    cycle = kind === 'cycle',
    ev = kind === 'ev',
    parcel = kind === 'parcel',
    moto = kind==='moto', skate = kind==='skate',
    narrow = cycle || ev || moto || skate,
    truck = kind === 'truck',
    suv = kind === 'suv';
  let crown;
  body.name='vehicleBody';
  if(skate) rig.name='skateRig';
  const a = skate ? .196 : truck ? 1.08 : parcel ? .58 : .91;
  for (let end of [-1, 1])
    for (let side of narrow && !skate || (parcel && end === 1) ? [0] : [-1, 1]) {
      let pivot = group(rig, side * (a - .062), r, (end * base) / 2);
      pivot.name = end === 1 && !skate ? 'turn' : 'rear';
      let wheel = group(pivot);
      wheel.name = 'wheel';
      const width = skate ? .022 : moto ? .087 : cycle ? (style%3===2?.044:.026) : ev || parcel ? .073 : .117;
      if(custom){alloyWheel(pivot,wheel,side,r,sport,edition);continue;}
      put(wheel, new T.TorusGeometry(r - width, width, 7, 28), rubber, 0, 0, 0).rotation.y = 1.5708;
      if (!cycle) cyl(wheel, skate ? 0xffead6 : steel, 0, 0, 0, r - width * 1.4, width * 1.76, 24).rotation.z = 1.5708;
      for (let i = 0; i < (cycle ? 12 : 5); i++) {
        let s = (i * Math.PI) / (cycle ? 12 : 5);
        box(
          wheel,
          cycle ? steel : dark,
          side * width * 0.89,
          0,
          0,
          0.012,
          cycle ? 0.009 : 0.035,
          r * (cycle ? 1.84 : 1.15),
        ).rotation.x = s;
      }
      cyl(wheel, dark, 0, 0, 0, skate ? .019 : .049, width * 2 + (skate ? .008 : .04), 10).rotation.z = Math.PI/2;
      if(!narrow&&!parcel){
        const span=side*.121;
        cyl(wheel,0x60676b,span,0,0,r*.44,.012,22).rotation.z=Math.PI/2;
        for(let j=0;j<5;j++){
          const u=j*Math.PI*.4;
          cyl(wheel,0xc5c7c3,span+side*.009,.038*Math.sin(u),.038*Math.cos(u),.008,.016,6).rotation.z=Math.PI/2;
        }
        put(wheel,new T.TorusGeometry(r-.102,.009,5,32),steel,span,0,0).rotation.y=Math.PI/2;
      }
      bake(wheel);
    }
  if(skate) {
    for(let j=-6;j<=6;j++){
      const z=j*.065, u=Math.abs(j)/6, pitch=Math.sign(j)*Math.max(0,u-.56)*-.75;
      for(const [dy,c,h] of [[0,col,.022],[.014,0x202529,.008]])
        box(body,c,0,.118+dy+Math.max(0,u-.58)*.084,z,.224-.034*u*u,h,.071).rotation.x=pitch;
    }
    for(const z of [-.266,.266]) {
      rod(body,steel,[-.14,.06,z],[.14,.06,z],.012);
      box(body,0x6b7981,0,.083,z,.085,.054,.047);
    }
    for(let j=-2;j<=2;j+=2) box(body,0xf0eacf,0,.135,j*.051,.192,.006,.014).rotation.y=.4;
    bake(body);
    tile(root,shadow,0,.006,0,.84,1.45);
    return root;
  }
  if(moto) {
    const front=group(root,0,0,base/2);
    front.name='turn';
    for(const side of [-1,1]) {
      rod(front,steel,[side*.10,r,0],[side*.14,.93,-.25],.034);
      rod(front,dark,[side*.145,.98,-.23],[side*.34,1.11,-.335],.032);
      rod(body,dark,[side*.18,.34,-.74],[side*.22,.58,-.19],.042);

      box(body,metalEngine,side*.175,.336,.045,.135,.30,.41);
      box(body,0xc1ced3,.20*side,.36,-.15,.13,.04,.10);
    }
    cyl(front,lamp,0,.929,-.03,.127,.11,24).rotation.x=Math.PI/2;
    box(front,col,0,1.063,-.13,.29,.137,.13);
    orb(front,col,0,.66,-.04,.129,.042,.28);
    orb(body,col,0,.749,.22,.257,.205,.41);
    orb(body,dark,0,.712,-.40,.207,.105,.43);
    box(body,col,0,.633,-.54,.361,.139,.445);
    box(body,red,0,.642,-.783,.265,.058,.055);
    box(body,metalEngine,0,.469,-.873,.126,.078,.075);
    bake(front);
  } else if (narrow || parcel) {
    let front = group(root, 0, 0, base / 2);
    front.name = 'turn';
    for (let s of [-1, 1]) {
      rod(front, steel, [s * 0.076, r, 0], [s * 0.07, 0.74, -0.057], 0.024);
      rod(front, dark, [s * 0.225, 1.16, -0.26], [s * 0.36, 1.16, -0.26], 0.027);
      if (cycle) {
        rod(body, col, [s * 0.052, r, -base / 2], [0, 0.84, -0.2], 0.024);
        rod(body, col, [s * 0.052, r, -base / 2], [0, 0.333, 0], 0.021);
      } else {
        rod(front, steel, [s * 0.22, 1.16, -0.26], [s * 0.37, 1.36, -0.1], 0.009);
        orb(front, dark, s * 0.37, 1.36, -0.1, 0.084, 0.05, 0.025);
      }
    }
    rod(front, steel, [-0.34, 1.16, -0.26], [0.34, 1.16, -0.26], 0.019);
    rod(front, col, [0, 0.55, -0.05], [0, 1.16, -0.26], 0.039);
    if (!ev || style > 1) orb(front, lamp, 0, 1.06, -0.067, 0.071, 0.064, 0.076);
    if (cycle) {
      rod(body, col, [0, 0.333, 0], [0, 0.74, 0.5], 0.041);
      rod(body, col, [0, 0.333, 0], [0, 0.88, -0.21], 0.034);
      const classic=style%3===1,trail=style%3===2;
      rod(body,col,[0,classic?.76:.66,-.155],[0,classic?.76:.75,.5],classic?.021:.031);
      for(const s of [-1,1]){
        rod(body,steel,[.065*s,.34,-.56],[.112*s,.67,-.64],.011);
        rod(body,steel,[.112*s,.67,-.84],[.112*s,.67,-.375],.012);
        rod(front,dark,[.27*s,1.16,-.25],[.195*s,1.111,-.2],.01);
        if(trail)rod(front,col,[.077*s,.35,-.005],[.072*s,.605,-.042],.037);
        rod(body,dark,[-.077,.33+.08*s,.005],[-.077,.34+.035*s,-.56],.006);
      }
      box(body,classic?0x5a3928:dark,0,.7,-.62,.23,.054,.465);
      box(body,red,0,.655,-.847,.089,.04,.022);
      if(classic)box(body,0x333836,-.074,.35,-.245,.048,.135,.69);
      if(trail){
        put(body,new T.TorusGeometry(.092,.011,6,24),steel,-.084,.334,0).rotation.y=Math.PI/2;
        rod(body,0xecb644,[0,.42,-.04],[0,.67,.23],.031);
      }else{
      for (let j = 0; j < 5; j++)
        for (let s of [-1, 1]) {
          box(front, dark, s * 0.19, 0.79 + j * 0.046, 0.06, 0.012, 0.012, 0.35);
          box(front, dark, 0, 0.79 + j * 0.046, 0.06 + s * 0.17, 0.39, 0.012, 0.012);
        }
      box(front, col, 0, 0.79, 0.06, 0.38, 0.036, 0.34);
      box(front, col, 0, 0.906, 0.234, 0.24, 0.155, 0.015);
      }
      const crank = group(root, 0, 0.333, 0);
      crank.name = 'crank';
      for (let s of [-1, 1]) {
        box(crank, steel, 0.11 * s, 0.084 * s, 0, 0.023, 0.169, 0.024);
        box(crank, dark, 0.153 * s, 0.168 * s, 0, 0.115, 0.036, 0.083);
      }
      bake(crank);
    } else {
      if (!ev || style !== 4) box(body, col, 0, 0.5, -0.26, 0.41, 0.41, 0.67);
      box(body, dark, 0, 0.25, 0.13, 0.44, 0.1, 0.7);
      rod(body, col, [0, 0.27, 0.36], [0, 0.92, base / 2 - 0.12], 0.094);
      if (ev) {
        customise(body, front, col, style);
        if(style===5||style===4){
          box(body,0x292827,0,style===5?.823:.749,-.646,.325,.086,.392);
          for(const s of [-1,1]){
            rod(body,steel,[s*.112,.63,-.74],[s*.191,.323,-.53],.017);
            box(body,dark,s*.225,.325,-.53,.128,.034,.083);
            if(style===5)orb(body,col,s*.169,.53,-.38,.102,.169,.359);
          }
        }
        box(body, steel, 0, 0.524, -0.86, 0.416, 0.164, 0.025);
        if (style !== 4 && style !== 5) box(body, col, 0, 0.64, -0.69, 0.42, 0.37, 0.3);
        box(body, red, 0, 0.73, -0.85, 0.28, 0.057, 0.025);
      }
      if (parcel) {
        box(body, col, 0, 0.52, -0.82, 1.24, 0.31, 1.21);
        for (let s of [-1, 1]) box(body, col, 0.596 * s, 0.855, -0.83, 0.065, 0.57, 1.16);
        for (let i = -1; i <= 1; i++)
          for (let j = 0; j < 3; j++)
            for (let k = 0; k < (j === 0 ? 1 : 2); k++) {
              box(body, 0xc39461, 0.35 * i, 0.845 + 0.32 * k, -0.51 - 0.33 * j, 0.336, 0.31, 0.32);
              box(body, 0xffeac4, 0.35 * i, 1.005 + 0.32 * k, -0.51 - 0.33 * j, 0.07, 0.009, 0.32);
            }
        sign(body, '校园快递', 0, 0.58, -1.44, 1.19, 0.27, 'white', '#2265aa');
      }
    }
    orb(body, dark, 0, cycle ? 0.856 : 0.768, parcel ? 0.01 : -0.215, 0.153, 0.055, 0.213);
    bake(front);
  } else {
    const len = truck ? 5.7 : suv ? 4.62 : 4.48;
    if(custom)box(body,0x12181e,0,.306,0,1.388,.123,len-.11);
    else box(body, dark, 0, r + 0.03, 0, a * 1.75, 0.18, len - 0.21);
    // Door hinge and sill in local coordinates. +X is the driver's left.
    const edge = truck ? 2.65 : 1.24,
      back = truck ? 1.21 : -0.31,
      h = truck ? 1.67 : 0.985,
      top = truck ? 2.46 : edition.endsWith('YU7')?1.57:edition.endsWith('SU7')?1.396:edition.endsWith('GLS')?1.818: edition.endsWith('CR-V')?1.69:edition.endsWith('途观L')?1.67:edition.endsWith('DM-i')?1.63:edition.endsWith('G 63')?1.99:edition.endsWith('Avant')?1.535:edition.endsWith('M4')?1.421:edition.endsWith('GT3 RS')?1.366: edition.endsWith('Revuelto') ? 1.276 : sport ? 1.327 : edition.startsWith('保时捷') ? 1.313 : suv ? 1.8 : 1.55;
    const door = group(root, a, 0, edge);
    door.name = 'door';
    const width = edge - back;
    if(custom)coachwork(body,door,edition,col,len,top,base,r,suv);
    else {
    box(door, col, -0.044, (h + 0.46) / 2, -width / 2, 0.095, h - 0.46, width);
    box(door, dark, -0.11, (h + 0.46) / 2, -width / 2, 0.05, h - 0.5, width - 0.12);
    box(door, steel, 0.02, h - 0.1, -width + 0.28, 0.034, 0.046, 0.22);
    const frontTop = truck ? 0 : -0.73;
    let glass = new T.BufferGeometry();
    glass.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [-0.05, h, -width, -0.05, h, 0, -0.16, top, frontTop, -0.16, top, -width],
        3,
      ),
    );
    glass.setIndex([0, 1, 2, 0, 2, 3]);
    glass.computeVertexNormals();
    put(door, glass, windowGlass, 0, 0, 0);
    rod(door, col, [-0.16, top, -width], [-0.16, top, frontTop], 0.032);
    box(door, dark, 0.06, h + 0.14, -0.32, 0.19, 0.093, 0.145);
    for(const y of [h-.032,.481])box(door,0x30353b,.005,y,-width/2,.012,.014,width);
    for(const z of [-width+.012,-.018])box(door,0x2e3437,.006,(h+.46)/2,z,.012,h-.47,.012);
    box(door,0xc9d6df,.06,h+.144,-.396,.161,.068,.012);
    box(door,0xe9b057,.129,h+.132,-.25,.041,.016,.009);
    }
    bake(door);
    if(custom){crown=top;contour(door,edition,top,a,0,edge);}
    // Mirror the entire door, including window, handle and mirror, around the opposite hinge.
    const passengerDoor = door.clone();
    passengerDoor.name = 'passengerDoor';
    passengerDoor.position.x = -a;
    passengerDoor.scale.x = -1;
    root.add(passengerDoor);
    if(!truck&&!custom){
      // Rounded shoulders converge toward each bumper, keeping the hinge line fixed.
      for(const end of [-1,1]){
        const pts=[],idx=[],length=len/2;
        const start=end>0?edge:-back;
        for(const [z,w,y] of [[start,a,.985],[start+(length-start)*.55,a+.01,.97],[length-.14,a-.016,.917],[length,a-.1,.828]]){
          const n=pts.length/3;
          for(const [x,h] of [[-w+.09,.436],[-w,.516],[-w,y-.1],[-w+.034,y-.038],[-w+.126,y],[0,y+.014],[w-.126,y],[w-.034,y-.038],[w,y-.1],[w,.516],[w-.09,.436]])pts.push(x,h,end*z);
          if(n)for(let i=n;i<n+10;i++)idx.push(i-11,i,i+1,i-11,i+1,i-10);
        }
        for(let j=1;j<10;j++)idx.push(33,34+j,33+j);
        if(end<0)idx.reverse();
        const shell=new T.BufferGeometry();
        shell.setAttribute('position',new T.Float32BufferAttribute(pts,3));shell.setIndex(idx);shell.computeVertexNormals();
        put(body,shell,new T.MeshPhongMaterial({color:col,side:T.DoubleSide,shininess:45}),0,0,0);
        for(const s of [-1,1]){
          const point=t=>[s*(a+.026),r+.029+(r+.064)*Math.sin(t),end*base/2+(r+.066)*Math.cos(t)];
          for(let j=0;j<14;j++)rod(body,dark,point(j*Math.PI/14),point((j+1)*Math.PI/14),.024);
          box(body,dark,s*.633,.489,end*(length-.016),.455,.107,.133);
          if(end>0){
            box(body,0x222830,s*.652,.786,length+.008,.507,.158,.067);
            for(let i=0;i<2;i++)cyl(body,lamp,s*(.57+.154*i),.782,length+.052,.054,.033,16).rotation.x=Math.PI/2;
            rod(body,0xbddbef,[s*.432,.84,length+.051],[s*.823,.84,length+.051],.011);
          }
        }
      }
    }else if(truck)for (let [lo, hi] of [
      [-len / 2, back],
      [edge, len / 2],
    ])
      box(body, col, 0, (h + 0.44) / 2, (lo + hi) / 2, 2 * a, h - 0.44, hi - lo);
    if(!custom)box(body, dark, 0, 0.428, 0, 2 * a, 0.07, len);
    for (const side of [-1, 1])
      box(body, dark, 0.395 * side, truck ? 1.36 : 0.62, truck ? 1.86 : 0, 0.58, 0.18, 0.6);
    const dash = truck ? 2.44 : .91;
    box(body, dark, 0, h - .08, dash, a * 1.81, .21, .42);
    box(body, steel, 0, h - .075, dash - .213, a * 1.73, .019, .017);
    const wheelY=h+(custom?-.023:.035);
    const steeringWheel=group(root,.385,wheelY,dash-.37);
    steeringWheel.name='steeringWheel';steeringWheel.rotation.x=-.49;
    const rim=group(steeringWheel);rim.name='steeringRim';
    put(rim,new T.TorusGeometry(.173,.021,6,20),0x172029,0,0,0);
    for(const a of [-1.048,1.048,Math.PI]) {
      rod(rim,0x3d4a54,[0,0,0],[Math.sin(a)*.158,Math.cos(a)*.158,0],.019);
    }
    orb(rim,0x26333f,0,0,.005,.052,.044,.024);
    if(custom){
      box(rim,0xe3bc6d,0,.173,0,.016,.041,.044);
      for(const s of [-1,1]){
        const pad=group(rim,s*.092,.048,-.012,s*.05);
        pad.rotation.z=s*.49;
        box(pad,0x222934,0,0,0,.061,.042,.023);
        for(const u of [-.017,0,.017])box(pad,0x98a3af,u,0,-.013,.009,.015,.004);
        box(body,0x48515e,.385+s*.115,wheelY+.031,dash-.322,.034,.128,.012).rotation.x=-.49;
      }
    }
    bake(rim);
    rod(body,dark,[.385,wheelY,dash - .37],[.385,h - .05,dash],.045);

    if(!custom){
    for (let s of [-1, 1]) {
      box(body, red, s * a * 0.73, truck ? 1 : 0.73, -len / 2 - 0.015, a * 0.48, 0.13, 0.06);
      if(truck)box(body, lamp, s * a * 0.74, truck ? 1 : 0.8, len / 2 + 0.016, a * 0.47, 0.13, 0.065);
      box(body, dark, s * a, 0.49, 0, 0.05, 0.09, base - 0.7);
      if (!truck) box(body, steel, s * (a + 0.012), 0.91, -0.72, 0.035, 0.046, 0.21);
    }
    box(body, dark, 0, 0.62, len / 2 + 0.01, a * 0.95, 0.26, 0.05);
    for (let i = 0; i < 4; i++) box(body, steel, 0, 0.54 + i * 0.054, len / 2 + 0.05, a * 0.87, 0.013, 0.022);

    }
    if (truck) {
      box(body, col, 0, 2.55, 1.91, 2.12, 0.18, 1.79);
      box(body, col, 0, 1.9, 1.12, 2.12, 1.24, 0.19);
      box(body, windowGlass, 0, 2.06, 2.77, 2.1, 0.81, 0.055);
      for (let s of [-1, 1]) box(body, col, s, 2.07, 2.69, 0.13, 0.8, 0.14);
      if(edition)camper(body,col);
      else {
      box(body, 0x4b9b7e, 0, 1.91, -0.92, 2.14, 1.56, 3.73);
      for (let i = 0; i < 7; i++) box(body, 0x89c2ae, 0, 1.95, -2.45 + i * 0.51, 2.19, 1.53, 0.077);
      sign(body, '校园环卫', 0, 1.97, -2.81, 1.64, 0.45, 'white', '#287560');
      for (let s of [-1, 1]) box(body, 0xffae32, s * 0.76, 2.78, 1.85, 0.23, 0.21, 0.34);
      }
    } else if(!custom){
      cabin(body,suv,col,top,sport||edition.startsWith('保时捷'));
    }
  }
  installExhaust(root,body,kind,edition);
  bake(body);
  if(custom){
    contour(body,edition,crown);
    const roof=root.getObjectByName('retractableTop');
    if(roof)for(const piece of roof.children){
      if(piece===roof.children[2])bake(piece);
      contour(piece,edition,crown,0,roof.position.y,roof.position.z+piece.position.z);
    }
  }
  let shade = tile(root, shadow, 0, 0.022, 0, narrow ? 1.24 : 2.7, narrow ? 2.38 : base + 2);
  shade.geometry.attributes.uv.copy(new T.PlaneGeometry().attributes.uv);
  return root;
}
export function vehicle(scene, kind, col, serial = 0, shared = null, edition = '') {
  const style = shared?.style ?? serial % scooters.length,
    model = kind === 'ev' ? scooters[style] : null;
  let key = kind + ':' + col + ':' + style + ':' + edition;
  if (!templates.has(key)) templates.set(key, build(kind, col, style, edition));
  const root = templates.get(key).clone(),
    wheels = [],
    turn = [];
  root.traverse((m) => {
    if (m.name === 'wheel') wheels.push(m);
    if (m.name === 'turn') turn.push(m);
  });
  if (shared) {
    const {brand,ink,paint} = shared;
    const rack = group(root,0,0,0);
    // Branded rear wheel guards, a battery box and an open, steerable basket.
    box(rack,dark,0,.49,-.34,.31,.28,.39);
    for (const side of [-1,1]) {
      box(rack,col,side*.227,.495,-.495,.028,.209,.604);
      sign(rack,brand,side*.243,.497,-.495,.37,.132,ink,paint,side*Math.PI/2);
    }
    // The rounded rear fairing on the blue scooter extends beyond the stock plate.
    const plateZ=style===0 ? -1.005 : -.911;
    box(rack,dark,0,.521,(plateZ-.85)/2,.425,.166,-plateZ-.85);
    sign(rack,brand+'共享',0,.525,plateZ-.004,.412,.149,ink,paint);
    bake(rack);
    const basket=group(turn.find(part=>part.position.y===0),0,.699,.125);
    box(basket,dark,0,0,0,.443,.026,.33);
    for (const side of [-1,1]) {
      for (let j=0;j<4;j++) {
        box(basket,dark,side*.215,.07*j,0,.015,.016,.33);
        box(basket,dark,0,.07*j,side*.162,.443,.016,.015);
      }
      for(const end of [-1,1]) box(basket,dark,side*.214,.11,end*.16,.018,.226,.018);
    }
    sign(basket,brand,0,.112,.177,.301,.135,ink,paint,0);
    bake(basket);
  } else if (model) {
    sign(root, '河科大校园通行证', 0, 0.551, -0.875, 0.4, 0.08, '#13372a', '#ccf9cf');
    sign(
      root,
      'HKD · ' + String(serial + 1).padStart(4, '0'),
      0,
      0.475,
      -0.875,
      0.4,
      0.064,
      '#f8fff7',
      '#144e3e',
    );
  }
  scene.add(root);
  const [name, r, base, normal, max] = specs[kind];
  return {
    root,
    body:root.getObjectByName('vehicleBody'),
    roof:root.getObjectByName('retractableTop'),roofPhase:0,roofOpen:false,
    kind,
    rearSeat:kind==='cycle'||(kind==='ev'&&!shared&&style>=4),
    name: kind==='cycle'?['城市单车','二八大杠','山地车'][style%3]:edition || (shared ? shared.brand + '共享电动车' : model?.[0] ?? name),
    shared: shared?.brand,
    accel: model ? model[2]*.83 : undefined,
    r:profiles[edition]?.[0]??r,
    base: model?.[3] ?? profiles[edition]?.[1]??base,
    response: model?.[4] ?? 8.5,
    normal: shared ? 9.6 : model ? model[1]*.61 : edition && kind==='sedan' ? 39 : normal,
    max: shared ? 11.5 : model ? model[1]*.78 : edition && kind==='sedan' ? 57 : max,
    turn,
    handlebars:['cycle','ev','moto','parcel'].includes(kind)?turn.find(part=>part.position.y===0):null,
    pointer:root.getObjectByName('speedPointer'),
    steeringWheel:root.getObjectByName('steeringWheel'),
    wheels,
    door: root.getObjectByName('door'),
    passengerDoor: root.getObjectByName('passengerDoor'),
    crank: root.getObjectByName('crank'),
    rig: root.getObjectByName('skateRig'),
    narrow: ['cycle', 'ev', 'moto', 'skate'].includes(kind),
    open: ['cycle', 'ev', 'parcel', 'moto', 'skate'].includes(kind),
    electricCar: edition ? edition.startsWith('小米') : kind === 'sedan' || kind === 'suv',
    energy: kind === 'ev' ? 73 : kind === 'sedan' || kind === 'suv' ? 78 : 100,
    angle: 0,
    steer: 0,
    lean: 0,
  };
}
export function animateRoof(v,dt){
  const goal=Number(v.roofOpen);
  if(!v.roof||v.roofPhase===goal)return;
  const u=v.roofPhase=T.MathUtils.clamp(v.roofPhase+Math.sign(goal-v.roofPhase)*dt/3,0,1);
  const ease=(a,b)=>T.MathUtils.smoothstep(u,a,b);
  const lift=ease(0,.18),stack=ease(.16,.41),slide=ease(.38,.78),lower=ease(.73,1);
  const [rear,front,hatch]=v.roof.children;
  if(hatch){
    const tuck=ease(.08,.47);
    hatch.position.z=-.185-.33*tuck-.97*slide;
    hatch.position.y=-.21*tuck-.46*lower;
    hatch.rotation.x=-.53*Math.sin(Math.PI*tuck);
  }
  rear.rotation.x=.12*Math.sin(Math.PI*slide);
  front.rotation.x=-.145*Math.sin(Math.PI*stack);
  rear.position.y=.095*lift+.105*Math.sin(slide*Math.PI)-.76*lower;
  rear.position.z=.205-1.745*slide;
  front.position.y=rear.position.y+.102*lift;
  front.position.z=rear.position.z+.41*(1-stack);
  v.roof.rotation.x=-.09*Math.sin(slide*Math.PI);
  v.roof.visible=u<1;
  if(u===goal)v.roofPhase=goal;
}
export function animate(v, d) {
  if(v.tank){for(const wheel of v.tank.wheels)wheel.rotation.x+=d/.357;return}
  v.angle += d / v.r;
  for (let m of v.turn) m.rotation.y = v.steer;
  if(v.steeringWheel)v.steeringWheel.children[0].rotation.z=-v.steer*1.12;
  for (const m of v.wheels) {
    m.rotation.x=v.angle;
    const axle=m.parent;
    if(!v.fold&&!axle.rotation.z)continue;
    axle.userData.track ??= axle.position.x;
    const track=axle.userData.track,side=Math.sign(track)||1;
    const u=v.fold>.997?1:v.fold<.003?0:v.fold;
    axle.position.x=track+(track?side*v.r*.81*u:0);
    axle.rotation.z=side*u*Math.PI/2;
  }
  if (v.crank) v.crank.rotation.x = v.angle * 0.405;
}
export function seated(a, v, t) {
  if(v.tank){a.root.visible=false;return}
  a.root.visible = true;
  const passenger = a===v.guest||v.passenger && a !== v.owner;
  const seat=a===v.guest?2:passenger?(v.seatIndex||2):1;
  let q = v.root,
    local = new T.Vector3(
      !v.open ? [0,.385,-.385,.434,-.434,0][seat] : 0,
      !v.open ? (v.kind === 'truck' ? 0.48 : v.kind === 'suv' ? -0.025 : v.roof ? (v.name.endsWith('Revuelto')?-.396:v.name.startsWith('兰')?-.356:-.255) : -0.205) : v.rig?.position.y || 0,
      !v.open ? (v.kind === 'truck' ? 1.96 : seat>=3?-.808:0.04) : v.kind === 'skate' ? 0 : v.kind === 'parcel' ? 0.01 : -0.215,
    );
  if(a.look?.hero&&['ev','moto','cycle'].includes(v.kind)){local.y+=.16;local.z-=.09;}
  a.root.position.copy(local.applyQuaternion(q.quaternion).add(q.position));
  a.root.quaternion.copy(q.quaternion);
  a.pose(0, true, false, { vehicle: v, passenger }, t);
}
