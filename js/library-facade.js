// Game art pass, not a measured survey. Public visual references:
// https://zjc.haust.edu.cn/images/17/03/13/1luyag3hk3/MG9252.JPG
// https://www.haust.edu.cn/images/tsg.jpg
// https://k.sina.cn/article_7063875421_p1a50a2f5d00100wmbv.html
// https://www.eduego.com/school280/tuji/1413.html
// https://www.douyin.com/video/7720302956348169851 (opening library shot;
// compare to the user-provided north facade photo, not a dimensional source).
// Known visual vocabulary: pale stone masses, broad projecting cornice, a curved
// glass/relief pavilion, and a discrete courtyard curtain wall. Opening count,
// hidden sides and exact panel artwork remain estimates. Separate exterior
// approaches below own their own movement and do not change indoor access.
import { T, box, canvas, glaze, group, put, sign, TAU, rod, tile, bake } from './kit.js';

const reveal = 0x443e34;
const bronze = 0x424b49;
const steel = 0x768486;
const soffit = 0x655d52;
const precast = 0xb8ad9c;
const limestone = 0xe0d5c2;
const cap = 0xb2aca2;
const boxGeometry = new T.BoxGeometry();
let finishes;

function buildFinishes() {
  let v = 5821;
  const rng = () => ((v = (Math.imul(v,1664525)+1013904223)>>>0) / 4294967296);
  const stone = (base, tint) => new T.MeshLambertMaterial({
    map: canvas(384,384,(p,W,H)=>{
      p.fillStyle = base;
      p.fillRect(0,0,W,H);
      // Uneven limestone tones and fine, worn joints. Periodic at the image edge.
      for (let row=0;row<4;row++) for (let col=0;col<2;col++){
        const x=col*W/2, y=row*H/4;
        p.fillStyle = 'rgba('+tint+','+(.035+rng()*.10)+')';
        p.fillRect(x,y,W/2,H/4);
        p.fillStyle = 'rgba(63,55,46,.20)';
        p.fillRect(x,y,W/2,Math.max(1,H/192));
        p.fillRect(x,y,W/192,H/4);
        p.fillStyle = 'rgba(255,245,226,.28)';
        p.fillRect(x+W/192,y+H/192,W/2-W/192,Math.max(1,H/384));
      }
      const img=p.getImageData(0,0,W,H),rgb=img.data;
      for(let y=0;y<H;y++) for(let x=0;x<W;x++){
        const i=(x+y*W)*4;
        const grain=(rng()-.5)*13+1.5*Math.sin(x*55/W+y*41/H);
        for(let j=0;j<3;j++) rgb[i+j]+=grain;
      }
      p.putImageData(img,0,0);
    },true),
  });
  const glassMap = canvas(256,256,(p,W,H)=>{
    const b=p.createLinearGradient(0,0,0,H);
    b.addColorStop(0,'#59727c');b.addColorStop(.27,'#789aa5');b.addColorStop(.54,'#597b89');
    b.addColorStop(.58,'#405c65');b.addColorStop(1,'#283d41');
    p.fillStyle=b;p.fillRect(0,0,W,H);
    const light=p.createLinearGradient(0,H,W,0);
    light.addColorStop(0,'#b3c7bb00');light.addColorStop(.4,'#b3c7bb00');
    light.addColorStop(.67,'#d1e1d348');light.addColorStop(1,'#d1e1d300');
    p.fillStyle=light;p.fillRect(0,0,W,H);
    p.fillStyle='#132b322e';p.fillRect(0,H*.83,W,H*.17);
  });
  const reliefMap = canvas(512,256,(p,W,H)=>{
    p.fillStyle='#bbb09d';p.fillRect(0,0,W,H);
    // Abstract carved scroll bands suggest bas-relief depth without tracing the
    // real artwork. Draw only motifs, never text or a photograph of the mural.
    const bands=[.12,.30,.49,.69,.88];
    for(let j=0;j<bands.length;j++) {
      const y=bands[j]*H,h=H*(.048+rng()*.04);
      for(let i=-1;i<9;i++){
        const x=(i+.22*(j%2))*W/8, t=W*.115;
        p.beginPath(); p.moveTo(x,y); p.bezierCurveTo(x+t*.26,y-h,x+t*.65,y+h,x+t,y-h*.38);
        p.bezierCurveTo(x+t*.74,y+h*.30,x+t*.31,y-h*.22,x,y+h*.32); p.closePath();
        p.fillStyle=j%2?'#9f927e':'#aa9c84';p.fill();
        p.strokeStyle='#dbcfb8';p.lineWidth=1.55;p.stroke();
      }
    }
    const img=p.getImageData(0,0,W,H),rgb=img.data;
    for(let i=0;i<rgb.length;i+=4){const k=(rng()-.5)*12;for(let j=0;j<3;j++)rgb[i+j]+=k;}
    p.putImageData(img,0,0);
  },true);
  const glass = new T.MeshPhongMaterial({map:glassMap,color:0xffffff,specular:0x96b4c0,shininess:56});
  const relief = new T.MeshLambertMaterial({map:reliefMap,side:T.DoubleSide});
  return {light:stone('#ded4c1','95,78,52'),dark:stone('#b9ad98','66,53,37'),glass,relief};
}

