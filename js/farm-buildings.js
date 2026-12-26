import {T, bake, box, canvas, cyl, glaze, group, orb, put, rod, sign} from './kit.js';

// The employment-office plan distinguishes 林学院 (NW), 农学院 (NE) and
// 动科学院 (south). The three current affiliations/numbering are independently
// confirmed by the colleges. Sizes and detailed positions below are for play,
// refined *within* the old projected survey envelope, not a measured plan.
// https://haust.goworkla.cn/module/newsdetail/id-152107 (attachment 5)
// https://nx.haust.edu.cn/info/1096/27276.htm
// https://dk.haust.edu.cn/info/1062/16806.htm
// https://lx.haust.edu.cn/info/1138/5363.htm
export function splitFarmGroup(b) {
  const p=b.pts;
  if (p.length!==16) return [b];
  const [L,R,N]=[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1]))];
  const NW=p[2][1],NE=p[13][1],W=57, depth=19;
  // Each upper outline leaves its recess/open yard and the shared middle clear.
  const left=[[L+7,N],[L+W,N],[L+W,N+depth],[L+18,N+depth],[L+18,NW-16],
    [L+W,NW-16],[L+W,NW],[L,NW],[L,N+6]];
  const right=[[R-W,N],[R,N],[R,NE],[R-W,NE],[R-W,NE-16],
    [R-17,NE-16],[R-17,N+depth],[R-W,N+depth]];
  // Preserve the southern façade's actual survey edge rather than expanding it
  // to the width/height of the entire old bounding-box building.
  const xw=p[5][0],xe=p[11][0],za=p[5][1],zn=(p[6][1]+p[11][1])/2;
  const animal=[p[5],p[6],p[7],p[8],p[9],p[10],p[11],[xe,za],[xe-15,za],
    [xe-15,zn],[xw+15,zn],[xw+15,za]];
  const make=(farmId,name,h,pts)=> {
    const x=pts.map(q=>q[0]),z=pts.map(q=>q[1]);
    const c=[(Math.min(...x)+Math.max(...x))/2,(Math.min(...z)+Math.max(...z))/2];
    return {...b,name,c,pts:[...pts,pts[0]],farmId,h,exteriorOnly:true,heightStatus:'estimate',
      locationStatus:'校方图定位 · 游戏轮廓估算',interiorStatus:'unverified'};
  };
  return [
    make(1,'农科1号楼 · 农学院（牡丹学院）',20.6,right),
    make(2,'农科2号楼 · 动物科技学院（动物医学院）',18.25,animal),
    make(3,'农科3号楼 · 园艺与植物保护学院',20.2,left),
  ];
}
export function splitFarmRoad(roads,segments,blocks) {
  // The source centre line runs through the photographed south façade. End
  // each half at its own plaza, retaining both existing crossing endpoints.
  const animal=blocks.find(b=>b.farmId===2), link=roads[315];
  if(!animal||link?.pts.length!==2)return;
  const zs=animal.pts.map(q=>q[1]), near=Math.min(...zs), far=Math.max(...zs);
  const [a,b]=link.pts;
  if(a[1]<far+8||b[1]>near-8||a[1]-b[1]<.5)return;
  const at=z=>[a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z];
  link.pts=[a,at(far+9)];
  const last=[at(near-9),b];
  roads.push({...link,pts:last});
  const n=segments.findIndex(s=>s[0]===a[0]&&s[1]===a[1]&&s[2]===b[0]&&s[3]===b[1]);
  if(n>=0)segments.splice(n,1,[...link.pts[0],...link.pts[1],link.w*.5],[...last[0],...last[1],link.w*.5]);
}

