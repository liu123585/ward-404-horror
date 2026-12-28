import { T, group, put } from './kit.js';

// Ambient wildlife only. The user's sighting places the flock in this part
// of Qin Lake; the model is a domestic white goose, not a confirmed species ID.
const white=0xf1eee4, shade=0xd9d9ce, bright=0xf9f5e8;
const ball=new T.SphereGeometry(1,18,12);
const curve=(points)=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
const ellipse=(g,color,x,y,z,sx,sy,sz)=>put(g,ball,color,x,y,z,sx,sy,sz);

function goose(g,scale) {
  const model=group(g);
  model.scale.setScalar(scale);
  const body=group(model);
  ellipse(body,white,0,.168,-.032,.217,.216,.365);
  const tail=ellipse(body,bright,0,.236,-.301,.137,.088,.193);
  tail.rotation.x=.30;
  for(const s of [-1,1]){
    const wing=ellipse(body,s<0?shade:bright,s*.152,.229,-.076,.084,.135,.276);
    wing.rotation.z=s*.16;
    for(let i=0;i<3;i++){
      const feather=ellipse(body,i%2?white:shade,s*(.174+i*.010),.172+i*.024,-.174-i*.029,.042,.058,.150);
      feather.rotation.x=.16;
    }
  }
  const neck=group(body,0,.19,.165);
  const arch=curve([[0,0,0],[0,.16,.098],[0,.31,.086],[0,.48,.055],[0,.58,.142]]);
  put(neck,new T.TubeGeometry(arch,16,.070,10,false),white,0,0,0);
  ellipse(neck,bright,0,.570,.148,.083,.080,.125);
  const beak=ellipse(neck,0xe8a051,0,.545,.268,.059,.035,.102);
  beak.rotation.x=.12;
  ellipse(neck,0xe2964b,0,.530,.248,.058,.017,.090);
  for(const s of [-1,1]){
    ellipse(neck,0x393734,s*.068,.590,.178,.017,.018,.016);
    ellipse(neck,0xffffff,s*.077,.596,.184,.005,.005,.005);
  }
  const waves=Array.from({length:2},(_,i)=>{
    const points=Array.from({length:19},(_,j)=>{
      const a=Math.PI*(.12+j*.76/18);
      return new T.Vector3(.36*Math.cos(a),.012,-.56-.24*Math.sin(a));
    });
    const mesh=new T.Line(new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({color:0xbbe0d8,transparent:true,opacity:.34,depthWrite:false}));
    mesh.position.z=-.22*i;
    g.add(mesh);
    return mesh;
  });
  const legs=[-1,1].map(s=>{
    const leg=group(body,s*.071,.035,-.025);
    ellipse(leg,0xe08233,0,-.092,0,.016,.106,.016);
    ellipse(leg,0xf0963d,0,-.202,.036,.046,.018,.085);
    return leg;
  });
  return {body,neck,waves,legs};
}
export function flockPoint(site,t,i) {
  const angle=t*.23;
  const phase=angle-i*.88;
  return [site.x+Math.cos(phase)*site.rx,site.z+Math.sin(phase)*site.rz,
    Math.atan2(-site.rx*Math.sin(phase),site.rz*Math.cos(phase))];
}

