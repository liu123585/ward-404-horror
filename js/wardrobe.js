// Clothes are built in the neutral bind pose, then attached to the existing IK rig.
// All geometry is authored in metres at 1.76 m; shared outfits reuse the same batches.
import { T, TAU, box, orb, cyl, rod, put, group, bake } from './kit.js';
import { purpleMascot } from './purple-mascot.js?v=20261229-fins';

// Stable outfit IDs are independent of picker order and of student NPC slots.
const designs = Object.freeze([
  { id:27, label:'蓝色大肥鱼', swatch:'#1479ec', pack:false },
  { id:28, label:'橘核 · 编程伙伴', swatch:'#ef7536', pack:false },
  { id:29, label:'薄荷', swatch:'#20b89d', pack:false },
  { id:23, label:'紫色奶娃 · 绿瞳', swatch:'#974cef', pack:false },
  { id:25, label:'黄色奶龙 · 校徽', swatch:'#ffb736', pack:false },
  { id:26, label:'声波獭 · 湖蓝', swatch:'#2589b2', pack:false },
  { id:0, label:'经典连帽衫', swatch:'#fffcf0' },
  { id:1, label:'经典棒球服', swatch:'#891e32' },
  { id:14, label:'海军蓝西装', swatch:'#112442', cut:'blazer', skirt:true, pack:false },
  { id:15, label:'炭灰学院服', swatch:'#343639', cut:'blazer', pack:true },
  { id:16, label:'奶油针织背心', swatch:'#f7d798', cut:'vest', skirt:true, pack:false },
  { id:17, label:'酒红针织开衫', swatch:'#701731', cut:'cardigan', pack:false },
  { id:18, label:'松绿棒球外套', swatch:'#095844', cut:'varsity', pack:true },
  { id:19, label:'雾蓝牛仔夹克', swatch:'#326891', cut:'denim', pack:true },
  { id:20, label:'紫曜 · 飞索', swatch:'#7841cf', cut:'dragon', pack:false },
  { id:21, label:'凌空 · 飞甲', swatch:'#54dec8', cut:'aviator', pack:false },
  { id:22, label:'赤焰赛车服', swatch:'#d53020', cut:'race', pack:false },
].map(Object.freeze));
export const playerOutfits=Object.freeze([27,29,23,28,25,26,22,21,20].map(id=>designs.find(o=>o.id===id)));
const playerOutfit = id => designs.find(o=>o.id===id);
// Indexed by outfit ID and body variant. Manual dye selection is stored separately from the outfit.
const outfitHair = {22:[1,2],21:[4,3],20:[0,3]};
export const playerLook=(female,id,dye)=>{
  const outfit=playerOutfits.find(o=>o.id===id)??playerOutfits.find(o=>o.id===22);
  const selected=Number.isInteger(dye)&&dye>=0&&dye<5?dye:outfitHair[outfit.id]?.[Number(!!female)]??0;
  return {female:!!female,outfit:outfit.id,hero:true,dye:selected,...(outfit.skirt&&female?{skirt:true}:{})};
};
export const playerLookKey='kaiyuan.look.v3';
export function readPlayerLook(storage) {
  try {
    let saved;
    try { saved=JSON.parse(storage.getItem(playerLookKey)); } catch {}
    if (saved?.outfit===24) return playerLook(saved.female,23);
    if (saved && typeof saved.female==='boolean' && playerOutfit(saved.outfit)) return playerLook(saved.female,saved.outfit,saved.dye);
    const prev=storage.getItem('kaiyuan.look.v2');
    if(prev!==null){
      const n=Number(prev);
      if(Number.isInteger(n)&&n>=0&&n<4)return playerLook(n>=2,n%2);
    }
    const old=Number(storage.getItem('kaiyuan.look.v1'));
    if(Number.isInteger(old)&&old>=0&&old<8)return playerLook(old>=4,old%2);
  }catch{}
  return playerLook(false,0);
}
const cream = 0xfff8e8, ink = 0x243049, brass = 0xfbb64c, mint = 0x48cbb0;
const styles = [
  [0xfffcf0,0x162841,0x182237,0xb04426,0x1b3766],
  [0x891e32,0xfff5df,0xe6d6ba,0xffce72,0x122a22],
  [0x76b7d4,0xe3f1f3,0x111d30,0x203854,0x76311f],
  [0x0c5444,0x0f5647,0xeadcc6,0xffecbe,0x2c1b34],
  [0x14213d,0x14213d,0xb9aea0,0xb0243e,0x724824],
  [0x343941,0x343941,0xd6d3c8,0x8e2131,0x304538],
  [0xe3bc78,0xfffafa,0x252234,0x6f172c,0x163835],
  [0x202d46,0xf8f6ed,0xbeb3a0,0xb45829,0x603221],
  [0x601d38,0x601d38,0xe2d4bd,0xffdbac,0x734821],
  [0x405324,0x405324,0xf3ebda,0xffecae,0x472019],
  [0x143859,0x143859,0xe3c89e,0xffde8c,0x552623],
  [0xafa3d5,0xafa3d5,0x20182e,0x3b205a,0x352345],
  [0xfff2d6,0xfff2d6,0x19242d,0x972d36,0x25483d],
  [0x982c1e,0x982c1e,0xeee1c7,0xffe5a4,0x292443],
  [0x112442,0x112442,0xd1ccc0,0xb02239,0x2e3d50],
  [0x343639,0x343639,0xe0d8cb,0xe1b457,0x131928],
  [0xf7d798,0xfffdf5,0x312436,0x19395d,0x76401c],
  [0x701731,0x701731,0xf2e6d4,0xffce8f,0x452b1f],
  [0x095844,0xfff3d8,0xe2c999,0x15382f,0x492b21],
  [0x326891,0x326891,0xf0e8de,0xf6d198,0x293029],
  [0x7841cf,0x4c238d,0x21133e,0xffce69,0x9c73ff],
  [0x638077,0x334541,0x222f31,0xd3aa62,0x265d59],
  [0x9d241d,0x292c31,0x191f28,0xe0b569,0x892322],
];
const uniforms = {
  secretary:[0xf8e5b4,0xf8e5b4,ink,0x183644],
  leader:[0x253240,0x253240,0xc4baa4,0xb5232c],
  diner:[0x85cabc,0x85cabc,0x12232e,0x77280b],
  police:[0x203454,0x263f60,0x142135,0xc6def3],
  response:[0x36443c,0x39493c,0x232e28,0xd1c6a0],
  guard:[0x22344a,0x22344a,0x0d1724,0xf0f4f7],
  teacher:[0xe9f5ff,0xe9f5ff,0x14253f,0x164980],
  professor:[0x31343b,0x31343b,0xdecfb8,0xb21b35],
  president:[0x10233b,0x10233b,0xabb5bd,0xb41b29],
  cook:[cream,cream,0x162238,0xa1291a],
  doctor:[0xffffff,0xffffff,0x102644,0x11577a],
  nurse:[0x12759c,0x12759c,0xf5ffff,0xffffff],
  warden:[0x802d50,0x802d50,0xf3dfc4,brass],
  tea:[cream,cream,0x112c26,0x10573d],
  owner:[0xf8c662,0xf8c662,0x152438,0x6e2117],
};
// Cloth badge on the front of the dragon hoodie. Load before the first
// dressing-room render so the still preview and the animated rig agree.
const crestTexture=new T.TextureLoader().load(new URL('../assets/haust_crest.png',import.meta.url).href);
crestTexture.colorSpace=T.SRGBColorSpace;
crestTexture.anisotropy=4;
const crestPatch=new T.MeshBasicMaterial({map:crestTexture,alphaTest:.45,toneMapped:false});
const patterns = new Map();
const uniformOutfit = outfit => outfit >= 4 && outfit <= 7;

