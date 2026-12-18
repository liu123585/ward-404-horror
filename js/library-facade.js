// Game art pass, not a measured survey. Public visual references:
// https://zjc.haust.edu.cn/images/17/03/13/1luyag3hk3/MG9252.JPG
// https://www.haust.edu.cn/images/tsg.jpg
// https://k.sina.cn/article_7063875421_p1a50a2f5d00100wmbv.html
// https://www.eduego.com/school280/tuji/1413.html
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
      const img=p.getImageData(0,0,W,H);
      for(let y=0;y<H;y++) for(let x=0;x<W;x++){
        const i=(x+y*W)*4;
        const grain=(rng()-.5)*13+1.5*Math.sin(x*55/W+y*41/H);
        for(let j=0;j<3;j++) img.data[i+j]+=grain;
      }
      p.putImageData(img,0,0);
    }),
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
    const img=p.getImageData(0,0,W,H);
    for(let i=0;i<img.data.length;i+=4){const k=(rng()-.5)*12;for(let j=0;j<3;j++)img.data[i+j]+=k;}
    p.putImageData(img,0,0);
  });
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
      for(const k of [-1,1]) arc(g,precast,x,b+step*.55+k*ph/2,z,r+.21,.137,angle,span,36);
      for(let panel=0;panel<=9;panel++){
        const a=angle+span*panel/9;
        const p=box(g,soffit,x+(r+.14)*Math.cos(a),b+step*.55,z+(r+.14)*Math.sin(a),.046,ph,.105);
        p.rotation.y=-a+Math.PI/2;
      }
    }
    arc(g,floor%2?cap:bronze,x,b+.17,z,r+.205,.20,-Math.PI,TAU,64);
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
  roofRing(g,soffit,height-1.14,.16,136,130);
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
    for(const u of [-48,-24,0,24,48]){
      box(g,0x8a8579,u,height-.985,side*65.12,.72,.36,1.65);
      box(g,0x8a8579,side*67.9,height-.985,u,1.65,.36,.72);
    }
    box(g,limestone,0,height-.44,side*id/2,iw,.25,.56);
    box(g,limestone,side*iw/2,height-.44,0,.56,.25,id);
  }
  // Low centre terrace, leaving the wells open from above. Below this roof
  // elevation the established fifth-floor game slab/rooms remain in place.
  box(g,0x68675f,0,t-.11,0,iw-.5,.22,16.5);
  box(g,0x777871,-1,t-.11,0,12.7,.22,id-.38);
  for(const side of [-1,1]){
    const x=side*29;
    box(g,0x586746,x,t-.06,side*6.42,35.6,.13,2.65);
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
  stoneWing(g,F,12,-60,0,18,{start:1,floors:main,step,count:4});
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
  curtain(g,F,36.24,-54,0,15.52,step,main,{bottom:1});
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
      const h=step-0.65;
      box(g,limestone,u,step+h/2,side*60.31,.66,h,.47);
    }
  }
  // Monumental drum with its own low cap under the high outer cornice.
  arc(g,precast,52,main*step+.02,-48,13.63,.25,-Math.PI,TAU,64);
  const drumCap=put(g,new T.CylinderGeometry(13.56,13.56,.18,64),cap,52,main*step+.16,-48);
  drumCap.name='浮雕圆筒低屋盖';
  silhouette(g,F,height,top);

  // A modest label above the public approach; route markers stay original.
  sign(g,'河南科技大学图书馆',-19,5.27,-60.63,18,.90,'#ded5c1',null,Math.PI);
}

