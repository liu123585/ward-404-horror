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
  [0x80aed0, 0x92bcda, 0x394658, 0xf7f2e5, 0x9e5236],
  [0x216064, 0x56bbaa, 0x223346, 0xc5f687, 0x443958],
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
function portrait(g, { female, role, outfit }, skin, accent) {
  const staff = !!role, formal = ['president', 'teacher', 'professor'].includes(role);
  const hair = role === 'president' ? 0x373b44 : female ? 0x39212a : 0x212135;
  const sheen = role === 'president' ? 0x677084 : female ? 0x5e3840 : 0x35334b;
  cut(g, skin, [[-.12,.018,.025,.046],[-.106,.054,.065,.034],[-.063,.086,.092,.017],
    [-.016,.102,.105,.002],[.044,.102,.105],[.088,.09,.088],[.114,.058,.058],[.124,.012,.016]]);
  for (const s of [-1,1]) {
    orb(g, skin, s*.1,-.019,0,.016,.025,.014);
    orb(g, 0xd08b73, s*.108,-.019,.009,.006,.014,.006);
    if (female) orb(g, brass, s*.11,-.041,.009,.006,.007,.006);
    const eye = group(g, s*.041,.002,.096,s*.33);
    const size = female ? .017 : .014;
    orb(eye, 0x45252e, 0,.003,0,.022,size,.005);
    orb(eye, 0xfffcf9, 0,0,.001,.021,size*.88,.005);
    orb(eye, 0x563539, 0,.001,.004,.011,size*.84,.004);
    orb(eye, 0x251f31, 0,.003,.006,.008,size*.63,.003);
    orb(eye, 0xffffff, -.003,.008,.009,.0036,.0036,.002);
    trim(eye, hair, [[-.02*s,.03,.002],[.004*s,.033,.001],[.024*s,.029,-.003]],female ? .003:.004);
    if (female) {
      orb(eye, 0xf09b8c, s*.015,-.025,-.001,.013,.004,.003);
      rod(eye, hair, [.016*s,.008,.002],[.025*s,.015,.001],.0026);
    }
  }
  orb(g, skin, 0,-.032,.106,.011,.014,.009);
  trim(g, female ? 0xb25258 : 0x854640, [[-.022,-.057,.105],[0,-.063,.109],[.022,-.057,.105]],.0027);
  if (formal || role === 'warden') glass(g);
  // Side-parted fringe with swept locks; the cap and ponytail move with the head.
  orb(g, hair, 0,.057,-.029,.119,.098,.115);
  orb(g, hair, 0,.002,-.067,.103,.1,.074);
  for (const s of [-1,1]) {
    orb(g,hair,.097*s,.044,-.003,.019,.068,.064).rotation.z = -.11*s;
    if (female) orb(g,hair,.098*s,-.044,-.058,.03,.114,.046).rotation.x = .24;
  }
  for (let i=-3; i<=3; i++) {
    const q = group(g,.027*i,.087-.002*i*i,.064-.003*i*i);
    q.rotation.z = (i < 2 ? -.66 : .45) + .065*i;
    orb(q,i%3 ? hair : sheen,0,0,0,.033,.061-Math.abs(i)*.004,.038);
    orb(q,hair,0,-.023,.014,.022,.037,.023);
  }
  if (female) {
    orb(g,hair,0,.048,-.138,.072,.07,.059);
    cyl(g,accent,0,.006,-.155,.048,.023);
    if (!staff) {
      const tail = cut(g,hair,[[-.233,.016,.018,-.19],[-.158,.048,.038,-.194],
        [-.062,.065,.06,-.181],[-.007,.041,.034,-.158]]);
      tail.rotation.z = .13;
      trim(g,sheen,[[.019,-.01,-.18],[.023,-.087,-.235],[.035,-.177,-.217]],.006);
    }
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
  if (look.skirt) cut(g, bottom, [[.662,.245,.178],[.77,.216,.158],[.97,.169,.119]],true);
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
  const eye = at('LeftEye'); eye.x=0; eye.z-=.078*scale;
  attach('head','Head',eye,g=>portrait(g,look,skin,accent));
  for(const side of ['Left','Right']){
    const segment=(bone,next,draw)=>{
      const point=at(side+bone), vec=at(side+next).sub(point), length=vec.length()/scale;
      const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize());
      attach(bone,side+bone,point,draw,rotation,length);
    };
    segment('Arm','ForeArm',g=>{
      cut(g,sleeve,[[-.26,.015,.015],[-.13,.069,.069],[.18,.08,.08],[.84,.065,.065],[1.1,.056,.056]]);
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
    segment('UpLeg','Leg',g=>cut(g,look.skirt?skin:bottom,
      [[-.17,.072,.074],[.08,.084,.084],[.38,.078,.078],[.95,.059,.059],[1.09,.05,.05]]));
    segment('Leg','Foot',g=>{
      cut(g,look.skirt ? skin : bottom,[[-.09,.05,.05],[.17,.064,.064],[.81,.047,.047],[.98,.044,.044]]);
      if(look.skirt || !role && outfit===3) {
        cut(g,cream,[[.54,.056,.056],[.99,.048,.048]]);
        cut(g,accent,[[.586,.057,.057],[.626,.056,.056]]);
      }
    });
    const ankle = at(side+'Foot');
    attach('shoe',side+'Foot',ankle,g=>{
      orb(g,ink,0,-.074,.05,.064,.028,.144);
      const formalShoe=!role&&(uniformOutfit(outfit)||tailored==='blazer'||tailored==='vest');
      orb(g,formalShoe ? 0x33313a : cream,0,-.047,.05,.064,.046,.141);
      orb(g,formalShoe ? 0x37343c : cream,0,-.017,0,.062,.065,.085);
      box(g,accent,0,-.025,-.08,.065,.036,.012);
      for(let j=0;j<3;j++) box(g,accent,0,.014-j*.012,.044+j*.021,.071,.009,.009);
    });
  }
  const prop = role === 'cook' ? 'ladle' : look.prop;
  if (!['cup','book','ladle'].includes(prop)) return;
  const propModel = new T.Group();
  held(propModel,prop);
  bake(propModel);
  propModel.scale.setScalar(scale);
  body.parent.add(propModel);
  const hand=joint('RightHand');
  return root => {
    hand.getWorldPosition(propModel.position);
    root.worldToLocal(propModel.position);
    propModel.position.z+=prop==='book' ? .058:.04;
    propModel.position.y+=prop==='book' ? .028:0;
  };
}
