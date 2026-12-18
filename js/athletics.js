import { T, box, cyl, sign, put, orb, group, bake, canvas, tile, rod } from './kit.js';
import { bell, tone } from './sound.js';
import { station } from './venues.js';

// 249/316 wrap the athletics parcel east of 菁园 and southeast of 农医.
// The university map and field photographs support the location and west stand;
// stage, courts, dimensions and exact offsets remain gameplay estimates.
export const mainStadium = Object.freeze({ x:-43, z:1287, a:61.5, b:93, n:'开元主体育场', kind:'track', primary:true });
// Owner-confirmed south row: one broad basketball ground, then four tennis
// courts toward the west. Three adjoining regulation gameplay lanes share the
// basketball slab, with one pair of hoops per lane. Positions are game offsets.
export const annexBasketPads = [41.2,24.1,7].map((x,i)=>({
  x,z:1415.5,a:8.55,b:15.8,n:'主体育场南侧篮球场 · '+(i+1)+' 号场',southStadium:true,
}));
export const southTennisPads = [-13,-32,-51,-70].map((x,i)=>({
  x,z:1421.5,a:9,b:17.8,n:'主体育场南侧 · 网球 '+(i+1)+' 号场',kind:'tennis',secureMesh:true,
}));
export const fields = [
  { x:-903,z:476,a:55,b:96,n:'嘉园田径场',kind:'track' },
  { x:-791,z:556,a:10,b:18,n:'网球场',kind:'tennis' },
  { x:-767,z:556,a:9,b:15,n:'排球场',kind:'volley' },
  mainStadium,
  ...southTennisPads,
  {x:35,z:1346,a:5.8,b:11,n:'主体育场 · 羽毛球练习场',kind:'badminton'},
  {x:-96.4,z:1348.4,a:8.05,b:2.8,n:'主体育场 · 单杠区',kind:'bars'},
];
const iron=0x344958, cream=0xf7f1dd, blue=0x246994;
const radius=36.5, half=(400-2*Math.PI*(radius+.3))/4;
const line=(c,x,z,u,v)=>{ c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke(); };
function mark(c,x,z,r,start=0,end=2*Math.PI) {
  c.beginPath(); c.arc(x,z,r,start,end); c.stroke();
}
function paint(g,q,draw) {
  const tex=canvas(q.kind==='track'?1380:710,q.kind==='track'?2400:1200,(c,W,H)=>{
    c.translate(W/2,H/2);c.scale(W/(2*q.a),H/(2*q.b));
    c.strokeStyle='#fffae9';c.lineWidth=.095;
    draw(c);
  });
  const material=q.primary?new T.MeshLambertMaterial({map:tex,alphaTest:.28}):tex;
  const m=put(g,new T.PlaneGeometry(2*q.a,2*q.b),material,0,.028,0);
  m.rotation.x=-Math.PI/2;
  m.castShadow=false;
}
function net(g,width,height,depth) {
  for(const s of [-1,1]) cyl(g,cream,s*width/2,height/2,0,.057,height);
  box(g,cream,0,height,0,width,.065,.078);
  const t=canvas(320,128,(c,W,H)=>{
    c.strokeStyle='#e6eedda0';c.lineWidth=2;
    for(let x=0;x<W;x+=10) line(c,x,0,x,H);
    for(let z=0;z<H;z+=12) line(c,0,z,W,z);
  });
  const material=new T.MeshBasicMaterial({map:t,side:T.DoubleSide,transparent:true,depthWrite:false});
  const panel=(w,h,x,y,z,angle)=>{put(g,new T.PlaneGeometry(w,h),material,x,y,z).rotation.y=angle;};
  if(depth) {
    for(const s of [-1,1])panel(depth,height,s*width/2,height/2,depth/2,Math.PI/2);
    panel(width,height,0,height/2,depth,0);
    put(g,new T.PlaneGeometry(width,depth),material,0,height,depth/2).rotation.x=-Math.PI/2;
  } else panel(width,Math.min(1,height),0,height-Math.min(1,height)/2,0,0);
}