// User's north-side photo places the flight BETWEEN the relief drum and the
// north wing under the continuous roof, not on the open plaza. Scale is estimated.
export const libraryNorthWell=Object.freeze({l:-133.8,r:-113.78,n:52.08,s:68.36,top:4.6,steps:24,landing:3.42});
const northStair=libraryNorthWell;
const northInside=(x,z)=>x>=northStair.l&&x<=northStair.r&&z>=northStair.n&&z<northStair.s;
const northRun=(northStair.s-northStair.n)/northStair.steps;
const northTread=z=>{
  const i=Math.min(northStair.steps-1,Math.floor(Math.max(0,z-northStair.n)/northRun));
  return (i+1-Number(i>=8)-Number(i>=16))*northStair.top/(northStair.steps-2);
};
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
  for(let i=0;i<st.steps;i++){
    const z=st.n+(i+.5)*northRun,t=northTread(z);
    box(clear,i%4===3?0xb9b5aa:pale,mid,t/2,z,width,t,northRun+.004);
    if(i!==8&&i!==16)box(clear,edge,mid,t+.006,z-northRun*.44,width-.08,.014,.043);
    // Low stone lanes echo the dividers in the photo without projecting down the plaza.
    for(const x of [mid-width/6,mid+width/6]){
      box(clear,trim,x,t+.105,z,.22,.21,northRun+.006);
      w.block(x,z,.22,northRun+.006,t+.27,t-.11);
    }
  }
  const zmid=(st.s+st.n)/2;
  // The flank next to the drum begins farther back; keep the first steps
  // visible obliquely from the plaza, like the reference photo.
  for(const [edgeX,dir] of [[st.l,-1],[st.r,1]]){
    const x=edgeX+dir*.30,start=st.n+(dir>0?5.14:0);
    const depth=st.s-start, wallZ=(start+st.s)/2;
    if(dir>0) for(let i=0;st.n+i*northRun<start;i++){
      const z=st.n+(i+.5)*northRun,t=northTread(z);
      box(clear,trim,edgeX,t+.13,z,.24,.26,northRun);
      w.block(edgeX,z,.24,northRun+.01,t+.34,t-.12);
    }
    box(clear,side,x,2.6,wallZ,.6,5.2,depth);
    for(let floor=1;floor<4;floor++){
      const h=floor*4.6;
      box(clear,trim,x,h+.1,wallZ,.62,.42,depth);
      box(clear,dark,x,h+2.18,wallZ,.22,3.48,depth-.52);
      for(let i=0;i<=5;i++)box(clear,trim,x,h+2.17,start+.25+i*(depth-.5)/5,.28,3.54,.105);
    }
    box(clear,trim,x,8.07,start+.24,.75,16.14,.52);
    w.block(x,wallZ,.58,depth+.035,8.9,-.18);
  }
  box(clear,pale,mid,y-.16,st.s+st.landing/2,width,.32,st.landing);
  tile(clear,paving,mid,y+.009,st.s+st.landing/2,width-.05,st.landing,3.35);
  // Reference: 720yun public campus panorama, library north forecourt
  // scene 3475095. The upper connecting bands sit deep behind the broad stair.
  // Leave the entire existing 2F walking route below these bands unchanged.
  const recessRibbon=st.s+2.15;
  for(let k=2;k<=4;k++){
    const band=k*4.6;
    box(clear,0xbeb9ae,mid,band+.15,recessRibbon,width,.58,.86);
    box(clear,0x9f9b92,mid,band-.19,recessRibbon-.12,width,.095,.81);
    if(k===4)continue;
    box(clear,0x394d50,mid,band+1.96,recessRibbon+.26,width-.62,2.32,.12);
    for(let i=0;i<=6;i++)box(clear,trim,st.l+.25+(width-.5)*i/6,band+1.96,recessRibbon+.11,.126,2.34,.18);
    box(clear,0xb9b4ab,mid,band+3.32,recessRibbon,width,.36,.67);
    w.block(mid,recessRibbon,width,.21,band+3.41,band+.37);
  }
  // Rear of the recess joins the existing 2F floor; no new door name is asserted.
  w.routes.push({name:'图书馆 · 北侧大楼梯',x:mid,z:st.n-2.3,y:0,yaw:0},
    {name:'图书馆 · 北侧二楼平台',x:mid,z:st.s+1.78,y,yaw:Math.PI});
  w.chunks.push([bake(clear),mid,zmid,328]);
}

