import {dribbleCycle} from './campus-match-rules.js';
import { T, box, cyl, rod, sign, put, orb, group, bake, canvas, instances } from './kit.js';
import { athletics, fieldGames, annexBasketPads, eastBasketPads, fencedCourt } from './athletics.js';
import { stairs } from './venues.js';
import { bell, tone } from './sound.js';

// The school masterplan shows an outdoor basketball complex across the road
// west of 菁园餐厅. Fit this playable representation to the present game block;
// its count, angle and finishes are schematic, not measurements of the venue.
const westX=-816, westZ=834, westYaw=.422, westA=44.8, westB=65.7;
const westC=Math.cos(westYaw),westS=Math.sin(westYaw);
const westPoint=(u,v)=>[westX+westC*u+westS*v, westZ-westS*u+westC*v];
const westPad={x:westX,z:westZ,a:westC*westA+westS*westB,b:westS*westA+westC*westB,
  n:'菁园餐厅西侧篮球场'};
// The original small courts and the two stadium courts remain distinct.
export const courtPads = [
  { x: -761, z: 713, a: 10, b: 16.5, n: '菁园附近篮球场' },
  { x: -737, z: 713, a: 10.5, b: 15, n: '风雨球场' },
  { x: -904, z: 639, a: 79.5, b: 53.9, n: '嘉园二区球场' },
  ...annexBasketPads,
  westPad,
];
const white = 0xfaf9e9, iron = 0x344957, green = 0x205561;
const lamp = new T.MeshBasicMaterial({ color: 0xfff7ce });
const rimZ = 12.425, three = 6.75, upper = 4.6;
const frame = (g, x, y, z, r, col, tube) =>
  put(g, new T.TorusGeometry(r, tube, 6, 32), col, x, y, z);

function paint(g, y, basket, margin = 0.6, photo = false) {
  const a = basket ? 7.5 : 3.05, b = basket ? 14 : 6.7;
  const map = canvas(640, 1152, (c, W, H) => {
    c.scale(W / (2 * (a + margin)), H / (2 * (b + margin)));
    c.translate(a + margin, b + margin);
    c.fillStyle = photo ? '#668877' : basket ? '#367677' : '#257967';
    c.fillRect(-a - 1, -b - 1, a * 2 + 2, b * 2 + 2);
    c.strokeStyle = '#fff8df'; c.lineWidth = basket ? 0.087 : 0.053;
    c.strokeRect(-a, -b, 2 * a, 2 * b);
    const line = (x, z, u, v) => { c.beginPath(); c.moveTo(x, z); c.lineTo(u, v); c.stroke(); };
    const circle = (z, r, arc = false) => {
      c.beginPath(); c.arc(0, z, r, arc ? Math.PI : 0, Math.PI * 2); c.stroke();
    };
    line(-a, 0, a, 0);
    if (basket) circle(0, 1.8);
    for (let i = 0; i < 2; i++) {
      c.rotate(Math.PI);
      if (basket) {
        c.fillStyle = photo ? '#a16960' : '#bc6546';
        c.fillRect(-2.45, 8.2, 4.9, 5.8);
        c.strokeRect(-2.45, 8.2, 4.9, 5.8);
        circle(8.2, 1.8, true);
        circle(rimZ, three, true);
        for (const s of [-1, 1]) line(s * three, rimZ, s * three, b);
      } else {
        line(-a, 1.98, a, 1.98); line(-a, 5.94, a, 5.94);
        line(2.59, -b, 2.59, b); line(0, 1.98, 0, b);
      }
    }
  });
  const mesh = put(g, new T.PlaneGeometry(2 * (a + margin), 2 * (b + margin)),
    new T.MeshBasicMaterial({ map }), 0, y + 0.043, 0);
  mesh.rotation.x = -Math.PI / 2;
}

const basketGlass=new T.MeshPhongMaterial({color:0xb3caca,transparent:true,opacity:.32,depthWrite:false,
  shininess:95,specular:0x91a5b0});