// Architecturally sized repeats. Stone texture scale is a game estimate.
function coursed(g, material, x,y,z, w,h,d, period=4.0) {
  const geometry=boxGeometry.clone(),uv=geometry.attributes.uv,n=geometry.attributes.normal;
  for(let i=0;i<uv.count;i++) {
    const K=Math.abs(n.getX(i))>.5?d:w,Q=Math.abs(n.getY(i))>.5?d:h;
    uv.setXY(i,uv.getX(i)*K/period,uv.getY(i)*Q/period);
  }
  return put(g,geometry,material,x,y,z,w,h,d);
}

function opening(g, mat, x, y, width, height, color=bronze) {
  // Wall is split around each recessed pane. Use two layers, without glass alpha
  // sorting cost on a large distant outside elevation.
  box(g,reveal,x,y,.40,width+.10,height+.10,.13);
  box(g,mat,x,y,.29,width-.08,height-.13,.036);
  for(const k of [-1,1]){
    box(g,color,x+k*(width-.10)/2,y,.255,.052,height,.105);
    box(g,color,x,y+k*(height-.10)/2,.255,width,.052,.105);
  }
  box(g,color,x,y,.242,.045,height,.075);
  box(g,steel,x,y-height*.14,.24,width-.04,.037,.070);
  box(g,precast,x,y-height/2-.07,-.008,width+.18,.13,.49);
  box(g,reveal,x,y+height/2+.04,-.007,width+.10,.072,.38);
}

function stoneWing(g, F, x,z,yaw,len,{start=0, floors, step, count, broad=false}) {
  const wall=group(g,x,0,z,yaw),pitch=len/count;
  for(let row=start;row<floors;row++){
    const y=row*step;
    const y0=y+(row===0?.12:0), H=step-(row===0?.12:0);
    const low=H*(broad?.35:.40), high=H*.173, height=H-low-high;
    const clear=pitch*(broad?.71:.65);
    const cy=y0+low+height/2;
    coursed(wall,F.light,0,y0+low/2,0,len,low,.47);
    coursed(wall,F.light,0,y0+H-high/2,0,len,high,.47);
    box(wall,0x6e6455,0,y0+H-high-.011,-.237,len,.038,.030);
    for(let i=0;i<count;i++){
      const u=-len/2+(i+.5)*pitch, pier=(pitch-clear)/2;
      coursed(wall,F.light,u-clear/2-pier/2,cy,0,pier,height,.49);
      coursed(wall,F.light,u+clear/2+pier/2,cy,0,pier,height,.49);
      opening(wall,F.glass,u,cy,clear,height,broad?steel:bronze);
    }
    // Narrow profile below each floor picks up the grazing shadow.
    box(wall,cap,0,y0+H-.087,-.21,len,.11,.47);
  }
  for(const k of [-1,1]) coursed(wall,F.dark,k*(len+.28)/2,(start+floors)*step/2,-.12,.34,(floors-start)*step,.64);
}