const limestone=0xd4d1c6, frame=0x4e5957, shadow=0x45515a, dark=0x253742, sill=0xc3c1b8, gable=0xdad8cd;
let stone, curtainGlass;
function cladding() {
  if(stone)return stone;
  const tex=canvas(256,192,(p,W,H)=>{
    let seed=4299;
    const noise=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
    const dx=W/8,dz=H/8;
    p.fillStyle='#b5b2a9';p.fillRect(0,0,W,H);
    for(let j=0;j<8;j++)for(let k=0;k<8;k++){
      const v=Math.round(noise()*12);
      p.fillStyle='rgb('+(205+v)+','+(201+v)+','+(189+v)+')';
      p.fillRect(k*dx+1,j*dz+1,dx-1,dz-1);
      p.fillStyle='rgba(66,61,49,'+String(noise()*.12)+')';
      p.fillRect(k*dx+1+dx*.7,j*dz+1,1+v/6,dz-1);
    }
  });
  stone=new T.MeshLambertMaterial({map:tex,name:'Original sandstone joints · farm wings'});
  curtainGlass=new T.MeshPhongMaterial({color:0x587987,emissive:0x122027,emissiveIntensity:.22,
    specular:0xa3c2c8,shininess:86,name:'Curtain glazing · farm wings'});
  return stone;
}
function edgeFinish(g,x,y,z,W,H) {
  if(W<.05||H<.05)return;
  const geo=new T.PlaneGeometry(),uv=geo.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setXY(i,(x+(uv.getX(i)-.5)*W)/4.69,(y+(uv.getY(i)-.5)*H)/3.9);
  put(g,geo,cladding(),x,y,z,W,H,1).castShadow=false;
}
function panel(g,x,y,w,h) {
  if(w<.035||h<.04)return;
  box(g,limestone,x,y,0,w,h,.27);
  edgeFinish(g,x,y,.142,w,h);
}
function recess(g,x,y,w,h,wide=false) {
  const depth=wide?.40:.295;
  box(g,shadow,x,y,-.335,w,h,.11);
  box(g,curtainGlass,x,y,-.205,w-.10,h-.1,.054);
  for(const s of [-1,1]) {
    box(g,limestone,x+s*(w-.12)/2,y,.025,.12,h,depth);
    box(g,sill,x,y+s*(h-.08)/2,.024,w,.08,depth);
  }
  box(g,frame,x,y+h*.06,-.17,w-.19,.051,.049);
  if(wide) for(let i=1;i<5;i++)box(g,frame,x+w*(i/5-.5),y,-.15,.054,h-.06,.052);
  box(g,gable,x,y-h*.5+.055,.043,w+.15,.14,.43);
}
// In the 00:39 exterior reference the pale condensers and projecting
// top-hung panes sit below the stone reveals. These are façade meshes only.
function acUnit(g,x,y,z,width=.72){
  box(g,0xcacbc3,x,y,z,width,.39,.25);
  box(g,0x9babae,x-width*.17,y,z+.128,width*.49,.31,.018);
  for(let j=0;j<4;j++)box(g,0x596367,x-width*.17,y+(j-1.5)*.061,z+.139,width*.43,.025,.012);
  for(const k of [-1,1])box(g,frame,x+k*width*.30,y-.211,z-.04,.052,.05,.29);
}
function awning(g,x,y,z,w,h){
  const leaf=group(g,x,y+h/2,z);
  leaf.rotation.x=-.49;
  const panel=group(leaf,0,-h/2,0);
  box(panel,0x40535e,0,0,0,w,h,.046);
  box(panel,0x7898ac,0,0,.027,w-.09,h-.086,.018);
  box(panel,0xc4d6d9,0,h*.43,.038,w-.09,.022,.012);
}
function smallWindows(g,from,to,lo,hi,spacing=2.93,ribbon=false,services=false){
  const w=to-from,H=hi-lo;
  if(w<1.7){panel(g,(from+to)/2,lo+H/2,w,H);return;}
  const n=Math.max(1,Math.round(w/(ribbon?11.5:spacing))), step=w/n, cap=H*(ribbon?.28:.18);
  panel(g,(from+to)/2,lo+cap/2,w,cap);
  panel(g,(from+to)/2,hi-cap/2,w,cap);
  let p=from;
  for(let i=0;i<n;i++){
    const t=from+(i+.5)*step, W=step*(ribbon?.86:.58);
    panel(g,(p+t-W/2)/2,lo+H/2,t-W/2-p,H-2*cap);
    recess(g,t,lo+H/2,W,H-2*cap,ribbon);
    if(services && !ribbon && W>1.1){
      if(i%3===1)awning(g,t,lo+H*.49,-.093,Math.min(W-.17,1.27),Math.min(.57,H*.22));
      else acUnit(g,t+Math.min(.23,W*.14),lo+cap+.19,.205);
    }
    p=t+W/2;
  }
  panel(g,(p+to)/2,lo+H/2,to-p,H-2*cap);
}
// One crisp silhouette per glyph. No second offset copy to shimmer at a distance.
const letters=new Map();
function verticalName(g,name,x,y,maxHeight) {
  const pitch=Math.min(maxHeight/name.length,1.46);
  box(g,0x263946,x,y,.286,1.245,pitch*name.length+.13,.066);
  for(const side of [-1,1])box(g,0xbf975c,x+side*.612,y,.323,.028,pitch*name.length+.12,.022);
  for(const [j,ch] of Array.from(name).entries()){
    if(!letters.has(ch)){
      const map=canvas(256,256,c=>{
        c.font='900 224px "Microsoft YaHei","Noto Sans CJK SC",sans-serif';
        c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
        const m=c.measureText(ch),cy=128+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
        c.strokeStyle='#171d25';c.lineWidth=15;c.strokeText(ch,128,cy);
        c.fillStyle=c.strokeStyle='#fff1b3';c.lineWidth=3;c.strokeText(ch,128,cy);c.fillText(ch,128,cy);
      });
      letters.set(ch,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.07}));
    }
    const size=Math.min(1.17,pitch*1.01);
    put(g,new T.PlaneGeometry(size,size),letters.get(ch),x,y-(j-(name.length-1)/2)*pitch,.338);
  }
}
function curtain(g,center,y,w,h,columnScale) {
  const cols=Math.max(9,Math.round(w/1.34)), rows=Math.max(4,Math.round(h/1.34));
  box(g,dark,center,y,-.388,w,h,.23);
  box(g,curtainGlass,center,y,-.28,w-.14,h-.1,.096);
  const dx=w/cols,dy=h/rows;
  for(let i=1;i<cols;i++)box(g,frame,center+(i-cols/2)*dx,y,-.219,.04,h,.065);
  for(let i=1;i<rows;i++)box(g,frame,center,y+(i-rows/2)*dy,-.219,w,.039,.065);
  const shade=[0x52656d,0x75949e,0x455a69,0x7e8b8e];
  for(let i=1;i<cols;i+=3)for(let j=0;j<rows;j+=2) {
    const c=shade[(i*5+j*3)%shade.length];
    box(g,c,center+(i+.5-cols/2)*dx,y+(j+.5-rows/2)*dy,-.224,dx-.05,dy-.06,.019);
  }
  for(const i of [-1,1]){
    cyl(g,gable,center+i*w*.168,y,.16,columnScale,h,10);
    for(const u of [-1,1])box(g,frame,center+i*w*.315+u*.43,1.08,-.212,.047,2.1,.07);
  }
  const top=4.25;
  for(let i=0;i<cols;i++){
    const x=center+(i+.5-cols/2)*dx;
    const part=glaze(g,x,top,1.04,dx-.06,2.28,.042,{frame:false});
    part.rotation.x=-Math.PI*.5-.047;
    if(i%2===1)box(g,frame,x,top-.056,.91,.061,.073,2.44);
  }
  box(g,frame,center,top-.028,2.2,w,.072,.086);
}
// Three deep blue-glass bays terminate at the porch doors. The continuous
// glass rain hood is hung above the entrance, not a walkable slab.
function animalCurtain(g,center,w,h){
  const doorH=h*.325, canopyY=doorH+.40, pierW=.66, cols=5;
  const bay=(w-2*pierW)/3, rows=6, dx=bay/cols, dy=(h-doorH)/rows;
  // Leave the centre bay open at ground level. Sidelights stay glazed.
  box(g,dark,center,(h+doorH)/2,-.43,w,h-doorH,.20);
  for(let i=0;i<3;i++){
    const x=center+(i-1)*(bay+pierW);
    const lo=i===1?doorH:0;
    box(g,curtainGlass,x,(h+lo)/2,-.28,bay-.078,h-lo-.11,.077);
    if(i===1)for(const s of [-1,1]){
      const span=bay/2-2.4;
      box(g,curtainGlass,x+s*(2.4+span/2),doorH/2,-.28,span,doorH,.14);
    }
    for(let j=0;j<=cols;j++)
      box(g,frame,x+(j-cols/2)*dx,(h+lo)/2,-.226,.052,h-lo,.058);
    for(let j=0;j<=rows;j++)
      box(g,frame,x,doorH+j*dy,-.224,bay,.066,.071);
    for(let j=0;j<cols;j++){
      const u=x+(j+.5-cols/2)*dx;
      if(i===1&&Math.abs(u-center)<2.4+dx/2)continue;
      box(g,0x273840,u,doorH*.31,-.201,dx-.12,doorH*.58,.014);
      box(g,0x637071,u+dx*.18,doorH*.305,-.151,.043,.36,.12);
      for(const r of [1,3,5]) if((i+j+r)%3===0)
        awning(g,u,doorH+(r+.53)*dy,-.162,dx-.135,Math.min(dy*.53,.66));
    }
    acUnit(g,x+bay*.22,doorH+dy*2.93,.005);
    acUnit(g,x+bay*.32,doorH+dy*4.92,.005);
    if(i<2){
      const p=x+(bay+pierW)/2;
      box(g,limestone,p,h/2,.006,pierW,h,.65);
      edgeFinish(g,p,h/2,.338,pierW,h);
    }
  }
  const n=cols*3, a=w/n;
  for(let j=0;j<n;j++){
    const x=center+(j+.5-n/2)*a;
    const pane=glaze(g,x,canopyY,1.05,a-.037,2.34,.047,{frame:false});
    pane.rotation.x=-Math.PI/2+.075;
    if(j%2===0)box(g,frame,x,canopyY-.09,1.04,.052,.06,2.34);
  }
  box(g,0x788d92,center,canopyY-.08,2.20,w,.083,.088);
  for(const s of [-.329,0,.329])rod(g,frame,[center+w*s,canopyY+.63,.16],[center+w*s,canopyY-.075,2.16],.034);
}
function heroWall(g,L,H,id) {
  const A=L*.5, windowH=H*(id===2?.604:.52), wide=L*(id===2?.59:.525), mullion=2.14;
  const left=id===3?-L*.06:0, a=left-wide/2, b=left+wide/2;
  const stack=(from,to,lo,hi,count,services=false)=>{
    for(let i=0;i<count;i++)smallWindows(g,from,to,lo+(hi-lo)*i/count,lo+(hi-lo)*(i+1)/count,3.08,false,services);
  };
  stack(-A,a-mullion,0,windowH,3,id===2);
  stack(b+mullion,A,0,windowH,3,id===2);
  panel(g,a-mullion/2,windowH/2,mullion,windowH);
  panel(g,b+mullion/2,windowH/2,mullion,windowH);
  if(id===2){
    animalCurtain(g,left,wide,windowH);
    verticalName(g,'动物科技学院',a-mullion/2,windowH*.58,windowH*.78);
    verticalName(g,'动物医学院',b+mullion/2,windowH*.60,windowH*.71);
  } else {
    curtain(g,left,windowH/2,wide,windowH,.48);
    verticalName(g,id===3?'园艺与植物保护学院':'农学院·牡丹学院',A-1.48,windowH+1.47,Math.min(H-3,10.8));
  }
  stack(-A,A,windowH,H-3.7,Math.max(1,Math.round((H-windowH-3.7)/3.25)));
  smallWindows(g,-A,A,H-3.7,H-1.04,0,true);
  panel(g,0,H-.55,L,1.11);
  box(g,sill,0,H+.025,.03,L+.35,.11,.39);
  if(id===3) {
    // Open beams above the horizontal wing; no walkway/interior invented.
    const flat=L*.59,start=-flat*.42;
    for(let i=0;i<5;i++)box(g,limestone,start+flat*i/4,H+.68,-.3,.61,1.37,.65);
    box(g,sill,start+flat*.5,H+1.39,-.35,flat+.45,.28,.47);
    for(let i=0;i<19;i++)box(g,limestone,start+flat*i/18,H+1.36,-1.82,.19,.28,3.36);
  }
}
function facingPath(w,b,xc,zc,yaw) {
  for(const s of [5.2,7.4,9.7,13.1]) {
    const x=xc+Math.sin(yaw)*s,z=zc+Math.cos(yaw)*s;
    if(w.solid(x,z,.72) || w.lake(x,z)!=null)continue;
    w.routes.push({name:b.name+' · 外观',x,z,yaw:yaw+Math.PI});
    return;
  }
}
// Gameplay link between the two doors in the supplied walk-through.
// Only the public ground passage is modeled, not the labs either side.
function animalLobby(w,parent,b,x,north,south) {
  const z=(north+south)/2, length=south-north, g=group(parent,x,0,z);
  box(g,0xd0c9ba,0,.005,0,4.76,.05,length+.42);
  box(g,0xf5eee0,0,3.38,0,4.82,.28,length+.4);
  for(const s of [-1,1]){
    box(g,0xded8ca,s*2.41,1.66,0,.18,3.32,length+.24);
    box(g,0x647277,s*2.302,.42,0,.045,.84,length);
    for(const end of [-1,1]){
      box(g,frame,s*2.31,1.63,end*length/2,.16,3.26,.64);
      box(g,curtainGlass,s*2.19,1.54,end*(length/2-.85),.075,3,1.55);
      box(g,sill,s*2.12,1.18,end*(length/2-1.44),.09,.48,.068);
    }
  }
  for(const s of [-1,1]){
    box(g,frame,0,3.36,s*length/2,4.82,.39,.76);
    sign(g,s>0?'动物科技学院 · 南门':'动物科技学院 · 北门',0,3.36,s*(length/2+.39),4.62,.37,'#fff4d6','#284653',s>0?0:Math.PI);
    w.routes.push({name:'动物科技学院 · '+(s>0?'南门':'北门内院'),x,y:b.level,z:z+s*(length/2+3.4),yaw:s>0?Math.PI:0});
  }
  for(let i=-2;i<=2;i++)box(g,0xfff7ce,0,3.20,i*length/5,1.48,.063,.34);
}
export function farmShell(w,parent,b) {
  const p=b.pts, H=b.h, id=b.farmId;
  const data=p.slice(1).map(([X,Z],i)=>[...p[i],X,Z,Math.hypot(X-p[i][0],Z-p[i][1])]);
  const area=data.reduce((a,[x,z,X,Z])=>a+x*Z-X*z,0);
  const extreme=id===2?Math.max(...p.map(q=>q[1])):Math.min(...p.map(q=>q[1]));
  const primary=data.filter(([x,z,X,Z,L])=>Math.abs(z-extreme)<1.4&&Math.abs(Z-extreme)<1.4)
    .sort((a,b)=>b[4]-a[4])[0];
  const passageX=id===2?(p[3][0]+p[4][0])/2:null;
  if(id===2)animalLobby(w,parent,b,passageX,p[9][1],(p[3][1]+p[4][1])/2);
  for(const [x,z,X,Z,L] of data) {
    if(L<.13)continue;
    const xc=(x+X)/2,zc=(z+Z)/2,yaw=Math.atan2(z-Z,X-x)+(area>0?Math.PI:0);
    const piece=group(parent,xc,0,zc,yaw);
    if(primary&&xc===(primary[0]+primary[2])/2&&zc===(primary[1]+primary[3])/2){
      heroWall(piece,L,H,id);
      facingPath(w,b,xc,zc,yaw);
    }else if(id===2&&x===p[9][0]&&z===p[9][1]){
      const c=(passageX-xc)/Math.cos(yaw);
      smallWindows(piece,-L/2,c-2.4,0,3.65);
      smallWindows(piece,c+2.4,L/2,0,3.65);
      panel(piece,c,3.53,4.8,.25);
      for(let f=1;f<5;f++)smallWindows(piece,-L/2,L/2,H*f/5,H*(f+1)/5,3.34,f===4);
      box(piece,sill,c,3.74,1.12,8.5,.18,2.74);
    }else{
      const count=Math.max(2,Math.round(H/3.6));
      for(let f=0;f<count;f++)smallWindows(piece,-L/2,L/2,H*f/count,H*(f+1)/count,3.34,f===count-1&&L>18);
    }
  }
  const cap=new T.ShapeGeometry(new T.Shape(p.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z))));
  cap.rotateX(-Math.PI/2);
  put(parent,cap,0x8e9592,0,H,0);
}