function basketPair(g,photo=false) {
  for (const s of [-1, 1]) {
    if(photo){
      const greenStem=0x366554;
      cyl(g,greenStem,0,1.77,14.94*s,.15,3.54);
      rod(g,greenStem,[0,2.96,14.94*s],[0,3.45,12.98*s],.096);
      box(g,basketGlass,0,3.46,12.95*s,1.82,1.05,.053);
      for(const k of [-1,1]){
        box(g,greenStem,0,3.46+k*.511,12.95*s,1.84,.032,.06);
        box(g,greenStem,k*.898,3.46,12.95*s,.033,1.052,.06);
        box(g,white,0,3.46+k*.224,12.914*s,.60,.024,.025);
        box(g,white,k*.286,3.46,12.914*s,.024,.442,.025);
      }
    }else{
      box(g, green, 0, 1.77, 14.94 * s, 0.36, 3.54, 0.4);
      box(g, iron, 0, 3.42, 13.95 * s, 0.24, 0.18, 2);
      box(g, white, 0, 3.46, 12.95 * s, 1.82, 1.05, 0.07);
      box(g, green, 0, 3.47, 12.89 * s, 0.66, 0.49, 0.06);
      box(g, white, 0, 3.47, 12.84 * s, 0.57, 0.39, 0.06);
    }
    box(g, 0xe05224, 0, 3.05, 12.77 * s, 0.11, 0.07, 0.31);
    frame(g, 0, 3.05, rimZ * s, 0.23, 0xe05224, 0.024).rotation.x = Math.PI / 2;
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6;
      rod(g, white, [0.22 * Math.cos(a), 3.04, rimZ * s + 0.22 * Math.sin(a)],
        [0.136 * Math.cos(a + 0.59), 2.67, rimZ * s + 0.136 * Math.sin(a + 0.59)], 0.01);
    }
  }
}

// Retain basketball on the east side; the owner confirmed volleyball to the west.
// The exact division and current real-world court counts are not surveyed.
function jiayuan(w, pad) {
  const {x,y,z,a,b,n}=pad, g=group(w.scene,x,y,z);
  g.name=n+' · 布局示意';
  const template=new T.Group();
  paint(template,0,true,.12);
  basketPair(template);
  bake(template);
  const numbers=canvas(640,896,(ctx,W,H)=>{
    ctx.fillStyle='#ffefb6'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font='bold '+Math.floor(H/7*.74)+'px sans-serif';
    for(let j=0;j<35;j++) ctx.fillText(String(j+1),(j%5+.5)*W/5,(Math.floor(j/5)+.52)*H/7);
  });
  const ink=new T.MeshBasicMaterial({map:numbers,transparent:true,alphaTest:.22,depthWrite:false});
  const labels=group(g), sites=[];
  const list=w.jiaCourts=[];
  box(labels,0xb15c42,0,-.14,0,a*2,.32,b*2);
  for(let row=0;row<7;row++) for(let col=2;col<5;col++) {
    const u=(col-2)*2*a/5, v=(row-3)*2*b/7, number=5*row+(row%2 ? col+1 : 5-col);
    const q={x:x+u,y,z:z+v,a:15.48,b:7.58,n:'嘉园二区东侧篮球场 · '+number+' 号场（布局示意）',number,yaw:Math.PI/2};
    list.push(w.courts['jia'+number]=q);
    sites.push([u,v,q.yaw]);
    for(const s of [-1,1]) w.block(q.x+14.94*s,q.z,.4,.4);
    const patch=new T.PlaneGeometry(2.65,2.65), uv=patch.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,((number-1)%5+uv.getX(i))/5,
      (6-row+uv.getY(i))/7);
    const decal=put(labels,patch,ink,u,.06,v);
    decal.rotation.x=-Math.PI/2;
    decal.castShadow=false;
    if([1,18,33].includes(number)) w.routes.push({...q,name:q.n});
  }
  for(const s of [-1,1]) {
    const postX=s*(a+1);
    for(const t of [-1,1]) {
      const postZ=t*37;
      cyl(labels,iron,postX,5.55,postZ,.13,11.1);
      box(labels,lamp,postX-.62*s,11,postZ,1.42,.25,2.75);
      w.block(x+postX,z+postZ,.26,.26);
    }
    sign(labels,s<0?'嘉园二区西侧排球场 · 场地布局示意':'嘉园二区东侧篮球场 · 场地布局示意',postX,2.75,0,13,1.1,
      '#fff6d7','#174968',s*Math.PI/2);
    for(const t of [-1,1]){
      box(labels,iron,postX,1.37,5.49*t,.1,2.74,.1);
      w.block(x+postX,z+5.49*t,.1,.1);
    }
  }
  bake(labels);
  // Batch identical courts into one set of shared meshes instead of 35 models.
  instances(g,template,sites);
  list.sort((a,b)=>a.number-b.number);
  w.chunks.push([g,x,z,465]);
}

