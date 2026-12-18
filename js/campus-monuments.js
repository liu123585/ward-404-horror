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
    const position=[7.2,5.9,4.6,9.6,11.4].flatMap(depth=>[0,-3.3,3.3,-6.2,6.2,-9.5,9.5].map(offset=>
      [bx+dx*depth-dz*offset,bz+dz*depth+dx*offset]))
      .find(([x,z])=>!w.onRoad(x,z,1.48)&&!w.solid(x,z,1,false,w.land(x,z)));
    if(position){
      const [x,Z]=position,Y=w.land(x,Z);
      const m=group(w.scene,x,Y,Z,face);
      const plinth=0xc4bfb3, warm=0xd2cbbb, shaded=0xa9a192, light=0xe1d9c9;
      tile(m,0xc6bda9,0,.022,0,2.02,1.8);
      box(m,plinth,0,.16,0,1.7,.32,1.45);
      box(m,0xbcb5a1,0,.53,0,1.4,.48,1.23);
      box(m,light,0,.82,0,1.57,.13,1.37);
      sign(m,'华佗',0,.56,.622,.73,.30,'#655843',null,0,font,700);
      // Closer owner photo: pale stone beard, right hand to chest, left hand
      // lowered by the waist, gathered diagonal mantle and long split robe.
      const shape=new T.LatheGeometry([
        [.37,0],[.37,.13],[.34,.32],[.30,.61],[.28,.94],[.29,1.15],
        [.34,1.36],[.31,1.48],[.21,1.58],[.12,1.61],
      ].map(([r,y])=>new T.Vector2(r,y)),36);
      const pos=shape.attributes.position;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i),h=pos.getY(i),a=Math.atan2(z,x);
        const s=1+.043*Math.sin(13*a+h)+.044*Math.cos(18*a-h*2.9);
        pos.setXYZ(i,x*s+.047*Math.sin(h),h,z*s*.72);
      }
      shape.computeVertexNormals();
      put(m,shape,warm,0,.88,0);
      orb(m,warm,.033,2.57,.014,.19,.258,.176);
      orb(m,light,.01,2.742,-.025,.177,.109,.172);
      orb(m,light,.026,2.57,.169,.039,.058,.054);
      orb(m,shaded,.026,2.53,.177,.069,.023,.025);
      orb(m,light,.024,2.408,.136,.104,.145,.078);
      rod(m,shaded,[.00,2.48,.194],[.028,2.31,.173],.012);
      // The statue's own right is on the viewer's left.
      rod(m,warm,[-.23,2.29,.05],[-.345,2.035,.17],.12);
      rod(m,light,[-.345,2.035,.14],[-.16,2.17,.237],.089);
      orb(m,light,-.123,2.195,.259,.082,.095,.051);
      for(let i=0;i<3;i++)rod(m,light,[-.174+i*.036,2.15+i*.028,.256],[-.127+i*.034,2.212+i*.021,.262],.014);
      rod(m,warm,[.227,2.293,.04],[.309,1.976,.135],.096);
      rod(m,warm,[.309,1.976,.135],[.323,1.760,.172],.074);
      orb(m,light,.342,1.730,.190,.083,.083,.061);
      orb(m,warm,.337,1.609,.188,.091,.123,.077);
      for(const [x,z] of [[-.15,.213],[-.08,.247],[.02,.253],[.13,.233]]){
        rod(m,light,[x,1.73,z],[x+.111,1.36,z-.016],.018);
        rod(m,shaded,[x+.111,1.36,z-.016],[x+.07,.994,z-.027],.010);
      }
      for(const s of [-1,1])orb(m,warm,s*.107,.923,.132,.112,.065,.177);
      w.block(x,Z,1.68,1.43,Y+2.93,Y-.17);
      const spot=[[dx*2.7,dz*2.7],[-dz*2.7,dx*2.7],[dz*2.7,-dx*2.7]]
        .find(([u,v])=>!w.onRoad(x+u,Z+v,.4)&&!w.solid(x+u,Z+v,.5,false,w.land(x+u,Z+v)))??[dx*2.2,dz*2.2];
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