/** NPC-only looks; slots stay bounded so visible meshes can reuse their rig and outfit. */
export function studentLook(slot) {
  const choices = [19,15,16,18,17,7,14,19,6,4,18,17,11,0,15,14,2,9,12,5,19,16,1,10];
  const i = ((slot % choices.length) + choices.length) % choices.length;
  const female = i % 2 === 0;
  const outfit = choices[i];
  const prop = ['book', null, 'pack', null, 'cup', 'pack', null, 'pack'][i % 8];
  return { female, outfit, dye:[0,1,2,0,3,1,0,4,1,0,2,0,4,1,0,3,0,1,0,0,3,0,1,0][i], prop, skirt: female && [1,4,6,14,16].includes(outfit) };
}
// Stable complexion per look, shared by sleeves, hands and the portrait.
function complexion(female,outfit,role){
  const tones=female?[0xe6b598,0xd7a183,0xeac0b1,0xd9aa8b]:[0xce9876,0xd8a381,0xd7a58e,0xbb835f];
  return tones[(outfit+(role?.length||0))%tones.length];
}
export function playerHandPalette({role,hero=false,outfit=0,female=false}={}) {
  if(outfit>=27&&outfit<=29)return {skin:0x16314a,sleeve:[0x1479ec,0xef7536,0x20b89d][outfit-27],accent:0xe5ffff};
  if(outfit===25)return {skin:0x402722,sleeve:0xffb735,accent:0xcc7223};
  if(outfit===26)return {skin:0x162d48,sleeve:0x2589b2,accent:0x3cf4d3};
  if(outfit===23)return {skin:0x362247,sleeve:0x8c45d1,accent:0x8642c9};
  const [,sleeve,,accent]=uniforms[role]??styles[outfit]??styles[0];
  return {skin:complexion(female,hero?22:outfit,role),sleeve,accent:role?sleeve:accent};
}

