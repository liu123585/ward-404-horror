import { T, group, box, bake, canvas, put } from './kit.js';
import { deyuanAccess } from './district.js';

// The four game entrances and existing footprints constrain these joins.
// Remaining corners are visual estimates, not a cadastral campus boundary.
const chains = [
  [[-60.5,-12],[-195,-10],[-232,1],[-354,60],[-485,120],[-511,120]],
  [[-539,120],[-560,136],[-844,264],[-985,327],[-996,791],[-984,884],[-984,921]],
  [[-984,949],[-984,992],[-846,1298],[-695,1486],[-448,1500],[-154,1500]],
  [[-126,1500],[45,1500],[191,1403],[540,1380],[748,1210],[748,367]],
];

// Campus side of the southern Qianyuan lane; the parallel hospital access
// remains open. End returns meet the modeled buildings, not the public road.
export const hospitalQianFence = [
  [307.26,1077.4],[303,1077.4],[303,1055.3],[405.9,1056.5],
  [498.9,1057.1],[519.4,1057.3],[543.4,1050],[575.2,1041],
  [609.8,1031.4],[620,1027.2],[699,1019.2],[714,1024],
  [716,1045.4],[706.5,1055.6],[694.9,1063.23],
];
// The hospital-side edge of the campus connector from Jingyuan to Qianyuan.
// Join the existing Qianyuan/hospital rail in the east, then follow the verge
// past the adjacent non-campus parcel on the main stadium side. The southern
// return stops short of Guanlin Road. No new gate or property name is inferred.
export const jingQianOuterFence = [
  [303,1066.5],[290,1066.5],[178,1065.25],[69,1064.15],[57.1,1064.15],
  [57.1,1105.3],[60.8,1118.8],[59.8,1145.5],[68.5,1163.2],[71.2,1178],
  [70.9,1214],[69.7,1266],[69.1,1332],[70.8,1372],[71,1406.4],
  [70.4,1418],[75,1419.3],
];
// The planning map shows the residential plots north of their south garden
// edge. Follow the west approach from the northern boundary, then turn
// along that garden edge to the east perimeter. The gate cut is the sole
// opening in this separator; the marked divided boulevard stays open.
function deyuanFrontage(w) {
  const spur=w.roads[154].pts;
  const [x,z]=spur[0],[u,v]=spur[1],L=Math.hypot(u-x,v-z);
  const t=12.3/L, gx=x+(u-x)*t,gz=z+(v-z)*t;
  const angle=Math.atan2(u-x,v-z),c=Math.cos(angle),s=Math.sin(angle),half=5.18;
  const gate=[gx,gz,angle,'德园西门'];
  const from=(q)=>[gx+c*q,gz-s*q];
  const west=w.roads[176].pts.filter(([x,z])=>z>=-68&&z<=157.4).reverse();
  const north=[[269.7,-68],...west.map(([x,z])=>[x+7.55,z]),
    [345.7,169],[338.5,175.6],[318.1,192.1],from(half)];
  const main=w.roads[3],a=main.pts[2],b=main.pts[3];
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  const extra=main.w/2+4.05;
  const verge=z=>[a[0]+dx*(z-a[1])/dz+extra*dz/l,z-extra*dx/l];
  const south=[from(-half),verge(231),verge(360.7),[307,366.5],[454,366.5],
    [542,365.2],[622,365.2],[700,367],[748,367]];
  return {north,south,gate,half,opening:[from(-half),from(half)]};
}
function buildIronBoundary(w,points,name,shape,unit) {
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i];
    const length=Math.hypot(a-x,b-z), count=Math.ceil(length/unit), span=length/count;
    const yaw=Math.atan2(z-b,a-x), dx=(a-x)/count, dz=(b-z)/count;
    for(let start=0;start<count;start+=16){
      const n=Math.min(count-start,16), mid=start+n/2;
      const fence=new T.InstancedMesh(shape.geometry,shape.material,n);
      for(let k=0;k<n;k++){
        const u=x+(start+k)*dx,v=z+(start+k)*dz;
        const y=w.land(u,v), next=w.land(u+dx,v+dz);
        const m=new T.Matrix4().makeRotationY(yaw);
        m.scale(new T.Vector3(span/unit,1,1));
        m.elements[1]=(next-y)/unit;  // Same sampled grade as its collision.
        m.setPosition(u+dx/2,(y+next)/2,v+dz/2);
        fence.setMatrixAt(k,m);
        w.oriented(u+dx/2,v+dz/2,yaw,span+.065,.392,
          Math.max(y,next)+1.974,Math.min(y,next)-.20);
      }
      fence.name=name;
      fence.castShadow=false;
      fence.receiveShadow=true;
      w.scene.add(fence);w.chunks.push([fence,x+dx*mid,z+dz*mid,345]);
    }
  }
}