// The front photograph shows three straight public flights and two planted
// dividers, not the open side switchback of the adjacent façade. All widths
// and heights here are playable estimates, not surveyed dimensions.
function plazaStair(w,g,x,z,Y,L) {
  const half=L*.386, middle=half*.535, planter=half*.086, landing=L*.496;
  const front=14.65, crest=1.06, back=-8.25, deckY=Y+4.14;
  // Use the lowest part of the slightly sloping approach, so the visible
  // first riser can still be climbed even at the low end of a side flight.
  const foot=Math.min(...Array.from({length:31},(_,i)=>w.land(x+half*(2*i/30-1),z-front-.25)))+.025;
  const rise=deckY-foot, count=Math.max(24,Math.ceil(rise/.172));
  const run=(front-crest)/count, stepHeight=rise/count;
  const lanes=[[-half,-middle-planter],[-middle,middle],[middle+planter,half]];
  const st=w.farmPortalStair={x,z,half,middle,planter,landing,front,crest,back,deckY,foot,count,run,stepHeight,lanes,
    rect:[x-half,z-front,x+half,z-crest]};
  const stoneBase=Math.min(Y,foot)-.45;
  const block=(u,v,a,b,top,bottom)=>w.block(x-u,z-v,a,b,top,bottom);
  const part=(col,u,y,v,a,b,c)=>box(g,col,u,y-Y,v,a,b,c);
  const blockRail=(u,v,a,b,y)=>block(u,v,a,b,y+1.52,y-.185);
  // Real treads from one law shared with collision and floor lookup.
  for(let i=0;i<count;i++){
    const high=foot+(i+1)*stepHeight, v=front-(i+.5)*run;
    for(const [a,b] of lanes) {
      const u=(a+b)/2,d=b-a;
      part(i%6===3?0xb4b4ac:0xc5c3ba,u,(high+stoneBase)/2,v,d,high-stoneBase,run+.004);
      part(0x969992,u,high-.027,v+run*.478,d-.035,.052,.058);
    }
    for(const s of [-1,1]) {
      const u=s*(middle+planter/2), edge=s*(half-.134);
      part(0xc4c0b4,u,(high+.46+stoneBase)/2,v,planter,high+.46-stoneBase,run+.004);
      part(0x847960,u,high+.471,v,planter-.30,.043,run+.002);
      block(u,v,planter,run+.02,high+1.37,stoneBase);
      part(0xc1bdb0,edge,high+.237,v,.268,.474,run+.004);
      blockRail(edge,v,.268,run+.04,high);
      if(i%4===2) {
        part(0x727b70,edge,high+.76,v,.043,.62,.043);
        if(i%8===2){
          for(let j=0;j<3;j++){
            const e=(j-1)*.24;
            orb(g,[0x526046,0x647450,0x4c6448][j],u+e,high-Y+.75+.085*(i%3),v+e,.44,.49+(j%2)*.17,.42);
          }
        }
      }
    }
    block(0,v,2*half,run+.008,high-.375,stoneBase); // no tunneling below stair
  }
  for(const s of [-1,1])
    for(const t of [.785,1.07])rod(g,0x858e84,[s*(half-.134),foot-Y+t,front],[s*(half-.134),deckY-Y+t,crest],.031);

  // The side terraces span open ground passages. High slabs/railings must
  // never become ground-level air walls; only their visible posts block below.
  part(0x9b9d96,0,deckY-.195,(back+crest)/2,2*landing,.39,crest-back);
  part(0xc2c0b6,0,deckY-.037,(back+crest)/2,2*landing+.037,.074,crest-back+.027);
  block(0,(back+crest)/2,2*landing,crest-back,deckY-.023,deckY-.43);
  for(const s of [-1,1]) {
    const u=s*(landing-.47);
    part(0x92958e,u,(deckY-.32+stoneBase)/2,(back+crest)/2,.92,deckY-.32-stoneBase,crest-back);
    block(u,(back+crest)/2,.92,crest-back,deckY-.29,stoneBase);
    // A small dark underside band reads as the flanking through-opening
    // from the public forecourt without sealing the opening.
    part(0x737971,s*(half+landing)/2,deckY-.24,crest+.025,landing-half,.38,.08);
  }
  const guard=(a,b,v,u,len)=>{
    const side=v==null, x0=side?u:(a+b)/2, z0=side?(a+b)/2:v, span=b-a;
    const dim=d=>[side?d:span,side?span:d];
    for(const [dy,c,t] of [[.12,0xa4a79a,.24],[.55,frame,.039],[.89,frame,.043],[1.22,frame,.055]]){
      const [A,B]=dim(dy===.12?.17:.067);part(c,x0,deckY+dy,z0,A,t,B);
    }
    for(let k=a+.075;k<b;k+=len){
      part(frame,side?x0:k,deckY+.68,side?k:z0,.058,1.29,.058);
    }
    blockRail(x0,z0,...dim(.19),deckY);
  };
  guard(-landing,landing,back+.11,null,1.48);
  for(const s of [-1,1]){
    guard(back+.10,crest-.02,null,s*(landing-.12),1.38);
    guard(s<0?-landing+.12:half-.10,s<0?-half+.10:landing-.12,crest-.055,null,1.43);
  }
  w.routes.push({name:'农科1／3号楼 · 共享前庭大阶梯',x,z:z-front-2.50,y:w.land(x,z-front-2.50),yaw:0});
  return st;
}