// Admissions gallery and the 2024 campus sports meet both show one prominent
// projecting canopy with open colour-block seating to either side. Its relative
// position is kept on the existing west game stand; the full survey is pending.
function mainStandFacade(g) {
  const concrete=0xddd8c8, pale=0xeee8d8, dark=0x384242, glazing=0x46606a;
  const roof=group(g,-51,7.37,0);
  roof.rotation.z=-.083;
  box(roof,0x787d76,-.45,.20,0,11.6,.31,50.5);
  box(roof,pale,5.39,.11,0,.31,.31,50.75);
  box(roof,0x555d5b,5.49,-.085,0,.15,.09,50.62);
  for(let z=-24;z<=24;z+=2.4)
    box(roof,0xc4c3b9,-.38,-.09,z,11.52,.095,.22);
  // Distinct light/skylight panels visible beneath the dark roof in the photo.
  for(const X of [-3.15,.10,3.15]) for(let Z=-20;Z<=20;Z+=4.0){
    box(roof,0x374241,X,-.011,Z,1.71,.13,2.36);
    box(roof,0xe2dfc8,X,-.085,Z,1.49,.020,2.12);
  }
  for(const z of [-20,-12,-4,4,12,20]){
    const brace=box(g,dark,-51.4,6.40,z,8.2,.25,.25);
    brace.rotation.z=-.17;
  }
  box(g,pale,-54.12,1.62,0,.34,3.24,88);
  box(g,pale,-54.12,4.09,0,.34,1.7,44);
  for(let z=-41;z<=41;z+=3.85) {
    box(g,glazing,-54.32,1.71,z,.085,.92,2.71);
    box(g,glazing,-53.929,1.90,z,.069,.78,2.48);
    box(g,concrete,-54.38,.39,z+.97,.09,.63,1.7);
  }
  for(const z of [-20,-7,7,20]) {
    box(g,concrete,-54.08,4.6,z,.68,4.40,.84);
    box(g,pale,-54.04,6.94,z,1.03,.36,1.08);
  }
  box(g,dark,-54.10,5.56,0,.36,1.12,41);
  box(g,0xc5c0ae,-53.84,5.56,0,.15,1.12,20);
  for(let z=-9;z<=9;z+=2.25) box(g,glazing,-53.74,5.61,z,.10,.83,1.77);
  box(g,pale,-53.70,4.10,0,.27,.23,17);
  for(const s of [-1,1]) {
    box(g,pale,-53.84,2.24,s*2.4,.24,1.12,2.1);
    box(g,dark,-53.68,1.53,s*10.5,.16,2.58,3.1);
  }
  for(let z=-19;z<=19;z+=1.72)
    box(g,concrete,-54.42,5.55,z,.14,1.17,.09);
  box(g,pale,-54.4,5.0,0,.2,.15,41.4);
}
// Recent owner-supplied west elevation: pale square cladding, black-blue
// glass, gold signage and a centered, covered public entrance. Distinct from
// the east-facing bleachers and podium. Concealed interior remains schematic.
let westMats;
function frontageMaterials(){
  const grid=canvas(72,72,(c,W,H)=>{
    c.fillStyle='#c7c8be';c.fillRect(0,0,W,H);
    const g=c.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'#eee9d8');g.addColorStop(.52,'#cbc9bc');g.addColorStop(1,'#a9a99e');
    c.fillStyle=g;c.fillRect(1,1,W-2,H-2);
    c.fillStyle='#f8f4e380';c.fillRect(1,1,W-2,1);c.fillRect(1,1,1,H-2);
    for(let i=0;i<9;i++){
      c.fillStyle=i%2?'#737c7011':'#fffce711';
      c.fillRect(3+(17*i)%(W-6),4+(7*i)%16,2,(H-6)*.63);
    }
  });
  const glass=canvas(180,180,(c,W,H)=>{
    const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#4d606a');g.addColorStop(.48,'#41535c');g.addColorStop(1,'#141c21');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    const sheen=c.createLinearGradient(W*.08,0,W*.94,H);
    sheen.addColorStop(0,'#b8cfca22');sheen.addColorStop(.49,'#b8cfca00');
    sheen.addColorStop(.73,'#d0e6eb22');sheen.addColorStop(1,'#a8bfc300');
    c.fillStyle=sheen;c.fillRect(0,0,W,H);
  });
  const pavers=canvas(100,100,(c,W,H)=>{
    c.fillStyle='#887569';c.fillRect(0,0,W,H);
    for(let j=0;j<4;j++)for(let i=-1;i<4;i++){
      c.fillStyle=['#905d50','#9a6854','#a36e5d','#855d53'][(i+2*j+12)%4];
      c.fillRect((i+.5*(j%2))*W*.5+1,j*H/4+1,W*.5-2,H/4-2);
    }
  });
  return {grid,glass:new T.MeshPhongMaterial({map:glass,color:0xc2c6c8,shininess:68,specular:0x536572}),pavers};
}
function westStadium(w,q,g) {
  const {grid,glass,pavers}=westMats??=frontageMaterials();
  const facing=-Math.PI/2, front=-64.0, pale=0xd9d6c6, trim=0xb3b2a9, metal=0x343c3d, gold='#deb448';
  const face=(x,y,z,W,H,mat=grid,modules=.57)=>{
    const plane=new T.PlaneGeometry(W,H), uv=plane.getAttribute('uv');
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*W/modules,uv.getY(i)*H/modules);
    const m=put(g,plane,mat,x,y,z);m.rotation.y=facing; m.castShadow=false;return m;
  };
  const darkPane=(x,y,z,W,H)=>{
    const m=put(g,new T.PlaneGeometry(W,H),glass,x,y,z);
    m.rotation.y=facing; m.castShadow=false;return m;
  };
  const tileBlock=(x,y,z,W,H,D)=>{
    box(g,pale,x,y,z,W,H,D);
    face(x-W/2-.004,y,z,D,H);
  };
  // A modeled façade with a covered center and screened side wings. The stand
  // retains its field-side structure; doors here are exterior appearance only.
  tileBlock(front+2.6,.51,0,5.2,.96,86);
  for(const side of [-1,1]){
    for(let j=0;j<7;j++){
      const z=side*(19.25+j*3.65);
      for(const y of [1.80,4.17]) {
        box(g,metal,front+.23,y,z,.26,1.70,3.47);
        darkPane(front+.091,y,z,3.41,1.63);
        for(let k=-2;k<=2;k++)box(g,0x677179,front+.071,y,z+k*.58,.08,1.66,.036);
        box(g,trim,front-.1,y-.88,z,.4,.10,3.44);
      }
      tileBlock(front+.12,2.74,z+1.82*side,.88,4.46,.33);
    }
    tileBlock(front+.36,5.39,side*30.62,1.51,.63,25.15);
    tileBlock(front+.21,3.22,side*17.27,1.52,5.69,1.77);
    box(g,trim,front-.137,.60,side*17.27,.51,.40,1.84);
    box(g,0xa4a49c,front+2.05,2.73,side*43.0,4.72,5.42,.68);
  }
  tileBlock(front+.22,6.86,0,2.01,1.55,37.15);
  box(g,0x717779,front-.44,7.88,0,.56,.59,36.89);
  for(let z=-17.6;z<=17.6;z+=1.1)box(g,0x555e61,front-.73,7.88,z,.029,.604,.028);
  box(g,metal,front+.62,3.32,0,.38,5.19,32.87);
  darkPane(front+.418,3.32,0,32.74,5.03);
  for(let k=-11;k<=11;k++)box(g,0x243338,front+.344,3.337,k*1.46,.13,5.17,.061);
  for(let k=0;k<5;k++)box(g,0x253037,front+.35,1.014+k*1.09,0,.105,.049,32.76);
  for(const z of [-13,-7,-1,5,11]){
    box(g,pale,front-.06,6.04,z,1.78,.31,.27);
  }
  const name='主体育场', college='体育学院';
  for(let i=0;i<4;i++){
    const Z=(i-1.5)*3.37;
    sign(g,name[i],front-.84,8.075,Z+.021,2.15,1.98,'#665023',null,facing,'STXingkai,KaiTi,serif');
    sign(g,name[i],front-.853,8.104,Z,2.15,1.98,gold,null,facing,'STXingkai,KaiTi,serif');
    sign(g,college[i],front-.572,4.96-i*1.02,-17.27,.93,.90,gold,null,facing,'STXingkai,KaiTi,serif');
  }
  // Glass door leaves with pale jambs, a black canopy, and shallow approach.
  box(g,0x1f2221,front-.65,3.04,0,1.70,.28,7.72);
  box(g,trim,front-.66,2.85,0,1.58,.075,7.60);
  for(const side of [-1,1]){
    tileBlock(front-.19,1.71,side*3.46,.96,2.26,.52);
    box(g,0x52615f,front-.113,1.81,side*1.59,.12,1.99,2.86);
    darkPane(front-.185,1.81,side*1.59,2.60,1.81);
    for(const j of [-.63,.63]){
      box(g,0x97958a,front-.23,1.83,side*1.59+j,.11,2.03,.081);
      cyl(g,0xc3c5be,front-.27,1.59,side*.47+j*.2,.018,.29);
    }
    box(g,0x8d7860,front-.685,2.02,side*3.46,.05,.24,.23);
  }
  box(g,trim,front-.24,2.76,0,.20,.091,6.65);
  for(let j=0;j<3;j++){
    const h=.18*(j+1),X=front-1.65+j*.51;
    box(g,pale,X,h*.5,0,.513,h,35.35);
    box(g,trim,X-.233,h-.021,0,.047,.034,35.34);
    w.steps.push([q.x+X,q.z,.256,17.56,h]);
  }
  // Low support/apron stays entirely short of the sports parcel's western road.
  const plinth=front-.18;
  box(g,pale,plinth,.27,0,.54,.54,35.35);
  w.steps.push([q.x+plinth,q.z,.27,17.56,.54]);
  // The photo shows asphalt/concrete in front of the long brick strip,
  // not a lawn. Match the existing terrain so this decorative plane does not
  // float on the grade or change collision on either route around the stone.
  const paverX=front-12.3, paverZ=0;
  const plaza=new T.PlaneGeometry(11.48,51,12,21);
  plaza.rotateX(-Math.PI/2);
  const pos=plaza.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=paverX+pos.getX(i),z=paverZ+pos.getZ(i);
    pos.setXYZ(i,x,w.land(q.x+x,q.z+z)-q.y+.024,z);
  }
  plaza.computeVertexNormals();
  put(g,plaza,0x9d9c93,0,0,0).castShadow=false;
  const xp=front-4.0;
  box(g,0x9a786a,xp,-.155,0,5.14,.305,83);
  tile(g,pavers,xp,.017,0,5.16,83,.61);
  w.block(q.x+front+.34,q.z,.73,86,q.y+7.57,q.y-.4);
  w.stadiumEntry={x:q.x+front-.94,z:q.z,y:q.y,west:q.x+front-10.4};
  w.routes.push({name:'体育学院 · 主体育场西立面',x:q.x+front-5.8,z:q.z-4.1,y:q.y,yaw:Math.PI/2});
}
// The ceremony photographs show a field-facing dais under the broad canopy,
// paired side access and railings. Platform dimensions/props are game art.
function ceremonyDais(w,q,g) {
  const top=1.52, x=-53.25, stone=0xc2baaa, pale=0xe5dbca, railing=0x677b7d;
  const podium=group(g); podium.name='开元主体育场 · 主席台';
  box(podium,stone,x,top/2,0,7.2,top,22);
  box(podium,pale,x,top-.05,0,7.24,.10,22.1);
  w.steps.push([q.x+x,q.z,3.60,11,top]);
  // The center face is a wall, not an invisible staircase. Two real routes
  // go up from the field through the stairs at either side of the dais.
  w.block(q.x-49.66,q.z,.19,12.8,q.y+1.45,q.y-.22);
  for(const s of [-1,1]){
    const z=s*8.92;
    for(let k=0;k<8;k++){
      const X=-46.84-k*.355, Y=(k+1)*top/8;
      box(podium,stone,X,Y/2,z,.355,Y,3.44);
      box(podium,pale,X+.147,Y-.01,z,.057,.022,3.44);
      w.steps.push([q.x+X,q.z+z,.178,1.72,Y]);
    }
    for(const o of [-1,1]){
      const zR=z+1.66*o;
      rod(podium,railing,[-46.64,.88,zR],[-49.69,top+.88,zR],.035);
      for(const [X,Y] of [[-46.69,0],[-48.0,.72],[-49.63,top]]) {
        cyl(podium,railing,X,Y+.44,zR,.035,.88);
        w.block(q.x+X,q.z+zR,.077,.077,q.y+Y+.92,q.y-.2);
      }
    }
    const outer=s*10.98;
    box(podium,railing,x,top+1.02,outer,7.20,.074,.069);
    for(let j=-3;j<=3;j++) cyl(podium,railing,x+j,top+.49,outer,.03,1.0);
    w.block(q.x+x,q.z+outer,7.20,.083,q.y+top+1.10,q.y-.22);
  }
  box(podium,0x863833,-53.62,top+.49,0,1.27,.98,10.4);
  box(podium,0x693c35,-53.62,top+.99,0,1.36,.075,10.57);
  w.block(q.x-53.62,q.z,1.36,10.57,q.y+top+1.06,q.y+top-.05);
  for(let i=-4;i<=4;i++){
    box(podium,pale,-53.08,top+1.025,i*1.04,.18,.045,.26);
    rod(podium,iron,[-53.11,top+1.03,i*1.04],[-52.92,top+1.30,i*1.04],.018);
    cyl(podium,0x292e32,-52.92,top+1.31,i*1.04,.024,.047);
  }
  box(podium,0x641f21,-56.03,top+2.45,0,.14,2.08,17.8);
  sign(podium,'开元主体育场 · 主席台',-55.93,top+2.47,0,15.5,1.12,'#fbe4a8','#7e2525',Math.PI/2);
  w.block(q.x-56.03,q.z,.21,17.8,q.y+top+3.51,q.y+top-.08);
  for(let i=-6;i<=6;i++){
    const Z=i*1.13;
    box(podium,0x3e4850,-54.8,top+.26,Z,.61,.09,.61);
    box(podium,0x5c4241,-55.10,top+.51,Z,.076,.55,.61);
  }
  w.routes.push(
    {name:'开元主体育场 · 主席台北侧台阶',x:q.x-45.15,z:q.z-8.92,y:q.y,yaw:-Math.PI/2},
    {name:'开元主体育场 · 主席台南侧台阶',x:q.x-45.15,z:q.z+8.92,y:q.y,yaw:-Math.PI/2},
    {name:'开元主体育场 · 主席台平台',x:q.x-51.07,z:q.z+1.72,y:q.y+top,yaw:Math.PI/2},
  );
}
function exerciseBars(w,q,g){
  const base=0x31655e, metal=0xcdd4d1, dark=0x354549;
  tile(g,0x814c3b,0,.029,0,q.a*2,q.b*2);
  w.pullUpBars=[];
  // Face south: the five stations run east to west, with two closely spaced mid heights.
  for(const [i,h] of [1.6,1.87,1.97,2.17,2.45].entries()){
    const x=6.4-i*3.20;
    for(const side of [-1,1]){
      const z=1.05*side;
      box(g,dark,x,.06,z,.43,.12,.43);
      cyl(g,base,x,(h+.12)/2,z,.076,h+.12);
      w.block(q.x+x,q.z+z,.16,.16,q.y+h+.15,q.y-.12);
    }
    rod(g,metal,[x,h,-1.05],[x,h,1.05],.035);
    w.pullUpBars.push({x:q.x+x+.72,y:q.y,z:q.z,number:i+1,height:h,reps:0});
  }
  w.routes.push({name:'主体育场 · 南小门东南单杠区',x:q.x,z:q.z-2.48,y:q.y});
}
function stadium(w,q,g) {
  paint(g,q,c=>{
    if(!q.primary){c.fillStyle='#537e49'; c.fillRect(-55,-96,110,192);}
    for(let i=8;i>=0;i--) {
      const r=radius+1.22*i;
      c.beginPath();c.arc(0,-half,r,Math.PI,2*Math.PI);
      c.arc(0,half,r,0,Math.PI);c.closePath();
      c.fillStyle=!i?'#529149':i%2?'#ba523a':'#b34c37';
      c.fill(); c.stroke();
    }
    for(let i=0;i<8;i++) {
      const x=radius+1.22*(i+.5);
      c.fillStyle='#fff4df'; c.font='bold .86px sans-serif';
      c.textAlign='center';c.fillText(String(i+1),x,1.3);
      const lead=i*1.22*Math.PI*2;
      if(lead<half)line(c,x-.61,-lead,x+.61,-lead);
      else {
        const t=(lead-half)/x;
        line(c,(x-.61)*Math.cos(t),-half-(x-.61)*Math.sin(t),
          (x+.61)*Math.cos(t),-half-(x+.61)*Math.sin(t));
      }
    }
    line(c,radius,0,radius+1.22*8,0);
    for(let i=0;i<6;i++){ c.fillStyle='#5b9a51';c.fillRect(-31,-51+i*17,62,8.5); }
    c.lineWidth=.16;c.strokeRect(-31,-51,62,102);line(c,-31,0,31,0);mark(c,0,0,9.15);
    for(let i=0;i<2;i++) {
      c.rotate(Math.PI);
      c.strokeRect(-20.16,34.5,40.32,16.5);c.strokeRect(-9.16,45.5,18.32,5.5);
      mark(c,0,40,.18);mark(c,0,40,9.15,-2.49,-.65);
    }
  });
  if(q.primary){
    mainStandFacade(g);
    westStadium(w,q,g);
    ceremonyDais(w,q,g);
    mainStadiumFence(w,q,g);
    // Apron surface follows the existing grade; no water or roadway changes.
    // Back façade is solid and cannot be mistaken for an accessible interior.
    w.block(q.x-54.12,q.z,.36,88,q.y+3.25,q.y-.18);
  }
  for(const s of [-1,1]) {
    net(group(g,0,.03,51*s,s>0?0:Math.PI),7.32,2.44,2);
    for(const t of [-1,1]) w.block(q.x+t*3.66,q.z+s*52,.12,2);
    w.block(q.x,q.z+s*53,7.32,.10);
    if(!q.primary||s<0) for(const end of [-1,1]) {
      // The university confirms the stands (cwyzcglb.haust.edu.cn/info/1461/40761.htm).
      // Seating blocks, aisle positions and colours are an in-game layout only.
      const offset=end*(q.primary?28:22);
      const stand=group(g,0,0,offset), center=q.z+offset;
      const label=q.n+' · '+(s<0?'西':'东')+'看台 '+(end<0?'A':'B')+' 区';
      const yaw=-s*Math.PI/2;
      w.routes.push({name:label+'（示意）',x:q.x+47.48*s,z:center,yaw:-yaw});
      sign(stand,label,46.99*s,6.25,0,12,.82,'#fff','#174969',yaw);
      sign(stand,'中间上台阶 · 靠座位按 E 观赛',53.92*s,2.18,0,7,.58,'#fff','#175855',yaw);
      for (const t of [-1,1]) {
        // Keep the three-metre central staircase and both end aisles clear.
        w.block(q.x+51*s,center+8*t,5.68,12.84);
      }
      for(let row=0;row<6;row++) {
        const x=s*(48.5+row),y=(row+1)*.22;
        box(stand,0xb1aca1,x,y/2,0,1.01,y,31);
        w.steps.push([q.x+x,center,.501,15.5,y]);
        box(stand,0xf9cd58,x-s*.438,y+.008,0,.095,.016,3.03);
        for (const t of [-1,1]) {
          station(w,q.x+x,q.y+y,center+t*1.06,label+' · 第'+(row+1)+'排坐下观赛','grandstand',
            {site:label,radius:.83,chairX:q.x+x,chairZ:center+t*2,yaw});
        }
        for(let k=-14;k<=14;k++) if(Math.abs(k)>1) {
          const section=offset+k, spread=Math.abs(section);
          const color=s<0?(spread>28?0xd9a737:spread>20?0xa74846:spread>11?0x376993:0xb64443)
            : row%2?blue:0x4795b7;
          box(stand,iron,x,y+.17,k,.23,.34,.4);
          box(stand,color,x,y+.4,k,.61,.16,.84);
          box(stand,color,x+s*.29,y+.64,k,.09,.56,.84);
        }
      }
      box(stand,iron,54*s,1.36,0,.11,2.78,31);
      w.block(q.x+54*s,center,.11,31);
      for(const t of [-1,1]) {
        if(s<0 && Math.abs(offset+t*13)<24) cyl(stand,iron,53.7*s,3.3,t*13,.16,6.6);

      }

    }
    for(const t of [-1,1]) {
      const x=s*49.2,z=t*58;
      cyl(g,iron,x,8.5,z,.135,17);
      box(g,iron,x,17,z,3.45,1.74,.16);
      for(let i=-2;i<=2;i++)for(const j of [-1,1])
        box(g,0xffedbd,x+i*.64,17+j*.39,z-t*.13,.51,.59,.16);
      w.block(q.x+x,q.z+z,.27,.27);
    }
  }
  const signZ=q.primary?-82:-93;
  const signX=q.primary?-35:0;
  sign(g,q.n+'   /   田径场 8 道 · 足球点球练习',signX,2.4,signZ,18,1.5);
  for(const s of [-1,1])box(g,iron,signX+s*8,1.15,signZ,.12,2.3,.12);
  const prefix=q.primary?'主体育场 · ':'';
  w.routes.push({name:prefix+'田径场 · 跑道起点',x:q.x+37.1,z:q.z,yaw:Math.PI},
    {name:prefix+'足球场 · 点球',x:q.x,z:q.z-40,yaw:Math.PI});
  if(q.primary) w.routes.push({name:'开元主体育场 · 西看台外广场',x:q.x-80.7,z:q.z,y:w.land(q.x-80.7,q.z),yaw:Math.PI/2});
}
let chainMesh;
function chainLink(){
  if(chainMesh)return chainMesh;
  const map=canvas(92,92,(c,W,H)=>{
    c.strokeStyle='#2c503e';c.lineWidth=4.3;
    for(let i=-1;i<=1;i++){
      line(c,i*W,0,(i+1)*W,H);
      line(c,(i+1)*W,0,i*W,H);
    }
  });
  // Alpha cut-out, not a translucent plane that receives z-sorting artifacts.
  return chainMesh=new T.MeshLambertMaterial({map,alphaTest:.33,side:T.DoubleSide,color:0x6a8e73});
}
function meshStrip(g,x,y,z,W,H,angle) {
  const p=new T.PlaneGeometry(W,H),uv=p.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*W/.27,uv.getY(i)*H/.27);
  const m=put(g,p,chainLink(),x,y,z);
  m.rotation.y=angle;m.castShadow=false;return m;
}
// The owner's photographs show a dark green diamond mesh at field level and
// a gate at each end of the west stands. The precise lengths are gameplay estimates.
function mainStadiumFence(w,q,g) {
  const fence=group(g), steel=0x294f40, leafSteel=0x365a49, lowSteel=0x495c51;
  const H=2.36, X=-64.02, Z=49.9, halfGate=2.12;
  const grade=(x,z)=>w.land(q.x+x,q.z+z)-q.y;
  const brick=(west,east,z)=>{
    const width=east-west, depth=5.6;
    const geo=new T.PlaneGeometry(width,depth,Math.ceil(width),8);
    geo.rotateX(-Math.PI/2);
    const a=geo.getAttribute('position'), uv=geo.getAttribute('uv');
    for(let i=0;i<a.count;i++){
      const x=(west+east)/2+a.getX(i), v=z+a.getZ(i);
      a.setXYZ(i,x,grade(x,v)+.024,v);
      uv.setXY(i,x/.58,v/.58);
    }
    geo.computeVertexNormals();
    put(fence,geo,westMats.pavers,0,0,0).castShadow=false;
  };
  const post=(x,z,height=H+.055,width=.106)=>{
    const y=grade(x,z);
    box(fence,steel,x,y+height/2-.012,z,width,height+.024,width);
    box(fence,0x45705a,x,y+height+.012,z,width+.019,.033,width+.019);
    w.block(q.x+x,q.z+z,width,width,q.y+y+height+.029,q.y+y-.07);
  };
  const drawnPosts=new Set();
  const section=(start,end)=>{
    const dx=end[0]-start[0], dz=end[1]-start[1], length=Math.hypot(dx,dz);
    const panels=Math.ceil(length/3.65), yaw=-Math.atan2(dz,dx);
    const point=i=>{
      const x=start[0]+dx*i/panels, z=start[1]+dz*i/panels;
      return [x,grade(x,z),z];
    };
    for(let i=0;i<=panels;i++){
      const [x,y,z]=point(i), key=[x.toFixed(3),z.toFixed(3)].join(',');
      if(!drawnPosts.has(key)){post(x,z);drawnPosts.add(key);}
      if(i===panels)continue;
      const [u,v,j]=point(i+1), span=Math.hypot(u-x,j-z);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute([
        x,y+.035,z, u,v+.035,j, u,v+H,j, x,y+H,z,
      ],3));
      geo.setAttribute('uv',new T.Float32BufferAttribute([
        0,0, span/.16,0, span/.16,H/.16, 0,H/.16,
      ],2));
      geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
      put(fence,geo,chainLink(),0,0,0).castShadow=false;
      for(const ht of [.055,H])rod(fence,steel,[x,y+ht,z],[u,v+ht,j],.027);
      // Include only visibly enclosed panels in collision. The west facade
      // closes the center segment; the two omitted spans are the actual gates.
      w.oriented(q.x+(x+u)/2,q.z+(z+j)/2,yaw,span,.094,
        q.y+Math.max(y,v)+H+.027,q.y+Math.min(y,v)-.04);
    }
  };
  const north=[X,-Z], south=[X,Z];
  const round=[
    [X,-Z-halfGate], [X,-66.4], [-45,-69.5], [-44,-81], [-33,-89.9],
    [22,-89.9], [51,-64], [59.9,-54], [59.9,56], [51,67], [26,86], [18,89.8],
    [-34,89.8], [-41.85,81], [-41.85,66], [X,63.9], [X,Z+halfGate],
  ];
  for(let i=1;i<round.length;i++)section(round[i-1],round[i]);
  section([X,-Z+halfGate],[X,-42.65]);
  section([X,42.65],[X,Z-halfGate]);

  q.stadiumGates=[];
  for(const [x,z] of [north,south]){
    const name='开元主体育场 · '+(z<0?'北':'南')+'小门';
    brick(-74,-58.7,z);
    const hinge=zSide=>z+zSide*halfGate;
    const y=grade(x,z);
    for(const side of [-1,1]){
      const end=hinge(side), datum=grade(x,end);
      post(x,end,2.52,.166);
      // Hold both leaves open alongside the walkway. The lower panels have
      // vertical bars like the track-side gate in the photographs.
      const leaf=group(fence,x+.08,datum,end);
      const L=1.98, t=.074, W=.061, top=2.26;
      for(const edge of [0,L])box(leaf,leafSteel,edge,top/2,0,t,top,W);
      for(const h of [.085,1.01,top-.038])box(leaf,leafSteel,L/2,h,0,L,t,W);
      for(let i=1;i<12;i++)box(leaf,lowSteel,L*i/12,.54,0,.021,.87,.025);
      meshStrip(leaf,L/2,1.64,0,L-.1,1.16,0);
      for(const ht of [.42,1.98])box(leaf,0x748176,.019,ht,0,.14,.11,.09);
      box(leaf,0x809487,L-.09,1.04,0,.19,.075,.11);
      w.block(q.x+x+.08+L/2,q.z+end,L+t,W+.047,q.y+datum+top,q.y+datum-.038);
    }
    rod(fence,leafSteel,[x,grade(x,hinge(-1))+2.48,hinge(-1)],
      [x,grade(x,hinge(1))+2.48,hinge(1)],.043);
    w.block(q.x+x,q.z+z,.098,2*halfGate,q.y+y+2.56,q.y+y+2.39);
    const gate={x:q.x+x,z:q.z+z,y:q.y+y,width:2*halfGate};
    q.stadiumGates.push(gate);
    w.routes.push({name,x:gate.x-3.65,z:gate.z,y:w.land(gate.x-3.65,gate.z),yaw:Math.PI/2});
  }
}

