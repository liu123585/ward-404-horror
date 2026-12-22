import {T,group,bake,box,sign,put,orb,rod,tile,canvas} from './kit.js';
import {taixue} from './crossings.js';

const n=(a,b)=>{const z=Math.sin(a*61.531+b*93.261)*8427.3296;return z-Math.floor(z);};
const font='STXingkai,KaiTi,serif';
let stone;
function graniteMaterial() {
  return stone??=new T.MeshLambertMaterial({vertexColors:true,map:canvas(384,192,(c,W,H)=>{
    const img=c.createImageData(W,H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const t=(y*W+x)*4, u=x/W,v=y/H;
      const z=Math.sin(22*u+9*v+3*Math.sin(14*u-10*v))*.5+
        Math.sin(43*u+17*v)*.24+Math.sin(81*u-21*v)*.13;
      const l=196+24*(n(x,y)-.5)+22*z+(Math.abs(z)<.05?13:0);
      img.data[t]=l;img.data[t+1]=l+1;img.data[t+2]=l+4;img.data[t+3]=255;
    }
    c.putImageData(img,0,0);
  })});
}
// Low elongated granite slab; hand-shaped silhouette, uneven face and strata.
function boulder(g,x,y,z,w,h,d,seed,crest=false){
  const N=48,R=13, pts=[], colors=[],uv=[],ix=[];
  for(let j=0;j<=R;j++){
    const v=j/R, cap=crest
      ? (v<.11?.84+v*1.45:v<.34?1:Math.pow(Math.max(.002,1-(v-.34)/.66),.74))
      : (v>.75?Math.sqrt(Math.max(.0001,1-((v-.75)/.25)**2)):v<.14?.79+v*1.5:1);
    for(let i=0;i<=N;i++){
      const u=i/N,a=Math.PI*2*u,p=n(i%N,j+seed),q=n(i%N+seed,j+4);
      const pow=(v,e)=>Math.sign(v)*Math.abs(v)**e;
      const X=w*.5*pow(Math.cos(a),.62)*cap*(.97+(p-.5)*.09)+(crest?.22*v*v:0);
      const Z=d*.5*pow(Math.sin(a),.47)*cap*(.95+(q-.5)*.098);
      const Y=h*(v+(v<.13?0:(p-.5)*.063+(Math.sin(a*7)+Math.sin(a*11))*.028*v));
      pts.push(x+X,y+Y,z+Z);
      const M=.73+(p-.5)*.24+(q-.5)*.12, base=new T.Color().setRGB(M,M*.995,M*1.025);
      colors.push(base.r,base.g,base.b);uv.push(u*1.9,v);
      if(j&&i){const k=j*(N+1)+i;ix.push(k-N-2,k,k-N-1,k-N-2,k-1,k);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
  geo.computeVertexNormals();
  return put(g,geo,graniteMaterial(),0,0,0);
}
function pin(w,g,x,z,name,atX,atZ,yaw=0) {
  g.name=name;
  w.chunks.push([bake(g),x,z,430]);
  w.routes.push({name,x:atX,z:atZ,y:w.land(atX,atZ),yaw});
}
// Front and close-up campus photos show white stone, an asymmetric hanging
// sleeve and a plain grey plinth. The rear silhouette is a sculptural estimate.
export function sculptHuatuo(m) {
  const stone=0xd9d1be, crease=0xc6beac, shadow=0xafa797, top=0xe2dac9;
  const V=(v)=>new T.Vector3(...v);
  const fold=(pts,r,color=stone)=>{
    const curve=new T.CatmullRomCurve3(pts.map(V));
    return put(m,new T.TubeGeometry(curve,15,r,8,false),color,0,0,0);
  };
  const loft=(rows,col=stone,sway=0)=>{
    const s=44,p=[],ix=[];
    const guide=new T.CatmullRomCurve3(rows.map(([y,x,rx,rz])=>new T.Vector3(x, y, rx)));
    const depth=new T.CatmullRomCurve3(rows.map(([y,x,rx,rz,z])=>new T.Vector3(z||0,y,rz)));
    for(let i=0;i<=40;i++){
      const t=i/40,{x,y,z:rx}=guide.getPoint(t),d=depth.getPoint(t);
      for(let j=0;j<=s;j++){
        const a=2*Math.PI*j/s,u=Math.cos(a),v=Math.sin(a);
        const f=sway*(.68*Math.cos(9*a+4*t+.6*Math.sin(t*7))+.32*Math.sin(17*a-5*t));
        p.push(x+u*Math.max(.002,rx+f),y,d.x+v*Math.max(.002,d.z+f));
        if(i&&j){const k=i*(s+1)+j;ix.push(k-s-2,k,k-s-1,k-s-2,k-1,k);}
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix);geo.computeVertexNormals();
    return put(m,geo,col,0,0,0);
  };
  tile(m,0xc3baa7,0,.018,0,1.75,1.56);
  box(m,0x9a9690,0,.218,0,1.25,.400,1.04);
  box(m,0xaaa69b,0,.433,0,1.255,.070,1.05);
  sign(m,'华 佗',0,.218,.524,.72,.29,'#735a4b',null,0,font,700);
  // Rough carved stone beneath the feet, same stone as the sculpture.
  loft([[.466,0,.49,.37],[.50,-.015,.50,.36],[.58,.01,.44,.325],[.67,.018,.42,.31],[.70,.02,.36,.28]],crease,.020);
  for(const s of [-1,1]){
    orb(m,stone,s*.137,.701,.115,.133,.116,.216);
    fold([[s*.115,.695,.254],[s*.151,.753,.202],[s*.115,.786,.103]],.020,crease);
  }
  // Floor-length wrap has a wider turned hem and a diagonal gathered waist.
  loft([[.737,.01,.33,.225],[.79,.016,.385,.25],[.92,.019,.36,.237],[1.21,-.003,.32,.225],
    [1.49,-.021,.285,.204],[1.73,-.016,.259,.191],[1.90,.006,.284,.193],[2.08,.022,.294,.196],
    [2.20,.025,.255,.166],[2.28,.019,.169,.133],[2.30,.014,.103,.103]],stone,.021);
  fold([[-.312,.79,.113],[-.239,.783,.214],[-.071,.774,.246],[.125,.779,.24],[.273,.784,.187],[.359,.80,.087]],.032,top);
  for(const [end,mid,width] of [[-.19,-.17,.027],[-.07,-.103,.023],[.168,.081,.035],[.229,.169,.025],[.296,.225,.018]]){
    fold([[-.062,1.728,.183],[mid*.49,1.50,.212],[mid,1.16,.235],[end,.824,.219]],width,stone);
  }
  fold([[-.236,1.771,.068],[-.159,1.746,.163],[-.017,1.746,.195],[.12,1.758,.169],[.215,1.771,.107]],.024,crease);
  fold([[-.123,2.239,.093],[-.092,2.173,.158],[.002,2.091,.193],[.075,2.018,.180],[.073,1.994,.152]],.021,crease);
  fold([[.128,2.239,.098],[.081,2.156,.164],[.031,2.095,.188],[.022,2.069,.178]],.019,top);
  // The raised right wrist is reached through the deep left-in-image drape.
  loft([[1.353,-.271,.018,.019,.097],[1.416,-.296,.056,.093,.102],
    [1.507,-.308,.106,.154,.124],[1.661,-.322,.12,.178,.136],[1.811,-.316,.128,.156,.16],
    [1.967,-.285,.113,.132,.183],[2.102,-.255,.099,.116,.177],[2.213,-.199,.113,.11,.089],
    [2.255,-.159,.052,.054,.056]],stone,.013);
  for(let i=0;i<4;i++){
    fold([[-.22+i*.033,1.986+i*.035,.279],[-.357+i*.024,1.923+i*.032,.284],
      [-.417+i*.019,1.75+i*.041,.253],[-.394+i*.017,1.55+i*.074,.209]],.024-i*.002,stone);
  }
  orb(m,stone,-.122,2.092,.239,.109,.11,.057);
  for(let i=0;i<4;i++){
    fold([[-.193,2.034+i*.022,.254],[-.098,2.079+i*.020,.291],[-.041,2.069+i*.022,.267]],.016,top);
  }
  fold([[-.174,2.053,.259],[-.165,2.136,.283],[-.095,2.165,.272]],.021,stone);
  // Relaxed left sleeve follows the hip; a longer hand disappears into the robe.
  loft([[1.376,.292,.023,.03,.035],[1.47,.326,.049,.055,.059],
    [1.613,.34,.079,.092,.034],[1.78,.333,.09,.105,.016],[1.933,.325,.108,.113,.012],
    [2.086,.286,.109,.102,.004],[2.222,.228,.104,.117,.002],[2.263,.18,.048,.052,0]],stone,.012);
  for(let i=0;i<3;i++)
    fold([[.292+i*.023,2.045,.076],[.351+i*.01,1.877,.115],[.378+i*.011,1.68,.082]],.018,stone);
  orb(m,stone,.328,1.417,.068,.054,.105,.053);
  for(let i=0;i<3;i++)fold([[.301+i*.026,1.463,.10],[.308+i*.019,1.378,.106],[.296+i*.02,1.344,.09]],.012,crease);
  // Visual study of Ender's M7 exterior, redrawn here with procedural folds.
  // https://github.com/Enderingit/HAUST-Kaiyuan/blob/main/docs/huatuo.jpg
  // https://creativecommons.org/licenses/by/4.0/ — no mesh or texture imported.
  // Double sash, knotted tails and a medicine gourd suspended at the left hip.
  for(const y of [1.725,1.767]){
    fold([[-.246,y,.048],[-.163,y,.161],[-.036,y,.200],[.123,y,.174],[.239,y,.098]],.023,top);
  }
  orb(m,stone,-.037,1.728,.212,.057,.042,.037);
  fold([[-.052,1.73,.221],[.033,1.683,.231],[.074,1.607,.225],[.046,1.603,.219],[-.04,1.71,.216]],.018,top);
  fold([[-.05,1.725,.214],[-.012,1.547,.224],[.103,1.358,.224],[.219,1.301,.171],[.267,1.395,.112]],.027,stone);
  fold([[-.073,1.72,.206],[-.057,1.517,.221],[.043,1.339,.236],[.162,1.255,.199],[.231,1.288,.156]],.021,crease);
  fold([[.086,1.745,.189],[.203,1.688,.172],[.268,1.612,.171]],.016,crease);
  orb(m,stone,.269,1.598,.178,.049,.061,.047);
  orb(m,top,.269,1.547,.18,.039,.023,.038);
  orb(m,stone,.269,1.486,.18,.075,.079,.073);
  // Tight coiffure, distinct cheeks and brows, and a split flowing beard.
  orb(m,stone,.022,2.319,.004,.112,.137,.101);
  orb(m,stone,.018,2.492,.025,.166,.208,.147);
  orb(m,stone,.011,2.609,-.014,.149,.086,.138);
  for(const s of [-1,1]){
    orb(m,crease,.018+s*.147,2.489,.024,.038,.067,.037);
    orb(m,stone,.018+s*.079,2.475,.120,.047,.069,.045);
    fold([[.018+s*.023,2.532,.157],[.018+s*.066,2.550,.167],[.018+s*.116,2.529,.143]],.015,crease);
    fold([[.018+s*.034,2.512,.172],[.018+s*.072,2.507,.177],[.018+s*.109,2.505,.153]],.007,shadow);
    fold([[.013+s*.035,2.432,.181],[.013+s*.071,2.413,.179],[.013+s*.09,2.382,.158]],.015,crease);
  }
  fold([[.015,2.544,.133],[.019,2.500,.173],[.025,2.463,.206]],.029,stone);
  orb(m,top,.025,2.459,.185,.039,.023,.042);
  // Taper the beard into the raised hand, behind the fingers.
  loft([[2.046,-.132,.009,.009,.225],[2.127,-.101,.046,.032,.235],
    [2.241,-.051,.064,.042,.213],[2.333,.001,.072,.055,.158],
    [2.388,.01,.085,.064,.123],[2.431,.02,.073,.043,.101]],stone,.006);
  for(let i=-2;i<=2;i++){
    fold([[.013+i*.026,2.411,.158],[.002+i*.024,2.350,.205-.005*i*i],
      [-.051+i*.021,2.241,.254-.003*i*i],[-.108+i*.014,2.114,.258-.003*i*i]],.009,i%2?crease:stone);
  }
}

export function campusMonuments(w) {
  // Ground-level median before the separate bridge decks, photo from north.
  const z=taixue.start-2.9, y=w.land(0,z);
  const g=group(w.scene,0,y,z);
  tile(g,0x667a47,0,.032,1.6,10.38,6.1);
  for (const side of [-1,1])box(g,0xb9b8a7,side*5.19,.071,1.6,.16,.14,6.1);
  box(g,0xb9b8a7,0,.071,-1.53,10.5,.14,.16);
  boulder(g,0,-.09,0,9.35,1.92,2.25,11);
  boulder(g,4.37,-.05,1.62,1.67,.73,1.29,3);
  const caption='河南科技大学';
  for(let j=0;j<caption.length;j++){
    const x=(2.5-j)*1.245, height=.89+Math.sin(j*1.7)*.035;
    const material=sign(g,caption[j],x,height,-1.124,1.14,1.16,'#792f20',null,Math.PI,font,700);
    material.renderOrder=5;
  }
  for(const i of [-1,1]){
    const lamp=box(g,0x2e3230,i*3.9,.20,-1.94,.24,.26,.26);lamp.rotation.x=-.39;
  }
  w.block(0,z,8.7,2.09,y+1.69,y-.18);
  w.block(4.37,z+1.62,1.08,1.02,y+.59,y-.12);
  pin(w,g,0,z,'太学桥北 · 河南科技大学校名石',0,z-2.85);

  const q=w.zones.find(k=>k.n==='医学院'||k.n==='基础医学院');
  if(q){
    // Use the centre of the public frontage but leave the stair landing and a
    // walkable route on both sides of the existing public game entrance.
    const N=q.entries?.find(e=>e.face==='N')??q.entries?.[0];
    const dx=N?.dx??0,dz=N?.dz??-1;
    const bx=N?.x??q.x, bz=N?.z??q.z-q.b, face=Math.atan2(dx,dz);
    // The closer owner photo resolves the two rows of gold fascia text.
    // Attach to the existing entrance without rebuilding the stairs or doors.
    const fascia=group(w.scene,bx,q.y,bz,face);
    fascia.name='医学部 · 洛阳医学院实拍门牌';
    for(const [label,y0,step] of [['医 学 部',9.36,2.1],['洛阳医学院',6.25,1.49]]){
      const chars=label.replaceAll(' ','').split('');
      for(const [i,c] of chars.entries()){
        const u=(i-(chars.length-1)*.5)*step;
        sign(fascia,c,u+.038,y0-.05,.239,1.18,1.29,'#6f5526',null,0,font,700);
        sign(fascia,c,u,y0,.281,1.18,1.29,'#edc572',null,0,font,700);
      }
    }
    w.chunks.push([bake(fascia),bx,bz,310]);
    // Prefer an unobstructed frontal view from the forecourt. Where the road
    // crowds the plinth, try a shallower setback before a sidewalk side view.
    const clear=(x,z,r,pad)=>!w.onRoad(x,z,pad)&&!w.solid(x,z,r,false,w.land(x,z));
    const sites=[7.2,5.9,4.6,3.3,2.55,9.6,11.4].flatMap(depth=>
      (depth<4 ? [-3.3,3.3,-6.2,6.2] : [0,-3.3,3.3,-6.2,6.2,-9.5,9.5]).map(offset=>
      [bx+dx*depth-dz*offset,bz+dz*depth+dx*offset]))
      .filter(([x,z])=>clear(x,z,1,1.48));
    const views=[[3.85,0],[3.35,0],[2.8,2.2],[2.8,-2.2],[2.1,3],[2.1,-3],
      [1.4,3.45],[1.4,-3.45],[.9,3.7],[.9,-3.7],[0,3.7],[0,-3.7],[0,2.7],[0,-2.7]];
    const view=views.map(([front,side])=>[dx*front-dz*side,dz*front+dx*side])
      .map(([u,v])=>[u,v,sites.find(([x,z])=>clear(x+u,z+v,.55,.6)
        && Math.abs(w.land(x+u,z+v)-w.land(x,z))<.3
        && clear(x+u*.5,z+v*.5,.3,.3))])
      .find(([,,site])=>site);
    const position=view?.[2]??sites[0];
    if(position){
      const [x,Z]=position,Y=w.land(x,Z);
      const m=group(w.scene,x,Y,Z,face);
      sculptHuatuo(m);
      w.block(x,Z,1.68,1.43,Y+2.93,Y-.17);
      const spot=view??[dx*2.2,dz*2.2];
      pin(w,m,x,Z,'基础医学院 · 华佗像',x+spot[0],Z+spot[1],Math.atan2(-spot[0],-spot[1]));
    }
  }

  // Owner's close-up confirms the title. Put the irregular, red-lettered
  // stone on the centered west forecourt in its own low white grass bed.
  // Omit the small dedication and year: they are not legible in the photo.
  if(w.stadiumEntry){
    const x=w.stadiumEntry.x-7.45,Z=w.stadiumEntry.z,y2=w.land(x,Z),p=group(w.scene,x,y2,Z,Math.PI/2);
    box(p,0xa6aaa5,0,.107,0,5.3,.222,2.63);
    box(p,0x768359,0,.215,0,5.02,.075,2.36);
    for(const s of [-1,1]){
      box(p,0xe3e4dd,0,.19,s*1.294,5.33,.23,.137);
      box(p,0xdfe1dc,s*2.60,.19,0,.137,.23,2.60);
      for(let j=-2.2;j<=2.2;j+=.55)
        box(p,0xb6b7b1,j,.18,s*1.367,.012,.22,.008);
    }
    const rock=boulder(p,0,.205,0,4.2,1.96,1.68,23,true);
    p.updateWorldMatrix(true,true);
    const title='健行致远',ray=new T.Raycaster(),d=new T.Vector3();
    for(let j=0;j<title.length;j++){
      const u=(1.5-j)*.69,h=1.16+.026*Math.sin(j*1.4);
      d.set(0,0,1).transformDirection(p.matrixWorld);
      ray.set(p.localToWorld(new T.Vector3(u,h,-2)),d);
      const hit=ray.intersectObject(rock,false)[0];
      const surface=hit?p.worldToLocal(hit.point.clone()).z:-.80;
      sign(p,title[j],u,h,surface-.09,.70,.65,'#ac261c',null,Math.PI,font,700);
    }
    w.block(x,Z,1.69,4.03,y2+1.98,y2-.16);
    pin(w,p,x,Z,'体育学院 · 健行致远纪念石',x-3.0,Z,Math.PI/2);
  }
}