export function farmPortalFloor(w,p,x,z) {
  const s=w.farmPortalStair;
  if(!s)return;
  const u=s.x-x,v=s.z-z;
  if(v>=s.crest-1e-6 && v<=s.front+1e-6 && s.lanes.some(([a,b])=>u>=a && u<=b)){
    const i=Math.min(s.count,Math.max(1,Math.floor((s.front-v)/s.run+1e-8)+1));
    return s.foot+i*s.stepHeight;
  }
  // Do not lift people from the ground passages onto the terrace overhead.
  if(p.y>=s.deckY-.36 && v>=s.back && v<=s.crest && Math.abs(u)<=s.landing+.018)
    return s.deckY;
}

export function farmPortalFootOnly(w,x,z,r) {
  const s=w.farmPortalStair;
  if(!s)return false;
  return Math.abs(x-s.x)<s.half+r && z+r>s.z-s.front && z-r<s.z-s.crest;
}

export function farmPortal(w) {
  const plots=w.buildings.filter(b=>b.farmId);
  if(plots.length!==3)return;
  const a=plots.find(b=>b.farmId===1),b=plots.find(b=>b.farmId===3);
  const edge1=Math.min(...a.pts.map(q=>q[0])),edge3=Math.max(...b.pts.map(q=>q[0]));
  const x=(edge1+edge3)/2, z=Math.min(...a.pts.map(q=>q[1]))+7.5;
  const Y=w.land(x,z),g=group(w.scene,x,Y,z,Math.PI),h=16.5,L=edge1-edge3;
  const stair=plazaStair(w,g,x,z,Y,L), platform=stair.deckY-Y;
  // The user's photo shows open air and shadow through the beams, and all
  // tall piers start at the common top landing rather than the parking lot.
  box(g,limestone,0,h,0,L,1.42,1.9);
  edgeFinish(g,0,h,.959,L,1.42);
  box(g,sill,0,h-.15,-4.64,L+.20,.42,.43);
  for(let i=0;i<18;i++)box(g,0xaaa8a0,-L*.47+L*.94*i/17,h-.34,-2.33,.29,.47,4.82);
  const pier=-1.00;
  // Three visible piers per wing flank the wider central opening;
  // written names remain on the two inner piers. Dimensions are illustrative.
  for(const s of [-1,1])for(const f of [.25,.345,.44]){
    const p=s*L*f;
    box(g,limestone,p,(h+platform)/2,pier,1.37,h-platform,1.54);
    edgeFinish(g,p,(h+platform)/2,pier+.773,1.37,h-platform);
    box(g,limestone,p,h-.70,pier*.5,1.45,.32,2.72);
    w.block(x-p,z-pier,1.37,1.54,Y+h,stair.deckY-.18);
  }
  const names=group(g,0,0,pier+.53); // proud of the stone, while leaving a clear landing lip
  verticalName(names,'农学院·牡丹学院',-L*.25,9.03,8.1);
  verticalName(names,'园艺与植物保护学院',L*.25,9.12,8.3);
  // Mirror the beam lettering outward (the other sides remain undocumented).
  sign(g,'明  德  博  学     日  新  笃  行',0,h,.976,L*.69,1.20,'#fff1be','#273d49',0);
  w.chunks.push([bake(g),x,z,360]);
}
