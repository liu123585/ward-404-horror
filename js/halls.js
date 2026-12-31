import {desktop,bookRow} from './interior-finish.js';
import {roomGlass} from './campus-light.js';
const hallGlass=roomGlass(0x40617a);
import {residence,galleryWall} from './jiayuan.js';
import {artsCourt,artsSecond} from './arts-court.js';
import { T, box, cyl, group, sign, bake, clamp, canvas, put, tile, surface, glaze } from './kit.js';
import { engineeringLouver } from './engineering-louver.js';
import { farmPortalFloor } from './farm-buildings.js';
import { dormProfile, dormWindows, furnishedDorm } from './dormitories.js';
import { qianPassage, qianLinkFloor, renderQianDormLinks } from './qian-dorm-links.js';
import { register, slab, upperLevels } from './lifts.js';
import { librarySpec } from './landmarks.js';
import { librarySouthGround, libraryNorthGround, libraryNorthWell } from './library-facade.js';
import { conference } from './civic.js';
import { frontageWalls } from './portals.js';
import { dormFront, libraryFeatures, readingRooms, readingDesks, litInterior, libraryFloors, upperLearning } from './campus-detail.js';
import { zhiyuan, addOffices, officeExterior } from './offices.js';
import { dining } from './dining.js';
import { addClassSeat, blockModelProp } from './class-seats.js';
import { academicFacadeEnabled, academicGroundWall, academicExterior, academicWalls, academicToilets, academicBridges, academicBridgeFloor, approachFloor, buildFarm, buildPublic, preparation, publicApproaches, publicAtrium, linkGap } from './teaching.js';
export { linkGap };
const stone = 0xe1dbc9,
  iron = 0x35485c,
  wood = 0xbc8651,
  red = 0x993e34;