function jingWest(w, pad) {
  const {x,y,z,n}=pad, g=group(w.scene,x,y,z,westYaw);
  g.name=n+' · 布局示意';
  w.jingWestBasketPad={
    ...pad, contains:(X,Z,margin=0)=>Math.abs(westC*(X-x)-westS*(Z-z))<=westA+margin &&
      Math.abs(westS*(X-x)+westC*(Z-z))<=westB+margin,
  };
  const template=new T.Group();
  paint(template,0,true,.61,true);
  basketPair(template,true);
  bake(template);
  const labels=group(g), sites=[];
  const list=w.jingWestBasketCourts=[];
  box(labels,0xa66b5a,0,-.153,0,westA*2,.33,westB*2);
  const marks=canvas(768,640,(ctx,W,H)=>{
    ctx.fillStyle='#fff5d3';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 90px sans-serif';
    for(let i=0;i<20;i++)ctx.fillText(String(i+1).padStart(2,'0'),(i%5+.5)*W/5,(Math.floor(i/5)+.53)*H/4);
  });
  const marker=new T.MeshBasicMaterial({map:marks,transparent:true,alphaTest:.28,depthWrite:false});
  for(let row=0;row<4;row++)for(let col=0;col<5;col++){
    const u=(col-2)*18,v=(row-1.5)*33;
    const number=row*5+(5-col);
    const [X,Z]=westPoint(u,v),courtA=8.12,courtB=15.62;
    const q={x:X,y,z:Z,a:courtA,b:courtB,courtA,courtB,yaw:westYaw,number,
      n:n+' · '+number+' 号场（示意）'};
    list[number-1]=w.courts['jingWest'+number]=q;
    sites.push([u,v]);
    for(const s of [-1,1]){
      const [px,pz]=westPoint(u,v+14.94*s);
      w.block(px,pz,.37,.37,y+3.6,y-.04);
    }
    const tile=new T.PlaneGeometry(2.25,2.25),uv=tile.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,((number-1)%5+uv.getX(i))/5,(3-row+uv.getY(i))/4);
    const decal=put(labels,tile,marker,u,.052,v);
    decal.rotation.x=-Math.PI/2;
    decal.castShadow=false;
  }
  // Open east and west walkways between rows. Lamps and benches are behind
  // the sidelines rather than across the route from the restaurant.
  for(const s of [-1,1])for(const v of [-55,-25,24,54]){
    const u=s*(westA-.52),[X,Z]=westPoint(u,v);
    cyl(labels,iron,u,4.52,v,.112,9.04);
    box(labels,lamp,u-.57*s,9.03,v,1.35,.16,.48);
    w.block(X,Z,.28,.28,y+9.2,y-.05);
  }
  for(const v of [-10,10]){
    const u=-westA+.55,[X,Z]=westPoint(u,v);
    box(labels,0x654938,u,.47,v,.49,.16,2.65);
    for(const dz of [-1,1])box(labels,iron,u,.20,v+dz,.25,.40,.24);
    w.oriented(X,Z,westYaw,.49,2.65,y+.57,y-.03);
  }
  // Signs flank, rather than occupy, the open court entrances.
  for(const v of [-36,31.5]){
    const u=westA-.31,[X,Z]=westPoint(u,v);
    for(const t of [-1,1]){
      cyl(labels,iron,u,1.39,v+t*2.92,.067,2.78);
      const [px,pz]=westPoint(u,v+t*2.92);
      w.block(px,pz,.19,.19,y+2.78,y-.05);
    }
    sign(labels,n+' · 中圈按 E 拿球',u,2.52,v,6.04,.78,'#ffefd3','#235b59',Math.PI/2);
    const [rx,rz]=westPoint(westA+1.45,v+4);
    w.routes.push({x:rx,y:w.land(rx,rz),z:rz,yaw:westYaw-Math.PI/2,name:n+' · '+(v<0?'东北入口':'东南入口')});
  }
  for(const q of [list[0],list[9],list[19]])
    w.routes.push({x:q.x,y:q.y,z:q.z,name:q.n+' · 拿球',yaw:westYaw});
  bake(labels);
  instances(g,template,sites);
  w.chunks.push([g,x,z,355]);
}