// A sewn profile: height, half-width, half-depth and fore/aft centre for each section.
function cut(g, color, rows, pleats = false) {
  const n = pleats ? 40 : 20, positions = [], faces = [];
  rows.forEach(([y, a, b, z = 0], i) => {
    for (let j = 0; j < n; j++) {
      const k = (j / n) * TAU, fold = pleats && j % 2 ? 0.89 : 1;
      positions.push(Math.sin(k) * a * fold, y, z + Math.cos(k) * b * fold);
      if (!i) continue;
      const v = (i - 1) * n + j, w = (i - 1) * n + (j + 1) % n;
      faces.push(v, w, v + n, w, w + n, v + n);
    }
  });
  const end = (rows.length - 1) * n;
  for (let j = 1; j < n - 1; j++) faces.push(0, j + 1, j, end, end + j, end + j + 1);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return put(g, geo, color, 0, 0, 0);
}
function trim(g, color, pts, r) {
  const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
  put(g, new T.TubeGeometry(curve, 10, r, 6, false), color, 0, 0, 0);
}
function glass(g) {
  for (const s of [-1, 1]) {
    const rim = put(g, new T.TorusGeometry(.029, .0032, 6, 24), ink, .043*s, .003, .105);
    rim.scale.y = .82;
    rim.rotation.y = .28*s;
    rod(g, ink, [.071*s, .011, .096], [.107*s, .016, -.003], .0026);
  }
  rod(g, ink, [-.015, .008, .11], [.015, .008, .11], .003);
}
// Continuous sculpted surface, rather than a collection of round facial parts.
// The front of each ring is shaped by cheek, eye socket, nose and philtrum.
const strands=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.54,metalness:.03});
const eyeMaterial=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x211e1d,shininess:74});
const faceMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0});
const gauss=(x,y,sx,sy)=>Math.exp(-(x*x/(sx*sx)+y*y/(sy*sy)));
function cranialMesh(g,skin,look){
  const f=!!look.female, age=look.role==='professor'||look.role==='president';
  const variant=look.hero?-.0006:(((look.outfit||0)+(look.role?.length||0))%4-1.5)*.0016;
  const sections=[
    [-.106,.001,.004,.051],[-.101,f?.019:.022,.024,.045],[-.094,f?.031:.037,.039,.04],[-.080,f?.044:.051,.055,.026],
    [-.065,f?.054:.06,.071,.011],[-.057,f?.058:.063,.076,.008],[-.032,f?.069:.071,.082,.002],[-.005,.076,.087,0],
    [.023,.078,.087,-.004],[.051,.077,.082,-.006],[.080,.066,.073,-.010],
    [.103,.049,.053,-.014],[.119,.013,.016,-.015],
  ];
  const point=(y,i)=>{
    let k=sections.findIndex(p=>p[0]>=y);if(k<=0)k=k===0?1:sections.length-1;
    const a=sections[k-1],b=sections[k],u=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
    // Cubic section tangents keep cheeks and the jaw continuous in profile.
    const l=sections[Math.max(0,k-2)],r=sections[Math.min(sections.length-1,k+1)];
    const h=b[0]-a[0],m=h*(b[i]-l[i])/(b[0]-l[0]),n=h*(r[i]-a[i])/(r[0]-a[0]);
    return T.MathUtils.lerp(a[i],b[i],u*u*(3-2*u))+u*(1-u)*((1-u)*m-u*n);
  };
  const shape=(x,y,c)=>{
    let z=point(y,3)+point(y,2)*c;
    if(c>0){
      const cheeks=Math.abs(x)-(.048+variant),ageFold=age?.002:0;
      z+=Math.pow(c,.7)*(
        .005*gauss(cheeks,y+.019,.026,.024)
        -.001*gauss(cheeks,y+.048,.021,.021)
        -.0048*gauss(Math.abs(x)-.031,y-.004,.022,.014)
        +((f?.0125:.014)+variant)*gauss(x,y+.024,.010,.0114)
        +.011*gauss(x,y+.009,.010,.027)+.005*gauss(Math.abs(x)-.03,y-.02,.028,.009)
        +.0047*gauss(x,y+.030,.004,.007)
        -.0029*gauss(Math.abs(x)-.017,y+.032,.005,.006)
        +.0081*gauss(Math.abs(x)-.011,y+.027,.0057,.006)
        +.0061*gauss(x,y+.051,.033,.014)
        -.003*gauss(x,y+.043,.006,.007)
        +.0037*gauss(x,y+.082,.026,.012)
        -.0018*gauss(x,y+.066,.023,.007)
        -ageFold*gauss(Math.abs(x)-.025,y+.045,.007,.017)
      );
    }
    return z;
  };
  const w=y=>point(y,1)+(f?-.002:.002)+variant+
    (look.hero?(f?-.0021:.0001):variant*1.6)*gauss(y+.069,0,.024,1)+
    (look.hero?.0014:-variant*.65)*gauss(y+.023,0,.021,1);
  const front=(x,y)=>shape(x,y,Math.sqrt(Math.max(0,1-(x/w(y))**2)));
  const N=look.hero?112:72,R=look.hero?96:62,pos=[],rgb=[],idx=[],base=new T.Color(skin),shade=new T.Color();
  for(let row=0;row<=R;row++){
    const y=-.106+.225*row/R;
    for(let j=0;j<N;j++){
      const theta=j*TAU/N,a=theta-.346*Math.sin(theta),c=Math.cos(a),x=Math.sin(a)*w(y);
      pos.push(x,y,shape(x,y,c));
      const cheeks=Math.max(0,c)*gauss(Math.abs(x)-.046,y+.022,.025,.023);
      const jaw=Math.max(0,c)*gauss(x,y+.08,.055,.024);
      const grain=gauss(Math.abs(x)-.04,y+.008,.04,.035);
      const tex=.008*grain*Math.cos(x*2207+y*4991)+.011*Math.sin(j*12.31+row*77.79)+.004*Math.sin(row*9.2-j*4.4);
      const socket=gauss(Math.abs(x)-.034,y-.008,.024,.012);
      const crease=gauss(Math.abs(x)-.022,y+.044,.007,.019);
      const underNose=gauss(x,y+.035,.016,.005);
      const shadeMask=.219*socket+(age?.18:.067)*crease+.199*underNose+
        .093*gauss(Math.abs(x)-.034,y+.006,.023,.006)+.12*gauss(x,y-.058,.067,.026)+
        (!f?.155:.025)*jaw+.08*gauss(x,y+.068,.022,.004);
      shade.copy(base).multiplyScalar(1+tex-Math.max(0,c)*shadeMask);
      shade.r+=cheeks*.048;shade.g-=cheeks*.032;shade.b-=cheeks*.019;
      const warmth=gauss(x,y+.027,.018,.009)+gauss(x,y+.051,.024,.011);
      shade.r+=.034*warmth;shade.g-=warmth*.026;shade.b+=(!f?.011:.003)*jaw;
      rgb.push(shade.r,shade.g,shade.b);
      if(row){const l=(row-1)*N+j,r=(row-1)*N+(j+1)%N;idx.push(l,r,l+N,r,r+N,l+N);}
    }
  }
  for(let j=1;j<N-1;j++)idx.push(0,j+1,j,R*N,R*N+j,R*N+j+1);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeVertexNormals();
  put(g,geo,faceMaterial,0,0,0);
  return front;
}
function portrait(g, { female, hero, role, outfit=0, dye=0 }, skin, accent) {
  const staff = !!role, formal = ['president', 'teacher', 'professor'].includes(role);
  const shade=[[0,0],[0x312327,0x775649],[0x906137,0xe7bf7a],[0xd8d8d4,0xf6f4ee],[0x666064,0x978f8a]][dye];
  const hair = shade?.[0]|| (role==='president'?0x343235:female?0x292421:0x222326);
  const sheen=shade?.[1]||(role==='president'?0x535053:female?0x41332b:0x343437);
  if(outfit===20){
    // Open-faced hood, swept horns and two fin-shaped ears.
    orb(g,0x512690,0,.026,-.057,.112,.137,.086);
    for(const s of [-1,1]){
      const ear=group(g,s*.091,.062,-.028);
      ear.rotation.z=-s*.75;
      cut(ear,0x7644cd,[[-.034,.024,.016],[.021,.034,.02],[.102,.002,.003]]);
      orb(ear,0xe4b4ff,0,.023,.013,.018,.044,.007);
      const horn=group(g,s*.061,.093,-.018);
      horn.rotation.z=-s*.28;
      cut(horn,accent,[[0,.035,.033],[.043,.029,.026],[.083,.019,.018,-.016],[.121,.002,.003,-.055]]);
      cyl(horn,0xfff5cf,0,.048,-.004,.028,.008,16);
    }
  }
  const front=cranialMesh(g,skin,{female,hero,role,outfit});
  for(const s of [-1,1]){
    const ear=orb(g,skin,s*.078,-.018,-.008,.012,.023,.012);
    ear.rotation.z=-.18*s;
    orb(g,0xb97c67,s*.084,-.019,.001,.0036,.01,.0036);
    if(female)orb(g,0xb49b75,s*.084,-.036,.001,.003,.004,.003);
    const x=s*(hero?.031:.0305+.00074*(outfit%4)),y=.001;
    const half=female?.0158:.0152;
    const lid=(t,up)=>y+.00122*t+(up?(female?.00581:.00518):-.00424)*(1-t*t)*(1-.108*t);
    // Layer the tear line, iris and lash shadow on the cheek surface.
    // A separate batch lets each character blink without cloning its geometry.
    const ribbon=(cols,rows,material,vertex)=>{
      const pos=[],rgb=[],idx=[],c=new T.Color();
      for(let j=0;j<=cols;j++)for(let i=0;i<=rows;i++){
        const [bx,by,d]=vertex(j/cols*2-1,i/rows,c);
        pos.push(bx,by,front(bx,by)+d);rgb.push(c.r,c.g,c.b);
        const k=j*(rows+1)+i;
        if(i&&j)idx.push(k-rows-2,k-1,k,k-rows-2,k,k-rows-1);
      }
      if(s<0)idx.reverse();
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.setIndex(idx);geo.computeVertexNormals();put(g,geo,material,0,0,0);
    };
    ribbon(hero?48:32,hero?18:12,eyeMaterial,(t,u,c)=>{
      const bx=x+s*t*half,by=T.MathUtils.lerp(lid(t,false),lid(t,true),u);
      const dx=bx-x+s*.00048,dy=by-y-.0002,r=Math.hypot(dx,dy);
      const arch=(1-t*t)*Math.sin(u*Math.PI);
      const v=Math.atan2(dy,dx),fibre=Math.sin(v*24)*Math.cos(v*13);
      c.setHex(r<.0029?0x161014:r<.00512?0x75503b:r<.00599?0x231819:0xece0da);
      c.multiplyScalar((r<.0052?1+.21*fibre:1-.39*t*t)*(.86-.56*u**3));
      const light=gauss(dx+.00176,dy-.00164,.00083,.00085)+.4*gauss(dx-.0016,dy+.0021,.00065,.00049);
      c.lerp(new T.Color(0xfff9ed),Math.min(1,light*1.55));
      return [bx,by,.00058+.00143*arch];
    });
    for(const up of [false,true]){
      ribbon(28,4,eyeMaterial,(t,u,c)=>{
        const bx=x+s*t*half,width=(up?(female?.00143:.00113):.00064)*(1-.79*t*t);
        const by=lid(t,up)+(u-.28)*width;
        c.setHex(up?0x372122:0xac726c);
        if(!up)c.lerp(new T.Color(0xf5baa4),.56*u);
        return [bx,by,.00093+.00022*Math.sin(u*Math.PI)];
      });
    }
    ribbon(28,5,faceMaterial,(t,u,c)=>{
      const bx=x+s*t*half,by=lid(t,true)+.00288*(1-.54*t*t)+u*.00263;
      c.setHex(skin).multiplyScalar(1-(.6-.47*t*t)*(1-u)**3);
      return [bx,by,.00024+.00036*Math.sin(u*Math.PI)];
    });
    // Taper both ends of the brow. Feather individual hairs along its grain.
    const browBase=new T.Color(dye===2?0x664636:dye===3?0x514943:hair),warm=new T.Color(skin);
    ribbon(44,7,faceMaterial,(t,u,c)=>{
      const k=(t+1)*.5;
      const bx=x+s*((k-.46)*.039+.0018*(u-.5));
      const slope=female?.00434:.0016;
      const width=(female?.00385:.00476)*Math.pow(Math.max(0,1-t*t),.48)*(1-.48*t);
      const by=(female?.0168:.015)+slope*Math.sin(2.9*k)-.00245*t*t+.00064*t+width*(u-.5);
      c.copy(browBase).lerp(warm,.08+.081*Math.cos(k*116)+.19*Math.abs(t)**4+.11*Math.abs(2*u-1)**4);
      return [bx,by,.00079+.00052*Math.sin(u*Math.PI)];
    });
    // The nostril follows the alar wing instead of projecting out of it.
    ribbon(17,4,faceMaterial,(t,u,c)=>{
      const bx=s*(.0084+t*.00368),by=-.0302+.0008*t+(u-.5)*.00183*(1-t*t);
      c.setHex(0x774338).lerp(warm,.81*t**4+.41*(2*u-1)**2);
      return [bx,by,.00053];
    });
  }
  // Two curved surfaces share a smile line and taper to the corners.
  const mouth=u=>-.052+(female?.00328:.00252)*u*u-.00047*Math.cos(5.7*u);
  for(const upper of [true,false]){
    const verts=[],faces=[];
    for(let j=0;j<=24;j++){
      const u=j/12-1,x=u*(female?.0215:.0225),w=1-u*u;
      for(let k=0;k<=4;k++){
        const v=k/4,y=mouth(u)+v*w*(upper?.00281+.00144*Math.sin(Math.abs(u)*5):-.00492);
        verts.push(x,y,front(x,y)+.00035+w*(.00146+.00169*Math.sin(v*Math.PI)));
        if(j&&k){const a=j*5+k;if(upper)faces.push(a-6,a-1,a,a-6,a,a-5);else faces.push(a-6,a,a-1,a-6,a-5,a);}
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(faces);geo.computeVertexNormals();
    const tint=upper?(female?0xa4515d:0x985d54):(female?0xd77d81:0xc78377);
    put(g,geo,tint,0,0,0);
  }
  trim(g,0x743f39,Array.from({length:9},(_,i)=>{
    const u=i/4-1,x=u*(female?.0215:.0225),y=mouth(u);
    return [x,y,front(x,y)+.0005+.0015*(1-u*u)];
  }),.00042);
  if(formal||role==='warden'){
    const frames=group(g,0,0,0);frames.scale.set(.86,.78,.85);glass(frames);
  }
  // Continuous hairline and swept grooves, fitted to the skull.
  const pos=[], colors=[], faces=[], n=80, rows=16;
  const base=new T.Color(hair), streak=new T.Color(sheen);
  const part=hero?1:outfit%2===0?1:-1;
  for(let i=0;i<=rows;i++){
    const t=i/rows;
    for(let j=0;j<n;j++){
      const a=j*TAU/n, c=Math.cos(a), u=Math.sin(a);
      const edge=-.015+.079*c+.033*Math.max(0,-c)
        +.006*Math.sin(a*4+part)*Math.max(0,c)-.022*gauss(Math.abs(c)-.22,0,.11,1);
      const start=Math.asin(T.MathUtils.clamp((edge-.009)/.132,-.97,.96));
      const angle=start+(Math.PI/2-start)*t;
      const sweep=a+part*.54*Math.sin(t*1.8);
      const grain=.53+.31*Math.cos(39*sweep)+.16*Math.cos(18*sweep);
      // Tuck the hairline into the forehead and temples on narrower heads.
      const rim=1-(female?.19:.15)*Math.max(0,1-t*7);
      const r=Math.cos(angle)*(1+.025*grain)*rim;
      const x=.091*u*r+part*.003*t;
      const y=.009+.129*Math.sin(angle)+.009*t*Math.max(0,c)*(1-t);
      const z=-.012+.104*c*r-.006*Math.max(0,c)*(1-t)+.022*Math.max(0,-c)*(1-t)**5;
      pos.push(x,y,z);
      const tint=base.clone().lerp(streak,grain*(.28+.33*t));
      colors.push(tint.r,tint.g,tint.b);
      if(i){const l=(i-1)*n+j,h=(i-1)*n+(j+1)%n;faces.push(l,h,l+n,h,h+n,l+n);}
    }
  }
  const cap=new T.BufferGeometry();
  cap.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  cap.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  cap.setIndex(faces);cap.computeVertexNormals();
  put(g,cap,strands,0,0,0);
  if(!staff&&outfit!==20){
    // Flatten each lock into a swept ribbon. Its normal follows the head
    // rather than twisting around the tangent as the fringe turns downward.
    const dark=new T.Color(hair),light=new T.Color(sheen);
    const lock=(points,width,seed)=>{
      const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
      const p=[],rgb=[],idx=[],n=hero?17:12,sides=hero?9:6;
      const side=new T.Vector3(),normal=new T.Vector3(),last=new T.Vector3();
      const tint=new T.Color(),axis=new T.Vector3(0,-.009,.008);
      for(let i=0;i<=n;i++){
        const u=i/n,centre=curve.getPoint(u),tangent=curve.getTangent(u);
        normal.copy(centre).add(axis).normalize();
        side.crossVectors(tangent,normal).normalize();
        if(i&&last.dot(side)<0)side.negate();
        last.copy(side);
        normal.crossVectors(side,tangent).normalize();
        if(normal.dot(centre)<0)normal.negate();
        const rad=width*(.74+.32*Math.sin(Math.PI*u))*(1-u**3);
        for(let j=0;j<=sides;j++){
          const t=j/sides*2-1;
          const groove=.58+.19*Math.sin(seed*3.7+j*8.11)+.16*Math.cos(j*4+seed+u);
          const ridge=rad*(.31+.05*groove)*(1-t*t);
          const v=centre.clone().addScaledVector(side,t*rad).addScaledVector(normal,ridge-.0013);
          p.push(v.x,v.y,v.z);
          tint.copy(dark).lerp(light,groove*(.29+.48*Math.exp(-((u-.36)**2)/.043))*(.93-.38*t*t));
          rgb.push(tint.r,tint.g,tint.b);
          const k=i*(sides+1)+j;
          if(i&&j)idx.push(k-sides-2,k-1,k,k-sides-2,k,k-sides-1);
        }
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.setIndex(idx);geo.computeVertexNormals();put(g,geo,strands,0,0,0);
    };
    const split=hero?(female?-.016:.024):.012*part;
    for(const s of [-1,1]){
      const long=s*split<0;
      for(let j=0;j<11;j++){
        const u=j/10,k=Math.cos(j*11.47);
        lock([[split+s*.002,.106+.008*u,.038-.027*u],
          [split+s*((long?.024:.013)+.028*u),.106+.006*u,.063-.031*u],
          [s*(.051+.026*u),.079+.008*u,.071-.04*u],
          [s*(.066+.015*u),female?.019-.072*u+.003*k:.041-.031*u+.004*k,.054-.054*u]],
          .012-.002*u,j+21);
      }
      for(let j=0;j<(long?16:8);j++){
        const u=j/(long?15:7),k=Math.sin(j*8.17),x=(long?.024:.042)+u*(long?.041:.03);
        const end=female?.039+.011*Math.cos(Math.PI*u):.038-.009*Math.sin(3.1*u)+(long?0:.012);
        lock([[split+s*.002,.104,.051],[split+s*(.005+.019*u),.095+.007*u,.07-.014*u],
          [s*(x-.022),.066+.013*u,.079-.015*u],[s*x,end+.005*k,.086-.029*(x/.072)**2]],
          .007+.003*Math.sin(Math.PI*u),j+4);
      }
    }
  }
  if(female)for(const s of [-1,1])
    trim(g,hair,[[s*.066,.039,.043],[s*.077,.002,.012],[s*.073,-.047,-.039]],.006);
  if(female&&(!staff&&outfit%3===1)){
    orb(g,hair,0,.073,-.098,.06,.057,.055);
    trim(g,accent,[[-.045,.062,-.126],[0,.047,-.145],[.045,.062,-.126]],.004);
  }else if(female){
    orb(g,hair,0,.042,-.108,.052,.055,.032);
    cyl(g,accent,0,.004,-.123,.028,.016);
    const tail=cut(g,hair,[[-.217,.010,.013,-.149],[-.145,.030,.025,-.158],
      [-.058,.035,.030,-.147],[-.003,.027,.025,-.127]]);
    tail.rotation.z=.11;
  }
  // Dark duty jacket and peaked cap, based on the campus news photo (2026-02-16).
  if(role==='response'){
    orb(g,0x242e29,0,.087,-.008,.11,.083,.118);
    orb(g,0x425344,0,.108,-.011,.106,.071,.114);
    box(g,0x141e20,0,.067,.105,.165,.042,.022);
    for(const s of [-1,1]){
      orb(g,0x1d292c,s*.089,.01,-.012,.02,.038,.035);
      rod(g,0x19201b,[s*.084,0,.006],[s*.032,-.096,.038],.005);
    }
  }else if (role === 'guard'||role==='police') {
    cyl(g,0x19222e,0,.121,-.008,.097,.056,28);
    orb(g,0x283748,0,.148,0,.111,.022,.109);
    orb(g,0x101721,0,.087,.089,.087,.007,.062);
    orb(g,accent,0,.118,.091,.014,.016,.004);
  } else if (role === 'cook') {
    cyl(g,cream,0,.126,-.015,.123,.08,24);
    for(let i=0;i<6;i++) orb(g,0xffffff,.074*Math.sin(i*TAU/6),.184,-.015+.07*Math.cos(i*TAU/6),.078,.071,.073);
  } else if (role === 'nurse') {
    for (const s of [-1,1]) box(g,cream,.047*s,.125,0,.124,.069,.123).rotation.z = .31*s;
    box(g,accent,0,.115,.064,.046,.01,.006);
    box(g,accent,0,.115,.064,.01,.046,.006);
  } else if (role === 'tea' || role === 'owner') {
    orb(g,accent,0,.105,-.014,.132,.075,.133);
    orb(g,accent,0,.077,.103,.121,.013,.099);
  } else if (outfit === 3 && !staff) {
    for(const s of [-1,1]) orb(g,accent,.109*s,-.016,.012,.009,.014,.009);
  }
}
// Hero-only details, built into the bind-pose shell instead of screen decals.
function playerTailoring(g,look,cutType,[top,,,accent]){
  const tailored=cutType==='blazer'||cutType==='vest';
  const patch=(color,points,z)=>{
    put(g,new T.ShapeGeometry(new T.Shape(points.map(p=>new T.Vector2(...p)))),color,0,0,z);
  };
  const ring=(color,y,x,z)=>cut(g,color,[[y,x,z],[y+.009,x+.001,z+.001]]);
  if(tailored||cutType==='cardigan'){
    const v=cutType==='cardigan'?1.245:1.22;
    patch(cream,[[-.095,1.466],[.095,1.466],[.063,1.393],[0,v],[-.063,1.393]],.135);
    for(const side of [-1,1]){
      patch(0xdedbd4,[[0,1.423],[.058*side,1.469],[.081*side,1.452],[.040*side,1.383]],.153);
      if(cutType==='blazer'){
        patch(look.outfit===14?0x344863:0x666671,[[.091*side,1.464],[.131*side,1.421],[.084*side,1.394],
          [.102*side,1.386],[.014*side,1.237],[.057*side,1.4]],.137);
        trim(g,accent,[[.147*side,1.095,.092],[.084*side,1.094,.126]],.004);
      }else{
        trim(g,accent,[[.091*side,1.466,.145],[.059*side,1.39,.145],[.007*side,v,.143]],.009);
      }
    }
    if(look.female&&look.outfit===14){
      patch(accent,[[-.059,1.429],[-.016,1.414],[0,1.423],[.059,1.429],[.051,1.383],[.015,1.399],
        [0,1.394],[-.051,1.383]],.166);
      orb(g,accent,0,1.409,.171,.015,.014,.009);
    }else{
      patch(accent,[[0,1.444],[.02,1.426],[.014,1.406],[.024,1.3],[0,1.272],
        [-.024,1.3],[-.014,1.406],[-.02,1.426]],.166);
      for(const y of [1.33,1.375])rod(g,0xdcc6a9,[-.014,y,.169],[.015,y+.012,.169],.0028);
    }
    if(cutType==='vest'||cutType==='cardigan'){
      for(const y of [.962,.984])ring(accent,y,.182,.132);
      if(cutType==='cardigan')for(let i=0;i<4;i++)orb(g,0xd7b68b,0,1.012+i*.068,.141,.008,.008,.006);
    }else{
      for(let i=0;i<3;i++)orb(g,0xc5a376,0,1.02+i*.075,.134,.008,.009,.007);
      const shield=group(g,-.103,1.324,.119);
      shield.rotation.y=-.22;
      patch(accent,[[-.027,1.363],[-.074,1.367],[-.075,1.321],[-.056,1.309],[-.035,1.324]],.133);
      rod(shield,cream,[-.005,.023,.018],[.025,.023,.021],.003);
      rod(shield,cream,[.01,.035,.021],[.01,.011,.022],.003);
    }
  }else{
    const denim=cutType==='denim';
    cut(g,denim?top:accent,[[1.45,.106,.088,.013],[1.505,.081,.076,.018]]);
    box(g,denim?0x3e6177:0x335346,0,1.202,.132,.014,.475,.018);
    for(let i=0;i<5;i++)orb(g,0xd4c1a1,0,1.023+i*.083,.143,.007,.007,.005);
    for(const side of [-1,1]){
      if(denim){
        const pocket=box(g,0x4c728c,.099*side,1.284,.111,.089,.096,.023);
        pocket.rotation.y=.23*side;
        rod(g,accent,[.053*side,1.326,.137],[.142*side,1.325,.115],.003);
        rod(g,accent,[.09*side,1.44,.122],[.143*side,1.412,.105],.008);
        trim(g,accent,[[.052*side,1.356,.135],[.079*side,1.17,.12],[.088*side,.994,.121]],.0032);
      }else{
        trim(g,cream,[[.059*side,1.094,.129],[.133*side,1.043,.097]],.008);
        trim(g,cream,[[.131*side,1.444,.048],[.183*side,1.385,.071]],.0038);
      }
    }
    if(!denim){
      for(const y of [.962,.984])ring(cream,y,.182,.133);
      for(const [a,b] of [[[-.124,1.352],[-.124,1.279]],[[-.078,1.352],[-.124,1.316]],[[-.124,1.316],[-.077,1.279]]]){
        rod(g,cream,[...a,.125],[...b,.125],.007);
      }
    }
  }
}
function jacket(g, look, palette, skin) {
  const { female, role, outfit, prop } = look, [top,,bottom,accent,bag] = palette;
  const staff = !!role, coat = role === 'doctor' || role === 'nurse';
  const waist = look.hero?(female?.133:.145):(female?.133:.151), shoulder = look.hero?(female?.178:.201):(female?.188:.207);
  const hem = coat ? .79 : .946;
  cut(g, bottom, [[.837,.135,.09],[.9,.167,.117],[1.04,.15,.102]]);
  cut(g, skin, [[1.397,.071,.063,.019],[1.49,female?.044:.051,.055,.024],[1.534,female?.044:.05,.051,.032],[1.568,.053,.058,.039]]);
  cut(g, top, [[hem,.171,.118],[hem+.024,.174,.121],[hem+.041,.18,.125],
    [hem+.066,.173,.119],[1.085,waist+.009,.115],[1.13,waist+.005,.114],[1.19,waist+.014,.118],[1.274,shoulder-.016,.125],
    [1.35,shoulder,.126,.004],[1.413,shoulder+.004,.105],[1.455,shoulder-.028,.091],[1.473,.113,.079,.005],[1.48,.076,.074,.009]]);
  if(role==='response'){
    cut(g,0x202b28,[[1.025,.184,.139],[1.31,.198,.151],[1.413,.178,.123]]);
    for(let j=-2;j<3;j++){
      const z=.152-.008*j*j;
      box(g,0x435145,j*.063,1.136,z,.057,.14,.041);
      box(g,0x2e3933,j*.063,1.186,z+.023,.059,.04,.016);
    }
    for(const s of [-1,1])box(g,0x475447,s*.106,1.386,.095,.059,.147,.039);
    box(g,0x141c1e,0,1.324,.146,.17,.062,.018);
    box(g,accent,0,1.324,.159,.121,.018,.006);
  }
  if(role==='guard'||role==='police'){
    for(const s of [-1,1]) {
      trim(g,accent,[[s*.03,1.345,.132],[s*.109,1.344,.112],[s*.176,1.339,.072]],.007);
    }
  }
  const tailored=!look.role&&playerOutfit(outfit)?.cut;
  if(tailored==='dragon'){
    orb(g,top,0,1.435,-.047,.205,.104,.126);
    orb(g,0xe3d0ff,0,1.219,.099,.127,.189,.046);
    const badge=group(g,0,1.188,.148);
    put(badge,new T.CircleGeometry(.092,48),accent,0,0,0);
    put(badge,new T.CircleGeometry(.087,48),cream,0,0,.001);
    put(badge,new T.PlaneGeometry(.17,.17),crestPatch,0,0,.002);
    for(const s of [-1,1]){
      const wing=group(g,s*.061,1.24,-.146,-s*.29);
      const points=[[0,0],[.06,.166],[.264,.255],[.212,.135],[.238,.068],[.152,.074],[.131,-.016],[.058,.027]];
      const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(s*x,y)));
      put(wing,new T.ExtrudeGeometry(shape,{depth:.018,bevelSize:.006,bevelThickness:.005,bevelSegments:2}),0xb594ff,0,0,-.02);
      for(const j of [2,4,6]){
        const [x,y]=points[j];
        trim(wing,0x4b268c,[[0,0,-.023],[s*.062,.132,-.023],[s*x,y,-.023]],.01);
      }
      orb(wing,accent,s*.062,.132,-.032,.019,.019,.01);
      trim(g,accent,[[s*.065,1.463,.095],[s*.069,1.411,.119],[s*.078,1.329,.14]],.005);
    }
    cut(g,top,[[.662,.009,.012,-.39],[.72,.037,.036,-.33],[.86,.063,.068,-.23],[1.04,.085,.081,-.125]]);
    const tip=box(g,accent,0,.674,-.382,.054,.065,.055);tip.rotation.x=.71;
    for(let j=0;j<4;j++)orb(g,accent,0,1.37-j*.104,-.171-j*.013,.025,.034,.029);
  }else if(tailored==='aviator'||tailored==='race'){
    const race=tailored==='race';
    cut(g,bottom,[[1.444,.11,.092],[1.504,.077,.082,.015]]);
    trim(g,bottom,[[0,.974,.126],[0,1.131,.119],[0,1.28,.128],[0,1.354,.132],[0,1.433,.102]],.0058);
    for(const s of [-1,1])trim(g,0x432b2b,[[s*.008,.974,.125],[s*.008,1.131,.118],[s*.008,1.294,.128],[s*.008,1.415,.108]],.0018);
    for(const s of [-1,1]){
      trim(g,race?cream:bottom,[[s*.174,1.405,.058],[s*.141,1.37,.094],[s*.087,1.323,.12],[s*.014,1.302,.13]],.0056);
      trim(g,0x5a1416,[[s*.167,1.397,.062],[s*.127,1.35,.104],[s*.067,1.299,.122],[s*.016,1.287,.127]],.0026);
      trim(g,accent,[[s*.151,1.145,.067],[s*.096,1.118,.112],[s*.042,1.097,.131]],.006);
    }
    // Piped shoulder panels, webbing and metal hardware follow the garment contour.
    for(const side of [-1,1]){
      trim(g,0x292a29,[[.14*side,1.411,.068],[.1*side,1.298,.124],[.081*side,1.147,.129],[.092*side,1.018,.112]],race?.0031:.014);
      box(g,0x95928a,side*.086,1.168,.143,.036,.024,.008);
      box(g,ink,side*.086,1.168,.148,.023,.013,.003);
      for(let j=0;j<3;j++)trim(g,0x272725,[[side*.167,1.036+.024*j,.045],[side*.118,1.06+.022*j,.095],[side*.093,1.064+.022*j,.11]],.0026);
    }
    box(g,0xb3aba0,0,1.377,.149,.012,.038,.007);
    if(race){
      const badge=box(g,cream,.08,1.328,.127,.074,.036,.009);
      badge.rotation.y=.34;
      for(let k=0;k<3;k++)box(g,ink,.059+.018*k,1.329,.14,.01,.019,.005).rotation.z=-.27;
      for(let i=0;i<6;i++)for(let j=0;j<2;j++)
        box(g,(i+j)%2?ink:cream,(i-2.5)*.042,1.28+j*.042,-.126,.042,.042,.017);
    }else{
      for(const s of [-1,1]){
        const wing=group(g,s*.11,1.32,-.146);
        wing.rotation.z=s*.18;
        for(let i=0;i<3;i++){
          const fin=box(wing,i===0?accent:0x394e56,s*(.075-i*.009),.065-i*.067,-.041,.234-i*.031,.053,.025);
          fin.rotation.z=s*.36;
        }
        orb(g,0x30515a,.18*s,1.395,.003,.085,.074,.111);
        orb(g,0xdceee7,.185*s,1.411,.024,.079,.054,.095);
      }
      box(g,ink,0,1.228,-.142,.247,.317,.094);
      box(g,0xb7fcf0,0,1.245,-.199,.182,.186,.036);
      for(const s of [-1,1]){
        cyl(g,0xe7eee8,s*.138,1.21,-.164,.043,.31);
        cyl(g,accent,s*.138,1.065,-.164,.046,.035);
      }
    }
  }else if (tailored) playerTailoring(g,look,tailored,palette);
  else if (!staff && uniformOutfit(outfit)) {
    const vest = outfit >= 6;
    // Contrast shirt opening, shaped lapels or knitted edging, and a narrow tie.
    put(g, new T.ShapeGeometry(new T.Shape([
      new T.Vector2(-.078,1.465),new T.Vector2(-.055,1.39),new T.Vector2(0,1.235),
      new T.Vector2(.055,1.39),new T.Vector2(.078,1.465),
    ])), cream, 0, 0, .128);
    for (const side of [-1,1]) {
      const path = [[.077*side,1.466,.14],[.054*side,1.4,.15],[.009*side,1.251,.137]];
      trim(g, vest ? accent : top, path, vest ? .008 : .014);
      rod(g,0xd9d8cb,[0,1.417,.154],[.042*side,1.447,.142],.008);
      if (!vest) {
        trim(g,accent,[[.12*side,1.12,.101],[.069*side,1.12,.12]],.004);
        trim(g,0x8e8676,[[.132*side,1.447,.04],[.173*side,1.414,.078]],.002);
      }
    }
    const tie=box(g,accent,.002,1.362,.154,.037,.152,.014);
    tie.rotation.z=-.075;
    orb(g,accent,0,1.439,.153,.032,.026,.012);
    for(let i=0;i<3;i++) box(g,0xe6c38f,.003,1.33+.031*i,.163,.026,.004,.004).rotation.z=.42;
    if (vest) {
      for(const y of [.971,.988])
        cut(g,accent,[[y,.18,.131],[y+.006,.182,.132]]);
    } else {
      for (let i=0;i<3;i++) orb(g,0xba9b67,-.012,1.035+.065*i,.13,.009,.009,.006);
      const badge=box(g,0xbfa975,.095,1.327,.119,.03,.037,.011);
      badge.rotation.y=.24;
      orb(g,0x53627b,.095,1.329,.124,.011,.013,.005);
    }
  } else if (!staff && outfit >= 8) {
    if (outfit <= 9) {
      trim(g,cream,[[-.084,1.463,.089],[-.056,1.405,.118],[0,1.273,.142],
        [.056,1.405,.118],[.084,1.463,.089]],.010);
      for(let i=0;i<4;i++) orb(g,accent,0,1.025+.068*i,.134,.007,.007,.006);
    } else if (outfit <= 11) {
      for(const side of [-1,1]){
        const pocket=box(g,top,.091*side,1.243,.126,.086,.097,.018);
        pocket.rotation.y=.22*side;
        trim(g,accent,[[.053*side,1.285,.131],[.127*side,1.285,.119]],.004);
        rod(g,accent,[.089*side,1.448,.095],[.037*side,1.381,.135],.014);
      }
      for(let i=0;i<5;i++) orb(g,accent,0,1.001+.073*i,.135,.007,.007,.006);
    } else {
      cut(g,accent,[[1.125,waist+.015,.118],[1.168,waist+.026,.122],[1.202,waist+.037,.128]]);
      cut(g,cream,[[1.452,.094,.087,.013],[1.512,.08,.075,.018]]);
      box(g,cream,0,1.397,.135,.025,.114,.012);
    }
  } else if (!staff && outfit === 0) {
    orb(g, top,0,1.398,-.074,.193,.117,.13);
    orb(g,0xc5cfdb,0,1.468,-.055,.134,.046,.101);
    for(const s of [-1,1]){
      trim(g,accent,[[.045*s,1.467,.075],[.046*s,1.402,.113],[.067*s,1.277,.131]],.0046);
      cyl(g,ink,.067*s,1.279,.131,.006,.026);
      rod(g,0xd4d9dc,[.069*s,1.098,.112],[.117*s,1.034,.093],.008);
    }
    box(g,accent,.086,1.3,.121,.058,.016,.014);
  } else if (!staff && outfit === 3) {
    cut(g,top,[[1.445,.093,.095,.015],[1.518,.08,.078,.021]]);
    for (const s of [-1,1]) trim(g,accent,[[0,1.22,.127],[.091*s,1.286,.116],[.18*s,1.353,.073]],.014);
    box(g,cream,0,1.207,.129,.009,.468,.011);
  } else {
    const formal = !!role && ['president','professor','teacher','doctor'].includes(role);
    if(formal){
      for(const s of [-1,1]) rod(g,cream,[.07*s,1.46,.071],[0,1.295,.131],.021);
      rod(g,accent,[0,1.45,.104],[0,1.266,.135],.019);
    }
    for(let i=0;i<5;i++) orb(g,staff?cream:brass,0,1.004+.069*i,.124,.008,.008,.006);
    if (!staff && outfit === 1) {
      for (const y of [.968,.991]) cut(g,cream,[[y,.185,.132],[y+.009,.185,.132]]);
      for (const s of [-1,1]) rod(g,cream,[.085*s,1.096,.11],[.139*s,1.045,.081],.009);
      box(g,cream,.095,1.328,.118,.018,.079,.015);
      for(const dy of [-1,1]) rod(g,cream,[.096,1.326,.124],[.136,1.326+.04*dy,.104],.01);
    } else if (!staff && outfit === 2) {
      for (const s of [-1,1]) {
        box(g,0x689ac1,.092*s,1.284,.116,.084,.074,.016).rotation.y = .31*s;
        box(g,accent,.092*s,1.32,.125,.086,.009,.016).rotation.y = .31*s;
        orb(g,brass,.09*s,1.301,.129,.007,.007,.006);
        rod(g,top,[0,1.43,.111],[.098*s,1.453,.091],.022);
      }
    }
  }

  if (staff) {
    if (role === 'guard'||role==='police') {
      for (const s of [-1,1]) {
        box(g,accent,s*.143,1.46,0,.08,.011,.06);
        box(g,0x131b23,s*.085,1.239,.125,.12,.104,.012);
        box(g,0x35414f,s*.085,1.286,.137,.126,.025,.012);
      }
      box(g,0x131b23,0,1.014,0,.368,.063,.267);
      box(g,accent,0,1.014,.136,.055,.046,.012);
    }
    if (['cook','owner','tea'].includes(role)) {
      for (const s of [-1,1]) rod(g, accent,[.065*s,1.467,.078],[.077*s,1.303,.121],.012);
      box(g,accent,0,1.137,.13,.211,.39,.018);
      box(g,accent,0,.934,.127,.314,.265,.024);
      box(g,cream,0,1.217,.144,.098,.027,.012);
      box(g,ink,0,.988,.145,.155,.093,.011);
    }
    if (role === 'doctor') {
      trim(g,ink,[[-.056,1.473,.05],[-.115,1.367,.107],[-.065,1.228,.138],
        [.028,1.247,.139],[.087,1.393,.105],[.067,1.477,.042]],.008);
      orb(g,0x7796a3,-.064,1.231,.143,.027,.027,.011);
    }
    if (role === 'warden') {
      for(const s of [-1,1]) rod(g,cream,[.075*s,1.47,.075],[0,1.26,.13],.006);
      for(let i=0;i<3;i++) rod(g,brass,[0,1.26,.14],[.017*(i-1),1.181,.144],.007);
    }
    box(g,0xfefefe,-.09,1.31,.122,.071,.045,.012);
    box(g,accent,-.09,1.32,.13,.055,.012,.004);
  } else if (prop === 'pack' || look.hero && playerOutfit(outfit)?.pack!==false) {
    // Padded shoulder straps, rolled top, inset contrasting pocket and zipper pulls.
    const panel = group(g,0,1.189,-.178);
    cut(panel,bag,[[-.184,.125,.069],[-.153,.159,.095],[.102,.16,.091],[.161,.135,.087],[.191,.089,.055]]);
    trim(panel,ink,[[-.057,.165,0],[0,.231,0],[.057,.165,0]],.014);
    box(panel,bag,0,-.068,-.086,.248,.13,.06);
    box(panel,accent,0,-.024,-.118,.237,.013,.005);
    box(panel,brass,.082,-.046,-.122,.012,.04,.007);
    box(panel,cream,0,.067,-.093,.064,.043,.008);
    box(panel,accent,0,.067,-.099,.04,.013,.005);
    for (const s of [-1,1]) {
      trim(g,bag,[[.115*s,1.28,-.182],[.132*s,1.473,0],[.138*s,1.36,.094],[.16*s,1.077,.03],[.122*s,1.08,-.139]],.019);
      box(g,brass,.139*s,1.325,.105,.037,.015,.015);
    }
  }
}
function held(g, prop) {
  if (prop === 'cup') {
    cut(g,0xe7b27a,[[-.077,.041,.041],[.076,.053,.053]]);
    cyl(g,cream,0,.079,0,.055,.012);
    cyl(g,ink,0,.128,0,.006,.112);
    cyl(g,0xbb3c45,0,0,0,.051,.049);
  } else if (prop === 'book') {
    for (const s of [-1,1]) {
      box(g,cream,0,s*.019,0,.18,.03,.225);
      box(g,s<0?ink:0x427968,0,s*.036,0,.19,.007,.233);
    }
    box(g,brass,0,.041,.041,.109,.006,.014);
  } else if (prop === 'ladle') {
    rod(g,0x9aaeb2,[0,-.1,-.021],[.046,.242,.147],.012);
    orb(g,0xc1cdd4,.046,.24,.145,.067,.032,.082).rotation.x = -.52;
  }
}

// A-line uniform skirt attached at the hips. Its lower rings follow the
// dressed thighs instead of clipping through a static skirt on long steps.
function movingSkirt(body,scale,color){
  const N=28,R=5,p=new Float32Array(N*R*3), idx=[],g=new T.BufferGeometry();
  for(let j=1;j<R;j++)for(let i=0;i<N;i++){
    const a=(j-1)*N+i,b=(j-1)*N+(i+1)%N;idx.push(a,b,a+N,b,b+N,a+N);
  }
  const point=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',point);g.setIndex(idx);
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
  mesh.name='pleatedUniformSkirt';mesh.frustumCulled=false;
  mesh.castShadow=true;body.parent.add(mesh);
  const vec=()=>new T.Vector3();
  const hips=body.getObjectByName('Hips'), center=vec();
  const legs=['Left','Right'].map(side=>({upper:body.getObjectByName(side+'UpLeg'),
    lower:body.getObjectByName(side+'Leg'),a:vec(),b:vec()}));
  return root=>{
    root.worldToLocal(hips.getWorldPosition(center));
    for(const l of legs){
      root.worldToLocal(l.upper.getWorldPosition(l.a));
      root.worldToLocal(l.lower.getWorldPosition(l.b));
    }
    for(let j=0;j<R;j++){
      const t=j/(R-1), y=center.y+(.049-.315*t)*scale;
      for(let i=0;i<N;i++){
        const a=i*TAU/N,sin=Math.sin(a),cos=Math.cos(a),pleat=(i%2===0?1:.94);
        let r=0;
        const w=(.158+.067*t)*scale,d=(.125+.037*t)*scale;
        const baseR=1/Math.hypot(sin/w,cos/d);
        for(const l of legs){
          const step=T.MathUtils.clamp((l.a.y-y)/(Math.max(.07,l.a.y-l.b.y)),0,.84);
          const x=T.MathUtils.lerp(l.a.x,l.b.x,step)-center.x;
          const z=T.MathUtils.lerp(l.a.z,l.b.z,step)-center.z;
          const proj=x*sin+z*cos, lateral=x*cos-z*sin;
          const radius=(.079-.022*step)*scale;
          if(Math.abs(lateral)<radius&&proj>=0){
            r=Math.max(r,proj+Math.sqrt(radius*radius-lateral*lateral)+.013);
          }
        }
        const extent=Math.max(baseR*pleat,baseR+(r-baseR)*T.MathUtils.smoothstep(t,.02,.74));
        point.setXYZ(j*N+i,center.x+sin*extent,y,center.z+cos*extent);
      }
    }
    point.needsUpdate=true;g.computeVertexNormals();
  };
}
export function fitLook(body, height, look) {
  // Keep the skinned source untouched for unstyled actors; animation still solves its bone chains.
  body.traverse(o => { if (o.isSkinnedMesh) o.visible = false; });
  const {role, outfit = 0, female = false} = look;
  if(look.hero&&[23,25,26,27,28,29].includes(outfit))return purpleMascot(body,height,look,crestPatch);
  const tailored=!look.role&&playerOutfit(outfit)?.cut;
  const palette = uniforms[role] ?? styles[outfit] ?? styles[0];
  const [,sleeve,bottom,accent] = palette;
  const skin = complexion(female,look.hero?22:outfit,role), scale = height/1.76;
  const pattern = [role||'student',female,outfit,look.hero,look.skirt,look.prop].join(':');
  const joint = name => body.getObjectByName(name);
  const at = name => joint(name).getWorldPosition(new T.Vector3());
  function attach(id, bone, pos, draw, rot, length=1) {
    const key = pattern+':'+id+(id==='head'?':'+(look.dye||0):'');
    if (!patterns.has(key)) {
      const model = new T.Group();
      draw(model);
      bake(model);
      if(id==='head'){
        const eyes=model.children.find(m=>m.material===eyeMaterial);
        if(eyes){
          // Bake the closed shape once. Each actor keeps its own morph weight.
          const geo=eyes.geometry,closed=geo.attributes.position.clone();
          for(let i=0;i<closed.count;i++){
            const y=.00018+.106*(Math.abs(closed.getX(i))-.031);
            closed.setY(i,y+.072*(closed.getY(i)-y));
            closed.setZ(i,closed.getZ(i)-.00016);
          }
          geo.morphAttributes.position=[closed];eyes.updateMorphTargets();eyes.name='portraitLids';
        }
      }
      patterns.set(key,model);
    }
    const model = patterns.get(key).clone();
    model.position.copy(pos);
    model.scale.set(scale, scale * length, scale);
    if (rot) model.quaternion.copy(rot);
    joint(bone).attach(model);
    return model;
  }
  attach('torso','Spine2',new T.Vector3(),g=>jacket(g,look,palette,skin));
  const eye = at('LeftEye'); eye.x=0; eye.y-=.014*scale; eye.z-=.078*scale;
  const face=attach('head','Head',eye,g=>portrait(g,look,skin,accent));
  if(look.hero)face.scale.multiply(new T.Vector3(.974,.985,.974));
  for(const side of ['Left','Right']){
    const segment=(bone,next,draw)=>{
      const point=at(side+bone), vec=at(side+next).sub(point), length=vec.length()/scale;
      const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize());
      const segmentModel=attach(bone,side+bone,point,draw,rotation,length);
      if(look.hero){
        const width=bone==='UpLeg'?1.03:bone==='Leg'?1:bone==='ForeArm'?.944:.938;
        segmentModel.scale.x*=width*(female?.93:1);
        segmentModel.scale.z*=width;
      }
    };
    segment('Arm','ForeArm',g=>{
      cut(g,sleeve,[[-.158,.022,.022],[-.07,.053,.055],[.027,.061,.062],[.148,.064,.064],[.41,.059,.06],[.48,.058,.059],[.72,.053,.054],[.78,.056,.055],[.84,.051,.05],[1.08,.047,.047]]);
      if(look.hero&&outfit>=21){
        for(const [y,col] of [[.28,accent],[.33,palette[0]],[.72,ink]])cut(g,col,[[y,.065,.066],[y+.036,.065,.066]]);
      }
      if(tailored==='varsity')for(const h of [.24,.33])cut(g,accent,[[h,.067,.067],[h+.021,.067,.067]]);
    });
    segment('ForeArm','Hand',g=>{
      cut(g,sleeve,[[-.13,.046,.046],[.08,.05,.05],[.24,.054,.054],[.64,.044,.045],[.72,.048,.047],[.79,.044,.043],[.86,.046,.046],[1,.036,.036]]);
      cut(g,role ? sleeve : accent,[[.86,.047,.047],[.995,.038,.038]]);
      if(!role&&(outfit===1 || uniformOutfit(outfit)))cut(g,cream,[[.9,.046,.046],[.935,.044,.044]]);
      if(tailored==='denim')for(const h of [.89,.94])orb(g,accent,.047,h,.018,.006,.019,.006);
      if(!look.hero){
        cut(g,skin,[[.99,.034,.034],[1.21,.043,.037],[1.42,.032,.029],[1.47,.012,.012]]);
        orb(g,skin,0,1.19,.031,.021,.132,.024);
      }
    });
    if(look.hero){
      const wrist=at(side+'Hand');
      const axis=wrist.clone().sub(at(side+'ForeArm'));
      const length=axis.length()/scale;
      const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
      const palm=attach('articulatedHand',side+'Hand',wrist,g=>{
        cut(g,skin,[[-.035,.034,.034],[.21,.043,.037],[.42,.032,.029],[.47,.012,.012]]);
        orb(g,skin,0,.19,.031,.021,.132,.024);
      },rotation,length);
      palm.name='dancePalm'+side;
    }
    segment('UpLeg','Leg',g=>{
      if(look.skirt) {
        cut(g,bottom,[[-.06,.068,.063],[.08,.079,.076],[.45,.076,.077],[.54,.074,.075]]);
        cut(g,skin,[[.47,.073,.074],[.56,.071,.072],[.95,.059,.059],[1.09,.05,.05]]);
      }else cut(g,bottom,[[-.06,.068,.063],[.08,.079,.076],[.34,.077,.081],[.62,.069,.071],[.82,.058,.062],[.95,.055,.054],[1.09,.05,.05]]);
    });
    segment('Leg','Foot',g=>{
      cut(g,look.skirt ? skin : bottom,[[-.09,.049,.049],[.08,.051,.054],[.26,.057,.061],[.58,.045,.046],[.76,.042,.042],[.82,.045,.045],[.9,.041,.041],[.98,.04,.04]]);
      if(look.skirt || !role && outfit===3) {
        cut(g,cream,[[.54,.056,.056],[.99,.048,.048]]);
        cut(g,accent,[[.586,.057,.057],[.626,.056,.056]]);
      }
    });
    const ankle = at(side+'Foot');
    const shoe=attach('shoe',side+'Foot',ankle,g=>{
      orb(g,ink,0,-.074,.05,.064,.028,.144);
      const formalShoe=!role&&(uniformOutfit(outfit)||tailored==='blazer'||tailored==='vest');
      orb(g,formalShoe ? 0x33313a : cream,0,-.050,.046,.056,.038,.130);
      orb(g,formalShoe ? 0x37343c : cream,0,-.021,-.003,.051,.055,.080);
      box(g,accent,0,-.025,-.08,.065,.036,.012);
      for(let j=0;j<3;j++) box(g,accent,0,.014-j*.012,.044+j*.021,.071,.009,.009);
    });
    shoe.name='wardrobeShoe'+side;
  }
  const settleSkirt=look.skirt?movingSkirt(body,scale,bottom):null;
  const prop = role === 'cook' ? 'ladle' : look.prop;
  if (!['cup','book','ladle'].includes(prop)) return settleSkirt;
  const propModel = new T.Group();
  held(propModel,prop);
  bake(propModel);
  propModel.scale.setScalar(scale);
  body.parent.add(propModel);
  const hand=joint('RightHand');
  return (root,ride,act={}) => {
    settleSkirt?.(root);
    propModel.visible=!(act.hoopPose||act.defensePose||act.racketPose||act.pickup);
    if(!propModel.visible)return;
    hand.getWorldPosition(propModel.position);
    root.worldToLocal(propModel.position);
    propModel.position.z+=prop==='book' ? .058:.04;
    propModel.position.y+=prop==='book' ? .028:0;
  };
}