// Source: user describes the exterior stair ascending west to an isolated 2F
// terrace. The school lakeside photo (https://www.haust.edu.cn/images/tsg.jpg)
// confirms the visual vocabulary of a pale balustrade with square pillars, not
// the southern door alignment. Public B1 source: https://cwyzcglb.haust.edu.cn/info/1461/6101.htm.
// The exact B1 door and all metric sizes below are game approximations.
const court={l:-152,r:-132,n:173,s:204,flatEnd:194,base:-3.02};
const bridge={l:-146.4,r:-137.6,n:172.8,s:204.2,rampAt:201.6,high:.24};
const climb={l:-111,r:-87,n:177,s:191,top:4.6,steps:24};
const terrace={l:-129,r:climb.l,n:174.8,s:192};
const inRect=(q,x,z)=>x>=q.l&&x<=q.r&&z>=q.n&&z<=q.s;
const between=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const upper=(x)=>climb.top*between(Math.ceil(climb.r-x),0,climb.steps)/climb.steps;
const lower=(z)=>court.base*(between(Math.ceil((court.s-z)*2.4),0,24)/24);
const deck=(z)=>bridge.high*between((bridge.s-z)/(bridge.s-bridge.rampAt),0,1);
export const librarySouthCut=(x,z)=>inRect(court,x,z);
export const librarySouthGround=(p,x,z)=>{
  if(inRect(climb,x,z))return upper(x);
  if(inRect(terrace,x,z))return terrace.s>=z&&p.y>3.75?climb.top:null;
  if(inRect(bridge,x,z)&&p.y>=-.42)return deck(z);
  if(librarySouthCut(x,z))return lower(z);
  return null;
};
export const librarySouthFootOnly=(x,z)=>inRect(climb,x,z)||inRect(terrace,x,z)||librarySouthCut(x,z)||inRect(bridge,x,z);
export function librarySouth(w,g,basePaving) {
  const stone=0xc8c3b6, tread=0xbeb8ab, iron=0x4e5e67, facing=0xa3a29c, cap=0xd8d2c2, gr=0x718286;
  const south=group(w.scene);
  south.name='开元图书馆 · 南面室外二层与桥式门厅';
  // Split the grade paving around the depression; this formerly covered the
  // whole library yard as a single non-draped plane.
  function pave(l,n,r,s){ tile(south,basePaving,(l+r)/2,.038,(n+s)/2,r-l,s-n,5); }
  pave(-240,18.5,-44,court.n);
  pave(-240,court.n,court.l,court.s);
  pave(court.r,court.n,-44,court.s);
  pave(-240,court.s,-44,207.5);

  function Xrail(a,b,z,height,bottom=height-.23) {
    const mid=(a+b)/2,len=b-a;
    box(south,stone,mid,height+.34,z,len,.14,.27);
    box(south,cap,mid,height+1.06,z,len,.12,.28);
    for(let x=a+.11;x<b;x+=.79)box(south,facing,x,height+.66,z,.115,.69,.13);
    for (const x of [a+.25,b-.25])box(south,cap,x,height+.58,z,.37,1.22,.42);
    w.block(mid,z,len,.24,height+1.13,bottom);
  }
  function Zrail(x,a,b,height,bottom=height-.23) {
    const mid=(a+b)/2,len=b-a;
    box(south,stone,x,height+.34,mid,.27,.14,len);
    box(south,cap,x,height+1.06,mid,.28,.12,len);
    for(let z=a+.11;z<b;z+=.79)box(south,facing,x,height+.66,z,.13,.69,.115);
    for (const z of [a+.25,b-.25])box(south,cap,x,height+.58,z,.42,1.22,.37);
    w.block(x,mid,.24,len,height+1.13,bottom);
  }
  // A B1 landing behind retaining walls, not a guess about the actual floorplan.
  const cz=(court.n+court.flatEnd)/2,cx=(court.l+court.r)/2,cw=court.r-court.l,zLen=court.flatEnd-court.n;
  box(south,tread,cx,court.base-.14,cz,cw,.28,zLen);
  for(let x=court.l+1;x<court.r;x+=1.6)box(south,0x9b9891,x,court.base+.008,cz,.04,.016,zLen);
  for (const x of [court.l,court.r]) {
    box(south,facing,x,court.base/2,(court.n+court.s)/2,.32,-court.base,court.s-court.n);
    Zrail(x,court.n,court.s,0,court.base-.25);
    for(const z of [176,182,188,194,200])box(south,0xe0d6ad,x+(x===court.l?.193:-.193),-.76,z,.08,.19,1.12);
  }
  box(south,facing,cx,court.base/2,court.n,cw,-court.base,.38);
  w.block(cx,court.n,cw,.42,-.32,court.base-.28);
  const cave=glaze(south,cx,-1.74,court.n+.232,7.4,2.3,.12,{frame:iron,divisions:3});
  cave.name='地下层立面示意，不进馆';
  sign(south,'B1  南侧外平台 · 位置示意',cx,-.35,court.n+.41,8.2,.55,'#fff1cf','#375260');
  const grain=0xe6deca;
  // Exact tread top matches lower(z). A separate bridge overhead leaves the
  // sunken path traversable without switching to the deck.
  for(let i=0;i<24;i++){
    const z=court.s-(i+.5)/2.4,y=court.base*(i+1)/24;
    box(south,i%2?tread:stone,cx,y-.18,z,cw,.36,1/2.4);
    box(south,grain,cx,y+.005,z+1/4.8-.036,cw-.12,.01,.065);
  }

  // Bridge/deck is near ground floor level. The span crosses the B1 well,
  // whereas the second-floor terrace below in this file sits separately east.
  const bx=(bridge.l+bridge.r)/2,bw=bridge.r-bridge.l;
  box(south,stone,bx,bridge.high-.19,(bridge.rampAt+bridge.n)/2,bw,.38,bridge.rampAt-bridge.n);
  const run=bridge.s-bridge.rampAt;
  box(south,stone,bx,bridge.high/2-.116,(bridge.s+bridge.rampAt)/2,bw,.234,Math.hypot(run,bridge.high)).rotation.x=Math.atan(bridge.high/run);
  for (const x of [bridge.l+.18,bridge.r-.18]) {
    Zrail(x,bridge.n+.28,bridge.rampAt,bridge.high,-.4);
    Zrail(x,bridge.rampAt,bridge.s-.07,.12,-.4);
  }
  for (const z of [180,194]){
    for (const x of [bridge.l+.35,bridge.r-.35]){
      const ht=bridge.high-court.base-.4;
      box(south,facing,x,court.base+ht/2,z,.54,ht,.66);
      w.block(x,z,.54,.66,-.46,court.base-.05);
    }
  }
  sign(south,'南 门',bx,3.37,173.48,4.4,.8,'#fff0d3','#435660');
  sign(south,'二层室外平台 →',terrace.r+5,1.36,climb.s+.2,4.3,.48,'#fff1cf','#455965');

  const tx=(terrace.l+terrace.r)/2,tz=(terrace.n+terrace.s)/2,tw=terrace.r-terrace.l,td=terrace.s-terrace.n;
  box(south,cap,tx,climb.top-.22,tz,tw,.44,td);
  for(let x=terrace.l+1;x<terrace.r;x+=1.3)box(south,0x9d9d95,x,climb.top+.007,tz,.042,.012,td);
  for (const x of [terrace.l+.68,terrace.r-.68]) for(const z of [terrace.n+.71,terrace.s-.67]){
    box(south,facing,x,2.08,z,.53,4.16,.53);w.block(x,z,.53,.53,4.3,-.08);
  }
  Xrail(terrace.l,terrace.r,terrace.n+.22,climb.top,3.6);
  Xrail(terrace.l,terrace.r,terrace.s-.2,climb.top,3.6);
  Zrail(terrace.l+.15,terrace.n,terrace.s,climb.top,3.6);
  Zrail(terrace.r-.12,terrace.n,climb.n,climb.top,3.6);
  Zrail(terrace.r-.12,climb.s,terrace.s,climb.top,3.6);
  // Guard physically keeps the rest of 2F isolated from the reading rooms.
  sign(south,'二层室外平台 · 不通馆内',tx,5.58,terrace.n+.48,8.4,.58,'#fff3ca','#395361');
  for(let i=0;i<climb.steps;i++){
    const x=climb.r-i-.5,y=(i+1)*climb.top/climb.steps,z=(climb.n+climb.s)/2;
    box(south,stone,x,y/2,z,1,y,climb.s-climb.n);
    box(south,grain,x+.43,y+.006,z,.07,.012,climb.s-climb.n-.12);
  }
  for(const z of [climb.n,climb.s]){
    const a=[climb.r,.94,z],b=[climb.l,climb.top+.94,z];
    for(let i=0;i<=climb.steps;i+=2){
      const x=climb.r-i,y=i*climb.top/climb.steps;
      box(south,iron,x,y+.44,z,.12,.92,.12);
    }
    rod(south,gr,a,b,.057);
    w.block((climb.l+climb.r)/2,z,climb.r-climb.l,.18,climb.top+1.12,-.18);
  }
  w.routes.push({ name:'图书馆 · 南门外步桥（位置示意）',x:bx,y:0,z:bridge.s+1.5,yaw:Math.PI },
    { name:'图书馆 · 南侧大楼梯东口',x:climb.r+1.5,y:0,z:(climb.n+climb.s)/2,yaw:-Math.PI/2 });
  w.chunks.push([bake(south),-135,187,325]);
}