export function courts(w) {
  const [court, hall, jia, ...annex] = courtPads.map(p => ({ ...p, y: w.land(p.x, p.z) }));
  const west=annex.pop();
  annex.push(...eastBasketPads.map(q=>({...q,y:w.land(q.x,q.z)})));
  w.courts = { court, hall };
  w.stadiumBasketCourts=annex;
  annex.forEach((q,i)=>{w.courts['mainBasket'+i]=q;});
  athletics(w);
  jiayuan(w,jia);
  jingWest(w,west);
  w.zones.push(court, hall);
  const basketballCourts=[court,...annex];
  const stadiumRow=annex.filter(q=>q.southStadium);
  if(stadiumRow.length){
    const first=stadiumRow.at(-1),last=stadiumRow[0], W=last.x-first.x+first.a+last.a;
    const g=group(w.scene,(last.x+first.x)/2,first.y,first.z);
    g.name='主体育场南侧篮球场';
    box(g,0xa06a62,0,-.16,0,W,.33,first.b*2);
    sign(g,'主体育场南侧篮球场',W/2-6.5,1.78,-first.b-.38,7,.75,'#fff4d9','#365a49');
    bake(g);w.chunks.push([g,g.position.x,g.position.z,225]);
    w.routes.push({name:g.name+' · 六篮筐',x:g.position.x,z:first.z-first.b-1.8});
  }
  for(const court of basketballCourts) {
  const g = group(w.scene, court.x, court.y, court.z,court.yaw||0);
  const photo=!!(court.secureMesh||court.southStadium||court.eastStadium);
  if(!court.southStadium&&!court.eastStadium)box(g, photo?0xa06a62:0xa45e44, 0, -0.16, 0, court.a*1.99, 0.33, court.b*2);
  paint(g, 0, true, .60, photo);
  basketPair(g,photo);
  if(court.secureMesh)fencedCourt(w,court,g);
  for (const s of [-1, 1]) {
    const yaw=court.yaw||0,dx=Math.sin(yaw)*s*14.94,dz=Math.cos(yaw)*s*14.94;
    if(court.eastStadium)w.block(court.x+dx,court.z+dz,.4,.4,court.y+3.58,court.y-.04);
    else w.block(court.x,court.z+s*14.94,.4,.4);
    if(!photo)for (const side of [-1, 1]) {
      cyl(g, iron, (court.a-.66) * s, 3.4, side * 10, 0.095, 6.8);
      box(g, lamp, (court.a-.66) * s, 6.76, side * 10, 1.36, 0.18, 0.82);
      w.block(court.x + (court.a-.66) * s, court.z + 10 * side, 0.24, 0.24);
    }
  }
  if(!court.southStadium&&!court.eastStadium)sign(g, photo?'篮球练习场':'篮球  /  中圈拿球 · 对准篮筐投篮', photo?-5.8:4.9, photo?2.75:1.62, photo?-court.b-.07:-court.b+.95, photo?4.15:7.1, photo?.51:.86);
  bake(g); w.chunks.push([g, court.x, court.z, 190]);
  if(court.eastStadium) w.routes.push({name:court.n+' · 拿球',x:court.x-.72,y:court.y,z:court.z,yaw:court.yaw});
  else w.routes.push({ name: court.n + ' · 拿球', x: court.x, z: court.z - 0.72 });
  }

  const h = group(w.scene, hall.x, hall.y, hall.z);
  const { a, b, x, z, y } = hall;
  stairs(w, hall, 2, upper, -7.15, -10, 10, 3.4);
  box(h, green, 0, 12.7, 0, a * 2 + 1.5, 0.45, b * 2 + 0.6);
  for (const s of [-1, 1]) {
    box(h, 0x568588, s * a, 8.5, 0, 0.18, 7.9, b * 2);
    box(h, 0x568588, 0, 8.5, s * b, 2 * a, 7.9, 0.18);
    w.block(s * a + x, z, 0.19, b * 2, y + 12.7, y + upper - 0.52);
    w.block(x, z + s * b, a * 2, 0.19, y + 12.7, y + upper - 0.52);
    for (let v = -14; v <= 14; v += 7) {
      box(h, iron, (a - 0.28) * s, 6.23, v, 0.44, 12.5, 0.42);
      w.block(x + (a - 0.28) * s, z + v, 0.44, 0.42);
      box(h, lamp, 3 * s, 11.2, v, 0.38, 0.08, 3.6);
      box(h, 0xaccad2, 10.27 * s, 9.2, v, 0.1, 3, 5);
    }
    cyl(h, iron, s * 3.12, upper + 0.79, 0, 0.044, 1.58);
  }
  paint(h, upper, false);
  box(h, white, 0, upper + 1.55, 0, 6.27, 0.06, 0.062);
  for (let i = 0; i <= 7; i++) box(h, iron, 0, upper + 0.8 + i * 0.1, 0, 6.22, 0.012, 0.018);
  for (let i = -31; i <= 31; i++) box(h, iron, i / 10, upper + 1.16, 0, 0.014, 0.74, 0.02);
  w.block(x, z, 6.3, 0.09, y + upper + 2.3, y + upper - 0.5);
  sign(h, '风 雨 球 场    /    2F  羽毛球馆', 0, 5.9, -b - 0.13, 15, 1.45);
  sign(h, '楼梯上二楼 →', 0, 3.75, -b, 5.7, 0.76);
  sign(h, '羽毛球  /  对准球网挥拍', 0, upper + 3.2, b - 0.15, 8.8, 1.03);
  bake(h); w.chunks.push([h, x, z, 350]);
  w.routes.push({ name: '风雨球场 · 楼梯', x: x - 7.15, z: z - 11.6 },
    { name: '风雨球场 2F · 羽毛球', x, y: y + upper, z: z - 4.3 });
}