function separateHospital(w) {
  const unit=3.25, iron=0x3d4846, post=0x313c3c, steel=0x435554;
  const frame=new T.Group();
  box(frame,0xada89d,0,.025,0,unit+.03,.43,.32);
  box(frame,0xcfcdc2,0,.223,0,unit+.035,.115,.39);
  for(const h of [.51,1.65])box(frame,steel,0,h,0,unit+.03,.071,.072);
  for(let i=0;i<17;i++){
    const u=((i+.5)/17-.5)*unit;
    box(frame,iron,u,1.06,0,.038,1.54,.039);
    box(frame,iron,u,1.84,0,.055,.111,.047);
  }
  box(frame,post,-unit/2,.934,0,.12,1.88,.12);
  box(frame,steel,-unit/2,1.93,0,.153,.075,.153);
  const shape=bake(frame).children[0];
  buildIronBoundary(w,hospitalQianFence,'乾园与一附院分界 · 铁栅栏',shape,unit);
  buildIronBoundary(w,jingQianOuterFence,'菁园往乾园校内道路 · 校界铁栅栏',shape,unit);
  for(const path of [w.deyuanFence.north,w.deyuanFence.south])
    buildIronBoundary(w,path,'德园家属院 · 沿街铁栅栏',shape,unit);
}

