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
  return {body,neck,waves};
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
  const flock=group(w.scene,site.x,w.lake(site.x,site.z),site.z);
  flock.name='琴湖 · 大白鹅';
  flock.userData.patrol=site;
  const birds=[1,.92,.87].map((s,i)=>{
    const root=group(flock);
    // Wake is fixed to the lake plane; only the goose body bobs.
    return {root,...goose(root,s),i};
  });
  const update=(x,z,t)=>{
    flock.visible=d(x,z,site)<145;
    if(!flock.visible)return;
    for(const {root,body,neck,waves,i} of birds) {
      const [X,Z,yaw]=flockPoint(site,t,i), phase=t*2.1+i*1.67;
      root.position.set(X-site.x,0,Z-site.z);
      root.rotation.y=yaw;
      body.position.y=Math.sin(phase)*.021;
      body.rotation.z=Math.sin(phase*.52)*.035;
      neck.rotation.x=.08*Math.sin(phase*.64)+.21*Math.max(0,Math.sin(t*.67+i))**6;
      neck.rotation.y=.13*Math.sin(t*.74+i*1.33);
      for(const [j,wave] of waves.entries()) {
        const drift=(t*.54+j*.5+i*.27)%1;
        wave.scale.setScalar(1+drift*.78);
        wave.material.opacity=(1-drift)*.30;
      }
    }
  };
  update(site.x,site.z,0);
  w.anim.push(update);
}