export function qinWaterfowl(w) {
  const statue=w.routes.find(p=>p.name==='基础医学院 · 华佗像');
  if(!statue)return;
  const spans=w.bridges.filter(b=>['琴湖桥','望月桥','琴湖东侧小桥','闻韵桥'].includes(b.label));
  if(!spans.length)return;
  const d=(x,z,p)=>Math.hypot(x-p.x,z-p.z);
  const bridge=spans.map(({a,b})=>({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2})).sort((a,b)=>d(a.x,a.z,statue)-d(b.x,b.z,statue))[0];
  const directions=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
  const jets=[[-421,950],[-391,955]];
  let score=Infinity, site=null;
  // Stay on the rendered main-lake datum, near the nearest bridge on the
  // statue side. Reject the entire patrol envelope if it touches the deck,
  // fountain, dry ground or pedestrian route.
  const valid=(x,z)=>Math.abs((w.lake(x,z)??100)+1.65)<.01&&!w.bridgeClearance(x,z)&&
    !w.onRoad(x,z,.7)&&!jets.some(([a,b])=>Math.hypot(a-x,b-z)<4.5);
  for(let x=bridge.x-42;x<=bridge.x+42;x+=2)
    for(let z=bridge.z-38;z<=bridge.z+38;z+=2){
      const candidate={x,z,rx:2.4,rz:1.65};
      if(!valid(x,z)||!directions.some(([a,b])=>w.lake(x+11*a,z+11*b)==null))continue;
      const s=d(x,z,statue)*.7+d(x,z,bridge)*.55;
      if(s>=score)continue;
      let clear=true;
      for(let a=-4;a<=4&&clear;a++)for(let b=-3;b<=4;b++)if(!valid(x+a,z+b)){clear=false;break;}
      if(clear){score=s;site=candidate;}
    }
  if(!site)return;
  // Sample a continuous dry approach rather than interpolating across lake-bed heights.
  const surface=w.lake(site.x,site.z);
  function findBank(){
    for(let n=0;n<48;n++){
      const a=n*Math.PI/24,dx=Math.cos(a),dz=Math.sin(a);
      const path=[];
      let dry=0;
      for(let j=0;j<76;j++){
        const x=site.x+dx*(site.rx+j*.25),z=site.z+dz*(site.rz+j*.25);
        const wet=w.lake(x,z)!=null;
        if(w.bridgeClearance(x,z)||w.onRoad(x,z,.32)||wet&&(dry||!valid(x,z)))break;
        const y=wet?surface:w.land(x,z);
        if(!wet&&(w.solid(x,z,.22,true,y)||Math.abs(y-path.at(-1)?.y)>.38))break;
        path.push({x,y,z,walk:wet?0:1});
        if(!wet&&++dry>=11)return {path,a};
      }
    }
  }
  const bank=findBank();
  function route(t,i){
    if(i!==0||!bank)return [...flockPoint(site,t,i),surface,0];
    const {path,a}=bank,lap=Math.PI*2/.23;
    const clock=t%(lap+24);
    if(clock>=24)return [...flockPoint(site,clock-24+a/.23,0),surface,0];
    const u=(1-Math.cos(clock*Math.PI/12))*.5*(path.length-1);
    const k=Math.min(path.length-2,Math.floor(u)),p=path[k],q=path[k+1];
    const mix=key=>T.MathUtils.lerp(p[key],q[key],u-k);
    const yaw=Math.atan2(Math.cos(a),Math.sin(a))+Math.PI*T.MathUtils.smoothstep(clock,11.25,12.75);
    return [mix('x'),mix('z'),yaw,mix('y'),mix('walk')];
  }
  const flock=group(w.scene,site.x,w.lake(site.x,site.z),site.z);
  flock.name='琴湖 · 大白鹅';
  flock.userData.patrol=site;
  flock.userData.shorePath=bank?.path;
  const birds=[1,.92,.87].map((s,i)=>{
    const root=group(flock);
    // Wake is fixed to the lake plane; only the goose body bobs.
    return {root,...goose(root,s),i};
  });
  const update=(x,z,t)=>{
    flock.visible=d(x,z,site)<145;
    if(!flock.visible)return;
    for(const {root,body,neck,waves,legs,i} of birds) {
      const [X,Z,yaw,Y,stride]=route(t,i),walk=w.frozen?1:stride, phase=t*2.1+i*1.67;
      root.position.set(X-site.x,Y-surface,Z-site.z);
      const turn=yaw-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*.19;
      body.position.y=walk*(.185+.011*Math.abs(Math.sin(t*7)))+(1-walk)*Math.sin(phase)*.021;
      legs.forEach((leg,j)=>{
        leg.visible=walk>.1;
        leg.rotation.x=(j?1:-1)*walk*.48*Math.sin(t*7);
      });
      body.rotation.z=Math.sin(phase*.52)*.035;
      neck.rotation.x=.08*Math.sin(phase*.64)+.21*Math.max(0,Math.sin(t*.67+i))**6;
      neck.rotation.y=.13*Math.sin(t*.74+i*1.33);
      for(const [j,wave] of waves.entries()) {
        const drift=(t*.54+j*.5+i*.27)%1;
        wave.scale.setScalar(1+drift*.78);
        wave.material.opacity=(1-walk)*(1-drift)*.30;
      }
    }
  };
  update(site.x,site.z,0);
  w.anim.push(update);
}