function arc(g,mat,x,y,z,r,height,start,len,segments,repeat=1) {
  const pts=[],uv=[],idx=[];
  for(let j=0;j<=segments;j++){
    const u=j/segments,a=start+u*len;
    pts.push(r*Math.cos(a),-height/2,r*Math.sin(a),r*Math.cos(a),height/2,r*Math.sin(a));
    uv.push(u*repeat,0,u*repeat,1);
    if(j){const i=j*2;idx.push(i-2,i-1,i,i,i-1,i+1);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return put(g,geo,mat,x,y,z);
}

function pavilion(g,F,floors,step) {
  const x=52,z=-48, r=13.5, num=64;
  for(let floor=0;floor<floors;floor++){
    const b=floor*step;
    arc(g,F.glass,x,b+step/2,z,r,step-.06,-Math.PI,TAU,64,16);
    // The prominent curved panels wrap the public-facing arc only. Shape and
    // placement are photo-informed; the carved content is original abstraction.
    const relief=floor>0&&floor<4;
    if(relief){
      const angle=-Math.PI*.975, span=Math.PI*.89, ph=step*.69;
      arc(g,F.relief,x,b+step*.55,z,r+.13,ph,angle,span,36,2);
      // The real relief is set off by dark wraparound bands, with a small
      // light lip at each panel boundary. Keep both offsets inside the cap.
      for(const k of [-1,1]){
        const rim=b+step*.55+k*ph/2;
        arc(g,bronze,x,rim+k*.12,z,r+.178,step*.052,angle,span,36);
        arc(g,precast,x,rim,z,r+.21,.106,angle,span,36);
      }
      for(let panel=0;panel<=9;panel++){
        const a=angle+span*panel/9;
        const p=box(g,soffit,x+(r+.14)*Math.cos(a),b+step*.55,z+(r+.14)*Math.sin(a),.046,ph,.105);
        p.rotation.y=-a+Math.PI/2;
      }
    }
    // Continuous horizontal glazing breaks read clearly from the road.
    arc(g,bronze,x,b+.17,z,r+.205,.20,-Math.PI,TAU,64);
    arc(g,steel,x,b+.306,z,r+.163,.065,-Math.PI,TAU,64);
  }
  for(let i=0;i<num;i++){
    const a=i*TAU/num,ax=x+(r+.035)*Math.cos(a),az=z+(r+.035)*Math.sin(a);
    const k=box(g,i%4===0?steel:bronze,ax,step*floors/2,az,i%4===0?.13:.065,step*floors,.092);
    k.rotation.y=-a+Math.PI/2;
  }
}

// The campus aerial shows a broad continuous perimeter rim, not a solid lid.
// Main floor levels stay unchanged. Two courtyard wells and a lower green
// internal terrace are visual approximations, not reproductions of access routes.
export const libraryRoof = Object.freeze({
  clearWidth: 99, clearDepth: 82, terraceTop: 19.7,
  columnCenters: Object.freeze([-56,-45,-34,-23,-12,0,12,23,34,45,56]),
});
function roofRing(g, material,y, thickness,width,depth){
  const {clearWidth:iw,clearDepth:id}=libraryRoof;
  const sw=(width-iw)/2, sd=(depth-id)/2;
  for(const side of [-1,1]){
    box(g,material,0,y,side*(id+sd)/2,width,thickness,sd);
    box(g,material,side*(iw+sw)/2,y,0,sw,thickness,id);
  }
}
function silhouette(g,F,height,top) {
  const {clearWidth:iw,clearDepth:id,terraceTop:t,columnCenters}=libraryRoof;
  // In the front and lake views, daylight separates the upper body from the
  // projecting fascia. Use a slender colonnade rather than a giant flat block.
  const spring=top-2.17, underside=height-1.22;
  roofRing(g,0x555652,height-1.14,.16,136,130);
  // Layered dark reveal under the pale edge, within the existing roof envelope.
  roofRing(g,0x3f4443,height-.997,.055,137.8,132.0);
  roofRing(g,limestone,height-.91,.30,139.2,133.6);
  roofRing(g,0x665f55,height-.72,.095,141,135.2);
  roofRing(g,0xa8a69e,height-.58,.19,142.4,136.6);
  roofRing(g,0xbdb9ae,height-.34,.28,144,138.2);
  roofRing(g,0x777b78,height-.12,.24,143.7,137.9);
  for(const side of [-1,1]){
    for(const u of columnCenters) {
      box(g,limestone,u,(spring+underside)/2,side*59.28,.76,underside-spring,.89);
      box(g,limestone,side*63.45,(spring+underside)/2,u,.89,underside-spring,.76);
    }
    // The exposed, regularly paced bracket ends under the outer fascia
    // are visible from the forecourt. Reuse the existing bay rhythm.
    for(const u of columnCenters){
      box(g,0x8c897e,u,height-1.034,side*65.12,.72,.24,1.65);
      box(g,0x8c897e,side*67.9,height-1.034,u,1.65,.24,.72);
    }
    box(g,limestone,0,height-.44,side*id/2,iw,.25,.56);
    box(g,limestone,side*iw/2,height-.44,0,.56,.25,id);
  }
  // Low centre terrace, leaving the wells open from above. Below this roof
  // elevation the established fifth-floor game slab/rooms remain in place.
  for(const [a,b] of [[-iw/2+.25,8.2],[36.2,iw/2-.25]])box(g,0x68675f,(a+b)/2,t-.11,0,b-a,.22,16.5);
  box(g,0x777871,-1,t-.11,0,12.7,.22,id-.38);
  for(const side of [-1,1]){
    const x=side*29;
    if(side>0)box(g,0x586746,x,t-.06,side*6.42,35.6,.13,2.65);
    box(g,0x586746,side*45.35,t-.06,side*24.25,2.1,.13,33.8);
    box(g,0xaeaa9d,side*2.8,t+.27,side*23.25,8.8,.55,26.4);
    box(g,0x6f716a,side*2.8,t+.61,side*23.25,9.2,.13,26.8);
    // Glazing on the walls facing into the roof court.
    {
      const v=side;
      box(g,F.glass,0,t-1.53,v*(id/2+.22),iw-.35,2.6,.11);
      box(g,F.glass,v*(iw/2+.22),t-1.53,0,.11,2.6,id-.1);
      for(let u=-37;u<=37;u+=3.7){
        box(g,steel,u,t-1.53,v*(id/2+.085),.095,2.65,.16);
        box(g,steel,v*(iw/2+.085),t-1.53,u,.16,2.65,.095);
      }
    }
  }
}

// Six transverse skylights over the recessed north approach, seen in the
// campus photo and confirmed in Ender's M7 library exterior. Model these
// directly in game coordinates; the stair, door and roof outline are unchanged.
function northEntranceSkylights(g,top) {
  const span=26.8, pitch=2.18, opening=1.66, count=6;
  const can=group(g,22.2,top-3.33,-54.05);
  can.name='图书馆北入口 · 六道条形天窗';
  const frame=0x575955, edge=0x9b9d93;
  const daylight=new T.MeshLambertMaterial({color:0xc2d2d3, emissive:0x526267, emissiveIntensity:.46});
  const length=(count-1)*pitch+opening;
  for(let i=0;i<count;i++){
    const z=(i-(count-1)/2)*pitch;
    box(can,daylight,0,.12,z,span,.10,opening);
    for(const s of [-1,1])box(can,edge,0,.035,z+s*(opening/2-.045),span,.10,.090);
    if(i<count-1) box(can,frame,0,-.03,z+pitch/2,span,.28,pitch-opening);
  }
  for(const s of [-1,1]){
    box(can,frame,s*(span/2+.16),-.02,0,.32,.33,length+.54);
    box(can,frame,0,-.02,s*(length/2+.135),span,.33,.27);
  }
}

function curtain(g,F,x,z,o,width,step,floors,{screen=false,bottom=0}={}) {
  const wall=group(g,x,0,z,o), columns=Math.max(4,Math.round(width/2.35)), h=(floors-bottom)*step;
  if(bottom>0) glaze(wall,0,bottom*step+h/2,.21,width,h,.12,{frame:false,divisions:columns});
  else box(wall,F.glass,0,h/2,.19,width,h,.08);
  for(let i=0;i<=columns;i++){
    const u=(i/columns-.5)*width;
    box(wall,i%3?bronze:steel,u,bottom*step+h/2,.071,i%3?.09:.153,h,.215);
  }
  for(let j=bottom;j<=floors;j++){
    box(wall,bronze,0,j*step,.052,width,.174,.29);
    if(j<floors) box(wall,steel,0,(j+.47)*step,.116,width,.046,.09);
  }
  if(screen){
    const clipped=(ax,ay,bx,by,k)=>{
      let A=new T.Vector2(ax,ay),B=new T.Vector2(bx,by),d=B.clone().sub(A),min=0,max=1;
      for(const [c,q] of [[-d.x,A.x+width/2],[d.x,width/2-A.x],[-d.y,A.y-bottom*step],[d.y,floors*step-A.y]]) {
        if(Math.abs(c)<1e-6){if(q<0)return;continue;}
        if(c<0)min=Math.max(min,q/c); else max=Math.min(max,q/c);
      }
      if(max-min<.01)return;
      B=A.clone().addScaledVector(d,max);A.addScaledVector(d,min);d=B.clone().sub(A);
      box(wall,k%2?0x394f56:0x4d6063,(A.x+B.x)/2,(A.y+B.y)/2,-.17,d.length(),.115,.19).rotation.z=Math.atan2(d.y,d.x);
    };
    // Dark structural screen seen on the recessed courtyard glazing.
    for(let i=-3;i<9;i++) {
      const u=width*(i/6-.5);
      clipped(u,bottom*step,u+width*.60,floors*step,i);
      clipped(u+width*.60,bottom*step,u,floors*step,i+1);
    }
  }
}

export function libraryFacade(g,{ floors,height,step }) {
  const F=finishes??=buildFinishes(), top=floors*step;
  // Relative positions match the existing hall, north entrance (Z=53), east
  // cylindrical mass and west/south collision bands. The north ground level
  // remains owned by halls.js, so no new solids cover the three sliding doors.
  const main=floors-1;
  stoneWing(g,F,-54,-60,0,26,{start:1,floors:main,step,count:6});
  stoneWing(g,F,5.3,-60,0,4.6,{start:1,floors:main,step,count:1});
  curtain(g,F,-19,-59.86,0,44,step,main,{screen:true,bottom:1});
  stoneWing(g,F,64,16,-Math.PI/2,88,{floors:main,step,count:20});
  stoneWing(g,F,-64,0,Math.PI/2,120,{floors:main,step,count:26});
  stoneWing(g,F,-42,60,Math.PI,44,{floors:main,step,count:10,broad:true});
  stoneWing(g,F,42,60,Math.PI,44,{floors:main,step,count:10,broad:true});
  // The central south passage remains open at bridge deck level only.
  curtain(g,F,-12.2,59.9,Math.PI,15.6,step,main,{screen:true});
  curtain(g,F,12.2,59.9,Math.PI,15.6,step,main,{screen:true});
  curtain(g,F,0,59.9,Math.PI,8.8,step,main,{screen:true,bottom:1});
  box(g,F.glass,0,4.11,60.04,8.8,.96,.12);
  box(g,steel,0,3.67,60.2,8.8,.12,.22);
  for(let x=-3.3;x<=3.3;x+=2.2)box(g,bronze,x,4.12,60.2,.13,1.07,.22);
  // The glazed back wall now sits behind the upper landing.
  pavilion(g,F,main,step);

  // The opaque and glazed lower elevations stop at the terrace/beam;
  // a recessed window belt encloses the existing fifth-floor game space.
  for(const side of [-1,1]){
    box(g,F.glass,0,top-3.04,side*56.72,117,2.24,.14);
    box(g,F.glass,side*60.33,top-3.04,0,.14,2.24,113.6);
    box(g,limestone,0,top-4.48,side*59.95,127.9,.24,1.28);
    box(g,limestone,side*64.03,top-4.48,0,1.28,.24,120);
    for(let u=-55;u<=55;u+=3.65) {
      box(g,steel,u,top-3.04,side*56.65,.10,2.28,.14);
      box(g,steel,side*60.25,top-3.04,u,.14,2.28,.10);
    }
    for(const u of [-64.1,62.7]) {
      coursed(g,F.dark,u,(step+main*step)/2,side*59.9,1.03,(main-1)*step,.92);
    }
    for(const u of [-46,-27,12,24]){
      if(side<0&&u>8)continue;
      const h=step-0.65;
      box(g,limestone,u,step+h/2,side*60.31,.66,h,.47);
    }
  }
  // Return from the east wing (z=-28) to the tangent of the relief drum.
  // Keep the ground-level approach clear under the elevated connector.
  for(let k=1;k<main;k++){
    const h=(k+.5)*step;
    box(g,F.glass,64,h,-35.1,.13,step-.09,14.4);
    for(let j=0;j<=6;j++)box(g,steel,64.09,h,-42.28+j*2.38,.16,step,.075);
    box(g,steel,64.08,h+.83,-35.1,.14,.08,14.4);
    box(g,limestone,64,k*step,-35.1,.45,.23,14.45);
  }
  // Monumental drum with its own low cap under the high outer cornice.
  arc(g,precast,52,main*step+.02,-48,13.63,.25,-Math.PI,TAU,64);
  const drumCap=put(g,new T.CylinderGeometry(13.56,13.56,.18,64),cap,52,main*step+.16,-48);
  drumCap.name='浮雕圆筒低屋盖';
  silhouette(g,F,height,top);
  northEntranceSkylights(g,top);

  // A modest label above the public approach; route markers stay original.
  sign(g,'河南科技大学图书馆',-19,5.27,-60.63,18,.90,'#ded5c1',null,Math.PI);
}

// User's north-side photo places the flight BETWEEN the relief drum and the
// north wing under the continuous roof, not on the open plaza. Scale is estimated.
// Ender M7, 20_图书馆·二层主入口, north slate edges. Preserve game 2F elevation.
export const libraryNorthWell=Object.freeze({l:-133.8,r:-105.8,n:49.76,s:68.36,top:4.6,steps:30,landing:4.4});
const northStair=libraryNorthWell;
const northInside=(x,z)=>x>=northStair.l&&x<=northStair.r&&z>=northStair.n&&z<northStair.s;
const northRows=[];
for(let i=0;i<30;i++){
  const start=northStair.n+i*.472+Math.floor(i/10)*2.22;
  const depth=.472+(i===9||i===19?2.22:0);
  northRows.push({start,depth,z:start+depth/2,t:(i+1)*northStair.top/30});
}
const northTread=z=>(northRows.find(row=>z<row.start+row.depth)??northRows[29]).t;
export const libraryNorthGround=(p,x,z)=>{
  if(northInside(x,z)&&p.y<7.9)return northTread(z);
  if(p.y>3.75&&p.y<7.9&&x>=northStair.l&&x<=northStair.r
    &&z>=northStair.s&&z<northStair.s+northStair.landing)return northStair.top;
  return null;
};
export const libraryNorthFootOnly=(x,z)=>northInside(x,z);
export function libraryNorth(w,paving){
  const st=northStair, y=st.top;
  const clear=group(w.scene);
  clear.name='开元图书馆 · 北侧嵌入式大楼梯';
  const pale=0xc3beb1, edge=0x9f9c91, trim=0xc9c5b9, side=0xadaba3, dark=0x677475;
  const width=st.r-st.l,mid=(st.l+st.r)/2;
  const stairs=group(w.scene);
  stairs.name='开元图书馆 · 北侧三段石阶';
  for(const [i,{start,depth,z,t}] of northRows.entries()){
    box(stairs,i%3===0?0xbab6ac:pale,mid,t/2,z,width,t,depth+.002);
    box(stairs,edge,mid,t+.004,start+.022,width-.04,.009,.044);
    box(stairs,0x89877f,mid,t-.029,start-.002,width,.022,.009);
    for(let j=1;j<20;j++)
      box(stairs,0xaaa69b,st.l+j*width/20,t+.002,z,.012,.005,depth-.03);
    if(depth>1)for(let j=1;j<5;j++)
      box(stairs,edge,mid,t+.002,start+.472+j*.444,width,.006,.014);
    for(const x of [mid-width/6,mid+width/6]){
      box(stairs,trim,x,t+.105,z,.22,.21,depth+.004);
      box(stairs,side,x,t+.223,z,.27,.026,depth+.004);
      w.block(x,z,.22,depth+.004,t+.27,t-.11);
    }
  }
  const zmid=(st.s+st.n)/2;
  w.chunks.push([bake(stairs),mid,zmid,328]);
  // Continuous glazing from the first riser to the return at the landing.
  for(const [edgeX,dir] of [[st.l,-1],[st.r,1]]){
    const x=edgeX+dir*.30,start=st.n;
    const depth=st.s-start, wallZ=(start+st.s)/2;
    box(clear,side,x,2.6,wallZ,.6,5.2,depth);
    for(let floor=1;floor<5;floor++){
      const h=floor*4.6;
      box(clear,trim,x,h+.1,wallZ,.62,.42,depth);
      box(clear,dark,x,h+2.3,wallZ,.22,4.62,depth+.04);
      for(let i=0;i<=5;i++)box(clear,trim,x,h+2.3,start+.25+i*(depth-.5)/5,.28,4.6,.105);
    }
    box(clear,trim,x,8.07,start+.24,.75,16.14,.52);
    box(clear,trim,edgeX+dir*.17,11.5,st.s,.64,23,.28);
    w.block(x,wallZ,.58,depth+.035,23,-.18);
  }
  box(clear,pale,mid,y-.16,st.s+st.landing/2,width,.32,st.landing);
  tile(clear,paving,mid,y+.009,st.s+st.landing/2,width-.05,st.landing,3.35);
  // Reference: 720yun public campus panorama, library north forecourt
  // scene 3475095. The upper connecting bands sit deep behind the broad stair.
  // Leave the entire existing 2F walking route below these bands unchanged.
  const recessRibbon=130;
  // Open east court at the upper landing. No central doorway into stacks.
  const front=st.s, back=130, length=back-front;
  tile(clear,paving,mid,y+.014,(front+st.landing+back)/2,width,length-st.landing,3.1);
  const screen=(x,z,wid,dep)=>{
    box(clear,0x344e54,x,y+2.3,z,wid,4.62,dep);
    box(clear,trim,x,y+.23,z,wid+.05,.46,dep+.05);
    w.block(x,z,wid,dep,y+4.3,y-.15);
  };
  screen(mid,back,width,.18);
  for(const edgeX of [st.l,st.r]){
    // Keep both curtain walls continuous, including the former western opening.
    screen(edgeX,(front+back)/2,.17,length);
    for(let v=front;v<back;v+=2.6)box(clear,trim,edgeX,y+2.16,v,.33,4.32,.116);
    for(let k=2;k<5;k++){
      box(clear,dark,edgeX,k*4.6+2.3,(back+front)/2,.18,4.62,length);
      box(clear,trim,edgeX,k*4.6,(back+front)/2,.4,.43,length);
      w.block(edgeX,(front+back)/2,.21,length,(k+1)*4.6,k*4.6-.12);
    }
    for(let v=76;v<126;v+=6)box(clear,trim,edgeX,y+9,v,.29,18,.12);
  }
  for(let v=front;v<=back;v+=3)box(clear,trim,st.l,y+4.35,v,.32,.42,3.03);
  for(let i=0;i<=12;i++)box(clear,trim,st.l+i*width/12,y+2.1,back,.11,4.2,.34);
  for(let v of [82,107,119])for(let side of [-1,1]){
    const x=mid+side*9.6;
    box(clear,side>0?0xb7ab97:0xb4afa0,x,y+.27,v,2.4,.54,6);
    box(clear,0x556e42,x,y+.61,v,2.16,.32,5.8);
    w.block(x,v,2.4,6,y+.77,y-.1);
    (w.planters??=[]).push({pose:[x,v,1.2,3,1,0],bottom:y,top:y+.77});
  }
  w.routes.push({name:'图书馆 · 二楼室外东院',x:mid,z:86,y,yaw:0});
  for(let k=2;k<=4;k++){
    const band=k*4.6;
    box(clear,0xbeb9ae,mid,band+.15,recessRibbon,width,.58,.86);
    box(clear,0x9f9b92,mid,band-.19,recessRibbon-.12,width,.095,.81);

    const recessGlass=0x394d50;
    box(clear,recessGlass,mid,band+2.3,recessRibbon+.26,width+.02,4.62,.12);
    // Photograph shows deeply shadowed window heads across the back of
    // the stair recess, while the lower flight remains out in daylight.
    box(clear,0x66645b,mid,band+3.09,recessRibbon+.08,width-.62,.095,.21);
    box(clear,0xafaa9f,mid,band+.82,recessRibbon+.08,width-.62,.085,.21);
    for(let i=0;i<=6;i++)box(clear,trim,st.l+.25+(width-.5)*i/6,band+1.96,recessRibbon+.11,.126,2.34,.18);
    box(clear,0xb9b4ab,mid,band+3.32,recessRibbon,width,.36,.67);
    w.block(mid,recessRibbon,width,.21,band+3.41,band+.37);
  }
  for(let x=st.l;x<=st.r;x+=2.75)box(clear,trim,x,14,back,.14,10,.19);
  w.block(mid,back,width,.21,23,9);
  w.routes.push({name:'图书馆 · 北侧大楼梯',x:mid,z:st.n-2.3,y:0,yaw:0},
    {name:'图书馆 · 北侧二楼平台',x:mid,z:st.s+1.78,y,yaw:Math.PI});
  w.chunks.push([bake(clear),mid,zmid,328]);
}

// South entrance alignment comes from the user's on-site description.
// The height and dimensions below are game estimates, not measured plans.
export const librarySouthBounds=Object.freeze({l:-175,r:-109,n:173,s:204,base:-5.94});
const court=librarySouthBounds;
const bridge=Object.freeze({l:-146.4,r:-137.6,n:172.8,s:court.s+.2,rampAt:201.6,high:.24});
const mid=(bridge.l+bridge.r)/2;
const stepsTotal=27,riser=court.base/stepsTotal,tread=.44,first=13,second=stepsTotal-first;
const flight=first*tread, width=2.25, stairN=177.2, stairS=stairN+width, stairEnd=stairS+second*tread;
export const librarySouthStairs=Object.freeze([Object.freeze({edge:court.l,dir:1}),Object.freeze({edge:court.r,dir:-1})]);
const stepHeight=(distance,count)=>Math.min(count,Math.max(0,Math.floor(distance/tread)+1));
function elbowHeight(st,x,z){
  const u=(x-st.edge)*st.dir;
  if(z>=stairN&&z<stairS){
    if(u>=0&&u<flight)return riser*stepHeight(u,first);
    if(u>=flight&&u<=flight+width)return riser*first;
  }
  if(u>=flight&&u<=flight+width&&z>=stairS&&z<=stairEnd)return riser*(first+stepHeight(z-stairS,second));
  return null;
}
const inRect=(q,x,z)=>x>=q.l&&x<=q.r&&z>=q.n&&z<=q.s;
const between=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const deck=z=>bridge.high*between((bridge.s-z)/(bridge.s-bridge.rampAt),0,1);
export const librarySouthCut=(x,z)=>inRect(court,x,z);
export const librarySouthGround=(p,x,z)=>{
  if(inRect(bridge,x,z)&&p.y>=-.42)return deck(z);
  if(librarySouthCut(x,z)){
    for(const st of librarySouthStairs){
      const y=elbowHeight(st,x,z);
      if(y!=null)return y;
    }
    return court.base;
  }
  return null;
};
export const librarySouthFootOnly=(x,z)=>librarySouthCut(x,z)||inRect(bridge,x,z);

export function librarySouth(w,basePaving) {
  const stone=0xc8c3b6, treadStone=0xbeb8ab, facing=0x9f9d94, cap=0xd8d2c2, mortar=0xafa99a, iron=0x4e5e67;
  const south=group(w.scene);
  south.name='开元图书馆 · 南门中央步桥及双侧下沉庭院';
  const plot=(l,n,r,s)=>tile(south,basePaving,(l+r)/2,.034,(n+s)/2,r-l,s-n,5);
  plot(-240,18.5,-44,court.n);
  plot(-240,court.n,court.l,court.s);
  plot(court.r,court.n,-44,court.s);
  plot(-240,court.s,-44,207.5);
  function rail(ax,az,bx,bz,at,pedestal=false) {
    const L=Math.hypot(bx-ax,bz-az),count=Math.max(1,Math.ceil(L/1.17));
    for(let j=0;j<=count;j++){
      const t=j/count,x=ax+(bx-ax)*t,z=az+(bz-az)*t,h=at(z,x);
      const wid=j%5===0?.30:.087;
      box(south,pedestal&&j%5===0?facing:stone,x,h+.55,z,wid,1.1,wid);
      if(j%5===0)box(south,cap,x,h+1.08,z,.38,.13,.38);
    }
    for (const [y,r,c] of [[.36,.047,stone],[1.04,.074,cap]])rod(south,c,[ax,at(az,ax)+y,az],[bx,at(bz,bx)+y,bz],r);
    w.oriented((ax+bx)*.5,(az+bz)*.5,-Math.atan2(bz-az,bx-ax),L,.20,
      Math.max(at(az,ax),at(bz,bx))+1.2,Math.min(at(az,ax),at(bz,bx))-.22);
  }
  const flat=(l,n,r,s)=>{
    const x=(l+r)/2,z=(n+s)/2;
    box(south,treadStone,x,court.base-.14,z,r-l,.28,s-n);
    tile(south,basePaving,x,court.base+.012,z,r-l,s-n,3.2);
  };
  flat(court.l,court.n,court.r,court.s);
  for(const st of librarySouthStairs){
    const at=u=>st.edge+st.dir*u;
    function mass(x,y,z,a,b,col){
      const h=y-court.base;
      if(h>.003)box(south,col,x,court.base+h/2,z,a,h,b);
      // Same visible stair fill, but do not block a character stepping up
      // the adjoining .22m riser from below.
      if(h>.25)w.block(x,z,a-.018,b-.018,y-.235,court.base-.12);
    }
    for(let j=0;j<first;j++){
      const u=(j+.5)*tread,y=riser*(j+1),x=at(u);
      mass(x,y,(stairN+stairS)/2,tread+.003,width,stone);
      box(south,cap,at(u-tread/2+.027),y+.007,(stairN+stairS)/2,.048,.014,width-.035);
    }
    const elbow=riser*first;
    mass(at(flight+width*.5),elbow,(stairN+stairS)/2,width,width,treadStone);
    for(let j=0;j<second;j++){
      const z=stairS+(j+.5)*tread,y=riser*(first+j+1),x=at(flight+width*.5);
      mass(x,y,z,width,tread+.003,stone);
      box(south,cap,x,y+.007,z-tread/2+.03,width-.035,.014,.051);
    }
    // The rail on the inside ends at the turn. The outer rail goes around
    // the landing and down the second flight. No rail crosses a walking exit.
    const firstRail=(z,end)=>rail(at(.025),z,at(end),z,
      (_,x)=>riser*between((x-st.edge)*st.dir/tread,0,first));
    firstRail(stairN+.08,flight);
    firstRail(stairS-.08,flight-.04);
    rail(at(flight),stairN+.08,at(flight+width-.08),stairN+.08,()=>elbow);
    rail(at(flight+width-.08),stairN+.08,at(flight+width-.08),stairS,()=>elbow);
    for(const u of [flight+.08,flight+width-.08]){
      rail(at(u),stairS+.015,at(u),stairEnd-.075,z=>riser*(first+between((z-stairS)/tread,0,second)));
    }
  }
  const wall=(x,z,a,b)=>{
    const h=-court.base;
    box(south,facing,x,-h/2,z,a,h,b);
    w.block(x,z,a,b,-.018,court.base-.26);
  };
  // Grade is closed along the southern lip. The only ways down are the
  // two north-side breaks in the east and west retaining edges.
  for(const x of [court.l,court.r]){
    for(const [a,b] of [[court.n,stairN],[stairS,court.s]]){
      wall(x,(a+b)/2,.36,b-a);
      rail(x,a+.07,x,b-.07,()=>0,true);
    }
  }
  wall((court.l+court.r)/2,court.n,court.r-court.l,.35);
  wall((court.l+court.r)/2,court.s,court.r-court.l,.42);
  for(const [a,b] of [[court.l,bridge.l-.12],[bridge.r+.12,court.r]]){
    rail(a,court.s,b,court.s,()=>0,true);
  }
  for(const x of [court.l+1.3,court.r-1.3])for(const z of [189.8,197.2]){
    box(south,iron,x,court.base+.65,z,.16,1.3,.16);
    box(south,cap,x,court.base+1.29,z,.20,.14,.20);
    w.block(x,z,.18,.18,court.base+1.4,court.base-.12);
  }
  // One level bridge connects the center of the approach to the ground-floor door.
  const bw=bridge.r-bridge.l,run=bridge.s-bridge.rampAt;
  box(south,stone,mid,bridge.high-.20,(bridge.rampAt+bridge.n)/2,bw,.4,bridge.rampAt-bridge.n);
  box(south,stone,mid,bridge.high/2-.135,(bridge.s+bridge.rampAt)/2,bw,.27,Math.hypot(run,bridge.high)).rotation.x=Math.atan(bridge.high/run);
  for(const x of [bridge.l+.14,bridge.r-.14]){
    rail(x,bridge.n+.35,x,bridge.rampAt,deck,true);
    rail(x,bridge.rampAt,x,bridge.s-.12,deck);
  }
  for(const z of [177.6,199.7])for(const x of [bridge.l+.8,bridge.r-.8]){
    const h=deck(z)-court.base-.37;
    box(south,facing,x,court.base+h/2,z,.54,h,.63);
    w.block(x,z,.54,.63,deck(z)-.32,court.base-.17);
  }
  const walkName='图书馆 · 南门步桥';
  w.routes.push({name:walkName,x:mid,y:0,z:bridge.s+1.6,yaw:Math.PI},
    {name:'图书馆 · 西侧下沉楼梯',x:court.l-1.7,y:0,z:(stairN+stairS)/2,yaw:Math.PI/2},
    {name:'图书馆 · 东侧下沉楼梯',x:court.r+1.7,y:0,z:(stairN+stairS)/2,yaw:-Math.PI/2});
  w.chunks.push([bake(south),mid,187,325]);
}