function miniShelter(w,q,g,s,z) {
  const x=s*(q.a-1.03), dark=0x204940, frame=0x8e9990;
  const shade=group(g,x,0,z,s*Math.PI/2);
  box(shade,dark,0,.49,0,3.55,.15,.57);
  box(shade,dark,0,.83,-.27,3.55,.38,.075);
  for(const k of [-1,1]){
    box(shade,dark,1.28*k,.24,0,.090,.48,.50);
    for(let j=0;j<11;j++){
      const a=(.2+j*.14)*Math.PI/2,b=a+.14*Math.PI/2;
      rod(shade,frame,[1.77*k,1.77+.47*Math.sin(a),.73*Math.cos(a)],
        [1.77*k,1.77+.47*Math.sin(b),.73*Math.cos(b)],.025);
    }
    rod(shade,frame,[1.77*k,.035,-.48],[1.77*k,2.03,-.48],.037);
  }
  for(let j=0;j<13;j++){
    const a=(j+.5)*Math.PI/13;
    const l=box(shade,j%2?0xc1c6bb:0xbfcabf,0,1.77+.47*Math.sin(a),.73*Math.cos(a),3.58,.046,.174);
    l.rotation.x=-Math.atan2(.47*Math.cos(a),.73*Math.sin(a));
  }
  w.block(q.x+x,q.z+z,1.17,3.63,q.y+2.28,q.y-.10);
}
export function fencedCourt(w,q,g,withShelters=false){
  const post=0x2d5648,H=4.18,X=q.a-.19,Z=q.b-.13,gap=2.85;
  // Basketball's goal post occupies the center of the end line. Move the
  // playable access alongside it, rather than placing an opening into a pole.
  const U=q.kind==='tennis'?0:-3.75, L=U-gap/2, R=U+gap/2;
  q.fenceGate={x:q.x+U,z:q.z-Z};
  const row=(offset,start,end,alongZ,low=0)=>{
    const span=end-start, mid=(start+end)/2;
    const pos=alongZ?[offset,mid]:[mid,offset];
    const n=Math.max(1,Math.round(span/4.1));
    meshStrip(g,pos[0],(H+low)/2,pos[1],span,H-low-.13,alongZ?Math.PI/2:0);
    for(const h of [low+.055,H-.045]){
      box(g,post,pos[0],h,pos[1],alongZ?.086:span,.067,alongZ?span:.086);
    }
    for(let i=0;i<=n;i++){
      const U=start+span*i/n;
      if(low===0)cyl(g,post,alongZ?offset:U,(H+.07)/2,alongZ?U:offset,.061,H+.07);
    }
    // The fence is the collider; skipped aperture remains genuinely open.
    const W=alongZ?.135:span, D=alongZ?span:.135;
    w.block(q.x+pos[0],q.z+pos[1],W,D,q.y+H,q.y+low-.045);
  };
  for(const s of [-1,1])row(s*X,-Z,Z,true);
  row(Z,-X,X,false);
  row(-Z,-X,L,false);row(-Z,R,X,false);
  row(-Z,L,R,false,2.40);
  // An open leaf sits against the inside fence, not across the walk-through.
  const leaf=group(g,R,0,-Z+.035,Math.PI/2);
  for(const h of [.067,2.31])box(leaf,post,-.69,h,0,1.37,.062,.061);
  box(leaf,post,-1.39,1.18,0,.056,2.33,.075);
  meshStrip(leaf,-.69,1.17,0,1.34,2.28,0);
  w.block(q.x+R,q.z-Z+.725,.11,1.37,q.y+2.33,q.y-.12);
  w.routes.push({name:q.n+' · 围网入口',x:q.x+U,z:q.z-Z-1.55,y:w.land(q.x+U,q.z-Z-1.55),yaw:0});
  if(withShelters)for(const s of [-1,1])miniShelter(w,q,g,s,s*6.9);
  for(const s of [-1,1]){
    const x=s*(q.a-1.04),z=s*(q.b-2.9);
    cyl(g,0xe5e7e0,x,3.85,z,.108,7.7);
    box(g,0xcbd3cb,x,7.58,z,.88,.10,.14);
    for(const t of [-1,1]){
      const lamp=box(g,0x2c3432,x+t*.40,7.68,z,.44,.13,.29);lamp.rotation.x=-.25;
      box(g,0xe7e9d9,x+t*.40,7.61,z+.13,.35,.055,.037);
    }
    w.block(q.x+x,q.z+z,.235,.235,q.y+7.77,q.y-.13);
  }
}
function racquet(w,q,g) {
  const tennis=q.kind==='tennis',bird=q.kind==='badminton',a=tennis?5.485:bird?3.05:4.5,b=tennis?11.885:bird?6.70:9;
  paint(g,q,c=>{
    c.fillStyle=q.secureMesh?'#a76a62':tennis?'#347565':'#3b8583';c.fillRect(-q.a,-q.b,2*q.a,2*q.b);
    c.fillStyle=q.secureMesh?'#658a75':tennis?'#3477a3':bird?'#35747d':'#d77e4a';c.fillRect(-a,-b,2*a,2*b);
    c.strokeRect(-a,-b,2*a,2*b);line(c,-a,0,a,0);
    for(const s of [-1,1]) {
      if(tennis) {
        line(c,4.115*s,-b,4.115*s,b);line(c,-4.115,6.4*s,4.115,6.4*s);line(c,0,0,0,6.4*s);
      } else if(bird) {
        line(c,-a,1.98*s,a,1.98*s);line(c,-a,5.94*s,a,5.94*s);
        line(c,2.59*s,-b,2.59*s,b);line(c,0,1.98*s,0,b*s);
      } else line(c,-a,3*s,a,3*s);
    }
  });
  const width=tennis?12.8:bird?6.1:10;
  net(g,width,tennis?1.04:bird?1.55:2.43,0);
  w.block(q.x,q.z,width,.09);
  for(const s of [-1,1]) {
    box(g,iron,s*(q.a-.8),.53,0,.82,.17,4.5);
    box(g,blue,s*(q.a-.51),.8,0,.13,.7,4.5);
    w.block(q.x+s*(q.a-.8),q.z,.82,4.5);
  }
  if(q.secureMesh){
    fencedCourt(w,q,g,true);
    sign(g,'网球练习场',-5.8,2.75,-q.b-.07,4.15,.51,'#fff5d7','#305548');
  } else {
    sign(g,q.n+'   /   对准另一侧发球',0,2.2,-q.b+.2,9,1);
    for(const s of [-1,1]) box(g,iron,4.3*s,1.1,-q.b+.2,.11,2.2,.11);
  }
  w.routes.push({name:q.n+' · 发球',x:q.x,z:q.z-b});
}
export function athletics(w) {
  w.fields=fields.map(p=>({...p,y:w.land(p.x,p.z)}));
  for(const q of w.fields) {
    const g=group(w.scene,q.x,q.y,q.z);
    if(q.kind==='track') stadium(w,q,g);
    else if(q.kind==='bars') exerciseBars(w,q,g);
    else racquet(w,q,g);
    g.name=q.n;
    w.chunks.push([bake(g),q.x,q.z,505]);
  }
  const gym=w.zones.find(q=>q.n==='体育馆');
  const {x,z,y,b}=gym;
  const apron=group(w.scene,x,y,z-b-8);
  tile(apron,0xc6bea8,0,.048,0,54,14);
  for(const s of [-1,1]) {
    box(apron,iron,s*14,.42,0,7,.23,1);
    box(apron,0x947455,s*14,.58,0,7,.13,1.1);
    w.block(x+s*14,z-b-8,7,1.1);
    for(const i of [-1,1]) cyl(apron,iron,s*14+i*3,.18,0,.11,.35);
  }
  sign(apron,'体育馆   /   田径场 · 网球 · 排球 ↑',0,2.45,-5,14,1.17,'white','#275658',0);
  for(const s of [-1,1])box(apron,iron,6.75*s,1.22,-5,.12,2.44,.12);
  w.chunks.push([bake(apron),x,z,350]);
}
export function fieldGames(w,P,view,notify) {
  const games=w.fields.filter(q=>q.kind!=='bars').map(q=>{
    const soccer=q.kind==='track',tennis=q.kind==='tennis',bird=q.kind==='badminton';
    const radius=tennis||bird ? .055:.112;
    const ball=orb(w.scene,soccer?0xf6f5e9:tennis?0xeaff3d:bird?0xfff0bc:0xffb23c,0,0,0,radius,radius,radius);
    ball.visible=false;
    return {q,soccer,tennis,bird,ball,score:0};
  });
  let shot,exerciseCooldown=0;
  const near=({q,soccer,tennis,bird})=>{
    const u=P.x-q.x,v=Math.abs(P.z-q.z);
    return !P.ride && !P.flying && !P.swim && Math.abs(P.y-q.y)<.65 &&
      (soccer ? Math.hypot(u,v-40)<3.4 : Math.abs(u)<(tennis?5.7:bird?3.25:4.8) && v>1 && v<(tennis?13:bird?7:10.5));
  };
  function nearby() {
    const game=games.find(near);
    if(!game){
      const bar=(!P.ride&&!P.flying&&!P.swim) && w.pullUpBars?.find(b=>Math.abs(b.y-P.y)<.65&&Math.hypot(P.x-b.x,P.z-b.z)<1.1);
      if(!bar)return null;
      return {name:'单杠 '+bar.number+' 号 · 练习 '+bar.reps+' 次',enter(){
        if(exerciseCooldown>0)return;exerciseCooldown=.65;notify('单杠练习 · 第 '+(++bar.reps)+' 次');tone(295,108,0,.08,.095);
      }};
    }
    const {q,soccer,tennis,bird}=game;
    return {name:(soccer?'面向球门射点球':tennis?'网球 · 向对面发球':bird?'羽毛球 · 向对面挥拍':'排球 · 向对面发球')+' · 命中 '+game.score+' 次',
      enter(){
        if(shot)return;
        const side=P.z>q.z?1:-1;
        const target=q.z+side*(soccer?51:tennis?-4.9:bird?-5:-6);
        const d=Math.abs(target-P.z), arc=soccer ? .88:tennis?1.54:bird?2.05:3.68;
        const startY=soccer ? .16:tennis?2.1:bird?1.42:2.4;
        const dx=d*Math.sin(view()),dz=d*Math.cos(view());
        const t=(q.z-P.z)/dz;
        const h=t=>startY*(1-t)+arc*4*t*(1-t)+(soccer?1.12:.14)*t;
        const hit=soccer ? (Math.abs(P.x+dx-q.x)<3.5 && Math.abs(P.z+dz-target)<.74)
          : t>0 && t<1 && h(t)>(tennis?1.1:bird?1.58:2.55) && Math.abs(P.x+dx-q.x)<(tennis?4.11:bird?3.05:4.5)
          && Math.abs(P.z+dz-q.z)<(tennis?6.4:bird?6.7:9);
        shot={game,x:P.x,z:P.z,dx,dz,h,t:0,hit};
        tone(tennis?410:174,58,0,.16,.12);
      }};
  }
  function tick(dt) {
    exerciseCooldown=Math.max(0,exerciseCooldown-dt);
    for(const game of games) {
      const {q,ball,soccer}=game;
      ball.visible=near(game)||shot?.game===game;
      if(!ball.visible)continue;
      if(shot?.game!==game)ball.position.set(soccer?q.x:P.x+.19,q.y+(soccer ? .15:1.23),soccer?q.z+40*Math.sign(P.z-q.z):P.z);
    }
    if(!shot)return;
    const {game,x,z,dx,dz,h,hit}=shot;
    if(!near(game)){shot=null;return;}
    const t=shot.t=Math.min(1,shot.t+dt/.98);
    game.ball.position.set(x+t*dx,game.q.y+h(t),z+t*dz);
    if(t===1) {
      if(hit)game.score++;
      notify((hit?(game.soccer?'进球！':'发球成功！'):'偏啦，再试一次')+' · 命中 '+game.score+' 次');
      bell(hit);shot=null;
    }
  }
  return {nearby,tick};
}
