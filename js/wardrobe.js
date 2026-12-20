// Clothes are built in the neutral bind pose, then attached to the existing IK rig.
// All geometry is authored in metres at 1.76 m; shared outfits reuse the same batches.
import { T, TAU, box, orb, cyl, rod, put, group, bake } from './kit.js';

// Stable outfit IDs are independent of picker order and of student NPC slots.
export const playerOutfits = Object.freeze([
  { id:0, label:'经典连帽衫', swatch:'#eee8d9' },
  { id:1, label:'经典棒球服', swatch:'#9e3044' },
  { id:14, label:'海军蓝西装', swatch:'#253a52', cut:'blazer', skirt:true, pack:false },
  { id:15, label:'炭灰学院服', swatch:'#52535b', cut:'blazer', pack:true },
  { id:16, label:'奶油针织背心', swatch:'#d5b98f', cut:'vest', skirt:true, pack:false },
  { id:17, label:'酒红针织开衫', swatch:'#734055', cut:'cardigan', pack:false },
  { id:18, label:'松绿棒球外套', swatch:'#356555', cut:'varsity', pack:true },
  { id:19, label:'雾蓝牛仔夹克', swatch:'#587e97', cut:'denim', pack:true },
].map(Object.freeze));
const playerOutfit = id => playerOutfits.find(o=>o.id===id);
export const playerLook=(female,id)=>{
  const outfit=playerOutfit(id)??playerOutfits[0];
  return {female:!!female,outfit:outfit.id,hero:true,...(outfit.skirt&&female?{skirt:true}:{})};
};
export const playerLookKey='kaiyuan.look.v3';
export function readPlayerLook(storage) {
  try {
    let saved;
    try { saved=JSON.parse(storage.getItem(playerLookKey)); } catch {}
    if (saved && typeof saved.female==='boolean' && playerOutfit(saved.outfit)) return playerLook(saved.female,saved.outfit);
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
  [0xf7f4e9, 0xf7f4e9, 0x41577b, 0x406693, 0x36507a],
  [0x9e3044, 0xf4e4c9, 0x313956, 0xf4d498, 0x294038],
  [0x6d8c9c, 0x7d9bac, 0x394658, 0xf7f2e5, 0x9e5236],
  [0x355b57, 0x548577, 0x26353e, 0xb4b28c, 0x443958],
  // NPC-only clothing. Preserve the player’s original four outfits.
  [0x28324c, 0x28324c, 0x303b55, 0x90374a, 0x8b6348], // navy blazer
  [0x616377, 0x616377, 0x30303d, 0x253a57, 0x637b73], // dove-grey blazer
  [0xb29276, 0xf6ead7, 0x615345, 0x713239, 0x4f665f], // camel sweater vest
  [0x454a64, 0xeceef8, 0x434454, 0x6e8156, 0x976d5c], // slate sweater vest
  [0x6d3e53, 0x6d3e53, 0x323342, 0xd0b29b, 0xb58e64], // plum cardigan
  [0x687656, 0x687656, 0x45413b, 0xd4cdac, 0x705b45], // olive cardigan
  [0x2d4861, 0x2d4861, 0x675b45, 0xdbbd8c, 0x3e5147], // navy chore jacket
  [0x756d8b, 0x756d8b, 0x363749, 0xddd6e2, 0x575477], // lavender chore jacket
  [0xcfc3a9, 0xcfc3a9, 0x47535d, 0x8d4652, 0x3f584e], // cream rugby knit
  [0x895957, 0x895957, 0x3f4855, 0xe1c6a0, 0x433e62], // rust rugby knit
  // Player-only. Keep the NPC palette indices untouched.
  [0x253a52, 0x253a52, 0x3c4858, 0xa66666, 0x455970],
  [0x52535b, 0x52535b, 0x34363d, 0xb7a076, 0x282d3c],
  [0xd5b98f, 0xf6f0e3, 0x746251, 0x385956, 0xa37653],
  [0x734055, 0x734055, 0x39435d, 0xd1aa9e, 0xbdac8e],
  [0x356555, 0xf1e1ba, 0x3a4c48, 0x335749, 0x654e43],
  [0x587e97, 0x587e97, 0x454a58, 0xaf8c62, 0x6c5951],
];
const uniforms = {
  secretary:[0xe0dbc7,0xe0dbc7,ink,0x375861],
  leader:[0x434754,0x434754,0x25314c,0x9f4342],
  diner:[0x467570,0x467570,0x4c5364,0xe9d56c],
  guard: [0x222936, 0x242e39, 0x161e2a, 0xcbd2dc],
  teacher: [0xd6e9fb, 0xd6e9fb, ink, 0x164980],
  professor: [0x535665, 0x535665, 0x3a4055, 0x993d4e],
  president: [0x223754, 0x223754, 0x263349, 0xab324a],
  cook: [cream, cream, 0x364451, 0xc84833],
  doctor: [0xf7fbff, 0xf7fbff, ink, 0x287591],
  nurse: [0x87d0e7, 0x87d0e7, 0xf0fcff, 0x28849a],
  warden: [0x985773, 0x985773, 0x363755, brass],
  tea: [cream, cream, ink, 0x17644d],
  owner: [0xe5bb72, 0xe5bb72, 0x354151, 0x6e352a],
};
const patterns = new Map();
const uniformOutfit = outfit => outfit >= 4 && outfit <= 7;

/** NPC-only looks; slots stay bounded so visible meshes can reuse their rig and outfit. */
export function studentLook(slot) {
  const choices = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 5, 4, 7, 6, 1, 2];
  const i = ((slot % choices.length) + choices.length) % choices.length;
  const female = i % 2 === 0;
  const outfit = choices[i];
  const prop = ['book', null, 'pack', null, 'cup', 'pack', null, 'pack'][i % 8];
  return { female, outfit, prop, skirt: female && (outfit === 4 || outfit === 6 || outfit === 1) };
}
export function playerHandPalette({role,outfit=0,female=false}={}) {
  const [,sleeve,,accent]=uniforms[role]??styles[outfit]??styles[0];
  return {skin:female?0xffd2b6:0xf3ba98,sleeve,accent:role?sleeve:accent};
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
const faceMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:0});
const gauss=(x,y,sx,sy)=>Math.exp(-(x*x/(sx*sx)+y*y/(sy*sy)));
function cranialMesh(g,skin,look){
  const f=!!look.female, age=look.role==='professor'||look.role==='president';
  const variant=((look.outfit||0)%4-1.5)*.0028;
  const sections=[
    [-.106,.015,.022,.035],[-.097,.038,.045,.029],[-.080,.053,.065,.018],
    [-.057,.065,.078,.010],[-.032,.073,.084,.004],[-.005,.079,.087,0],
    [.023,.078,.087,-.004],[.051,.077,.082,-.006],[.080,.066,.073,-.010],
    [.103,.049,.053,-.014],[.119,.013,.016,-.015],
  ];
  const point=(y,i)=>{
    let k=sections.findIndex(p=>p[0]>=y);if(k<=0)k=k===0?1:sections.length-1;
    const a=sections[k-1],b=sections[k],u=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
    return T.MathUtils.lerp(a[i],b[i],u);
  };
  const shape=(x,y,c)=>{
    let z=point(y,3)+point(y,2)*c;
    if(c>0){
      const cheeks=Math.abs(x)-(.048+variant),ageFold=age?.002:0;
      z+=Math.pow(c,.7)*(
        .009*gauss(cheeks,y+.026,.026,.025)
        -.008*gauss(Math.abs(x)-.035,y-.008,.025,.012)
        +.025*gauss(x,y+.022,.015,.023)
        +.013*gauss(x,y+.004,.010,.031)
        +.008*gauss(Math.abs(x)-.011,y+.028,.008,.009)
        +.008*gauss(x,y+.053,.031,.012)
        -.003*gauss(x,y+.043,.006,.007)
        +.004*gauss(x,y+.082,.030,.012)
        -ageFold*gauss(Math.abs(x)-.025,y+.045,.007,.017)
      );
    }
    return z;
  };
  const w=y=>point(y,1)+(f?-.002:.002)+variant;
  const front=(x,y)=>shape(x,y,Math.sqrt(Math.max(0,1-(x/w(y))**2)));
  const N=48,R=42,pos=[],rgb=[],idx=[],base=new T.Color(skin),shade=new T.Color();
  for(let row=0;row<=R;row++){
    const y=-.106+.225*row/R;
    for(let j=0;j<N;j++){
      const a=j*TAU/N,c=Math.cos(a),x=Math.sin(a)*w(y);
      pos.push(x,y,shape(x,y,c));
      const cheeks=Math.max(0,c)*gauss(Math.abs(x)-.046,y+.022,.025,.023);
      const jaw=Math.max(0,c)*gauss(x,y+.08,.055,.024);
      const tex=.014*Math.sin(j*12.31+row*77.79)+.008*Math.sin(row*9.2-j*4.4);
      shade.copy(base).multiplyScalar(1+tex+.045*jaw);
      shade.r+=cheeks*.031;shade.g-=cheeks*.017;shade.b-=cheeks*.012;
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
function portrait(g, { female, role, outfit }, skin, accent) {
  const staff = !!role, formal = ['president', 'teacher', 'professor'].includes(role);
  const hair = role==='president'?0x343235:female?0x292421:0x222326;
  const sheen=role==='president'?0x535053:female?0x41332b:0x343437;
  const front=cranialMesh(g,skin,{female,role,outfit});
  for(const s of [-1,1]){
    const ear=orb(g,skin,s*.078,-.018,-.008,.012,.023,.012);
    ear.rotation.z=-.18*s;
    orb(g,0xa97966,s*.084,-.019,.002,.004,.012,.005);
    if(female)orb(g,0xb49b75,s*.084,-.036,.001,.003,.004,.003);
    const x=s*.036,y=.005,z=front(x,y);
    const eye=group(g,x,y,z+.001,s*.19);
    // Subtle sclera, small iris, upper/lower lids fitted over the eye socket.
    orb(eye,0xd8cdc0,0,0,0,.014,.0052,.0043);
    orb(eye,0x44382e,-s*.001,-.0004,.0035,.0055,.0053,.002);
    orb(eye,0x261f1b,-s*.001,-.0004,.005,.0028,.0031,.001);
    orb(eye,0xe3d7c4,-.0016,.0014,.006,.0013,.0013,.0008);
    trim(eye,0x524039,[[-.014,0,0],[-.007,.0043,.0034],[.004,.0045,.0034],[.014,.0005,0]],.00105);
    trim(eye,skin,[[-.014,0,0],[-.006,-.0042,.0029],[.005,-.004,.003],[.014,.0005,0]],.0014);
    trim(g,hair,[[x-.014,.027,front(x-.014,.027)],[x,.030,front(x,.030)+.002],
      [x+.014,.027,front(x+.014,.027)+.001]],female?.00155:.0022);
    orb(g,0x825b4a,s*.009,-.030,front(s*.009,-.030)-.001,.0038,.0025,.0014);
  }
  const lip=female?0x9d5951:0x8a5348;
  trim(g,lip,[[-.020,-.054,front(-.020,-.054)],[-.008,-.055,front(-.008,-.055)+.001],
    [0,-.056,front(0,-.056)+.0015],[.010,-.055,front(.010,-.055)+.001],[.021,-.054,front(.021,-.054)]],.0014);
  trim(g,female?0xb67768:0xa97260,[[-.013,-.059,front(-.013,-.059)],[0,-.061,front(0,-.061)+.001],
    [.013,-.059,front(.013,-.059)]],.0019);
  if(formal||role==='warden'){
    const frames=group(g,0,0,0);frames.scale.set(.86,.78,.85);glass(frames);
  }
  // A layered close-fitting hair cap with a swept side part; no floating tufts.
  orb(g,hair,0,.067,-.032,.084,.065,.083);
  orb(g,hair,0,.018,-.060,.078,.092,.048);
  for(const s of [-1,1]){
    orb(g,hair,s*.067,.042,-.022,.020,.054,.062).rotation.z=-.15*s;
    if(female)orb(g,hair,s*.072,-.030,-.057,.020,.083,.037).rotation.x=.21;
  }
  for(let i=0;i<10;i++){
    const v=i/9,x=-.057+v*.111, fringe=female?-.018*(1-v):.008*Math.sin(v*Math.PI);
    const e=orb(g,hair,x,.067+.023*Math.sin(v*Math.PI)+fringe,.030+.012*Math.sin(v*Math.PI),.020,(female?.041:.047)-.018*v,.044);
    e.rotation.z=-.68+.34*v;
    if(i>1&&i<8)trim(g,i%3===0?sheen:hair,[[x-.011,.102+fringe-.010*v,-.018],[x,.099+fringe-.010*v,.018],
      [x+.011,.073+fringe-.010*v,.054]],.0011);
  }
  if(female){
    orb(g,hair,0,.042,-.108,.052,.055,.032);
    cyl(g,accent,0,.004,-.123,.028,.016);
    const tail=cut(g,hair,[[-.217,.010,.013,-.149],[-.145,.030,.025,-.158],
      [-.058,.035,.030,-.147],[-.003,.027,.025,-.127]]);
    tail.rotation.z=.11;
  }
  // Dark duty jacket and peaked cap, based on the campus news photo (2026-02-16).
  if (role === 'guard') {
    cyl(g,0x19222e,0,.119,-.008,.137,.105,28);
    orb(g,0x283748,0,.172,0,.151,.039,.152);
    orb(g,0x101721,0,.074,.105,.119,.012,.107);
    orb(g,accent,0,.119,.131,.021,.025,.005);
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
  const waist = female ? .14 : .157, shoulder = female ? .184 : .205;
  const hem = coat ? .79 : .946;
  cut(g, bottom, [[.837,.135,.09],[.9,.167,.117],[1.04,.15,.102]]);
  cut(g, skin, [[1.397,.071,.063,.019],[1.495,.052,.058,.024],[1.568,.052,.058,.039]]);
  cut(g, top, [[hem,.177,.122],[hem+.044,.183,.129],[1.123,waist+.014,.116],
    [1.35,shoulder,.126,.004],[1.428,shoulder,.103],[1.473,.113,.079,.005],[1.48,.076,.074,.009]]);
  const tailored=look.hero&&playerOutfit(outfit)?.cut;
  if (tailored) playerTailoring(g,look,tailored,palette);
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
    if (role === 'guard') {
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
  const tailored=look.hero&&playerOutfit(outfit)?.cut;
  const palette = uniforms[role] ?? styles[outfit] ?? styles[0];
  const [,sleeve,bottom,accent] = palette;
  const skin = female ? 0xffd2b6 : 0xf3ba98, scale = height/1.76;
  const pattern = [role||'student',female,outfit,look.hero,look.skirt,look.prop].join(':');
  const joint = name => body.getObjectByName(name);
  const at = name => joint(name).getWorldPosition(new T.Vector3());
  function attach(id, bone, pos, draw, rot, length=1) {
    const key = pattern+':'+id;
    if (!patterns.has(key)) {
      const model = new T.Group();
      draw(model);
      patterns.set(key, bake(model));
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
  attach('head','Head',eye,g=>portrait(g,look,skin,accent));
  for(const side of ['Left','Right']){
    const segment=(bone,next,draw)=>{
      const point=at(side+bone), vec=at(side+next).sub(point), length=vec.length()/scale;
      const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize());
      attach(bone,side+bone,point,draw,rotation,length);
    };
    segment('Arm','ForeArm',g=>{
      cut(g,sleeve,[[-.23,.027,.027],[-.10,.063,.062],[.13,.073,.071],[.48,.069,.067],[.82,.060,.060],[1.08,.056,.055]]);
      if(tailored==='varsity')for(const h of [.24,.33])cut(g,accent,[[h,.081,.081],[h+.021,.081,.081]]);
    });
    segment('ForeArm','Hand',g=>{
      cut(g,sleeve,[[-.14,.056,.056],[.24,.068,.068],[.84,.055,.055],[1,.042,.042]]);
      cut(g,role ? sleeve : accent,[[.86,.057,.057],[.995,.047,.047]]);
      if(!role&&(outfit===1 || uniformOutfit(outfit)))cut(g,cream,[[.9,.055,.055],[.935,.053,.053]]);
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
        cut(g,bottom,[[-.17,.073,.074],[.08,.085,.084],[.45,.076,.077],[.54,.074,.075]]);
        cut(g,skin,[[.47,.073,.074],[.56,.071,.072],[.95,.059,.059],[1.09,.05,.05]]);
      }else cut(g,bottom,[[-.17,.072,.074],[.08,.084,.084],[.38,.078,.078],[.95,.059,.059],[1.09,.05,.05]]);
    });
    segment('Leg','Foot',g=>{
      cut(g,look.skirt ? skin : bottom,[[-.09,.05,.05],[.17,.064,.064],[.81,.047,.047],[.98,.044,.044]]);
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
  return root => {
    settleSkirt?.(root);
    hand.getWorldPosition(propModel.position);
    root.worldToLocal(propModel.position);
    propModel.position.z+=prop==='book' ? .058:.04;
    propModel.position.y+=prop==='book' ? .028:0;
  };
}
