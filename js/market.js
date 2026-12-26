import { bakeFrontage, panel } from './campus-action.js';
import { T, group, box, cyl, sign, bake, tile, rod, clamp } from './kit.js';
import { bell } from './sound.js';
import { station } from './venues.js';
const cream = 0xfff5d9,
  iron = 0x273c49,
  wood = 0xad7443;
const colors = ['#286459', '#9b262c', '#cb6525', '#30456a', '#934630', '#257483', '#b7404c'];
const glow=new T.MeshBasicMaterial({color:0xfff0c1});
const storefrontGlass=new T.MeshLambertMaterial({color:0x86b1be,transparent:true,opacity:.29,depthWrite:false});

// A recessed storefront has a genuine central walk-through, an open glazed
// door, and sealed side panels. Fixtures and merchandise remain behind it.
function glassEntry(g,width,z=0,opening=1.32) {
  const half=width/2, gap=Math.min(opening,width-.46);
  const wing=(width-gap)/2;
  for(const s of [-1,1]){
    box(g,iron,half*s,1.51,z,.105,3.02,.19);
    panel(box(g,storefrontGlass,s*(gap/2+wing/2),1.38,z,Math.max(.12,wing-.08),2.66,.046),'窗玻璃');
    box(g,iron,s*gap/2,1.36,z,.047,2.72,.074);
    box(g,iron,s*(gap/2+wing/2),.31,z,Math.max(.12,wing-.08),.06,.105);
    const leaf=group(g,s*(gap*.5+.025),0,z+.06,-s*.99);
    panel(box(leaf,storefrontGlass,-s*.25,1.38,.01,.5,2.56,.044),'窗玻璃');
    for(const k of [-1,1]) box(leaf,iron,-s*.25+k*.245,1.38,0,.037,2.59,.06);
    box(leaf,0xc49e65,-s*.45,1.21,-.054,.045,.24,.032);
  }
  box(g,iron,0,2.79,z,width,.12,.16);
  return gap;
}
function stop(w, p, x, y, z, yaw = 0) {
  const name = p.name,
    shop = /菜鸟|快递|驿站/.test(name) ? '取件' : name + ' · 打卡';
  const offer = /蜜雪冰城/.test(name)
    ? ['冰鲜柠檬水', 4]
    : /必胜客/.test(name)
      ? ['披萨', 18]
      : /肯德基/.test(name)
        ? ['炸鸡', 12]
        : p.zone === 'tea'
          ? ['美子の茶', 6]
          : null;
  w.stops.push({
    x,
    y,
    z,
    name,
    poi: p,
    yaw,
    shop: offer ? name + ' · ' + offer[0] : shop,
    price: offer?.[1] ?? 0,
    enter: offer
      ? null
      : () => {
          bell();
          w.message(shop === '取件' ? name + ' · 已取件' : name + ' · 打卡成功');
        },
  });
}
// Fit the shop signs to each frontage in surveyed order, retaining the untouched map pins.
function space(list, lo, hi, gap, key) {
  list.sort((a, b) => a[key] - b[key]);
  if (!list.length) return;
  const step = Math.min(gap, (hi - lo) / Math.max(1, list.length - 1));
  const pools = [];
  for (let i = 0; i < list.length; i++) {
    pools.push({ v: list[i][key] - step * i, n: 1 });
    while (pools.length > 1 && pools.at(-2).v > pools.at(-1).v) {
      const b = pools.pop(),
        a = pools.at(-1);
      a.v = (a.v * a.n + b.v * b.n) / (a.n + b.n);
      a.n += b.n;
    }
  }
  let i = 0;
  for (let a of pools)
    for (let k = 0; k < a.n; k++) {
      list[i].slot = clamp(a.v, lo, hi - step * (list.length - 1)) + step * i;
      i++;
    }
  return step;
}
function front(g, p, width, i, street = false) {
  const name = p.name.split(/[（(]/)[0] || p.name,
    c = /蜜雪|肯德基|必胜客/.test(name)
      ? '#bf202c'
      : /库迪/.test(name)
        ? '#bd352c'
        : /瑞幸|菜鸟/.test(name)
          ? '#174da1'
          : colors[i % colors.length];
  const food = p.type.startsWith('05'),
    parcel = /快递|驿站|菜鸟/.test(name);
  box(g, iron, 0, 1.55, 0.63, width, 3.1, 0.23);
  panel(box(g, food ? 0x93613a : 0x345669, 0, 1.48, 0.47, width - 0.22, 2.45, 0.08),'饰面板');
  for (let s of [-1, 1]) box(g, cream, s * (width / 2 - 0.075), 1.5, 0.22, 0.12, 3, 0.59);
  box(g, wood, 0, 0.52, 0, width - 0.18, 1.04, 0.78);
  box(g, cream, 0, 1.06, 0, width - 0.08, 0.07, 0.86);
  panel(sign(g, name, 0, 2.79, -0.18, width - 0.04, 0.78, 'white', c),'店招');
  box(g, glow, 0, 2.36, 0, width - 0.22, 0.055, 0.38);
  if (!street) {
    const drink = /咖啡|鲜茶|蜜雪|益禾堂|幸运咖/.test(name);
    const label = parcel ? '扫码取件' : drink ? '点单   /   取餐' : food ? '取餐窗口' : '服务台';
    sign(g, label, 0, 0.72, -0.404, 1.8, 0.34, 'white', c);
    box(g, iron, width * 0.31, 1.3, -0.09, 0.065, 0.43, 0.09);
    box(g, iron, width * 0.31, 1.54, -0.09, 0.54, 0.36, 0.075).rotation.x = -0.16;
    box(g, 0x91c3c6, width * 0.31, 1.54, -0.135, 0.48, 0.29, 0.02).rotation.x = -0.16;
    for (let s of [-1, 1]) {
      for (let n = 0; n < 5; n++)
        box(g, 0x805138, s * (width * 0.5 - 0.18 - 0.11 * n), 0.52, -0.395, 0.042, 0.94, 0.045);
    }
    if (drink) {
      box(g, 0xb7bdbc, -width * 0.31, 1.47, 0.05, 0.98, 0.73, 0.56);
      box(g, iron, -width * 0.31, 1.4, -0.248, 0.84, 0.45, 0.06);
      for (let s of [-1, 1]) {
        const t = -width * 0.31 + s * 0.205;
        cyl(g, 0x573224, t, 1.948, 0.08, 0.147, 0.24, 10);
        cyl(g, 0xc7c7c7, t, 1.583, -0.318, 0.045, 0.125, 8);
        cyl(g, cream, t, 1.257, -0.31, 0.096, 0.163, 10);
      }
      for (let k = -1; k <= 1; k++) {
        box(g, iron, k * 0.96, 2, 0.277, 0.94, 0.57, 0.074);
        sign(g, ['鲜萃', '手作', '冷饮'][k + 1], k * 0.96, 2, 0.226, 0.85, 0.43, '#603b2a', '#ffeac4');
      }
    } else {
      for (let j = 0; j < 2; j++) {
        box(g, iron, 0, 1.79 + j * 0.28, 0.23, width - 0.42, 0.037, 0.41);
        for (let i = -5; i <= 5; i++)
          box(
            g,
            parcel ? 0xc79861 : [0xdeab56, 0xce654b, 0x628a85, cream][(i + 5 + j) % 4],
            i * width * 0.075,
            1.925 + j * 0.28,
            0.19,
            width * 0.064,
            0.214,
            0.27,
          );
      }
    }
  }
  if (street) {
    box(g, i % 2 ? 0xc7b499 : 0xc0beb3, 0, 4.7, 2.1, width, 3.1, 4);
    for (const s of [-1, 1]) box(g, 0x405762, s * width * 0.235, 4.71, 0.03, width * 0.38, 1.74, 0.12);
    for (let j = 0; j < 8; j++)
      box(
        g,
        j % 2 ? cream : c,
        width * ((j + 0.5) / 8 - 0.5),
        2.23,
        -0.46,
        width / 8 + 0.01,
        0.065,
        1.21,
      ).rotation.x=-0.15;
  }
  for (let k = -1; k <= 1; k++) {
    if (food) {
      cyl(g, cream, k * 0.35, 1.25, -0.17, 0.118, 0.29, 8);
      cyl(g, c, k * 0.35, 1.32, -0.17, 0.125, 0.052, 8);
    } else
      for (let j = 0; j < 2; j++) {
        box(
          g,
          parcel ? 0xbd8656 : [0x77b9ae, 0xe99e52, 0xca5247][k + 1],
          k * 0.63,
          1.26 + j * 0.34,
          0.02,
          0.56,
          0.31,
          0.42,
        );
        box(g, cream, k * 0.63, 1.28 + j * 0.34, -0.2, 0.22, 0.12, 0.02);
      }
  }
}
// Sample ten named places from the existing POI snapshot. Brand/public
// confirmations are recorded separately; the model is not an operating-hours claim.
const features=[
  [/^1点点\(龙祥街/, '咖啡茶饮', true], [/^蜜雪冰城\(龙祥街1店/, '饮品', false],
  [/^古茗\(洛阳龙祥街/, '饮品', false], [/^茶百道\(洛阳龙祥商业街/, '饮品', false],
  [/^霸王茶姬\(河南洛阳龙祥街/, '饮品', false], [/^二胖擀面皮/, '小吃', false],
  [/^马玉涛麻辣烫\(熙育路/, '小吃', false], [/^库迪咖啡\(洛阳龙翔商业街/, '咖啡', false],
  [/^味乐门鸡蛋灌饼/, '小吃', false], [/^周黑鸭\(龙祥商业街/, '小吃', false],
];
function street(w) {
  const angle = Math.atan(0.403),
    c = Math.cos(angle),
    s = Math.sin(angle);
  const loc = (u, v) => [-525 + c * u + s * v, 64 - s * u + c * v];
  const shops = w.pois
    .filter((p) => p.zone === 'street')
    .map((p) => ({ p, u: (p.x + 525) * c - (p.z - 64) * s, v: (p.x + 525) * s + (p.z - 64) * c }));
  const featured=w.longxiangFeatures=[];
  const g = group(w.scene, -525, 0, 64, angle);
  // End the street texture under the gate apron instead of above its asphalt.
  tile(g, 0xc9b69d, 0, 0.034, -181, 36, 382, 4);
  tile(g, 0x515965, 0, 0.048, -181, 12, 382, 3);
  for (let i = 1; i < 54; i++) box(g, cream, 0, 0.062, 5 - i * 7, 0.12, 0.012, 3);
  for (let side of [-1, 1]) {
    const row = shops.filter((a) => (a.u < 0 ? -1 : 1) === side);
    // Narrow only the packed stretches, avoiding lateral jumps across the road.
    const pitch = space(row, -368, 1, 3.24, 'v');
    for (let i = 0; i < row.length; i++) {
      const gap = Math.min(row[i].slot - (row[i - 1]?.slot ?? -375), (row[i + 1]?.slot ?? 7) - row[i].slot);
      row[i].width = clamp(gap, pitch, 5.1);
    }
    box(g, 0xbfae9c, side * 16, 3, -184, 7, 6, 374);
    // Recessed residential bays fill the gaps between the mapped storefronts.
    for (let j = 0; j < 62; j++) {
      const v = -3 - j * 6;
      const bay = group(g, side * 12.46, 0, v, (side * Math.PI) / 2);
      const [bx, bz] = loc(side * 13.65, v);
      w.block(bx, bz, 2.28, 6.15);
      box(bay, 0x8f765f, 0, 6, 0, 6, 0.27, 1.3);
      for (let k of [-1, 1]) {
        box(bay, 0x476071, k * 1.36, 4.52, -0.08, 2.02, 1.79, 0.09);
        box(bay, cream, k * 1.36, 4.52, -0.14, 0.055, 1.79, 0.05);
        box(bay, cream, k * 1.36, 3.62, -0.19, 2.24, 0.11, 0.35);
      }
      if (row.some((shop) => Math.abs(shop.slot - v) < 4.8)) continue;
      box(bay, iron, 0, 1.49, -0.05, 5.2, 2.98, 0.16);
      for (let k of [-1, 1]) {
        box(bay, 0x64828b, 1.24 * k, 1.45, -0.18, 2.35, 2.76, 0.08);
        box(bay, cream, 0.29 * k, 1.32, -0.26, 0.04, 0.68, 0.05);
      }
      box(bay, 0x683828, 0, 3.04, -0.47, 5.48, 0.18, 1.5);
      for (let k of [-1, 1]) {
        cyl(bay, 0xc83d24, k * 1.85, 2.56, -0.99, 0.24, 0.59, 10);
        box(bay, 0xe9a738, k * 1.85, 2.06, -0.99, 0.064, 0.43, 0.06);
      }

    }
    for (let i = 0; i < row.length; i += 8) {
      const batch = group(w.scene, -525, 0, 64, angle);
      for (let j = i; j < Math.min(i + 8, row.length); j++) {
        const { p, slot, width } = row[j],
          object = group(batch, side * 11, 0, slot, (side * Math.PI) / 2);
        const span=width-.03,face=side*11,rotation=angle+side*Math.PI/2;
        front(object,p,span,j,true);
        const gap=glassEntry(object,span,-1.63,1.72);
        box(object,0xd2c4a4,0,.022,-.62,span,.04,1.95);
        box(object,0xd4cab8,0,3.053,-.66,span,.12,1.84);
        const [x,z]=loc(face+side*.2,slot),[u,v]=loc(face-side*1.18,slot);
        w.oriented(x,z,rotation,span,1.03);
        for(const k of [-1,1]){
          const W=(span-gap)/2, off=k*(gap/2+W/2);
          const [ax,az]=loc(face-side*1.63,slot-side*off);
          w.oriented(ax,az,rotation,W,.085);
        }
        stop(w, p, u, 0, v, angle + (side * Math.PI) / 2);
        const checked=features.find(([pattern])=>pattern.test(p.name));
        if(checked){
          const name=p.name.split('(')[0], what=checked[1], brand=checked[2];
          const point=station(w,u,0,v,name+' · '+what,'streetretail',
            {site:'龙翔商业街',label:p.name,what,radius:1.62});
          w.stops.at(-1).service=point;
          featured.push(point);
          sign(object,brand?'品牌官网／地图收录':'地图收录',0,2.08,-.43,
            Math.min(width-.16,3.6),.31,'#fff4c5','#59604a');
        }
      }
      bakeFrontage(w,batch);
      w.chunks.push([batch, ...loc(side * 11, row[i].slot + 13), 112]);
    }
    for (let j = 0; j < 19; j++) {
      cyl(g, iron, side * 6.35, 2.3, -j * 20, 0.063, 4.6, 7);
      box(g, glow, side * 6.35, 4.55, -j * 20, 1.42, 0.12, 0.36);
      if (j % 3 === 0)
        sign(g, '龙翔商业街', side * 6.35, 3.21, -j * 20 + 0.09, 2.2, 0.54, 'white', '#aa352d', 0);
    }
  }
  bake(g);
  w.chunks.push([g, -590, -105, 390]);
  const approach = group(w.scene, -525, 0, 95);
  // The continuous plaza apron in district.js owns the surface up to 龙翔街.
  for (let s of [-1, 1]) {
    box(approach, iron, s * 7.35, 2.85, -21, 0.27, 5.7, 0.27);
    for (let j = 0; j < 4; j++) cyl(approach, 0xce4424, s * (6.7 - j * 0.84), 4.63, -21, 0.22, 0.55, 10);
  }
  box(approach, 0x733122, 0, 5.7, -21, 15.6, 0.45, 0.75);
  sign(approach, '龙 翔 商 业 街', 0, 5.65, -20.53, 7.2, 1.26, '#ffedbd', '#922c20', 0);
  sign(approach, '龙翔街   LONGXIANG ST', -8, 3, -12, 5, 0.78, 'white', '#145d88', 0);
  box(approach, iron, -8, 1.5, -12, 0.1, 3, 0.1);
  bake(approach);
  w.chunks.push([approach, -525, 95, 192]);
  w.roads.push({ guideOnly:true, w: 12, pts: [[-525, 120], [-525, 64], loc(0, -369)] });
}
// Player-confirmed relative arrangement, not measured entrances or surveyed interiors.
const eastBays = [
  {name:'沿途考研',x:580.47,w:4.5,side:-1,kind:'checkin',color:'#475e49'},
  {name:'库迪咖啡',x:585.44,w:4.5,side:-1,kind:'streetretail',color:'#b13242'},
  {name:'京东快递驿站',x:590.41,w:4.5,side:-1,kind:'parcelpoint',color:'#ad283a'},
  {name:'菜鸟驿站',label:'西间',x:582.85,w:6.48,side:1,kind:'parcelpoint',color:'#235982'},
  {name:'菜鸟驿站',label:'东间',x:589.85,w:6.48,side:1,kind:'parcelpoint',color:'#235982'},
];

// Game layout from the marked screenshot: across the road due south of the
// canteen. X goes east, Z goes south; the exact metre offsets are estimates.
export function marketLayout(w) {
  const canteen=w.buildings.find(b=>b.name==='乾园餐厅');
  const eastWall=canteen.rect[2];
  const dx=Math.round(eastWall)-610, X=x=>x+dx, shifted=([x,z])=>[X(x),z];
  // The marked west-side pair shares a wall: rear face of the tea shop
  // meets the north face of the above-ground stair parapet without a gap.
  const southX=527,southBackZ=923,teaDepth=6.35;
  const tea={cx:X(southX),z:southBackZ-.175/2-.16/2-teaDepth,depth:teaDepth};
  const y=w.marketY=w.land(tea.cx,925);
  const floor=y-4.32;
  const rooms=[
    [513,918,594,932], // east-west arcade beneath the lawn
    [585,918,614.7,924], // east end feeds the eastern stair
    [572,912,578,919], // north spur turns west for the original stair
    [550,912,558,918], // recessed eyewear shop
    ...eastBays.map(({x,w,side})=>[x-w/2,side<0?913.15:932,x+w/2,side<0?918:936.85]),
  ].map(([l,f,r,d])=>[X(l),f,X(r),d]);
  const flights=[
    // South: west end, directly joined to the tea shop. East: the other lawn corner.
    {id:'南门',half:4.5,bottom:[southX,southBackZ],top:[southX,931],mouth:[southX,931],outside:[southX,933.65],yaw:Math.PI},
    {id:'东侧门',half:3.5,bottom:[610.5,924],top:[610.5,932],mouth:[610.5,932],outside:[610.5,934.3],yaw:Math.PI},
    {id:'北门',bottom:[572,915],top:[560,915],mouth:[557.5,912],outside:[557.5,909.65],yaw:0},
  ];
  for(const d of flights) {
    for(const key of ['bottom','top','mouth','outside']) d[key]=shifted(d[key]);
    const [x,z]=d.bottom,[a,b]=d.top;
    d.run=Math.hypot(a-x,b-z);
    d.dx=(a-x)/d.run; d.dz=(b-z)/d.run;
    d.half??=3;
    const wideX=Math.abs(d.dz)*d.half, wideZ=Math.abs(d.dx)*d.half;
    d.rect=[Math.min(x,a)-wideX, Math.min(z,b)-wideZ,
      Math.max(x,a)+wideX, Math.max(z,b)+wideZ];
  }
  const all=[...rooms,...flights.map(d=>d.rect)], blocks=[];
  const inside=([l,f,r,d],x,z)=>x>=l&&x<=r&&z>=f&&z<=d;
  const occupied=(x,z)=>all.some(r=>inside(r,x,z));
  const stair=(x,z)=>flights.find(d=>inside(d.rect,x,z));
  w.market={y,floor,rooms,flights,all,blocks,inside,occupied,stair,dx,X,tea,parcels:[],eastShops:[],sourcePin:new Map(),
    paths:[
      [[514,922],[610.5,922],[610.5,932]],
      [[southX,931],[southX,922]],
      [[575,922],[575,915],[557.5,915],[557.5,912]],
    ].map(path=>path.map(shifted))};
  w.entry=(x,z)=>!!stair(x,z);
  w.arcade=(x,z,r=0)=>occupied(x,z)&&(!r||(
    occupied(x+r,z)&&occupied(x-r,z)&&occupied(x,z+r)&&occupied(x,z-r)&&
    occupied(x+r*.707,z+r*.707)&&occupied(x-r*.707,z+r*.707)&&
    occupied(x+r*.707,z-r*.707)&&occupied(x-r*.707,z-r*.707)));
  w.below=p=>p.y<y-1.08 && p.y>=floor-.7 && occupied(p.x,p.z);
  w.marketFloor=(p,x,z)=>{
    const d=stair(x,z);
    if(d) {
      const t=(x-d.bottom[0])*d.dx+(z-d.bottom[1])*d.dz;
      return floor+.18*clamp(Math.ceil(24*t/d.run-1e-6),0,24);
    }
    return w.below(p)&&occupied(x,z) ? floor : null;
  };
  w.marketBlocked=(x,z,r)=>!w.arcade(x,z,r)||
    blocks.some(([l,f,a,b])=>x+r>l&&x-r<a&&z+r>f&&z-r<b);
}

function eyewear(w,g,p) {
  const {floor,y,blocks,X}=w.market;
  const room=group(g,X(554),floor-y,918,Math.PI);
  const metal=0x315258, glass=0x90b4be;
  // Leave a centered route from the aisle to the counter; case fronts and
  // collision use matching dimensions. Here local +Z extends north.
  box(room,0xeaddbe,0,.012,2.9,7.65,.024,5.8);
  for(const s of [-1,1]){
    box(room,metal,s*3.69,1.55,0,.35,3.1,.35);
    box(room,0x335b5b,s*2.33,1.08,2.2,1.8,2.16,1.4);
    box(room,glass,s*2.33,1.86,1.47,1.76,.8,.07);
    for(let j=0;j<3;j++) for(let k=0;k<3;k++){
      const x=s*2.33+(k-1)*.48,Y=1.29+j*.26;
      for(let e of [-1,1]) box(room,[0xa37448,0x1d3b51,0xa14336][j],
        x+e*.073,Y,1.42,.11,.087,.034);
      box(room,0x8a7251,x,Y,1.42,.07,.032,.03);
    }
    blocks.push([X(554-s*2.33-.9),915.1,X(554-s*2.33+.9),916.5]);
  }
  box(room,metal,0,.57,4.63,5.26,1.14,.88);
  box(room,0xcdae74,0,1.17,4.63,5.36,.12,.94);
  blocks.push([X(551.32),912.91,X(556.68),913.84]);
  box(room,glow,0,3.52,3,4.51,.1,.23);
  const title='淘宝眼镜城';
  glassEntry(room,7.64,-.07,2.18);
  for(const s of [-1,1]) blocks.push([X(554+s*2.44-1.32),917.93,X(554+s*2.44+1.32),918.11]);
  sign(room,title,0,2.99,-.17,6.15,.78,'#fff3d0','#235b60');
  sign(room,'试镜（模拟） · 不验光',0,2.3,5.7,4.6,.61);
  const point=station(w,X(554),floor,914.82,title+' · 游戏试镜','optics',
    {site:'乾园地下商业街',radius:1.65});
  Object.assign(point,{lookNames:['圆框','方框','半框']});
  stop(w,p,X(554),floor,914.82,Math.PI);
  w.stops.at(-1).service=point;
  w.optics=point;
  w.routes.push({name:'乾园地下街 · 试镜体验',x:X(554),z:919.53,y:floor,yaw:Math.PI});
}

// Game dressing for the five recessed bays. The shop order follows the
// owner's notes. Shelf contents and fittings are original visual props.
// Keep every fixture on the existing counter or behind its collision line.
function furnishBay(g,{kind,w,color,label,name}){
  const accent=new T.Color(color).getHex(), span=w-.46;
  box(g,0xeee3cf,0,1.75,4.71,span,3.4,.08);
  box(g,accent,0,2.94,4.62,span,.53,.09);
  box(g,glow,0,2.65,4.55,span,.035,.13);
  box(g,accent,0,.59,2.966,w-.85,.74,.035);
  box(g,0xdac9ab,0,.17,2.965,w-.85,.055,.04);
  const title=label?name+' · '+label:name;
  sign(g,title,0,2.94,4.55,span-.18,.44,'#fffdf1',color);
  if(kind==='parcelpoint'){
    const cols=label?8:6, pitch=span/cols;
    for(let i=0;i<=cols;i+=2)box(g,iron,-span/2+i*pitch,1.47,4.32,.048,2.27,.53);
    for(let row=0;row<4;row++){
      const y=.45+row*.55;
      box(g,iron,0,y,4.32,span,.055,.58);
      for(let j=0;j<cols;j++){
        const k=j+row*5+(label==='东间'?3:label?0:5);
        if(k%7===0)continue;
        const x=(j+.5-cols/2)*pitch,h=.20+(k%4)*.067;
        box(g,[0xc69560,0xe1c08b,0xae7548,0xe7dbc5,0xb78a60][k%5],x,y+.03+h/2,4.29,pitch-.11,h,.415);
        box(g,0x966f48,x,y+.03+h/2,4.075,.053,h,.017);
        box(g,cream,x+.096,y+.024+h*.58,4.06,.132,.084,.012);
      }
    }
    for(const s of [-1,1]){
      box(g,0xd0a16e,s*.92,1.21,3.42,.52,.30,.38);
      box(g,cream,s*.92,1.368,3.42,.27,.012,.16);
    }
  }else if(kind==='streetretail'){
    sign(g,'浓缩咖啡    /    美式    /    拿铁',0,2.16,4.61,span-.12,.55,'#fff7dc','#283837');
    box(g,iron,.68,1.4,3.39,1.02,.66,.47);
    box(g,0xc6c9c7,.68,1.64,3.12,1.08,.22,.1);
    for(const u of [.47,.89]){
      cyl(g,0xa7afad,u,1.47,3.15,.075,.16);
      cyl(g,cream,u,1.17,3.13,.09,.21);
    }
    for(let i=0;i<3;i++){
      const u=-.54-i*.27;
      cyl(g,cream,u,1.23,3.33,.098,.33);
      for(let j=0;j<4;j++)cyl(g,accent,u,1.27+j*.044,3.33,.105,.018);
    }
  }else{
    for(let j=-1;j<=1;j++){
      box(g,wood,0,1.45+j*.57,4.39,span-.05,.045,.43);
      for(let i=0;i<18;i++){
        const h=.27+((i+2*j+4)%4)*.047;
        box(g,[0x496878,0xb17849,0xe5ce98,0x92594c,0x50745d][(i+j+5)%5],(i-8.5)*.205,1.48+j*.57+h/2,4.37,.18,h,.29);
      }
    }
    for(let i=0;i<3;i++)box(g,i===1?wood:cream,.79,1.1+i*.067,3.3,.53,.062,.35);
  }
}
function eastBay(w,g,d,poi) {
  const {floor,y,blocks,parcels,eastShops,X}=w.market;
  const x=X(d.x), z=d.side>0?932:918, yaw=d.side>0?0:Math.PI;
  const {w:width,kind,name,color,side}=d;
  const unit=group(g,x,floor-y,z,yaw);
  const gap=glassEntry(unit,width-.07,-.02,kind==='parcelpoint'?1.98:1.78);
  const wing=(width-gap)/2;
  for(const s of [-1,1]) {
    const u=x+s*(gap/2+wing/2);
    blocks.push([u-wing/2,z-.103,u+wing/2,z+.103]);
  }
  box(unit,0xeadcc4,0,.016,2.43,width-.06,.032,4.84);
  box(unit,0x415b59,0,1.02,3.34,width-.66,.08,.79);
  box(unit,kind==='parcelpoint'?0x52697b:0x895e4c,0,.51,3.34,width-.82,.99,.72);
  const cz=z+side*3.34;
  blocks.push([x-(width-.62)/2,cz-.405,x+(width-.62)/2,cz+.405]);
  box(unit,glow,0,3.54,2.38,width-.75,.068,.185);
  sign(unit,name,0,2.94,-.14,width-.15,.69,'#fff4db',color);
  sign(unit,d.label?d.label+' · 取件':kind==='parcelpoint'?'取件':kind==='streetretail'?'点单 / 取饮':'课程咨询',0,2.23,-.12,width-.52,.34,'#fff6de','#45534c');
  furnishBay(unit,d);
  const label=name+(d.label?' · '+d.label:'');
  const point=station(w,x,floor,z+side*1.68,label,
    kind,{site:'乾园地下商业街',radius:1.38,label,what:kind==='streetretail'?'咖啡':undefined});
  const source=poi??{name:label,type:kind==='parcelpoint'?'070500':'070000',zone:'underground'};
  stop(w,source,x,floor,point.z,yaw);
  w.stops.at(-1).service=point;
  if(kind==='parcelpoint') parcels.push(point);
  const no=/乾园商业街\s*(\d+)号/.exec(poi?.address||'')?.[1];
  if(no) {
    w.stops.at(-1).number=no;
    sign(unit,no+' 号',0,.59,2.934,1.05,.32,'#fff4d2','#3d5a56');
  }
  const door={x,z,y:floor,half:gap/2,yaw,label,point};
  eastShops.push(door);
  w.routes.push({name:'乾园地下街 · '+label,x,z:z-side*5.75,y:floor,yaw});
}

function teaFront(w) {
  const p=w.tea;
  if(!p) return;
  // The east-west frontage still faces north, with a clear footpath between
  // the frontage and the road. The southern stair is directly behind it.
  const {cx,z,depth}=w.market.tea,y=w.land(cx,z),doorU=-2.1,x=cx+doorU;
  const shop=group(w.scene,cx,y,z),a=8.8,b=depth;
  const col=0x35685d;
  const wall=(u,v,A,B,H=3.45)=>{
    box(shop,cream,u,H*.5,v,A,H,B);
    w.block(cx+u,z+v,A,B,y+H,y-.31);
  };
  box(shop,0xd2c8b2,0,-.04,b/2,a*2,.16,b);
  box(shop,col,0,3.51,b/2,a*2+.31,.23,b+.14);
  for(const s of [-1,1]) {
    wall(s*a,b/2,.17,b);
    box(shop,col,s*(a+.24),1.7,b/2,.40,3.41,b+.17);
  }
  wall(0,b,a*2,.16);
  const facadeWidth=5.2, halfGap=1.13;
  for(const [lo,hi] of [[-a,doorU-facadeWidth/2],[doorU+facadeWidth/2,a]]) {
    const width=hi-lo,m=(lo+hi)/2;
    // Each bay has an independent sill and pane. Retain the structural posts.
    const panes=Math.ceil(width/1.75), size=width/panes;
    for(let i=0;i<panes;i++){
      const u=lo+size*(i+.5);
      const sill=panel(box(shop,0xe3d7bc,u,.51,-.005,size-.056,1.02,.192),'外墙板');
      const glass=panel(box(shop,storefrontGlass,u,1.97,.005,size-.058,1.89,.055),'窗玻璃');
      w.block(cx+u,z,size,.20,y+3.45,y-.31);
      w.blocks.at(-1)[8]=[sill,glass];
    }
    box(shop,col,m,2.96,-.015,width,.14,.19);
    for(let i=0;i<=panes;i++){
      const u=lo+size*i;
      box(shop,col,u,1.46,-.03,.095,2.92,.116);
      w.block(cx+u,z,.095,.12,y+3.45,y-.31);
    }
  }
  glassEntry(group(shop,doorU,0,0),facadeWidth,0,2*halfGap);
  const wing=(facadeWidth-2*halfGap)/2;
  for(const s of [-1,1]) w.block(x+s*(halfGap+wing/2),z,wing,.13,y+2.79,y-.31);
  box(shop,col,0,3.2,-.29,a*2+.3,.64,.4);
  box(shop,0xe0c296,0,3.545,-.75,a*2+.43,.075,1.42);
  panel(sign(shop,'美 子 的 茶',0,3.2,-.51,8.8,.61,'#fff4d0','#225d53'),'店招');
  sign(shop,'北门 · 点单取饮',doorU,2.51,-.13,4.75,.34,'#f9efc6','#294d4c');
  box(shop,wood,doorU,.56,4.68,8.05,1.12,.87);
  box(shop,cream,doorU,1.14,4.68,8.22,.12,1.05);
  w.block(x,z+4.68,8.25,1.05,y+1.22,y-.31);
  for(let j=-6;j<=6;j++) {
    cyl(shop,j%2?cream:col,doorU+j*.52,1.28,4.69,.126,.27,8);
    cyl(shop,0xd9c390,doorU+j*.52,1.43,4.69,.133,.028,8);
  }
  for(const u of [-5.35,4.5]) {
    box(shop,iron,u,3.27,3.22,.17,.075,4.95);
    box(shop,glow,u,3.21,3.22,.15,.055,4.95);
  }
  box(shop,0x71827b,4.8,1.31,5.18,1.04,2.61,1.12);
  sign(shop,'点单 / 取饮',doorU,2.36,4.51,3.7,.61,'#f7edc3','#285951');
  const service=station(w,x,y,z+3.15,'美子的茶 · 地面柜台','teashop',
    {site:'美子的茶',radius:1.73});
  // Keep the existing delivery pickup outside and the counter usable inside.
  stop(w,p,x,y,z-1.48,0);
  w.stops.at(-1).service=service;
  w.teaFront={x,y,z,cx,a,b,service};
  w.routes.push({name:'美子的茶 · 乾园地面店',x,y,z:z-1.52,yaw:0});
  w.chunks.push([bakeFrontage(w,shop),cx,z,187]);
}

function passage(w) {
  const {y,floor,flights,all,blocks,stair,inside,X}=w.market;
  const g=group(w.scene,0,y,0);
  const pad = group(w.scene, 488.45, y, 943);
  box(pad, 0x89938d, 0, -0.14, 0, 9, 0.24, 3.2);
  for (let j = -3.5; j <= 3.5; j++) box(pad, cream, j * 1.38, -0.009, 0, 0.056, 0.013, 3);
  sign(pad, '乾园   ·   个人电动车停放区', 0, 2.13, 1.52, 5.13, 0.49, 'white', '#186356');
  for (let s of [-1, 1]) box(pad, iron, s * 2.36, 1, 1.58, 0.082, 2.21, 0.082);
  bake(pad);
  w.chunks.push([pad, 488, 943, 112]);
  // Derive slabs and boundary walls from the union. A wall never crosses a
  // join, and no ceiling is laid over the open stair footprint.
  const base=floor-y, roof=-.37;
  const ground=0xc7bfaf, wall=0xc6b8a1, rail=0x38545b;
  const edges=i=>[...new Set(all.flatMap(r=>[r[i],r[i+2]]))].sort((a,b)=>a-b);
  const xs=edges(0), zs=edges(1), present=(x,z)=>all.some(r=>inside(r,x,z));
  const perimeters=new Map();
  function edge(x,z,a,b) {
    const code=[x,z,a,b].join('/');
    if(perimeters.has(code)) perimeters.delete(code);
    else perimeters.set(code,[x,z,a,b]);
  }
  for(let i=0;i<xs.length-1;i++) for(let j=0;j<zs.length-1;j++) {
    const l=xs[i],r=xs[i+1],f=zs[j],d=zs[j+1],x=(l+r)/2,z=(f+d)/2;
    if(!present(x,z)) continue;
    if(!stair(x,z)) {
      box(g,ground,x,base-.09,z,r-l,.18,d-f);
      box(g,0xb4ad9d,x,roof+.10,z,r-l,.20,d-f);
    }
    for(const u of [l,r]) edge(u,z,.14,d-f);
    for(const v of [f,d]) edge(x,v,r-l,.14);
  }
  for(const [x,z,a,b] of perimeters.values()) {
    // The surface transition is open at its exact end. Below the transition
    // a retaining face is hidden by the stairs, so omit it there too.
    if(flights.some(d=>Math.hypot(x-d.top[0],z-d.top[1])<2.99 &&
      (d.dx?a===.14:b===.14))) continue;
    box(g,wall,x,(base+roof)/2,z,a,roof-base,b);
    box(g,0x525e59,x,base+.16,z,a+.02,.32,b+.02);
  }
  const rails=(x,z,a,b)=>{
    const height=1.31;
    box(g,0xaca99b,x,.565,z,a,1.23,b);
    box(g,rail,x,height-.065,z,a+.08,.13,b+.08);
    // Match the cap outline and keep the barrier present through a normal
    // jump. A low wall used to admit the avatar into its own side on descent.
    w.block(x,z,a+.08,b+.08,y+height+.04,y-.35);
  };
  for(const d of flights) {
    const {id,bottom,top,dx,dz,run,rect,mouth,outside,yaw,half}=d;
    const [l,f,r,b]=rect, [x,z]=bottom;
    const [tx,tz]=top;
    const length=run/24;
    for(let i=0;i<24;i++) {
      const h=.18*(i+1),u=x+dx*length*(i+.5),v=z+dz*length*(i+.5);
      box(g,ground,u,base+h/2,v,dx?length+.004:half*2,h,dz?length+.004:half*2);
      const ex=x+dx*(i*length+.034),ez=z+dz*(i*length+.034);
      box(g,0xa38355,ex,base+h+.008,ez,dx ? .062 : half*2-.14,.014,dz ? .062 : half*2-.14);
    }
    for(const s of [-1,1]) {
      const sx=s*dz*(half-.11),sz=-s*dx*(half-.11);
      const [u,v]=[x+sx,z+sz];
      rod(g,rail,[u,base+.92,v],[tx+sx,.92,tz+sz],.055);
      for(let k=0;k<=5;k++) {
        const t=k/5;
        box(g,rail,u+dx*run*t,base*(1-t)+.49,v+dz*run*t,.05,.95,.05);
      }
    }
    if(dx) {
      rails((l+r)/2,f,r-l,.175);rails((l+r)/2,b,r-l,.175);
      rails(x,z,.175,half*2);
      // The top is a small fenced landing: climb west, then turn right north.
      box(g,ground,mouth[0],-.057,tz,5,.13,6);
      rails(mouth[0]-2.5,tz,.175,6);rails(mouth[0],tz+3,5,.175);
    } else {
      rails(l,(f+b)/2,.175,b-f);rails(r,(f+b)/2,.175,b-f);
      rails(x,z,half*2,.175);
    }
    const frame=group(g,mouth[0],0,mouth[1],yaw);
    const post=half-.48;
    for(const s of [-1,1]) {
      box(frame,rail,s*post,1.41,0,.23,2.82,.27);
      const X=mouth[0]+Math.cos(yaw)*s*post,Z=mouth[1]-Math.sin(yaw)*s*post;
      w.block(X,Z,.24,.28,y+2.84,y-.09);
    }
    box(frame,0x435957,0,2.82,0,2*post+.24,.25,.52);
    sign(frame,'乾园地下街 · '+id,0,2.8,-.28,2*post+.08,.61,'#fff0bc','#245158');
    sign(frame,id+' · 出口',0,2.8,.28,2*post+.08,.61,'#ebffea','#235651',0);
    w.routes.push({name:'乾园地下商业街 · '+id,x:outside[0],y,z:outside[1],yaw});
    if(id==='南门') w.routes.push({name:'乾园地下商业街',x:outside[0],y,z:outside[1],yaw});
  }
  // Move playable shopfronts, service positions and map destinations
  // together. The raw survey point records stay unmodified.
  const list=w.pois.filter(p=>p.zone==='underground');
  const eye=list.find(p=>p.name==='淘宝眼镜城');
  if(eye) eyewear(w,g,eye);
  const coffee=list.find(p=>p.name.startsWith('库迪咖啡'));
  // Two older parcel POIs cannot identify a particular door; retain a source
  // mark for the east parcel group, but never create extra duplicate units.
  const legacy=list.filter(p=>/嘉园乾园快递站|菜鸟驿站/.test(p.name));
  for(const p of legacy) w.market.sourcePin.set(p,{x:X(586.35),z:930.6});
  for(const d of eastBays) eastBay(w,g,d,d.name==='库迪咖啡'?coffee:null);
  const underground=list.filter(p=>p!==eye&&p!==coffee&&!legacy.includes(p)).map(p=>({x:X(p.x),p}));
  const north=underground.filter(o=>o.p.z<924).sort((a,b)=>a.x-b.x);
  const south=underground.filter(o=>o.p.z>=924);
  for(const [row,side,lo,hi] of [[north.slice(0,4),-1,517,544.4],
    [north.slice(4),-1,561.45,568.85],[south,1,517,571.7]]) {
    const pitch=space(row,X(lo),X(hi),5.8,'x');
    for(const [i,{p,slot}] of row.entries()) {
      const z=925+side*5.86, yaw=side===1?0:Math.PI;
      const width=Math.min(pitch-.13,5.63);
      const bay=group(g,slot,base,z,yaw);
      front(bay,p,width,i);
      const gap=glassEntry(bay,width,-1.52,1.31);
      for(const s of [-1,1]){
        const wing=(width-gap)/2, u=slot+s*(gap/2+wing/2);
        blocks.push([u-wing/2,z-1.52*side-.063,u+wing/2,z-1.52*side+.063]);
      }
      const num=/乾园商业街\s*(\d+)号/.exec(p.address||'')?.[1];
      sign(bay,num?num+' 号 · 商铺入口':'商铺入口',0,2.03,-.51,
        Math.min(width-.1,3.3),.34,'#fff0c2','#415b57');
      stop(w,p,slot,floor,925+side*3.92,yaw);
      if(num) w.stops.at(-1).number=num;
      w.stops.at(-1).service=station(w,slot,floor,925+side*3.69,p.name+' · 进店','arcadeShop',
        {site:'乾园地下街',label:p.name,radius:1.45});
      blocks.push([slot-width/2,z-(side<0 ? .78 : .43),slot+width/2,z+(side>0 ? .78 : .43)]);
    }
  }
  const crossesFlight=(x,z,a,b)=>flights.some(({rect:[l,f,r,d]})=>
    x+a/2>l&&x-a/2<r&&z+b/2>f&&z-b/2<d);
  for(let x=516;x<595;x+=5.6) {
    if(!crossesFlight(X(x),925,3.45,.27))
      box(g,glow,X(x),roof-.045,925,3.45,.085,.27);
    for(const s of [-1,1]) if(!crossesFlight(X(x),925+s*2.15,5.54,.07))
      box(g,0xdcc692,X(x),base+.012,925+s*2.15,5.54,.018,.07);
  }
  for(const d of flights) {
    const [x,z]=d.bottom;
    box(g,glow,x-d.dx*1.2,roof-.045,z-d.dz*1.2,2.8,.085,.37);
  }
  const board=(s,x,z,yaw,width=5.2)=>
    sign(g,s,X(x),roof-.55,z,width,.62,'#e8ffdc','#285856',yaw);
  // Local +X reads left when the viewer faces south. Give the opposite
  // approach a separate face so east/west arrows stay correct.
  board('← 东侧门     北门 ↓     南门 →',575,922,Math.PI,9.4);
  board('← 南门     北门 ↑     东侧门 →',575,922.08,0,9.4);
  board('← 北门  ·  楼梯转角',575,914.2,0);
  board('南门 ↑',flights[0].bottom[0]-w.market.dx,921.35,Math.PI);
  board('东侧门 ↑',610.5,922.35,Math.PI);
  // At the bottom of the east flight the arcade continues only to the west.
  sign(g,'←  快递驿站   /   咖啡   /   北门',X(609.6),base+1.87,918.11,7.4,.74,
    '#fff8dc','#205751',0);
  sign(g,'B1   乾园地下街',X(609.6),base+1.21,918.11,7.4,.52,
    '#244945','#e2d6bb',0);
  for(let i=0;i<3;i++){
    const x=X(605.8-i*1.18);
    for(const s of [-1,1]){
      const stripe=box(g,0xf3cf75,x,base+.017,921+s*.17,.61,.015,.11);
      stripe.rotation.y=-s*.63;
    }
  }
  board('B1  乾园地下街 · 东西通道',540,926.6,Math.PI,8);
  board('B1  乾园地下街 · 东西通道',540,926.8,0,8);
  bakeFrontage(w,g);
  w.chunks.push([g,X(553),923,144]);
  teaFront(w);
}
export function markets(w) {
  street(w);
  passage(w);
  // Unconfirmed addresses remain searchable, but no loose crates/kiosks
  // or made-up business premises stand alone outside a building.
  const site = {jing:'菁园',jia:'嘉园',qian:'乾园',second:'菁园餐厅'};
  for(const p of w.pois) {
    if(p.front||!site[p.zone]) continue;
    const q=w.zones.filter(q=>q.n.startsWith(site[p.zone]) && !q.counters && q.entries?.length)
      .sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0]||
      w.zones.find(q=>q.n===site[p.zone]);
    if(!q) continue;
    const x=q.x,z=q.z-q.b+3.4,y=q.y;
    w.stops.push({name:p.name,x,y,z,yaw:0,poi:p,directory:true,
      enter:()=>w.message(p.name+' · 商户导览')});
  }
}