export function sports(w, P, view, notify) {
  const {court:jing, hall}=w.courts;
  let court=jing;
  const outdoor = fieldGames(w,P,view,notify);
  const outdoorBasket=[...w.jiaCourts,...w.stadiumBasketCourts,...w.jingWestBasketCourts];
  const ball = group(w.scene), bird = group(w.scene), bat = group(w.scene);
  orb(ball, 0xe56626, 0, 0, 0, 0.124, 0.124, 0.124);
  for (const r of [0, 1.57]) frame(ball, 0, 0, 0, 0.123, iron, 0.006).rotation.y = r;
  frame(ball, 0, 0, 0, 0.123, iron, 0.006).rotation.x = Math.PI / 2;
  orb(bird, 0xffdc4a, 0, 0, 0, 0.064, 0.07, 0.064);
  put(bird, new T.CylinderGeometry(0.106, 0.043, 0.17, 9), white, 0, 0.12, 0);
  cyl(bat, 0xc55e29, 0, 0.27, 0, 0.035, 0.55);
  frame(bat, 0, 0.76, 0, 0.217, white, 0.023);
  for (let j = -3; j <= 3; j++) box(bat, 0xbfd4c9, j * 0.05, 0.76, 0, 0.009, 0.33, 0.006);
  for (const obj of [ball, bird, bat]) { bake(obj); obj.visible = false; }
  let dribble = false, shot = null, rally = null, score = 0, passes = 0;
  const inBounds = q => {
    const x=P.x-q.x,z=P.z-q.z;
    if(q.courtA==null)return Math.abs(x)<q.a && Math.abs(z)<q.b;
    const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
    return Math.abs(c*x-s*z)<q.courtA && Math.abs(s*x+c*z)<q.courtB;
  };
  const inside = (q, top = 0) => !P.ride && !P.flying && !P.swim && Math.abs(P.y - q.y - top) < 1.45 && inBounds(q);
  function selectCourt() {
    const next = outdoorBasket.find(inBounds) || jing;
    if (court!==next) {
      court=next;
      dribble=false;
      shot=null;
    }
  }
  const heading = () => ({ dx: Math.sin(view()), dz: Math.cos(view()) });
  function shoot() {
    if (!dribble) {
      dribble = true;
      notify('开始运球 · 视角对准任一篮筐，按 E 投篮');
      return;
    }
    if (shot) return;
    const { dx, dz } = heading();
    const s=Math.sin(court.yaw||0),c=Math.cos(court.yaw||0);
    const end=dx*s+dz*c>=0 ? rimZ : -rimZ;
    const rx=court.x+end*s, rz=court.z+end*c;
    const d=Math.hypot(rx-P.x,rz-P.z);
    const aligned=(rx-P.x)*dx+(rz-P.z)*dz>d*Math.cos(.072);
    shot={t:0,x:P.x,z:P.z,tx:aligned?rx:P.x+d*dx,tz:aligned?rz:P.z+d*dz,rx,rz,distance:d};
    tone(225, 90, 0, 0.18, 0.11);
  }
  function swing() {
    if (rally) return;
    const { dx, dz } = heading(), reach = 9.6;
    rally = { t: 0, x: P.x, z: P.z, dx: dx * reach, dz: dz * reach, crossed: false };
    tone(320, 1240, 0, 0.1, 0.085);
  }
  function nearby() {
    selectCourt();
    if (inside(court)) {
      if (dribble) return { name: (shot ? '投篮中' : '对准篮筐投篮') + ' · ' + score + ' 分', enter: shoot };
      if (Math.hypot(P.x - court.x, P.z - court.z) <= 2.8)
        return { name: (court.number ? court.number+' 号场 · ' : '')+'拿篮球 · ' + score + ' 分', enter: shoot };
    }
    if (inside(hall, upper) && Math.abs(P.x - hall.x) < 3.8 && Math.abs(P.z - hall.z) < 7.3)
      return { name: '羽毛球 · 挥拍过网 ' + passes + ' 次', enter: swing };
    return outdoor.nearby();
  }
  function tick(dt, time) {
    outdoor.tick(dt);
    selectCourt();
    if (!inside(court)) { dribble = false; shot = null; }
    ball.visible = Math.hypot(P.x - court.x, P.z - court.z) < 62;
    if (shot) {
      const s = shot, previous = s.t;
      s.t += dt / (0.65 + 0.037 * s.distance);
      const t = s.t;
      ball.position.set(s.x + (s.tx - s.x) * t, court.y + 1.68 + 1.37 * t + 7 * t * (1 - t), s.z + (s.tz - s.z) * t);
      if (previous < 1 && t >= 1) {
        // Evaluate the descending crossing, not whichever render frame came closest.
        const hit = s.distance > 0.4 && Math.hypot(s.tx - s.rx, s.tz - s.rz) <= 0.23 - 0.124;
        const points = hit ? (s.distance >= three ? 3 : 2) : 0;
        score += points;
        notify((hit ? '进球！+' + points : '未进，再试一次') + ' · 累计 ' + score + ' 分');
        bell(hit);
      }
      if (t >= 1.36) shot = null;
    } else if (dribble) {
      const h=dribbleCycle(time),side=.39*h.lateral,front=.18+.32*h.cut;
      ball.position.set(P.x+side*Math.cos(P.yaw)+front*Math.sin(P.yaw),
        P.y+.14+.86*h.bounce,P.z-side*Math.sin(P.yaw)+front*Math.cos(P.yaw));
      ball.rotation.x = time * 4;
    } else ball.position.set(court.x + 0.77, court.y + 0.17, court.z);
    const playing = inside(hall, upper) && Math.abs(P.x - hall.x) < 3.8 && Math.abs(P.z - hall.z) < 7.3;
    P.hoopPose = !dribble ? null : shot ? { release: Math.max(0, 1 - shot.t * 2) } :
      dribbleCycle(time);
    P.racketPose = playing;
    bat.visible = playing;
    bird.visible = playing || !!rally;
    bat.position.set(P.x + 0.43 * Math.cos(P.yaw) + 0.23 * Math.sin(P.yaw), P.y + 0.96,
      P.z - 0.43 * Math.sin(P.yaw) + 0.23 * Math.cos(P.yaw));
    bat.rotation.set(rally ? Math.min(1.63, rally.t * 6) - 0.58 : -0.22, view(), 0, 'YXZ');
    if (!inside(hall, upper)) rally = null;
    if (rally) {
      const s = rally, t = s.t = Math.min(1, s.t + dt / 1.12);
      const height = u => 1.32 * (1 - u) + 11.6 * u * (1 - u);
      bird.position.set(s.x + s.dx * t, hall.y + upper + height(t), s.z + s.dz * t);
      const crossing = (hall.z - s.z) / s.dz;
      if (!s.crossed && crossing > 0 && crossing <= t && Math.abs(s.x + s.dx * crossing - hall.x) <= 3.05 &&
          height(crossing) > 1.55) {
        s.crossed = true;
        notify('成功过网 · ' + (++passes) + ' 次');
        bell();
      }
      if (t === 1) {
        if (!s.crossed) notify('未过网 · 退到发球线后，面向球网再试');
        rally = null;
      }
    } else bird.position.set(P.x, P.y + 1.32, P.z);
  }
  return { nearby, tick, hidePractice(){
    dribble=false; shot=null; rally=null;
    outdoor.hidePractice?.();
    ball.visible=bird.visible=bat.visible=false;
    P.hoopPose=P.racketPose=null;
  } };
}