// Keep all solids and the visual rails on the same polyline. A shared unit bay
// is sheared to follow grade between two adjacent sampled foundations.
export function perimeter(w) {
  w.deyuanFence=deyuanFrontage(w);
  const {north,south}=w.deyuanFence;
  w.perimeter = [...chains,[north[0],[60.5,-12]],north,south,hospitalQianFence,jingQianOuterFence];
  separateHospital(w);
  const proto = new T.Group(), cap = 0xddd5bf, iron = 0x34494e;
  box(proto,0xb2a38b,0,.09,0,4.04,1.02,.37);
  box(proto,cap,0,.61,0,4.04,.12,.45);
  for(const y of [.79,1.82,2]) box(proto,iron,0,y,0,4.04,.067,.095);
  for(let k=0;k<14;k++) box(proto,iron,-1.92+k*.28,1.37,0,.044,1.43,.057);
  box(proto,0xa68469,-2,.94,0,.36,2.48,.41);
  box(proto,cap,-2,2.19,0,.45,.14,.53);
  box(proto,0x527040,0,.32,.51,3.92,.76,.63);
  box(proto,0x769551,0,.715,.5,3.86,.15,.56);
  bake(proto);
  const mesh=proto.children[0];
  for (const points of chains) for (let j=1; j<points.length; j++) {
    const [x,z]=points[j-1], [a,b]=points[j];
    const length=Math.hypot(a-x,b-z), count=Math.ceil(length/4);
    const angle=Math.atan2(z-b,a-x), dx=(a-x)/count, dz=(b-z)/count;
    for(let start=0; start<count; start+=32) {
      const n=Math.min(count-start,32), pos=start+n/2, X=x+dx*pos, Z=z+dz*pos;
      const strip = new T.InstancedMesh(mesh.geometry,mesh.material,n);
      w.oriented(X,Z,angle,n*length/count+.12,.44);
      for(let k=0;k<n;k++) {
        const u=x+(start+k)*dx, v=z+(start+k)*dz;
        const y=w.land(u,v), next=w.land(u+dx,v+dz);
        const m=new T.Matrix4().makeRotationY(angle);
        m.scale(new T.Vector3(length/count/4,1,1));
        m.elements[1]=(next-y)/4;
        m.setPosition(u+dx/2,(y+next)/2,v+dz/2);
        strip.setMatrixAt(k,m);
      }
      strip.name='校界 · 栏杆与绿篱';
      strip.receiveShadow=true;
      w.scene.add(strip);
      w.chunks.push([strip,X,Z,550]);
    }
  }
  // At each threshold a single painted plane replaces competing road,
  // sidewalk and street-entry overlays. All stripes are part of the texture.
  const aprons=[];
  for (const [x,z,angle,name] of w.gates) {
    const closed=name==='南门', small=x===-525, north=x===0;
    const width=small ? 72 : north ? 40 : 46;
    const front=small ? -55 : north ? -23 : -24, rear=north ? 16 : 24;
    const depth=rear-front, middle=(front+rear)/2;
    const c=Math.cos(angle),s=Math.sin(angle);
    aprons.push((u,v)=> Math.abs((u-x)*c-(v-z)*s)<width/2+2 &&
      Math.abs((u-x)*s+(v-z)*c-middle)<depth/2+2);
    const paint=canvas(1024,1024,(ctx,W,H)=>{
      ctx.scale(W/width,H/depth);
      ctx.translate(width/2,-front);
      const fill=(col,x,z,w,d)=>{ctx.fillStyle=col;ctx.fillRect(x,z,w,d);};
      fill('#bab5a9',-width/2,front,width,depth);
      for(let i=-width/2;i<width/2;i+=2) fill('#9b998f',i,front,.03,depth);
      for(let i=front;i<rear;i+=2) fill('#9b998f',-width/2,i,width,.03);
      fill(closed?'#716e66':'#59616b',-10,front,20,depth);
      if(closed) return; // No painted lanes leading through a closed leaf.
      if(small) {
        // Carry the oblique street across one texture, not several intersecting planes.
        ctx.save();
        ctx.translate(0,-15.5);ctx.rotate(-Math.atan(.447));
        fill('#59616b',-54,-8,108,16);
        for(const side of [-1,1])fill('#f3ede1',-54,7.8*side,108,.12);
        ctx.restore();
        fill('#59616b',-10,-35,20,36);
      }
      for (const side of [-1,1]) {
        const lane=(u,v,w,d,col='#f1efe1')=>fill(col,u*side-w/2,v,w,d);
        for (const u of [2.06,5.23,9.82]) {
          lane(u,-17,.12,25);
          if (small) lane(u,front,.12,19);
        }
        lane(3.64,-15,2.86,20,'#457e77');
        for (const v of [-12,6]) for (let i=0;i<6;i++) lane(.8+1.55*i,v,.76,2.4);
        lane(7.67,-8,4.1,.21); lane(7.67,2,4.1,.21);
      }
      if (north) for(const s of [-1,1]) {
        ctx.beginPath();ctx.moveTo(s*5,-14);ctx.lineTo(s*10,-14);
        ctx.lineTo(s*17.4,front);ctx.lineTo(s*7.4,front);
        ctx.closePath();ctx.fillStyle='#59616b';ctx.fill();
      }
      if (north) for (const s of [-1,1]) {
        ctx.beginPath();ctx.moveTo(s*5,7);ctx.lineTo(s*10,7);
        ctx.lineTo(s*17.4,16);ctx.lineTo(s*7.4,16);
        ctx.closePath();ctx.fillStyle='#59616b';ctx.fill();
      }
    });
    const pad=group(w.scene,x,w.land(x,z),z,angle);
    const panel=put(pad,new T.PlaneGeometry(width,depth),paint,0,.061,middle);
    panel.rotation.x=-Math.PI/2;
    panel.castShadow=false;
    pad.name=name+' · 整幅铺装';
    w.chunks.push([pad,x,z,350]);
  }
  if(w.southClosedGate)w.perimeter.push(w.southClosedGate.boundary);
  w.inApproach=(x,z)=>aprons.some(inside=>inside(x,z));
  deyuanAccess(w,w.deyuanFence.gate,w.deyuanFence.half);
}