const pane=(g,x,y,z,a,b)=>glaze(g,x,y,z,a,3.65,b,{frame:iron,divisions:Math.max(a,b)/4.45});
const flooring = surface('#d6d2c6', 128, 128, 12);
const lamp = new T.MeshBasicMaterial({ color: 0xfff6d8 });
function furniture(g, type) {
  const props=g.userData.furnitureBlocks=[];
  const prop=(x,z,w,d,top,bottom=0)=>props.push([x,z,w,d,top,bottom]);
  function seat(x, z, c = iron) {
    const back=type==='教室'?.37:.24;
    box(g, c, x, 0.48, z, 0.52, 0.1, 0.55);
    box(g, c, x, 0.76, z - back, 0.52, 0.6, 0.08);
    box(g, iron, x, 0.23, z, 0.11, 0.48, 0.11);
    if(type!=='寝室') prop(x,z+(.235-back)*.5,.52,.315+back,1.06);
  }
  function table(x, z) {
    box(g, desktop(0xb48960), x, 0.78, z, 2.6, 0.09, 0.94);
    prop(x,z,2.6,.94,.825);
    for (let s of [-1, 1]) box(g, iron, x + s, 0.39, z, 0.1, 0.78, 0.76);
  }
  function shelves(x, z) {
    box(g, wood, x, 1.22, z, 3, 2.44, 0.34);
    prop(x,z-.104,3,.55,2.44);
    for(let j=0;j<5;j++)for(let i=0;i<17;i++){
      const index=i+7*j+Math.round(8*(x+7)),h=.39-index%3*.029;
      const u=x-1.35+i*.17,base=.096+j*.46;
      box(g,0xb6a885,u,base+h/2,z-.22,.152,h,.31);
      bookRow(g,u,base,z-.376,index);
    }
  }
  for (let x of [-5, 0, 5]) if (type !== '报告厅') box(g, lamp, x, 3.53, 0, 3, 0.08, 0.26);
  if (type === '报告厅') {
    const screen = canvas(2048, 640, (ctx, W, H) => {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#092952');
      grad.addColorStop(1, '#008098');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 32; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 390 + i * 6);
        ctx.bezierCurveTo(790, 180 + i * 15, 1400, 900 - i * 9, W, 160 + i * 13);
        ctx.strokeStyle = '#83efff55';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f7d9a3';
      ctx.font = '600 42px sans-serif';
      ctx.fillText('河 南 科 技 大 学     /     KAIYUAN  FORUM', W / 2, 155);
      ctx.fillStyle = 'white';
      ctx.font = 'bold 128px Microsoft YaHei';
      ctx.fillText('开 元 讲 堂', W / 2, 352);
      ctx.font = '42px Microsoft YaHei';
      ctx.fillText('明 德 博 学    ·    日 新 笃 行', W / 2, 465);
    });
    box(g, iron, 0, 2.22, 10.22, 15.4, 3.11, 0.37);
    put(g, new T.PlaneGeometry(15, 2.84), new T.MeshBasicMaterial({ map: screen }), 0, 2.22, 10).rotation.y =
      Math.PI;
    for (let s of [-1, 1]) {
      for (let j = 0; j < 12; j++)
        cyl(g, j % 2 ? 0x882028 : 0x651f26, s * (7.88 + j * 0.27), 1.9, 9.86, 0.2, 3.8, 8);
      for (let j = 0; j < 10; j++) {
        box(g, 0x773328, s * 10.73, 1.92, 8 - j * 2.4, 0.26, 3.84, 2.38);
        box(g, lamp, s * 10.56, 2.02, 8 - j * 2.4, 0.1, 1.35, 0.075);
      }
      for (let j = 0; j < 7; j++) box(g, lamp, s * 4.6, 3.79, 7 - j * 3, 8, 0.07, 0.14);
    }
    box(g, wood, 6, 1.22, 8.2, 1.22, 1.2, 0.68);
    prop(6,8.2,1.22,.68,1.82,.62);
    sign(g, '河南科技大学', 6, 1.46, 7.84, 1.13, 0.28, '#ffe4a1', '#703528');
    box(g, wood, 0, 0.32, 9, 19, 0.65, 3);
    for (let j = 0; j < 9; j++) {
      let r = group(g, 0, j * 0.19, 5 - j * 1.4);
      box(r, 0x702d29, 0, -0.09, 0, 18, 0.18, 1.4);
      for (let i = -10; i <= 10; i++)
        if (Math.abs(i) > 1) {
          const u = i * 0.8;
          box(r, red, u, 0.47, 0, 0.67, 0.16, 0.62);
          box(r, 0x9f2430, u, 0.85, -0.32, 0.65, 0.88, 0.16).rotation.x = -0.11;
          box(r, iron, u, 0.24, 0, 0.42, 0.45, 0.18);
          box(r, wood, u + 0.36, 0.68, 0, 0.09, 0.09, 0.62);
          prop(u+.024,4.95-j*1.4,.764,.70,j*.19+1.30,j*.19);
        }
    }
    return;
  }
  if (type === '书库') for (let i = -2; i <= 2; i++) shelves(i * 3.25, 4);
  if (type === '书库') {
    tile(g,flooring,0,.015,0,18.4,12.8,3.2);
    for(const [x,z] of readingDesks){
      table(x,z);
      box(g,0x815a39,x,.746,z-.47,2.59,.042,.023);
      for(const side of [-1,1]){
        const u=x+side*.62;
        seat(u,z-.87,0x376362);
        box(g,iron,u,.075,z-.87,.44,.056,.36);
        box(g,0xe4dbca,u+side*.43,.835,z+.3,.22,.02,.094);
        for(const d of [-1,1])box(g,iron,u+side*.43+d*.047,.847,z+.3,.029,.007,.042);
      }
    }
    for(let k=-2;k<=2;k++){
      const x=k*3.25;
      for(let row=0;row<6;row++)box(g,wood,x,.076+row*.46,3.78,3.02,.038,.34);
      for(const side of [-1,1])box(g,wood,x+side*1.49,1.22,3.78,.046,2.44,.34);
    }
    return;
  }
  if (type === '教室') {
    for (let i = -3; i <= 3; i++) box(g, stone, i * 0.42, 0.93, 4.33, 0.21, 0.044, 0.045);
    box(g, iron, 0, 1.15, 3.11, 0.95, 0.15, 0.47).rotation.x = 0.25;
    sign(g, '∫  f(x) dx   =   F(x) + C', 3.44, 2.19, 4.51, 2.72, 0.47, '#ffffee', '#174d42');
    sign(g, '01    微 积 分', -3.46, 2.25, 4.51, 2.35, 0.48, '#ffffee', '#174d42');
    box(g, 0x174d42, 0, 1.93, 4.6, 10, 2.2, 0.15);
    box(g, stone, 0, 0.84, 4.4, 10, 0.08, 0.22);
    sign(g, '河南科技大学   ·   高等数学', 0, 2, 4.43, 4, 1.9, 'white', '#315777');
    box(g, wood, 0, 0.54, 3, 2, 1, 0.8);
    prop(0,3,2,.8,1.04);
    cyl(g, stone, 5.6, 2.7, 4.4, 0.38, 0.08).rotation.x = 1.57;
    for (let a of [0, 0.9]) box(g, iron, 5.6, 2.76, 4.34, 0.035, 0.38, 0.04).rotation.z = a;
  }
  if (type === '食堂') {
    for (let j = -3; j <= 3; j++) {
      box(g, 0xbac3c2, j * 3, 0.53, 6, 2.98, 1.06, 0.9);
      prop(j*3,5.8,2.98,1.24,1.13);
      box(g, iron, j * 3, 1.09, 5.8, 2.98, 0.08, 1.23);
      box(g, lamp, j * 3, 2.35, 5.82, 2.65, 0.06, 0.14);
      for (let s of [-1, 1]) box(g, iron, j * 3 + s * 1.46, 1.81, 5.56, 0.05, 1.56, 0.05);
      for (let k = -1; k <= 1; k++) {
        box(g, 0x798692, j * 3 + k * 0.83, 1.16, 5.79, 0.77, 0.12, 0.58);
        box(g, [0xc5762a, 0x769346, 0xe0ae48][k + 1], j * 3 + k * 0.83, 1.23, 5.79, 0.68, 0.04, 0.5);
      }
      glaze(g,j*3,2.04,5.55,2.86,.65,.04,{frame:iron});
      sign(
        g,
        ['牛肉汤', '水席', '米线', '烩面', '小炒', '馄饨', '盖饭'][j + 3],
        j * 3,
        2.85,
        5.4,
        2.95,
        0.74,
        'white',
        '#ad482a',
      );
    }
    box(g, iron, 10, 0.56, -0.43, 2.98, 1.12, 0.98);
    prop(10,-.43,2.98,.98,1.21);
    for (let j = 0; j < 6; j++) box(g, 0x9cadb4, 9.25, 1.16 + j * 0.047, -0.53, 0.84, 0.045, 0.62);
    sign(g, '餐盘回收处', 10, 1.6, -1, 3, 0.86);
  }
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 4; j++) {
      let x = i * 3.3,
        z = 1 - j * 1.5;
      if ((type === '食堂' || type === '教室') && i === 0) continue;
      table(x, z);
      if (type === '食堂' && (i + j) % 3 === 0) {
        box(g, 0x68a19c, x, 0.86, z, 0.77, 0.05, 0.48);
        cyl(g, stone, x, 0.95, z, 0.185, 0.13, 10);
      }
      const offset=type==='教室'?.87:.54;
      seat(x - 0.6, z - offset);
      seat(x + 0.6, z - offset);
    }
}
function detail(w, x, y, z, type, yaw = 0, site = type) {
  w.furniture ??= new Map();
  if (!w.furniture.has(type)) {
    const proto = new T.Group();
    furniture(proto, type);
    w.furniture.set(type, type==='书库'?litInterior(proto):bake(proto));
  }
  const model=w.furniture.get(type),g=model.clone();
  for(const data of model.userData.furnitureBlocks??[]) blockModelProp(w,x,y,z,yaw,...data);
  if(type==='教室') {
    const r={x,y,z,yaw,width:17.18,depth:11.8,site,stageZ:3.75,seats:[]};
    for(const side of [-1,1])for(let row=0;row<4;row++) addClassSeat(w,r,2.7*side,.13-row*1.5,-1.16*side,{u:1.54*side,v:.13-row*1.5,desk:{front:.87,top:.825}});
  }
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  w.scene.add(g);
  g.userData.floor = y;
  g.userData.range = type === '报告厅' ? 9 : 3.8;
  w.chunks.push([g, x, z, type === '报告厅' ? 88 : 54]);
}
function entrance(w, g, x, z, n, dorm = false, entry = null) {
  const ratio=(entry?.half??3)/3;
  // Keep sliding leaves out of the static batches so their travel is independent.
  const yaw = g.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
  const cx = g.position.x + c * x + s * z, cz = g.position.z - s * x + c * z;
  const doors = group(w.scene, cx - s * 0.18, g.position.y, cz - c * 0.18, yaw);
  doors.scale.x=ratio;
  doors.scale.y=g.scale.y;
  const leaves = entry?.open ? [] : [-1, 1].map((s) => {
    const leaf = group(doors, s * 1.43, 0, 0);
    glaze(leaf,0,1.51,0,2.85,2.98,.065,{frame:false});
    for (let edge of [-1, 1]) {
      box(leaf, iron, edge * 1.405, 1.52, 0, 0.047, 3, 0.08);
      box(leaf, iron, 0, 1.52 + edge * 1.45, 0, 2.8, 0.09, 0.08);
    }
    box(leaf, 0x257872, 0, 1.27, 0, 2.81, 0.105, 0.085);
    box(leaf, stone, -s * 1.24, 1.16, -0.11, 0.05, 0.6, 0.055);
    // Fix the pull to the travelling leaf and add paired glass safety marks.
    for(const h of [.91,1.41])box(leaf,iron,-s*1.24,h,-.073,.073,.045,.123);
    for(const h of [1.185,1.355])box(leaf,0xedece1,0,h,0,2.81,.018,.083);
    box(leaf,iron,0,.18,0,2.78,.135,.093);
    return bake(leaf);
  });
  let last = 0,
    open = 0;
  w.anim.push((px, pz, t) => {
    const dx = Math.abs(px - cx),
      dz = Math.abs(pz - cz);
    const dt = Math.min(0.2, t - last);
    last = t;
    doors.visible = dx < 82 && dz < 82;
    if (!doors.visible) {
      open = 0;
      return;
    }
    const near = (n!=='博园' || w.visitPass) && Math.abs(c * (px - cx) - s * (pz - cz)) < 4.6 &&
      Math.abs(s * (px - cx) + c * (pz - cz)) < 5.4 && Math.abs(w.eye - g.position.y) < 2.5;
    const before=open;
    open = clamp(open + dt * (near ? 3.6 : -1.65), 0, 1);
    if(!before&&open>0) w.noteDoor?.(cx,g.position.y,cz,true);
    if(before>0&&!open) w.noteDoor?.(cx,g.position.y,cz,false);
    const travel = 1.43 + 2.83 * open * open * (3 - 2 * open);
    if(leaves.length) {
      leaves[0].position.x = -travel;
      leaves[1].position.x = travel;
    }
  });
  if(n==='嘉园2号楼'&&entry?.face==='S')return;
  // The medical school already has a two-line inscription above this entrance.
  if((n==='医学院'||n==='基础医学院') && entry?.face==='N'){
    box(g,0x263740,x,3.32,z-.39,8*ratio,.75,.10);
    for(let i=-4;i<=4;i++) box(g,iron,x+i*ratio,3.32,z-.46,.055,.76,.06);
  }else{
    const label=entry?.label ?? (entry ? n+' · '+entry.name.replace(/（游戏）$/,'') : n);
    // Keep the raised north entrance label clear of the floor slab and canopy.
    const farmNorth=n==='农医教学楼' && entry?.face==='N';
    sign(g,label,x,farmNorth?3.55:3.27,z-(farmNorth?2.94:.43),
      entry?.labelWidth ?? Math.min(9*ratio,label.length*1.04),.84,'#fff5cc','#78392e');
  }
  box(g,stone,x,3.9,z-1,10*ratio,.22,3.8);
  // Recessed soffit panels, edge flashing, door sensor and linear downlights.
  box(g,iron,x,3.823,z-2.906,10*ratio+.028,.079,.037);
  box(g,0x273436,x,3.066,z-.258,.39,.108,.142);
  box(g,0x72b2a5,x,3.061,z-.333,.11,.032,.014);
  for(let j=-3;j<=3;j++)box(g,0x928e84,x+j*1.31*ratio,3.783,z-1.64,.018,.019,2.46);
  for(const side of [-1,1]){
    const u=x+side*2.1*ratio;
    box(g,iron,u,3.757,z-1.83,1.47*ratio,.068,.215);
    box(g,lamp,u,3.719,z-1.83,1.39*ratio,.019,.15);
  }
  for (let s of [-1, 1]) {
    box(g,iron,x+3*ratio*s,1.65,z,.22,3.3,.36);
    if(entry) {
      if(entry.half>=3) {
        const help = n==='农医教学楼'&&entry.face==='N' ? '二楼大厅' :
          n==='嘉园餐厅'&&entry.face==='E' ? '南侧室外扶梯直达 2F' :
          entry.name==='西北门' ? '西侧室外扶梯直达 3F · 室内扶梯至 2F' :
          n.endsWith('餐厅') && entry.face==='S' && n!=='嘉园餐厅' ? '上行扶梯 ↑ 2F' :
          n.startsWith('文科') ? '楼内导览 · 直梯' : n==='会议中心' ? '地下报告厅 · B1' : '一楼大厅';
        sign(g,help,x+s*4.7,1.9,z-.21,3,.56);
      }
      continue;
    }
    box(g, stone, x + s * 5, 1.4, z + 2, 3, 2.8, 0.23);
    blockModelProp(w,g.position.x,g.position.y,g.position.z,yaw,x+s*5,z+2,3,.23,2.8);
    sign(
      g,
      s === 1 ? '校园公告栏' : n === '会议中心' ? '报告厅 ↑' : dorm ? '宿管值班室' : n.endsWith('餐厅') ? '楼梯 →  /  就餐 ↑' : '楼梯 ↑    电梯 →',
      x + s * 5,
      2.33,
      z + 1.86,
      2.8,
      0.51,
    );
    if (dorm && s === -1) {
      box(g, iron, x - 5, 1.52, z + 1.82, 2.76, 1.04, 0.07);
      glaze(g,x-5,1.52,z+1.76,2.61,.91,.08,{frame:false,divisions:2});
      box(g, wood, x - 5, 1, z + 1.48, 3, 0.12, 0.76);
      box(g, iron, x - 5, 1.54, z + 1.7, 0.07, 0.99, 0.04);
      box(g, 0xfff0dd, x - 4.32, 1.09, z + 1.4, 0.48, 0.05, 0.36);
    }
    if (dorm || n.includes('图书馆')) {
      box(g, 0x85929b, x + s * 1.4, 0.54, z + 1, 0.35, 1.08, 1.56);
      box(g, iron, x + s * 1.4, 1.28, z + 0.45, 0.23, 0.44, 0.1);
      box(g, 0x45f5ac, x + s * 1.4, 1.28, z + 0.38, 0.14, 0.08, 0.02);
    }
    if (!dorm || s > 0)
      for (let i = -2; i < 3; i++) box(g, 0xfffce9, x + s * 5 + i * 0.48, 1.43, z + 1.86, 0.4, 0.65, 0.035);
  }
}
// 公教外观与工科不是同一套模板。人文学院 2022 工科组团照片可读到
// 短边的“工科③”。长直外墙与南侧连续道路、带西端转角的轮廓相合。
// 只处理这幅能对上的一长一短两个外立面；开门、楼层、室内和碰撞仍共用原模型。
// The weathered ashlar at street level and the two different upper rhythms
// are proportions sampled from the photograph, not construction measurements.
const eng3={pale:0xe4e2d8,reveal:0x7a7970,frame:0x52626a,dark:0x2e414a,blue:0x497584};
const engRough=[0xb3b0a3,0xc2beb0,0xd0cbbb,0xa6a398,0xc4c1b5];
function engStone(g,panel,l,r,lo,hi,depth=.15) {
  if(r-l<.016 || hi-lo<.016) return;
  const height=hi-lo, count=Math.max(1,Math.round(height/.24)), pitch=height/count;
  panel(0x949084,(l+r)/2,lo+height/2,depth-.03,r-l,height,.075);
  for(let j=0;j<count;j++){
    let x=l, k=0;
    while(x<r-.010){
      const x2=Math.min(r,x+((j+k)%4===0?.58:.41));
      panel(engRough[(j*2+k*3)%engRough.length],(x+x2)/2,lo+(j+.5)*pitch,depth,
        Math.max(.01,x2-x-.025),pitch-.021,.10+((j+k)%3)*.012);
      x=x2;k++;
    }
  }
}
function eng3Frontage(w,g,q,u,v,A,B) {
  const {a,b}=q,e=.001;
  const side=A<B;
  const south=!side&&Math.abs(v-b)<e, west=side&&Math.abs(u+a)<e;
  if(!south&&!west)return academicGroundWall(w,g,q,u,v,A,B);
  const l=south?u-A/2:v-B/2, r=south?u+A/2:v+B/2;
  // Short-end evidence covers the end of the southern bar only.
  const from=west?Math.max(l,b-20):l;
  if(from>l) academicGroundWall(w,g,q,u,(from+l)/2,A,from-l);
  if(r-from<.10)return;
  const panel=south?(c,i,y,d,W,H,D)=>box(g,c,i,y,b+d,W,H,D)
    :(c,i,y,d,W,H,D)=>box(g,c,-a-d,y,i,D,H,W);
  const span=r-from, cols=Math.max(1,Math.round(span/7.2)), pitch=span/cols;
  engStone(g,panel,from,r,0,.64);
  engStone(g,panel,from,r,3.23,3.83);
  for(let i=0;i<cols;i++){
    const x=from+(i+.5)*pitch, W=Math.max(.02,pitch-.66);
    if(W<.12) continue;
    const framed={frame:eng3.frame,bar:.082,divisions:Math.max(2,Math.round(W/1.53))};
    if(south)glaze(g,x,1.935,b+.056,W,2.59,.104,framed);
    else glaze(g,-a-.055,1.935,x,.104,2.59,W,framed);
    panel(0x948f85,x,.653,.14,W+.04,.105,.26);
    const left=x-pitch/2,right=x+pitch/2;
    engStone(g,panel,left,left+.33,.64,3.23);
    engStone(g,panel,right-.33,right,.64,3.23);
    panel(eng3.frame,x,1.97,.095,W,.037,.045);
  }
}
// Keep the original academic-walls call and collisions. Only swap its
// painter where the reference facade replaces the generic exterior template.
function eng3UpperFront(q,u,v,A,B,paint) {
  const side=A<B;
  if(!side&&Math.abs(v-q.b)<.001)return true;
  const end=q.b-20;
  if(!side||Math.abs(u+q.a)>=.001||v+B/2<=end)return false;
  const start=v-B/2;
  if(start<end)paint(u,(start+end)/2,A,end-start);
  return true;
}
export function engineeringThreeExterior(g,q,b) {
  const {a,b:h}=q,H=b.h;
  const south=group(g,0,0,h),west=group(g,-a,0,0,Math.PI/-2);
  const p=(g0,c,x,y,d,w,v,th)=>box(g0,c,x,y,d,w,v,th);
  // Keep the relief close to the existing wall plane; no new solid volumes,
  // ceilings or walking surfaces. The darker backing makes projected piers read.
  const field=(g0,l,r,lo,hi,depth=.245,c=eng3.pale)=>{
    if(r-l>.008 && hi-lo>.008)p(g0,c,(l+r)/2,(lo+hi)/2,depth,r-l,hi-lo,.224);
  };
  const cap=1.31, floor=(H-4)/(b.floors-1);
  const left=-a,right=a,joint=left+(right-left)*.43;
  const A0=left+3.85,A1=joint-.64,B0=joint+.18,B1=right-1.41;
  const trim=0xcecbbf;
  // Join the two projected skins at the southwest arris rather than leave a
  // camera-visible slit to the interior between perpendicular wall planes.
  box(g,eng3.pale,-a-.10,(3.83+H+.14)/2,h+.10,.522,H+.14-3.83,.522);
  box(g,0xb7b1a4,-a-.08,1.915,h+.08,.40,3.83,.40);
  field(south,left,right,H-cap,H+.14,.255);
  field(south,left,right,H-cap-.085,H-cap,.255,trim);
  field(south,left,A0,3.83,H-cap);
  field(south,A1,B0,3.83,H-cap);
  field(south,B1,right,3.83,H-cap);
  const end=h-20.0, endL=end+.72,endR=h-4.96;
  field(west,end,h,H-cap,H+.14,.255);
  field(west,end,h,H-cap-.085,H-cap,.255,trim);
  field(west,end,endL,3.83,H-cap);
  field(west,endR,h,3.83,H-cap);
  for(let i=0;i<b.floors-1;i++){
    const low=4+i*floor, top=low+floor;
    // Left third: grouped steel sash windows broken by opaque narrow grilles.
    const sill=low+.54, roof=Math.min(top-.52,H-cap);
    if(roof<=sill)break;
    const bayH=roof-sill, cy=(sill+roof)/2;
    field(south,A0,A1,i?low:3.83,sill);
    field(south,A0,A1,roof,Math.min(top,H-cap));
    let x=A0;
    for(const [j,f] of [.134,.075,.245,.073,.081,.255,.137].entries()){
      const step=(A1-A0)*f, mid=x+step/2;
      if(j===0||j===2||j===5){
        const w=step-.34;
        p(south,eng3.dark,mid,cy,.093,w,bayH,.044);
        const count=j===0?2:3;
        glaze(south,mid,cy,.132,w,bayH-.095,.076,{frame:eng3.frame,bar:.091,divisions:count});
        p(south,eng3.frame,mid,cy+bayH*.18,.157,w,.07,.045);
        p(south,trim,mid,sill-.015,.255,w+.11,.075,.28);
      }else if(j<6){
        const w=step-.24;
        p(south,eng3.reveal,mid,cy,.104,w,bayH,.043);
        // Sloped slat sections catch the light without putting another box or
        // texture layer in front of the recess. Keep the existing batch.
        for(let k=.10;k<bayH;k+=.143)
          put(south,engineeringLouver,0x8f8d82,mid,sill+Math.min(k,bayH-.024),.158,w-.06,.047,.064);
      }else field(south,x,x+step,sill,roof);
      field(south,x,x+.13,sill,roof);
      const edge=x+step;
      field(south,edge-.14,edge,sill,roof);
      x=edge;
    }
    // Small opaque units occur in the left, punched-window bay, not every floor.
    if(i===1||i===2){
      const x=A0+(A1-A0)*(i===1?.54:.43);
      p(south,0xb1ada2,x,sill-.12,.374,.76,.55,.39);
      p(south,0x777c75,x,sill-.12,.579,.39,.36,.026);
      for(let j=-2;j<=2;j++)p(south,0x96978d,x,sill-.12+j*.051,.595,.29,.021,.023);
    }
    // Right: groups of deep thin fins under a sheltered upper gallery. Not a
    // second row of generic reflective windows. Recess backing is opaque.
    const head=roof, bottom=low+.23, H0=head-bottom;
    field(south,B0,B1,i?low:3.83,bottom);
    field(south,B0,B1,head,Math.min(top,H-cap));
    const groups=6,pitch=(B1-B0)/groups;
    for(let j=0;j<groups;j++){
      const mid=B0+(j+.5)*pitch;
      p(south,i===b.floors-2?0x444d4b:eng3.reveal,mid,(head+bottom)/2,.106,pitch-.06,H0,.057);
      const n=i===b.floors-2?2:5;
      if(i===b.floors-2){
        const w=pitch-.70;
        p(south,eng3.dark,mid,bottom+H0*.42,.144,w,H0*.68,.068);
        glaze(south,mid,bottom+H0*.42,.184,w,H0*.68,.058,{frame:eng3.frame,bar:.078,divisions:4});
        for(let k=1;k<4;k++)p(south,eng3.pale,mid,head-k*.16,.319,pitch,.075,.11);
      }
      for(let k=1;k<n;k++)
        p(south,eng3.pale,mid+(k/n-.5)*pitch,(head+bottom)/2,.263,.137,H0+.008,.29);
      p(south,eng3.pale,mid-pitch/2,(head+bottom)/2,.278,.344,H0+.008,.342);
      p(south,eng3.pale,mid,bottom,.238,pitch,.112,.307);
    }
    p(south,eng3.pale,B1,(head+bottom)/2,.278,.33,H0+.008,.342);
    // Blue, low horizontal glazing ribbons on the west return. The original
    // photo hides the bottom return, so only the three clearly visible bands
    // are repeated rather than inventing a fourth.
    const stripe=i>0, stripeTop=roof-.06,stripeBottom=stripeTop-.79;
    if(stripe){
      field(west,endL,endR,i?low:3.83,stripeBottom);
      field(west,endL,endR,stripeTop,Math.min(top,H-cap));
      p(west,0x30495a,(endL+endR)/2,(stripeBottom+stripeTop)/2,.144,endR-endL,.817,.086);
      const N=9,W=(endR-endL)/N;
      for(let k=0;k<N;k++)
        p(west,k%3===0?0x538499:eng3.blue,endL+(k+.5)*W,(stripeBottom+stripeTop)/2,.198,W-.072,.737,.025);
    }else field(west,endL,endR,3.83,Math.min(top,H-cap));
  }
  for(const [i,s] of ['工','科','3'].entries())
    sign(west,s,h-2.84,H-2.98-i*1.54,.418,1.17,1.19,'#c9ad69',null,0,'Microsoft YaHei, sans-serif',600);
  // The circle is geometry so the numeral works even without CJK enclosed
  // numeral glyphs (some headless browsers draw a missing-character square).
  const ring=put(west,new T.RingGeometry(.448,.481,28),new T.MeshBasicMaterial({color:0xc9ad69}),
    h-2.84,H-6.06,.414);
  ring.castShadow=ring.receiveShadow=false;
}
export function buildHall(w, b) {
  if(b.name==='文科一号楼')return artsCourt(w,b,entrance,detail,academicToilets);
  if(b.name==='致远楼')return zhiyuan(w,b,entrance);
  if (b.name === '会议中心') return conference(w, b, entrance, detail);
  if (dining(w, b, entrance) || buildPublic(w,b,entrance) || buildFarm(w,b,entrance)) return;
  const [l, f, r, d] = b.rect,
    x = (l + r) / 2,
    z = (f + d) / 2,
    a = (r - l) / 2,
    h = (d - f) / 2,
    y = b.level,
    n = b.name,
    teach = n.startsWith('公教'),
    dorm = /园\d/.test(n),
    food = /食堂|餐厅/.test(n);
  const g = group(w.scene, x, y, z);
  const q={ x, z, a, b: h, y, n };
  w.zones.push(q);
  q.office=n==='博园'||n==='致远楼';
  preparation(w,q);
  const block = (u, v, A, B) => w.block(x + u, z + v, A, B);
  const partition = (u, v, A, B) => w.block(x + u, z + v, A, B, y + 3.65);
  tile(g, flooring, 0, 0.023, 0, 2 * a, 2 * h, 4.6);
  box(g, 0xddd8cd, 0, -0.48, 0, a * 2, 0.99, h * 2);
  if(n==='嘉园2号楼')b.h=20.92;
  if(dorm){q.dormStyle=dormProfile(n);dormFront(w,q,g);}
  if(b.qianLink){
    q.qianLink=b.qianLink;
    q.passageDoors=qianPassage(q,b.qianLink);
  }
  const clad=academicFacadeEnabled(q), engineering3=n==='工科3号楼';
  frontageWalls(w,g,q,entrance,(u,v,A,B)=>{
    if(n==='博园'&&v===-h){
      // Fixed high windows and a stone sill: no false door on the north face.
      box(g,0xcfc6b3,u,.82,v,A,1.66,B+.08);
      glaze(g,u,2.73,v,A,2.05,B,{frame:iron,divisions:A/4.45});
    } else if(engineering3) eng3Frontage(w,g,q,u,v,A,B);
    else if(clad) academicGroundWall(w,g,q,u,v,A,B);
    else pane(g,u,1.96,v,A,B);
  },dorm);
  if(teach) publicApproaches(w,g,q);
  for(let s of [-1,1]) for(let i=-a;!clad&&i<=a;i+=4) {
    if([...q.entries,...(q.retailDoors||[]),...(q.passageDoors||[])].some(d=>!d.side&&(d.dz??-1)===s&&Math.abs(i-d.at)<d.half+.6) ||
       (teach && w.linkGap(x+i,z+s*h))) continue;
    box(g,stone,i,b.h/2,h*s,.42,b.h,.59);
  }
  // A continuous central aisle leads from the entrance to the lift lobby.
  {
    for (let side of [-1, 1]) {
      box(g, 0x987857, side * 2.79, 0.033, 0, 0.13, 0.024, h * 2);
      for (let k = -h + 5; k < h - 1; k += 5.5) {
        box(g, lamp, side * 1.46, 3.8, k, 0.16, 0.095, 3.2);
        if (!teach && h > 12) box(g, stone, side * 3.22, 1.98, k, 0.45, 3.96, 0.45);
      }
    }
  }
  const bottom = teach ? 12 : 4;
  upperLevels(w,b,g,q,teach,q.dormStyle?.skin??(teach?red:0xc7bfae));
  if(n==='文科二号楼')artsSecond(w,g,q,b);
  upperLearning(w,q);
  academicWalls(w,g,q,b,engineering3?(u,v,A,B,paint)=>eng3UpperFront(q,u,v,A,B,paint):null);
  publicAtrium(w,g,q);
  academicToilets(w,g,q);
  // The guide specifies floor counts, not measured metres. Keep all estimate windows below the roof.
  const rows = b.floors ? b.floors - (teach ? 3 : 1) : Math.max(1, Math.round((b.h - bottom) / 3.6));
  const pitch = (b.h - bottom) / rows;
  if(dorm) {
    dormWindows(g,q,b);
    if(n==='嘉园2号楼')galleryWall(w,g,q,b);
    residence(w,g,q,b);
  }
  for (let row = 0; !dorm&&!clad&&!q.office&&row < rows; row++) {
    const j = bottom + row * pitch;
    for (let s of [-1, 1]) {
      box(g, stone, 0, j, s * h, 2 * a + 0.6, 0.38, 0.68);
      for (let i = -a + 1.9; i < a; i += 3.8) box(g, hallGlass, i, j + pitch / 2, h * s, 2.63, 1.94, 0.19);
    }
  }
  box(g, stone, 0, b.h, 0, 2 * a + 0.8, 0.42, 2 * h + 0.8);
  if(clad) academicExterior(w,g,q,b);
  if(engineering3)engineeringThreeExterior(g,q,b);
  if (!teach) {
    sign(g, '直梯    ←     →    直梯',0,2.76,h-.15,5.9,.64);
  }
  if(q.office) { officeExterior(g,q,b); addOffices(w,q,g); }
  else if (dorm) {
    furnishedDorm(w,q,g);
  } else if (food) {
    for (let i = 0; i < Math.floor((h * 2 - 5) / 17); i++) {
      const row = z - h + 12 + i * 17;
      if (i === 0) detail(w, x, y, row, '食堂');
      else for (let s of [-1, 1]) detail(w, x + s * 13, y, row, '食堂');
    }
  } else if (h >= 7) {
    const u = teach ? (b.classroomOffset ?? 18) : Math.min(a - 10, 13),
      v = teach ? 0 : Math.min(0, 10 - h);
    detail(w, x + u, y, z + v, '教室', 0, n);
    for (let s of [-1, 1]) {
      for (let offset of [-1, 1]) {
        const cz = v + offset * 3.66;
        box(g, stone, u + s * 8.65, 1.86, cz, 0.13, 3.72, 4.58);
        partition(u + s * 8.65, cz, 0.13, 4.58);
      }
      glaze(g,u,2,v+s*5.9,17.18,3.95,.08,{frame:iron,divisions:5});
      partition(u, v + s * 5.9, 17.18, 0.1);
      sign(g, '多媒体教室   101', u + s * 8.74, 2.97, v, 2.66, 0.45, 'white', '#214f69', (s * Math.PI) / 2);
    }
  }
  if (teach) {
    for (let j = 1; j <= 2; j++) {
      let level = j * 4;
      for (let s of [-1, 1]) {
        // Two offset flights share a landing, leaving a full-height opening above each run.
        const left = -1.55,
          right = 4.65;
        const edge = s < 0 ? left : right;
          slab(g,q,stone,Math.min(s*a,edge),-10,Math.max(s*a,edge),10,level);

      }
      box(g, stone, 1.55, level - 0.13, 6, 6.2, 0.26, 8);
      box(g, stone, 1.55, level - 0.13, -8, 6.2, 0.26, 4);
      if (j === 2) box(g, stone, 0, level - 0.13, -2, 3.1, 0.26, 8);
      const dir = j === 1 ? 1 : -1,
        sx = j === 1 ? 0 : 3.1;
      for (let k = 0; k < 24; k++) {
        const f = -2 + dir * (-4 + (k + 0.5) / 3);
        box(g, 0xc9baa6, sx, level - 4 + (k + 0.5) / 6, f, 3.1, 0.17, 0.35);
        box(g, 0x987754, sx, level - 4 + (k + 1) / 6, f - dir * 0.14, 3.04, 0.012, 0.045);
        if (k % 3 === 0)
          for (let side of [-1, 1])
            box(g, iron, sx + side * 1.48, level - 3.46 + k / 6, f, 0.045, 1.06, 0.045);
      }
      for (let side of [-1, 1])
        box(g, iron, sx + side * 1.48, level - 0.94, -2, 0.08, 0.08, 8.94).rotation.x = -dir * Math.atan(0.5);
      sign(
        g,
        j === 1 ? '2F   空中连廊   ·   右转上三楼' : '3F   空中连廊',
        sx,
        level + 1.94,
        dir === 1 ? 9.8 : -9.8,
        5,
        0.65,
        'white',
        '#155563',
        dir === 1 ? Math.PI : 0,
      );
      detail(w, x + (b.classroomOffset ?? 18), y + level, z, '教室', 0, n);
    }
  }
  bake(g);
  w.chunks.push([g, x, z, 410]);
}
export function vertical(w) {
  academicBridges(w);
  renderQianDormLinks(w,entrance);
  libraryInterior(w);
}
export function libraryInterior(w) {
  const { floors, step } = librarySpec;
  const g = group(w.scene),
    x = -161,
    z = 79;
  // Game estimate: retain the north frontage and make the centre opening distinct
  // from the west entry. Build wall meshes and colliders from the same cuts.
  const libDoors=[
    {name:'北侧西门（示意）',at:-18,half:1.74},
    {name:'正门',at:0,half:4.35},
  ];
  let from=-48;
  const wallTo=(end)=>{
    const width=end-from;
    if(width>.01){
      // Preserve the sliding doors but remove the pane across the visible stair recess.
      const a=x+from,b=x+end,r=libraryNorthWell;
      for(const [l,h] of [[a,Math.min(b,r.l)],[Math.max(a,r.r),b]]){
        if(h-l<=.01)continue;
        const u=(l+h)/2;
        pane(g,u,1.98,53,h-l,.1);
        w.block(u,53,h-l,.18,4.1,-.3);
      }
    }
  };
  for(const d of libDoors){
    wallTo(d.at-d.half);
    from=d.at+d.half;
    const u=x+d.at;
    entrance(w,g,u,53,'开元图书馆',false,{...d,face:'N'});
    w.block(u,53,2*d.half,.17,4.4,3.22);
    if(d.at) w.routes.push({x:u,z:49,name:'图书馆 · '+d.name});
  }
  wallTo(48);
  // The drum at (-90,65) meets the north plane at x=-96.18, not -102.5.
  // Close the entire return, including the slab edges and the 5F setback.
  const left=libraryNorthWell.r,right=-90-Math.sqrt(13.5**2-12**2)+.32;
  const span=right-left,mid=(left+right)/2;
  w.block(mid,53,span,.18,step*floors);
  for(let i=0;i<floors;i++){
    const base=i*step;
    box(g,0x204456,mid,base+step/2,53,span,step,.13);
    glaze(g,mid,base+step/2,52.89,span,step,.07,{frame:iron,divisions:4,bar:.094});
    box(g,iron,mid,base+.08,52.82,span,.16,.18);
    box(g,iron,mid,base+3.43,52.83,span,.07,.11);
  }
  box(g,iron,mid,step*floors,52.82,span,.16,.18);
  w.block(-79, 83, 2, 8);
  w.routes.push({ x, z: 47, name: '图书馆正门' });
  for (let s of [-1, 1]) {
    box(g, iron, x + s * 7, 1.05, 58, 1.6, 2.1, 0.86);
    sign(g, '自助借还', x + s * 7, 1.6, 57.54, 1.42, 0.55);
  }
  const lobby = group(w.scene, x, 0, 65);
  for (let s of [-1, 1]) {
    const u = s * 8.2;
    box(lobby, wood, u, 0.58, 0, 7.3, 1.16, 1.44);
    box(lobby, stone, u, 1.19, 0, 7.6, 0.12, 1.6);
    for (let j = -16; j <= 16; j++) box(lobby, 0x845938, u + j * 0.22, 0.59, -0.74, 0.055, 1.09, 0.04);
    for (let i of [-1, 1]) {
      box(lobby, iron, u + i * 2, 1.47, 0, 0.08, 0.46, 0.06);
      box(lobby, iron, u + i * 2, 1.74, 0, 0.92, 0.54, 0.11);
      box(lobby, 0x497891, u + i * 2, 1.74, -0.062, 0.84, 0.47, 0.02);
      box(lobby, lamp, u + i * 2, step - 0.42, 0, 3, 0.075, 0.25);
    }
    for (let i of [-1, 1]) box(lobby, iron, u + i * 2.25, 3.72, -0.6, 0.03, 1.12, 0.03);
    sign(
      lobby,
      s < 0 ? '读者服务  /  SERVICE' : '借阅咨询  /  INFO',
      u,
      3.1,
      -0.64,
      5.6,
      0.82,
      'white',
      '#176369',
    );
    box(lobby, iron, s * 4.65, 1.32, 5.6, 1.38, 2.64, 0.24);
    for (let i = 0; i < floors; i++)
      sign(
        lobby,
        i + 1 + 'F  ' + libraryFloors[i].label,
        s * 4.65,
        0.59 + i * 0.425,
        5.46,
        1.28,
        0.39,
        '#ffefcd',
        '#264755',
      );
  }
  bake(lobby);
  lobby.userData.floor = 0;
  w.chunks.push([lobby, x, 65, 76]);
  let cab = group(w.scene, x, 0, z),
    doors = [];
  box(cab, 0x858b93, 0, -0.14, 0, 5, 0.28, 5);
  box(cab, stone, 0, 4.4, 0, 5, 0.2, 5);
  box(cab, iron, 0, 2.2, 2.5, 5, 4.4, 0.1);
  for (let s of [-1, 1]) box(cab, 0x9da6a9, 2.48 * s, 2.2, 0, 0.1, 4.4, 5);
  box(cab, 0xc2b69f, 0, 2.15, 2.4, 4.8, 4.26, 0.06);
  for (let i = -2; i <= 2; i++) box(cab, iron, i * 0.94, 2.15, 2.34, 0.024, 4.26, 0.042);
  for (let s of [-1, 1]) {
    box(cab, 0xe1d4b7, 2.35 * s, 1, 0, 0.12, 0.1, 4.6);
    box(cab, 0xfff7da, 1.4 * s, 4.23, 0, 0.3, 0.08, 4.8);
  }
  box(cab, iron, -1.57, 1.55, 2.29, 0.7, 1.76, 0.1);
  const displays = [];
  for (let i = 0; i < floors; i++) {
    sign(cab, String(i + 1), -1.57, 0.98 + i * 0.25, 2.22, 0.22, 0.21, '#f9f4ca', '#566470');
    displays.push(sign(cab, i + 1 + ' F', -1.57, 2.23, 2.21, 0.58, 0.29, '#fff19a', '#112135'));
  }
  w.anim.push(() =>
    displays.forEach((display, i) => (display.visible = i === Math.round(cab.position.y / step))),
  );
  for (let i = 0; i < floors; i++) {
    let Y = i * step;
    for (let s of [-1, 1]) {
      const outer = s < 0 ? -205 : -78,
        inner = x + s * 2.5;
      if(s>0&&i>0){
        const r=libraryNorthWell, floorNorth=53.5, floorSouth=172.5;
        for(const [a,b,z0,z1] of [[inner,r.l,floorNorth,floorSouth],[r.r,outer,floorNorth,floorSouth],
          [r.l,r.r,i===1?r.s:130,floorSouth]]){
          box(g,stone,(a+b)/2,Y-.16,(z0+z1)/2,b-a,.32,z1-z0);
        }
      }else box(g, stone, (outer + inner) / 2, Y - 0.16, 113, Math.abs(outer - inner), 0.32, 119);
      if (i === 0) pane(g, s < 0 ? -205 : -79, 1.97, 113, 0.09, 119);
      box(g, iron, x + s * 2.58, Y + step / 2, z, 0.12, step, 5.4);
      let door = box(w.scene, 0xb2bfc5, x + s * 1.25, Y + 2, z - 2.5, 2.5, 4, 0.15);
      doors.push({ door, s, i });
    }
    box(g, stone, x, Y - 0.16, 65, 5, 0.32, 23);
    box(g, stone, x, Y - 0.16, 127, 5, 0.32, 91);
    box(g, iron, x, Y + step / 2, z + 2.6, 5, step, 0.14);
    sign(g, i + 1 + ' F', x, Y + 4.1, z - 2.63, 1.45, 0.29);
    sign(g, '▲ ▼', x + 3, Y + 1.4, z - 2.62, 0.65, 0.42);
    for (let k of [-195, -175, -148, -126])
      for (let t of [59, 85, 110, 135, 160]) {
        if(k===-126&&t<130&&(i>0||t<libraryNorthWell.s))continue;
        box(g, stone, k, Y + step / 2, t, 0.66, step, 0.66);
        box(g, 0xfffce6, k + 3, Y + step - 0.42, t, 5, 0.095, 0.36);
      }
    for(const [u,v] of readingRooms[i]){
      detail(w,u,Y,v,'书库');
      w.chunks.at(-1)[0].userData.floor=Y;
    }
  }
  bake(g);
  w.chunks.push([g, x, z, 362]);
  const south=group(w.scene,-142,.24,173,Math.PI);
  entrance(w,south,0,0,'开元图书馆',false,{name:'南门',at:0,half:4.4,face:'S'});
  w.chunks.push([bake(south),-142,173,150]);
  const q={ x:-142,z:113,a:65,b:60,n:'图书馆',y:0,heightAt:p=>p.x>-133.8&&p.x< -105.8&&p.z<130&&p.y>3.9?25:step };
  w.zones.push(q);
  const lift=w.lift=register(w,q,cab,x,z,2.5,2.5,Array.from({length:floors},(_,i)=>i*step));
  libraryFeatures(w,lift);
  w.block(x,53,6,.19,24,3.6);
  w.anim.push((px, pz) => {
    const near = Math.abs(w.eye - lift.y) < 8;
    cab.visible = near && Math.abs(px - x) < 90 && Math.abs(pz - z) < 90;
    for (let { door, s, i } of doors) {
      door.visible = Math.abs(w.eye - i * step) < 8 && Math.abs(px - x) < 105 && Math.abs(pz - z) < 105;
      door.position.x = x + s * (1.25 + (Math.abs(lift.y - i * step) < 0.02 ? lift.open * 2.45 : 0));
    }
  });
}
export function floor(w,p,x,z){
  const m=w.masonry,dy=m?.offset(x,z)||0;
  let y=rawFloor(w,dy?{...p,y:p.y+dy}:p,x,z);
  if(!m)return y;
  const base=w.land(x,z);
  if(dy&&y>base)y=Math.max(base,y-dy);
  for(let i=0;i<12&&y>base+.025&&m.cutAt(x,y,z);i++){
    const below=rawFloor(w,{...p,y:y+dy-3.05},x,z)-dy;
    y=below<y-.35?Math.max(below,base):base;
  }
  return y;
}
function rawFloor(w, p, x, z) {
  if(w.frozen){
    const level=w.lake(x,z);
    if(level!=null&&w.deck(x,z,p.y)==null)return Math.max(level,w.land(x,z));
  }
  if(w.masonry?.collapsed(x,z))return w.bridgeHeight(x,z,p.y);
  for(const d of w.jingDecks??[]){
    if(Math.abs(x-d.x)<1.61&&z>=d.z-.42&&z<=d.z+d.depth&&p.y>=d.y-.42&&p.y<d.y+3.6)return d.y;
  }
  const jia=w.jiaLanding;
  if(jia&&Math.abs(x-jia.x)<1.56&&z>=jia.z-.42&&z<=jia.z+2.55&&p.y>=jia.y-.42&&p.y<jia.y+3.6)return jia.y;
  for(const d of w.westDecks??[]){
    if(x>=d.x-4.1&&x<=d.x+.45&&Math.abs(z-d.z)<1.92&&p.y>=d.y-.4&&p.y<d.y+3.6)return d.y;
  }
  const parking = w.parkingAt?.(x,z,p.y);
  if (parking) return parking.floor;
  const north=libraryNorthGround(p,x,z);
  if(north!=null) return north;
  const south=librarySouthGround(p,x,z);
  if(south!=null) return south;
  const market=w.marketFloor(p,x,z);
  if(market!=null) return market;
  if(w.jiaGalleries&&Math.abs(z-w.jiaGalleries[0].z)<3)for(const d of w.jiaGalleries)
    if(z>=d.z-.22&&z<=d.z+2.34&&Math.abs(x-d.x)<6.46&&p.y>=d.y-.41&&p.y<d.y+2.58)return d.y;
  for(const area of [w.artsYard,w.artsPorch])if(area&&Math.abs(x-area.x)<area.a+.01&&Math.abs(z-area.z)<area.depth+.01)return area.y;
  const qian=qianLinkFloor(w,p,x,z);
  if(qian!=null) return qian;
  const forecourtDeck=farmPortalFloor(w,p,x,z);
  if(forecourtDeck!=null) return forecourtDeck;
  const stairs=approachFloor(w,p,x,z);
  if(stairs!=null) return stairs;
  const q = w.zones.find((q) => q.contains ? q.contains(x, z) : Math.abs(x - q.x) < q.a && Math.abs(z - q.z) < q.b);
  const car=q?.lifts?.find(L=>L.inside({x,z}));
  if(car) return car.y;
  if (q?.floorAt) return q.floorAt(p, x, z);
  if (q?.n === '图书馆') {
    return w.lift.levels[w.lift.index(p.y)];
  }
  if (q?.n.startsWith('公教')) {
    let u = x - q.x,
      v = z - q.z,
      h = p.y - q.y;
    if (v >= -6 && v <= 2) {
      const t = (v + 6) / 2;
      if (Math.abs(u) < 1.55 && h < 6) return q.y + t;
      if (Math.abs(u - 3.1) < 1.55 && h > 2.5) return q.y + 8 - t;
    }
    if(q.atrium && Math.abs(u-q.atrium.u)<q.atrium.a && Math.abs(v-q.atrium.v)<q.atrium.b) return q.y;
    return q.y + clamp(Math.floor((h + 1.6) / 4), 0, q.levels-1) * 4;
  }
  const deck=academicBridgeFloor(w,p,x,z);
  if(deck!=null) return deck;
  let h = w.bridgeHeight(x, z, p.y);
  for (let [u, v, a, b, k] of w.steps) if (Math.abs(u - x) < a && Math.abs(v - z) < b) return h + k;
  return h;
}
